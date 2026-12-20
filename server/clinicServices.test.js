// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { verifyGoogleToken, sessionCookie, readSession, isStaff } from './clinicServices.js'

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
const keys = [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1' }]
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
const token = claims => {
  const data =
    b64({ alg: 'RS256', kid: 'k1' }) +
    '.' +
    b64({
      iss: 'https://accounts.google.com',
      aud: 'client',
      exp: Date.now() / 1000 + 60,
      email: 'A@example.com',
      email_verified: true,
      ...claims
    })
  return data + '.' + crypto.sign('RSA-SHA256', Buffer.from(data), privateKey).toString('base64url')
}

test('jeton Google valide accepté, les autres refusés', async () => {
  assert.equal((await verifyGoogleToken(token(), 'client', keys)).email, 'a@example.com')
  await assert.rejects(verifyGoogleToken(token({ aud: 'autre' }), 'client', keys))
  await assert.rejects(verifyGoogleToken(token({ exp: 1 }), 'client', keys))
  await assert.rejects(verifyGoogleToken(token({ email_verified: false }), 'client', keys))
  await assert.rejects(verifyGoogleToken(token().slice(0, -6) + 'AAAAAA', 'client', keys))
})

test('session signée et liste du personnel', () => {
  const cookie = sessionCookie({ email: 'a@example.com', role: 'owner' }).split(';')[0]
  assert.equal(readSession({ headers: { cookie } }).role, 'owner')
  assert.equal(readSession({ headers: { cookie: cookie + 'x' } }), null)
  assert.equal(isStaff('a@example.com', 'B@x.com, A@example.com'), true)
  assert.equal(isStaff('c@example.com', ''), false)
})

test('l’e-mail HTML échappe le contenu', async () => {
  const { htmlEmail, plainEmail } = await import('./emailTemplate.js')
  const html = htmlEmail({ subject: 'Facture', text: '<script>', details: [['Total', '240,00 DH']] })
  assert.ok(html.includes('&lt;script&gt;') && !html.includes('<script>') && html.includes('240,00 DH'))
  assert.ok(plainEmail({ text: 'Bonjour', details: [['Total', '240,00 DH']] }).includes('Total : 240,00 DH'))
})
