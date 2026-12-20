// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
export const defaultSettings = { clinicName: 'VétoCare', opens: '09:00', closes: '17:00', reminderTime: '09:00' }
export const emptyOperations = () => ({
  statuses: {},
  history: [],
  invoices: [],
  weights: [],
  messages: [],
  journal: [],
  settings: { ...defaultSettings }
})
export const normalizeOperations = value => ({
  ...emptyOperations(),
  ...value,
  settings: { ...defaultSettings, ...value?.settings }
})
const same = (a, b) => String(a) === String(b)
const find = (rows, field, id) => rows.find(r => same(r[field], id))
const id = rows => Math.max(0, ...rows.map(r => Number(r.id) || 0)) + 1
export const shiftDay = (day, n) => {
  const d = new Date(day + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export function weekStart(day) {
  const d = new Date(day + 'T12:00:00Z')
  return shiftDay(day, -((d.getUTCDay() + 6) % 7))
}
// Clinic wall-clock times use Morocco's time zone.
export function clinicInstant(day, time, zone = 'Africa/Casablanca') {
  const target = Date.parse(day + 'T' + String(time).slice(0, 5) + ':00Z')
  if (!Number.isFinite(target)) return NaN
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  })
  let guess = target
  for (let i = 0; i < 4; i++) {
    const p = Object.fromEntries(fmt.formatToParts(new Date(guess)).map(x => [x.type, x.value]))
    const actual = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second)
    if (actual === target) return guess
    guess += target - actual
  }
  return NaN
}
export function clinicDay(now = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Casablanca',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
    .formatToParts(new Date(now))
    .reduce((a, p) => ((a[p.type] = p.value), a), {})
}
export function todayAt(now = Date.now()) {
  const p = clinicDay(now)
  return p.year + '-' + p.month + '-' + p.day
}
export function slotFor(db, rdv) {
  return find(db.slots, 'num_creneau', rdv?.num_creneau)
}
export function statusFor(db, ops, rdv) {
  if (db.consultations.some(c => same(c.num_rdv, rdv.num_rdv))) return 'completed'
  return ops.statuses[rdv.num_rdv] || 'booked'
}
export function canChange(db, ops, rdv, now = Date.now(), staff = false) {
  if (!rdv) return 'Rendez-vous introuvable.'
  if (['completed', 'missed', 'in_progress'].includes(statusFor(db, ops, rdv)))
    return 'Ce rendez-vous ne peut plus être modifié.'
  const s = slotFor(db, rdv),
    instant = s && clinicInstant(s.date_creneau, s.heure_debut)
  if (!Number.isFinite(instant)) return 'Créneau invalide.'
  if (!staff && instant - now < 24 * 60 * 60 * 1000)
    return 'Contactez le cabinet pour modifier un rendez-vous à moins de 24 heures.'
  return ''
}
export function invoiceLines(db, c) {
  return [
    { label: 'Consultation', amount: Number(c.prix) || 0 },
    ...db.administrations
      .filter(a => same(a.num_consultation, c.num_consultation))
      .map(a => ({
        label: find(db.vaccines, 'code_vaccin', a.code_vaccin)?.nom4 || a.code_vaccin,
        amount: Number(a.prix_applique) || 0
      }))
  ]
}
const round = n => Math.round((n + Number.EPSILON) * 100) / 100
export const totalOf = lines => round(lines.reduce((s, l) => s + Number(l.amount), 0))
export function makeInvoice(db, c, now) {
  const lines = invoiceLines(db, c)
  const animal = find(db.animals, 'num_animal', c.num_animal)
  return {
    id: Number(c.num_consultation),
    num_consultation: c.num_consultation,
    num_client: animal?.num_client,
    createdAt: new Date(now).toISOString(),
    lines,
    total: totalOf(lines),
    paid: 0
  }
}
// Commands return new objects so failed changes leave the current workspace intact.
export function applyCommand(originalDb, originalOps, command, now = Date.now()) {
  const db = structuredClone(originalDb),
    ops = normalizeOperations(structuredClone(originalOps))
  const { type } = command,
    rdv = find(db.appointments, 'num_rdv', command.num_rdv)
  const stamp = new Date(now).toISOString()
  const log = detail => ops.journal.unshift({ id: id(ops.journal), at: stamp, detail })
  const message = (kind, ref, dueAt = stamp) => {
    const key = kind + ':' + ref + ':' + dueAt
    if (!ops.messages.some(m => m.key === key))
      ops.messages.push({ id: id(ops.messages), key, kind, ref, dueAt, status: 'pending' })
  }
  if (type === 'status') {
    if (!rdv) throw Error('Rendez-vous introuvable.')
    const old = statusFor(db, ops, rdv)
    const allowed = { booked: ['arrived', 'missed'], arrived: ['in_progress', 'missed'], in_progress: [] }
    if (!(allowed[old] || []).includes(command.status)) throw Error('Changement de statut impossible.')
    ops.statuses[rdv.num_rdv] = command.status
    ops.history.unshift({ id: id(ops.history), num_rdv: rdv.num_rdv, action: command.status, at: stamp })
    log('Rendez-vous #' + rdv.num_rdv + ' · ' + command.status)
  } else if (type === 'cancel' || type === 'move') {
    const problem = canChange(db, ops, rdv, now, !!command.staff)
    if (problem) throw Error(problem)
    const oldSlot = rdv.num_creneau
    if (type === 'move') {
      const s = find(db.slots, 'num_creneau', command.num_creneau)
      if (
        !s ||
        db.appointments.some(r => same(r.num_creneau, s.num_creneau)) ||
        !(clinicInstant(s.date_creneau, s.heure_debut) > now)
      )
        throw Error('Ce créneau est indisponible.')
      rdv.num_creneau = s.num_creneau
      ops.statuses[rdv.num_rdv] = 'booked'
    } else {
      db.appointments = db.appointments.filter(r => !same(r.num_rdv, rdv.num_rdv))
      delete ops.statuses[rdv.num_rdv]
    }
    ops.history.unshift({
      id: id(ops.history),
      num_rdv: rdv.num_rdv,
      num_animal: rdv.num_animal,
      oldSlot,
      newSlot: type === 'move' ? rdv.num_creneau : null,
      action: type,
      at: stamp
    })
    ops.messages = ops.messages.filter(
      m => !(same(m.ref, rdv.num_rdv) && m.kind === 'appointment_reminder' && m.status === 'pending')
    )
    message(type === 'move' ? 'appointment_moved' : 'appointment_cancelled', rdv.num_rdv + ':' + stamp)
    log('Rendez-vous #' + rdv.num_rdv + ' · ' + type)
  } else if (type === 'booked') {
    if (!rdv) throw Error('Rendez-vous introuvable.')
    message('appointment_booked', rdv.num_rdv + ':' + stamp)
    log('Rendez-vous #' + rdv.num_rdv + ' créé')
  } else if (type === 'complete_visit') {
    if (!rdv || statusFor(db, ops, rdv) === 'completed' || statusFor(db, ops, rdv) === 'missed')
      throw Error('Rendez-vous indisponible.')
    const s = slotFor(db, rdv),
      price = Number(command.price),
      diagnostic = String(command.diagnostic || '').trim()
    if (!s || !diagnostic || diagnostic.length > 2000 || !Number.isFinite(price) || price < 0 || price > 99999999)
      throw Error('Diagnostic ou prix invalide.')
    const chosen = Array.isArray(command.vaccines) ? command.vaccines : []
    const codes = new Set(),
      entries = []
    for (const v of chosen) {
      const vaccine = find(db.vaccines, 'code_vaccin', v.code)
      const amount = Number(v.price)
      if (
        !vaccine ||
        codes.has(v.code) ||
        !Number.isFinite(amount) ||
        amount < 0 ||
        amount > 99999999 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(v.due)
      )
        throw Error('Vaccination invalide.')
      codes.add(v.code)
      entries.push({ code_vaccin: v.code, date_rappel: v.due, prix_applique: round(amount) })
    }
    const number = Math.max(0, ...db.consultations.map(c => Number(c.num_consultation) || 0)) + 1
    const c = {
      num_consultation: number,
      num_animal: rdv.num_animal,
      cin: s.cin,
      num_rdv: rdv.num_rdv,
      date_consultation: todayAt(now),
      diagnostic,
      prix: round(price)
    }
    db.consultations.push(c)
    for (const entry of entries) db.administrations.push({ ...entry, num_consultation: number })
    ops.invoices.unshift(makeInvoice(db, c, now))
    ops.history.unshift({ id: id(ops.history), num_rdv: rdv.num_rdv, action: 'completed', at: stamp })
    message('invoice', number)
    log('Consultation et facture #' + number + ' enregistrées')
  } else if (type === 'invoice') {
    const c = find(db.consultations, 'num_consultation', command.num_consultation)
    if (!c) throw Error('Consultation introuvable.')
    if (ops.invoices.some(i => same(i.num_consultation, c.num_consultation)))
      throw Error('Cette facture est déjà enregistrée.')
    ops.invoices.unshift(makeInvoice(db, c, now))
    message('invoice', c.num_consultation)
    log('Facture #' + c.num_consultation + ' enregistrée')
  } else if (type === 'payment') {
    const inv = find(ops.invoices, 'id', command.id),
      amount = Number(command.amount)
    if (!inv || !Number.isFinite(amount) || amount <= 0 || round(inv.paid + amount) > inv.total)
      throw Error('Montant de paiement invalide.')
    inv.paid = round(inv.paid + amount)
    log('Paiement de ' + amount + ' DH · facture #' + inv.id)
  } else if (type === 'weight') {
    const a = find(db.animals, 'num_animal', command.num_animal),
      weight = Number(command.weight)
    if (!a || !Number.isFinite(weight) || weight <= 0 || weight > 99999 || !/^\d{4}-\d{2}-\d{2}$/.test(command.day))
      throw Error('Poids ou date invalide.')
    ops.weights.unshift({ id: id(ops.weights), num_animal: a.num_animal, weight, day: command.day })
    a.poids = weight
    log('Poids enregistré · animal #' + a.num_animal)
  } else if (type === 'settings') {
    const { clinicName, opens, closes, reminderTime } = command
    if (
      !String(clinicName || '').trim() ||
      !/^\d\d:\d\d$/.test(opens) ||
      !/^\d\d:\d\d$/.test(closes) ||
      !/^\d\d:\d\d$/.test(reminderTime) ||
      opens >= closes
    )
      throw Error('Horaires invalides.')
    ops.settings = { clinicName: String(clinicName).trim().slice(0, 80), opens, closes, reminderTime }
    log('Paramètres du cabinet modifiés')
  } else if (type === 'slots') {
    const { cin, day } = command
    if (!find(db.vets, 'cin', cin) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error('Vétérinaire ou date invalide.')
    const start = Number(ops.settings.opens.slice(0, 2)) * 60 + Number(ops.settings.opens.slice(3)),
      end = Number(ops.settings.closes.slice(0, 2)) * 60 + Number(ops.settings.closes.slice(3))
    let next = Math.max(0, ...db.slots.map(s => Number(s.num_creneau) || 0)) + 1,
      count = 0
    for (let d = 0; d < 7; d++) {
      const date = shiftDay(day, d),
        weekday = new Date(date + 'T12:00:00Z').getUTCDay()
      if (weekday === 0 || weekday === 6) continue
      for (let m = start; m + 30 <= end; m += 30) {
        const time = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') + ':00'
        if (
          db.slots.some(
            s => s.cin === cin && s.date_creneau === date && String(s.heure_debut).slice(0, 5) === time.slice(0, 5)
          )
        )
          continue
        db.slots.push({ num_creneau: next++, cin, date_creneau: date, heure_debut: time })
        count++
      }
    }
    if (!count) throw Error('Tous les créneaux de cette semaine existent déjà.')
    log(count + ' créneaux créés · ' + cin)
  } else if (type === 'plan_reminders') {
    for (const r of db.appointments) {
      if (statusFor(db, ops, r) !== 'booked') continue
      const s = slotFor(db, r)
      if (!s) continue
      const due = clinicInstant(shiftDay(s.date_creneau, -1), ops.settings.reminderTime)
      const visit = clinicInstant(s.date_creneau, s.heure_debut)
      if (due > now && visit > now) message('appointment_reminder', r.num_rdv, new Date(due).toISOString())
    }
    for (const a of db.administrations) {
      if (!a.date_rappel) continue
      const due = clinicInstant(shiftDay(a.date_rappel, -7), ops.settings.reminderTime)
      if (due > now) message('vaccine_reminder', a.num_consultation + ':' + a.code_vaccin, new Date(due).toISOString())
    }
    log('Planning des rappels actualisé')
  } else throw Error('Action inconnue.')
  return { db, ops }
}
