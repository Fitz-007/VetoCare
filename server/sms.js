// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// SMS envoyés par le téléphone du cabinet avec l’application libre SMSGate (mode « Local Server »).
import { toE164 } from '../src/clinic/countries.js'

export function channels(env = process.env) {
  return { sms: !!(env.SMSGATE_URL && env.SMSGATE_USER && env.SMSGATE_PASSWORD) }
}

export async function sendText({ to, body }, { env = process.env, send = fetch } = {}) {
  if (!channels(env).sms) throw Error('Le SMS n’est pas configuré dans .env.')
  const number = toE164(to)
  const text = String(body || '')
    .trim()
    .slice(0, 1500)
  if (!number || !text) throw Error('Numéro ou message invalide.')
  const response = await send(env.SMSGATE_URL.replace(/\/+$/, '') + '/message', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(env.SMSGATE_USER + ':' + env.SMSGATE_PASSWORD).toString('base64'),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ textMessage: { text }, phoneNumbers: [number] }),
    signal: AbortSignal.timeout(10_000)
  }).catch(() => {
    throw Error('Le téléphone SMS ne répond pas. Vérifiez le Wi-Fi et SMSGate.')
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw Error('SMSGate : ' + (result.message || response.status))
  return result.id
}

// Envoie au client qui a accepté les SMS ; une panne n'empêche pas l'action en cours.
export async function notify(profile, body, options) {
  if (!profile?.sms || profile.status === 'blocked' || !channels(options?.env).sms) return []
  try {
    await sendText({ to: profile.telephone, body }, options)
    return ['sms']
  } catch (e) {
    console.error(e.message)
    return []
  }
}
