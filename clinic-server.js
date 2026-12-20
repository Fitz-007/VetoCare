// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import mysql from 'mysql2/promise'
import { tables, dateISO, ownerView, removal } from './src/clinic/model.js'
import {
  verifyGoogleToken,
  sessionCookie,
  clearCookie,
  readSession,
  sendEmail,
  emailEnabled,
  access
} from './server/clinicServices.js'
import { createStore } from './server/appStore.js'
import { can, canWrite, hiddenKinds } from './src/clinic/roles.js'
import { applyCommand, normalizeOperations } from './src/clinic/operations.js'
import { allowedCommand, changes, ownerOperations, prune } from './server/operations.js'
import { tokenBucket, proofOfWork, securityHeaders } from './server/security.js'
import { attackIn, probing, banList } from './server/guard.js'
import { checkAuthorship } from './server/authorship.js'
import { citiesOf } from './server/cities.js'
import { channels, sendText, notify } from './server/sms.js'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { postgresPool, createSchema, stateSync } from './server/postgres.js'
import { invoicePdf } from './server/invoice.js'
import { legalPdf } from './server/legalPdf.js'

async function readBody(req) {
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 20000) throw Error('Données trop volumineuses.')
  }
  const data = JSON.parse(body)
  // Le personnel connecté n’est pas inspecté : un diagnostic ne doit jamais le bloquer.
  if (req.inspect && attackIn(data)) {
    req.inspect()
    throw Error('Accès bloqué.')
  }
  return data
}

