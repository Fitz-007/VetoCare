// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Connexion Google (vérification du jeton ID) et envoi d'e-mails avec Resend.
import crypto from 'node:crypto'
import { htmlEmail, plainEmail, emailImages } from './emailTemplate.js'
import { invoicePdf } from './invoice.js'

// Lu à l’usage : le fichier .env n’est chargé qu’après l’import de ce module.
const fallback = crypto.randomBytes(32).toString('hex')
const secret = () => process.env.SESSION_SECRET || fallback
const maxAge = 8 * 60 * 60 // secondes
let certs = { keys: [], until: 0 }

const decode = part => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'))
const sign = value => crypto.createHmac('sha256', secret()).update(value).digest('base64url')

async function googleKeys() {
  if (Date.now() < certs.until) return certs.keys
  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs')
  if (!response.ok) throw Error('Clés Google indisponibles.')
  certs = { keys: (await response.json()).keys, until: Date.now() + 3600_000 }
  return certs.keys
}

export async function verifyGoogleToken(token, clientId, keys) {
  const [head, body, signature] = String(token || '').split('.')
  if (!signature) throw Error('Jeton invalide.')
  const header = decode(head)
  const jwk = (keys || (await googleKeys())).find(k => k.kid === header.kid)
  if (header.alg !== 'RS256' || !jwk) throw Error('Jeton invalide.')
  const key = crypto.createPublicKey({ key: jwk, format: 'jwk' })
  if (!crypto.verify('RSA-SHA256', Buffer.from(head + '.' + body), key, Buffer.from(signature, 'base64url')))
    throw Error('Signature invalide.')
  const claims = decode(body)
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss)) throw Error('Émetteur invalide.')
  if (claims.aud !== clientId) throw Error('Jeton destiné à une autre application.')
  if (!(claims.exp * 1000 > Date.now())) throw Error('Jeton expiré.')
  if (claims.email_verified !== true && claims.email_verified !== 'true') throw Error('Adresse Google non vérifiée.')
  return { email: claims.email.toLowerCase(), name: claims.name || claims.email }
}

export const isStaff = (email, list = process.env.CLINIC_STAFF_EMAILS) =>
  String(list || '')
    .toLowerCase()
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .includes(email)

// Rôle et métier d’une adresse : administrateurs du .env, puis équipe ajoutée dans l’application.
export function access(email, team = {}, env = process.env) {
  const job = isAdmin(email, env)
    ? 'admin'
    : team[email] || (isStaff(email, env.CLINIC_STAFF_EMAILS) ? 'reception' : null)
  return { role: job ? 'staff' : 'owner', job, admin: job === 'admin' }
}

// Sans CLINIC_ADMIN_EMAILS, le personnel est aussi administrateur.
export const isAdmin = (email, env = process.env) => isStaff(email, env.CLINIC_ADMIN_EMAILS || env.CLINIC_STAFF_EMAILS)

export function sessionCookie(user, secure = false) {
  const value = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + maxAge * 1000 })).toString('base64url')
  return `vc_session=${value}.${sign(value)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure ? '; Secure' : ''}`
}
export const clearCookie = 'vc_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'

export function readSession(req) {
  const found = /(?:^|;\s*)vc_session=([^;.]+)\.([^;]+)/.exec(req.headers.cookie || '')
  if (!found) return null
  const [, value, signature] = found
  const expected = sign(value)
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected)))
    return null
  const user = decode(value)
  return user.exp > Date.now() ? user : null
}

export const emailEnabled = () => !!process.env.RESEND_API_KEY

export async function sendEmail(mail) {
  const { to, subject, text, scheduledAt } = mail
  if (!emailEnabled()) throw Error('RESEND_API_KEY n’est pas configurée.')
  if (!/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(to || '') || !subject || !text)
    throw Error('E-mail incomplet ou adresse invalide.')
  if (scheduledAt) {
    const when = new Date(scheduledAt).getTime()
    if (!(when > Date.now())) throw Error('La date du rappel est déjà passée.')
    if (when > Date.now() + 30 * 86400_000)
      throw Error('Resend programme au maximum 30 jours à l’avance. Programmez ce rappel plus tard.')
  }
  const files = mail.invoice
    ? [{ filename: 'Facture.pdf', content: (await invoicePdf(mail.invoice)).toString('base64') }]
    : []
  const post = images =>
    fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || 'VétoCare <onboarding@resend.dev>',
        to: [to],
        subject,
        text: plainEmail(mail),
        html: htmlEmail(mail, { images }),
        attachments: [...files, ...(images ? emailImages(mail) : [])],
        ...(scheduledAt && { scheduled_at: scheduledAt })
      })
    })
  let response = await post(true)
  // Si Resend refuse les images d’un envoi programmé, le rappel part sans elles.
  if (!response.ok && scheduledAt && [400, 422].includes(response.status)) response = await post(false)
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw Error('Resend : ' + (result.message || response.status))
  return result.id
}
