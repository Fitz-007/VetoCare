// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Villes par pays : paquet cities.json (données GeoNames, licence CC BY 4.0), lu côté serveur seulement.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

let byCountry
export function citiesOf(code) {
  if (!byCountry) {
    const all = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('cities.json/cities.json'), 'utf8'))
    byCountry = new Map()
    for (const city of all) {
      // GeoNames classe à part les villes des provinces du Sud.
      const key = city.country === 'EH' ? 'MA' : city.country
      if (!byCountry.has(key)) byCountry.set(key, new Set())
      byCountry.get(key).add(city.name)
    }
    for (const [key, names] of byCountry)
      byCountry.set(
        key,
        [...names].sort((a, b) => a.localeCompare(b, 'fr'))
      )
  }
  return byCountry.get(code) || []
}
