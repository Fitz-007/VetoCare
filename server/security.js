// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Protections du serveur : limitation de débit, preuve de travail et en-têtes HTTP.
import crypto from 'node:crypto'

// Seau à jetons : une rafale de `burst` requêtes passe, puis `perMinute` requêtes par minute.
export function tokenBucket(burst, perMinute, now = Date.now) {
  const buckets = new Map()
  return key => {
    const time = now(),
      b = buckets.get(key) || { tokens: burst, at: time }
    b.tokens = Math.min(burst, b.tokens + ((time - b.at) * perMinute) / 60_000)
    b.at = time
    if (buckets.size > 5000) buckets.clear()
    buckets.set(key, b)
    if (b.tokens < 1) return false
    b.tokens -= 1
    return true
  }
}

const key = crypto.randomBytes(32)
const hmac = value => crypto.createHmac('sha256', key).update(value).digest('base64url')
export const zeroBits = buffer => {
  let n = 0
  for (const byte of buffer) {
    if (byte) return n + Math.clz32(byte) - 24
    n += 8
  }
  return n
}

// Preuve de travail SHA-256 : le défi est signé, expire en 10 minutes et ne sert qu'une fois.
export function proofOfWork(bits = 14, now = Date.now) {
  const used = new Map()
  return {
    challenge() {
      const value = crypto.randomBytes(16).toString('base64url') + '.' + (now() + 600_000)
      return { challenge: value + '.' + hmac(value), bits }
    },
    verify(challenge, nonce) {
      const [salt, until, signature] = String(challenge || '').split('.')
      if (!signature || hmac(salt + '.' + until) !== signature || Number(until) < now() || used.has(challenge))
        return false
      if (
        zeroBits(
          crypto
            .createHash('sha256')
            .update(challenge + ':' + nonce)
            .digest()
        ) < bits
      )
        return false
      for (const [c, end] of used) if (end < now()) used.delete(c)
      used.set(challenge, Number(until))
      return true
    }
  }
}

export function securityHeaders(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), payment=()')
  // En HTTPS, le navigateur refuse ensuite de revenir en HTTP.
  if (req.socket?.encrypted) res.setHeader('Strict-Transport-Security', 'max-age=31536000')
}
