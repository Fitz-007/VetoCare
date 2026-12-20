// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { tokenBucket, proofOfWork, zeroBits } from './security.js'
import { sessionCookie, readSession } from './clinicServices.js'

test('seau à jetons : rafale puis recharge', () => {
  let time = 0
  const take = tokenBucket(2, 60, () => time)
  assert.deepEqual([take('a'), take('a'), take('a'), take('b')], [true, true, false, true])
  time = 1000
  assert.equal(take('a'), true)
})

test('preuve de travail : valable une seule fois', () => {
  const pow = proofOfWork(8),
    { challenge } = pow.challenge()
  let nonce = 0
  while (
    zeroBits(
      crypto
        .createHash('sha256')
        .update(challenge + ':' + nonce)
        .digest()
    ) < 8
  )
    nonce++
  assert.equal(pow.verify(challenge + 'x', nonce), false)
  assert.equal(pow.verify(challenge, nonce), true)
  assert.equal(pow.verify(challenge, nonce), false)
})

test('cookie de session : HttpOnly, Secure en HTTPS, falsification refusée', () => {
  const cookie = sessionCookie({ email: 'a@b.ma' }, true)
  assert.match(cookie, /HttpOnly; SameSite=Strict; .*Secure/)
  const value = cookie.split(';')[0]
  assert.equal(readSession({ headers: { cookie: value } }).email, 'a@b.ma')
  assert.equal(readSession({ headers: { cookie: value.slice(0, -2) + 'xx' } }), null)
})
