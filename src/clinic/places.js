// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Adresses du cabinet : lien Google Maps (sans clé ni service payant) et tri par proximité.
export function parseCoordinates(text) {
  const s = String(text || '')
  const m =
    s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ||
    s.match(/[?&](?:q|query)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i) ||
    s.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
  if (!m) return null
  const lat = Number(m[1]),
    lng = Number(m[2])
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null
}
export const isMapsLink = url =>
  /^https:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(
    String(url || '')
  )
export const mapsUrl = p =>
  p.link ||
  'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(p.lat != null ? p.lat + ',' + p.lng : [p.name, p.address, p.city].filter(Boolean).join(', '))

export function distanceKm(a, b) {
  const rad = v => (v * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}
// Ordre : distance si la position est connue, sinon même ville puis même pays.
export function sortPlaces(places, { position, city, country } = {}) {
  const low = v =>
    String(v || '')
      .trim()
      .toLowerCase()
  const zone = p => (p.country === country ? (low(p.city) === low(city) ? 0 : 1) : 2)
  const km = p => (position && p.lat != null ? distanceKm(position, p) : null)
  return places
    .map(p => ({ ...p, km: km(p) }))
    .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || zone(a) - zone(b) || a.name.localeCompare(b.name, 'fr'))
}