export function clinicDatabase() {
  checkAuthorship()
  let pool
  // SUPABASE_DB_URL l’emporte ; sinon CLINIC_MYSQL=1 garde la base MySQL locale.
  const supabase = process.env.SUPABASE_DB_URL || ''
  const enabled = !!supabase || process.env.CLINIC_MYSQL === '1'
  const database = supabase ? 'Supabase' : 'MySQL'
  const getPool = () =>
    (pool ??= supabase
      ? postgresPool(supabase)
      : mysql.createPool({
          host: process.env.MYSQL_HOST || '127.0.0.1',
          port: Number(process.env.MYSQL_PORT || 3306),
          user: process.env.MYSQL_USER || 'root',
          password: process.env.MYSQL_PASSWORD || '',
          database: process.env.MYSQL_DATABASE || 'tpsi',
          connectionLimit: 5,
          dateStrings: true,
          decimalNumbers: true
        }))
  const file = process.env.CLINIC_DATA_FILE || 'server-data/app.json'
  let sync
  const store = createStore(file, text => sync?.push(text))
  // Au premier appel : les tables sont créées et les données de l’application reprises de Supabase.
  let loading
  const ready = () =>
    (loading ??= (async () => {
      await createSchema(getPool())
      const state = stateSync(getPool(), file, {
        exists: existsSync,
        read: f => readFileSync(f, 'utf8'),
        write: (f, text) => {
          mkdirSync(dirname(f), { recursive: true })
          writeFileSync(f, text)
        }
      })
      await state.pull()
      sync = state
    })().catch(e => {
      loading = null
      throw e
    }))
  const ownerNumber = async (db, email) => {
    const [rows] = await db.query('SELECT num_client FROM PROPRIETAIRE WHERE LOWER(email)=?', [email])
    return rows.length === 1 ? rows[0].num_client : null
  }
  // Rappel de la veille : vérifié chaque heure de 9 h à 20 h tant que l'application tourne.
  const remind = async () => {
    const hour = new Date().getHours()
    if (hour < 9 || hour >= 20 || !channels().sms) return
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const [rows] = await getPool().query(
      'SELECT r.num_rdv, a.nom2, c.heure_debut, p.email FROM RENDEZ_VOUS r JOIN ANIMAL a ON a.num_animal=r.num_animal JOIN CRENEAU c ON c.num_creneau=r.num_creneau JOIN PROPRIETAIRE p ON p.num_client=a.num_client WHERE c.date_creneau=?',
      [dateISO(tomorrow)]
    )
    for (const r of rows) {
      const profile = store.profile(String(r.email).toLowerCase())
      if (
        profile &&
        profile.sms &&
        profile.status !== 'blocked' &&
        store.markSent('veille-' + r.num_rdv + '-' + dateISO(tomorrow))
      )
        await notify(profile, `VétoCare : rappel, ${r.nom2} est attendu demain à ${String(r.heure_debut).slice(0, 5)}.`)
    }
  }
  if (enabled) setInterval(() => remind().catch(e => console.error(e.message)), 3600_000).unref()
  const loadData = async db =>
    Object.fromEntries(
      await Promise.all(
        Object.entries(tables).map(async ([kind, t]) => {
          const [rows] = await db.query(
            'SELECT ' +
              t.fields
                .filter(f => f !== 'mot_de_passe')
                .map(f => '`' + f + '` AS `' + f + '`')
                .join(',') +
              ' FROM `' +
              t.table +
              '`'
          )
          return [kind, rows]
        })
      )
    )
  const operations = () => normalizeOperations(store.operations())
  // Les commandes passent une par une : deux clics ne peuvent pas prendre le même numéro.
  let queue = Promise.resolve()
  const runCommand = (db, command) => {
    const job = queue.then(async () => {
      const before = await loadData(db),
        result = applyCommand(before, operations(), command)
      const connection = await db.getConnection()
      try {
        await connection.beginTransaction()
        for (const change of changes(before, result.db)) await connection.query(change.sql, change.values)
        await connection.commit()
      } catch (e) {
        await connection.rollback()
        throw e
      } finally {
        connection.release()
      }
      store.saveOperations(result.ops)
    })
    queue = job.catch(() => {})
    return job
  }
  const booked = (db, num_rdv) => runCommand(db, { type: 'booked', num_rdv }).catch(e => console.error(e.message))
  // Limites par adresse IP : générale, puis plus strictes là où l’abus coûte cher.
  const general = tokenBucket(300, 600),
    pow = proofOfWork()
  const limits = {
    '/clinic-api/auth': tokenBucket(10, 10),
    '/clinic-api/contact': tokenBucket(5, 2),
    '/clinic-api/legal': tokenBucket(15, 10),
    '/clinic-api/invoice': tokenBucket(15, 20)
  }
  const bans = banList()
  // Le personnel connecté n’est jamais bloqué automatiquement, pour ne pas fermer le cabinet à lui-même.
  const staffSession = req => {
    const s = process.env.GOOGLE_CLIENT_ID ? readSession(req) : null
    return s && access(s.email, store.team()).role === 'staff' ? s : null
  }
  const refuse = res => {
    res.statusCode = 403
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Set-Cookie', clearCookie)
    res.end(JSON.stringify({ error: 'Accès bloqué.' }))
  }
  // Blocage : l’adresse IP pour 24 h, et le compte client s’il est connecté.
  const punish = (req, reason) => {
    const ip = req.socket.remoteAddress,
      email = readSession(req)?.email
    bans.add(ip)
    if (email) bans.add(email)
    console.warn('BLOCAGE ' + ip + (email ? ' ' + email : '') + ' : ' + reason)
    if (email && store.profile(email)) store.setStatus(email, 'blocked')
  }
  const guard = (req, res, next) => {
    if (staffSession(req)) return next()
    if (probing(req.url, req.headers['user-agent'])) {
      punish(req, 'exploration ' + String(req.url).slice(0, 80))
      return refuse(res)
    }
    const email = process.env.GOOGLE_CLIENT_ID ? readSession(req)?.email : null
    if (bans.has(req.socket.remoteAddress) || (email && bans.has(email))) return refuse(res)
    req.inspect = () => punish(req, 'injection sur ' + String(req.url).split('?')[0])
    next()
  }
  const middleware = async (req, res, next) => {
    const path = (req.url || '').split('?')[0]
    if (!path.startsWith('/clinic-api/')) return next()
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    const ip = req.socket.remoteAddress
    if (!general(ip) || (limits[path] && !limits[path](ip))) {
      res.statusCode = 429
      res.setHeader('Retry-After', '60')
      return res.end(JSON.stringify({ error: 'Trop de requêtes. Réessayez dans une minute.' }))
    }
    const reply = (status, data) => {
      res.statusCode = status
      res.end(JSON.stringify(data))
    }
    const clientId = process.env.GOOGLE_CLIENT_ID || ''
    const mode = enabled ? 'mysql' : 'demo'
    // Sans la base, rien n’est servi : un fichier local périmé ne doit pas écraser Supabase.
    if (supabase)
      try {
        await ready()
      } catch (e) {
        console.error('Supabase : ' + e.message)
        return reply(503, { error: 'Base de données Supabase injoignable.' })
      }
    try {
      // Le rôle est relu à chaque requête : un retrait de l’équipe s’applique tout de suite.
      const session = clientId ? readSession(req) : null
      const user = session && { ...session, ...access(session.email, store.team()) }
      const admin = !!user?.admin
      const staffCan = action => user?.role === 'staff' && can(user.job, action)
      if (path === '/clinic-api/mode' && req.method === 'GET')
        return reply(200, {
          mode,
          database,
          googleClientId: clientId,
          email: emailEnabled(),
          messaging: channels(),
          user
        })
      // POST uniquement en JSON : un autre site ne peut pas envoyer ce type sans autorisation.
      if (req.method === 'POST' && !String(req.headers['content-type']).startsWith('application/json'))
        return reply(415, { error: 'Format invalide.' })
      if (path === '/clinic-api/auth' && req.method === 'POST') {
        if (!clientId) return reply(400, { error: 'Connexion Google non configurée.' })
        let google
        try {
          google = await verifyGoogleToken((await readBody(req)).credential, clientId)
        } catch {
          return reply(401, { error: 'Connexion Google refusée.' })
        }
        // Un nouveau compte peut se connecter : il ne voit rien avant de s'inscrire.
        const signed = { ...google, ...access(google.email, store.team()), num_client: null }
        res.setHeader('Set-Cookie', sessionCookie(signed, !!req.socket.encrypted))
        return reply(200, { user: signed })
      }
      if (path === '/clinic-api/logout' && req.method === 'POST') {
        res.setHeader('Set-Cookie', clearCookie)
        return reply(200, { ok: true })
      }
      if ((path === '/clinic-api/info' || path === '/clinic-api/legal') && req.method === 'GET') {
        const e = process.env
        const info = {
          name: e.CLINIC_LEGAL_NAME,
          address: e.CLINIC_ADDRESS,
          phone: e.CLINIC_PHONE,
          email: e.CLINIC_EMAIL,
          hours: e.CLINIC_HOURS || 'Jours ouvrables, de 09:00 à 17:00',
          rc: e.CLINIC_RC,
          ice: e.CLINIC_ICE,
          taxId: e.CLINIC_IF,
          order: e.CLINIC_ORDER_NUMBER,
          director: e.CLINIC_DIRECTOR,
          host: e.CLINIC_HOST,
          cndp: e.CLINIC_CNDP
        }
        if (path === '/clinic-api/info') return reply(200, info)
        try {
          const query = new URL(req.url, 'http://local').searchParams
          const id = query.get('doc') || 'all'
          const file = await legalPdf(id, info, query.get('lang') || 'fr')
          res.setHeader('Content-Type', 'application/pdf')
          res.setHeader(
            'Content-Disposition',
            `inline; filename="VetoCare-${id === 'all' ? 'documents-juridiques' : id.replace(/\W/g, '')}.pdf"`
          )
          return res.end(file)
        } catch (err) {
          return reply(400, { error: err.message })
        }
      }
      if (path === '/clinic-api/challenge' && req.method === 'GET') return reply(200, pow.challenge())
      if (path === '/clinic-api/contact' && req.method === 'POST') {
        try {
          const body = await readBody(req)
          if (!pow.verify(body.challenge, body.nonce))
            return reply(400, { error: 'Vérification anti-robot expirée. Envoyez à nouveau.' })
          store.addMessage(body)
          return reply(200, { ok: true })
        } catch (e) {
          return reply(400, { error: e.message })
        }
      }
      if (path.startsWith('/clinic-api/messages')) {
        if (!staffCan('messages')) return reply(403, { error: 'Réservé à l’accueil et au responsable.' })
        if (req.method === 'POST') store.updateMessage((await readBody(req)).id, path === '/clinic-api/messages/delete')
        return reply(200, { messages: store.messages() })
      }
      if (path.startsWith('/clinic-api/team')) {
        if (!admin) return reply(403, { error: 'Seul le responsable gère l’équipe.' })
        if (req.method === 'POST') {
          const body = await readBody(req)
          try {
            path === '/clinic-api/team/delete' ? store.removeMember(body.email) : store.setMember(body.email, body.job)
          } catch (e) {
            return reply(400, { error: e.message })
          }
        }
        const listed = String((process.env.CLINIC_ADMIN_EMAILS || '') + ',' + (process.env.CLINIC_STAFF_EMAILS || ''))
          .toLowerCase()
          .split(',')
          .map(s => s.trim())
          .filter(Boolean)
        const team = store.team()
        const members = [...new Set([...listed, ...Object.keys(team)])].map(email => ({
          email,
          job: access(email, team).job,
          fixed: access(email, {}).admin || !team[email]
        }))
        return reply(200, { team: members })
      }
      if (path === '/clinic-api/email' && req.method === 'POST') {
        if (!staffCan('contact')) return reply(403, { error: 'Envoi réservé au personnel connecté avec Google.' })
        try {
          return reply(200, { id: await sendEmail(await readBody(req)) })
        } catch (e) {
          return reply(400, { error: e.message })
        }
      }
      if (path === '/clinic-api/invoice' && req.method === 'POST') {
        // La facture ne contient que les données envoyées par le navigateur : rien n'est lu dans la base.
        if (clientId && !user) return reply(403, { error: 'Connectez-vous pour voir la facture.' })
        try {
          const format = /[?&]format=png\b/.test(req.url) ? 'png' : 'pdf'
          const file = await invoicePdf(await readBody(req), format)
          res.setHeader('Content-Type', format === 'png' ? 'image/png' : 'application/pdf')
          return res.end(file)
        } catch (e) {
          return reply(400, { error: e.message })
        }
      }
      if (path === '/clinic-api/cities' && req.method === 'GET') {
        if (clientId && !user) return reply(401, { error: 'Connectez-vous avec Google.' })
        return reply(200, { cities: citiesOf(new URL(req.url, 'http://local').searchParams.get('country')) })
      }
      if (path === '/clinic-api/places' && req.method === 'GET') {
        if (clientId && !user) return reply(401, { error: 'Connectez-vous avec Google.' })
        return reply(200, { places: store.places() })
      }
      if (path.startsWith('/clinic-api/places') && req.method === 'POST') {
        if (!admin) return reply(403, { error: 'Seul l’administrateur gère les adresses.' })
        try {
          const body = await readBody(req)
          if (path === '/clinic-api/places/delete') store.removePlace(body.id)
          else store.addPlace(body)
          return reply(200, { places: store.places() })
        } catch (e) {
          return reply(400, { error: e.message })
        }
      }
      if (path === '/clinic-api/profile') {
        if (!user) return reply(401, { error: 'Connectez-vous avec Google.' })
        if (req.method === 'GET')
          return reply(200, {
            profile: store.profile(user.email),
            accepted: store.accepted(user.email),
            known: enabled ? (await ownerNumber(getPool(), user.email)) != null : false
          })
        let p
        try {
          p = store.saveProfile(user.email, await readBody(req))
        } catch (e) {
          return reply(400, { error: e.message })
        }
        // En mode MySQL, le dossier d’un client déjà validé suit ses modifications.
        if (enabled && p.status === 'approved')
          await getPool()
            .query('UPDATE PROPRIETAIRE SET nom=?, prenom=?, adresse=?, telephone=? WHERE email=?', [
              p.nom,
              p.prenom,
              [p.address, p.city, p.country].filter(Boolean).join(', '),
              p.telephone,
              user.email
            ])
            .catch(e => console.error(e.message))
        return reply(200, { profile: p })
      }
      if (path === '/clinic-api/accept' && req.method === 'POST') {
        if (!user) return reply(401, { error: 'Connectez-vous avec Google.' })
        try {
          store.accept(user.email, (await readBody(req)).version)
          return reply(200, { accepted: true })
        } catch (e) {
          return reply(400, { error: e.message })
        }
      }
      if (path === '/clinic-api/services') {
        // La liste des tarifs est publique ; seul l’administrateur la modifie.
        if (req.method === 'GET') return reply(200, { services: store.services() })
        if (clientId && !(user?.role === 'staff' && user.admin))
          return reply(403, { error: 'Réservé à l’administrateur.' })
        const { save, remove } = await readBody(req)
        try {
          return reply(200, { services: remove ? store.removeService(remove) : store.saveService(save) })
        } catch (e) {
          return reply(400, { error: e.message })
        }
      }
      if (path === '/clinic-api/registrations') {
        if (!staffCan('registrations')) return reply(403, { error: 'Réservé au personnel.' })
        if (req.method === 'GET') return reply(200, { registrations: store.profiles() })
        const { email, status, edit, remove } = await readBody(req)
        const p = store.profile(email)
        if (!p) return reply(404, { error: 'Inscription introuvable.' })
        if (remove) {
          store.removeProfile(email)
          return reply(200, { removed: email })
        }
        if (edit) {
          let profile
          try {
            profile = store.updateProfile(email, edit)
          } catch (e) {
            return reply(400, { error: e.message })
          }
          if (enabled)
            await getPool()
              .query('UPDATE PROPRIETAIRE SET nom=?, prenom=?, adresse=?, telephone=? WHERE email=?', [
                profile.nom,
                profile.prenom,
                [profile.address, profile.city, profile.country].filter(Boolean).join(', '),
                profile.telephone,
                email
              ])
              .catch(e => console.error(e.message))
          return reply(200, { profile })
        }
        if (status === 'approved' && enabled && (await ownerNumber(getPool(), email)) == null) {
          await getPool().query(
            'INSERT INTO PROPRIETAIRE (nom,prenom,adresse,telephone,email,mot_de_passe) VALUES (?,?,?,?,?,?)',
            [
              p.nom,
              p.prenom,
              [p.address, p.city, p.country].filter(Boolean).join(', '),
              p.telephone,
              email,
              'GOOGLE-' + randomBytes(16).toString('hex')
            ]
          )
        }
        const profile = store.setStatus(email, status)
        let notified = []
        if (status === 'approved' && !['approved', 'blocked'].includes(p.status)) {
          const text = `Bonjour ${p.prenom}, votre inscription au cabinet VétoCare est validée.`
          notified = await notify(profile, text)
          if (emailEnabled())
            await sendEmail({
              to: email,
              subject: 'Votre inscription est validée',
              heading: 'Bienvenue chez VétoCare',
              badge: 'Inscription',
              text
            }).then(
              () => notified.push('e-mail'),
              e => console.error(e.message)
            )
        }
        return reply(200, { profile, notified })
      }
      if (path === '/clinic-api/notify' && req.method === 'POST') {
        // Seuls les clients inscrits qui ont accepté les SMS sont prévenus.
        if (!staffCan('contact') && !(user?.role === 'staff' && canWrite(user.job, 'appointments')))
          return reply(403, { error: 'Envoi réservé au personnel.' })
        const { email, body } = await readBody(req)
        return reply(200, { sent: await notify(store.profile(String(email).toLowerCase()), body) })
      }
      if (path === '/clinic-api/message' && req.method === 'POST') {
        if (!staffCan('contact')) return reply(403, { error: 'Envoi réservé au personnel connecté avec Google.' })
        try {
          return reply(200, { id: await sendText(await readBody(req)) })
        } catch (e) {
          return reply(400, { error: e.message })
        }
      }
      if (!enabled) return reply(200, { mode: 'demo' })
      if (clientId && !user) return reply(401, { error: 'Connectez-vous avec Google.' })
      const db = getPool()
      // Le numéro de client est relu à chaque fois : il apparaît dès que l'inscription est validée.
      if (user?.role === 'owner' && store.profile(user.email)?.status === 'blocked')
        return reply(403, { error: 'Votre accès est bloqué. Contactez le cabinet.' })
      if (user?.role === 'owner') user.num_client = await ownerNumber(db, user.email)
      if (path === '/clinic-api/data' && req.method === 'GET') {
        const data = await loadData(db)
        if (user?.role === 'owner')
          return reply(200, ownerView(data, store.accepted(user.email) ? user.num_client : null))
        for (const kind of user ? hiddenKinds(user.job) : []) data[kind] = []
        return reply(200, data)
      }
      if (path === '/clinic-api/operations') {
        if (req.method === 'GET') {
          if (user?.role !== 'owner') return reply(200, { ops: operations() })
          const num_client = store.accepted(user.email) ? user.num_client : null
          return reply(200, {
            ops: ownerOperations(operations(), ownerView(await loadData(db), num_client), num_client)
          })
        }
        const { command } = await readBody(req)
        if (!allowedCommand(user, command?.type))
          return reply(403, { error: 'Votre rôle ne permet pas cette modification.' })
        if (user?.role === 'owner') {
          const [mine] = await db.query(
            'SELECT r.num_rdv FROM RENDEZ_VOUS r JOIN ANIMAL a ON a.num_animal=r.num_animal WHERE r.num_rdv=? AND a.num_client=?',
            [command.num_rdv, user.num_client]
          )
          if (!mine.length) return reply(403, { error: 'Action non autorisée.' })
          command.staff = false
        }
        // Les erreurs de règle (créneau pris, montant invalide…) sont renvoyées telles quelles.
        try {
          await runCommand(db, command)
        } catch (e) {
          if (e.code) throw e
          return reply(400, { error: e.message })
        }
        return reply(200, { ok: true })
      }
      if (path === '/clinic-api/remove' && req.method === 'POST') {
        if (user && !(user.role === 'staff' && user.admin)) return reply(403, { error: 'Réservé à l’administrateur.' })
        const { kind, id } = await readBody(req)
        const data = await loadData(db),
          result = removal(data, kind, id)
        if (result.error) return reply(409, { error: result.error })
        // Tout ou rien : les lignes liées partent avant la ligne principale.
        const gone = name => data[name].filter(row => !result.data[name].includes(row))
        const connection = await db.getConnection()
        try {
          await connection.beginTransaction()
          for (const v of gone('administrations'))
            await connection.query('DELETE FROM ADMINISTRER WHERE num_consultation=? AND code_vaccin=?', [
              v.num_consultation,
              v.code_vaccin
            ])
          for (const name of ['consultations', 'appointments', 'slots', 'animals', 'owners', 'vets']) {
            const key = tables[name].keys[0]
            for (const row of gone(name))
              await connection.query('DELETE FROM `' + tables[name].table + '` WHERE `' + key + '`=?', [row[key]])
          }
          await connection.commit()
        } catch (e) {
          await connection.rollback()
          throw e
        } finally {
          connection.release()
        }
        store.saveOperations(prune(operations(), result.data))
        return reply(200, { ok: true })
      }
      if (path === '/clinic-api/row' && req.method === 'POST') {
        const { kind, row, oldKey } = await readBody(req)
        if (user?.role === 'owner') {
          // Un propriétaire peut ajouter ou modifier ses propres animaux et réserver un créneau futur, rien d’autre.
          if (!['appointments', 'animals'].includes(kind) || (oldKey != null && kind !== 'animals') || !row)
            return reply(403, { error: 'Action non autorisée.' })
          if (!store.accepted(user.email)) return reply(403, { error: 'Acceptez les conditions avant de réserver.' })
          if (kind === 'animals') {
            const name = String(row.nom2 || '').trim()
            if (user.num_client == null || !name || !row.code_espece)
              return reply(400, { error: 'Nom et espèce de l’animal obligatoires.' })
            // Le propriétaire vient de la session, le numéro de l’animal de la base.
            const values = [
              row.code_espece,
              name.slice(0, 50),
              row.sexe === 'F' ? 'F' : 'M',
              row.date_naissance || null,
              row.poids || null
            ]
            if (oldKey == null)
              await db.query(
                'INSERT INTO ANIMAL (num_client,code_espece,nom2,sexe,date_naissance,poids) VALUES (?,?,?,?,?,?)',
                [user.num_client, ...values]
              )
            else {
              const [done] = await db.query(
                'UPDATE ANIMAL SET code_espece=?, nom2=?, sexe=?, date_naissance=?, poids=? WHERE num_animal=? AND num_client=?',
                [...values, oldKey, user.num_client]
              )
              if (!done.affectedRows) return reply(403, { error: 'Action non autorisée.' })
            }
            return reply(200, { ok: true })
          }
          const [[animal]] = await db.query('SELECT num_animal, nom2 FROM ANIMAL WHERE num_animal=? AND num_client=?', [
            row.num_animal,
            user.num_client
          ])
          const [[slot]] = await db.query(
            'SELECT date_creneau, heure_debut FROM CRENEAU WHERE num_creneau=? AND date_creneau>=?',
            [row.num_creneau, dateISO()]
          )
          if (!animal || !slot) return reply(403, { error: 'Animal ou créneau non autorisé.' })
          const [made] = await db.query('INSERT INTO RENDEZ_VOUS (num_animal,num_creneau) VALUES (?,?)', [
            animal.num_animal,
            row.num_creneau
          ])
          await booked(db, made.insertId)
          let emailed = false
          if (emailEnabled()) {
            try {
              await sendEmail({
                to: user.email,
                subject: `Rendez-vous de ${animal.nom2}`,
                heading: 'Votre rendez-vous est confirmé',
                badge: 'Confirmation',
                text: `Bonjour ${user.name},\n\nNous avons bien réservé la visite de ${animal.nom2}. Merci d’arriver quelques minutes en avance.`,
                details: [
                  ['Animal', animal.nom2],
                  [
                    'Date',
                    new Date(slot.date_creneau + 'T12:00:00').toLocaleDateString('fr-FR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })
                  ],
                  ['Heure', String(slot.heure_debut).slice(0, 5)]
                ]
              })
              emailed = true
            } catch (e) {
              console.error(e.message)
            }
          }
          await notify(
            store.profile(user.email),
            `VétoCare : rendez-vous confirmé pour ${animal.nom2} le ${new Date(slot.date_creneau + 'T12:00:00').toLocaleDateString('fr-FR')} à ${String(slot.heure_debut).slice(0, 5)}.`
          )
          return reply(200, { ok: true, num_rdv: made.insertId, emailed })
        }
        if (user && !canWrite(user.job, kind))
          return reply(403, { error: 'Votre rôle ne permet pas cette modification.' })
        const t = tables[kind]
        if (!t || !row) return reply(400, { error: 'Données invalides.' })
        const fields = t.fields.filter(f => Object.hasOwn(row, f))
        if (t.keys.some(k => !fields.includes(k))) return reply(400, { error: 'Identifiant manquant.' })
        if (oldKey != null) {
          const keys = String(oldKey).split('|')
          if (keys.length !== t.keys.length) return reply(400, { error: 'Identifiant invalide.' })
          const changes = fields.filter(f => !t.keys.includes(f))
          if (changes.length)
            await db.query(
              'UPDATE `' +
                t.table +
                '` SET ' +
                changes.map(f => '`' + f + '`=?').join(',') +
                ' WHERE ' +
                t.keys.map(f => '`' + f + '`=?').join(' AND '),
              [...changes.map(f => row[f]), ...keys]
            )
        } else {
          await db.query(
            'INSERT INTO `' +
              t.table +
              '` (' +
              fields.map(f => '`' + f + '`').join(',') +
              ') VALUES (' +
              fields.map(() => '?').join(',') +
              ')',
            fields.map(f => row[f])
          )
          if (kind === 'appointments') await booked(db, row.num_rdv)
        }
        return reply(200, { ok: true })
      }
      return reply(404, { error: 'Page introuvable.' })
    } catch (e) {
      console.error(e.message)
      const message =
        e.code === 'ER_DUP_ENTRY'
          ? 'Identifiant ou créneau déjà utilisé.'
          : e.code === 'ER_NO_REFERENCED_ROW_2'
            ? 'Une référence est introuvable.'
            : 'Opération impossible. Vérifiez la connexion à la base et les données.'
      return reply(400, { error: message })
    }
  }
  const use = s => {
    s.middlewares.use((req, res, next) => {
      securityHeaders(req, res)
      next()
    })
    s.middlewares.use(guard)
    s.middlewares.use(middleware)
  }
  return { name: 'clinic-database', configureServer: use, configurePreviewServer: use }
}
