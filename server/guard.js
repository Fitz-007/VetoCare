// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Détection d'attaques évidentes (injection, script, fouille des fichiers) et blocage.
const attacks = [
  /\bunion\b[\s\S]{0,20}\bselect\b[\s\S]{0,200}(\bfrom\b|\bnull\b|\d\s*,)/i,
  /['"]\s*(or|and)\s+['"]?(\d+)['"]?\s*=\s*['"]?\2/i,
  /;\s*(drop|truncate|alter)\s+(table|database|schema)\b/i,
  /\b(pg_sleep|sleep|benchmark|waitfor\s+delay)\s*\(\s*\d/i,
  /\binformation_schema\b|\bpg_catalog\b/i,
  /<script[\s>]|javascript:\s*\w+\(|\bonerror\s*=\s*['"]?\w+\(/i,
  /(\.\.[\/\\]){2,}/
]
// Fichiers et adresses que l'application n'appelle jamais.
const traps =
  /^\/(\.env|\.git|wp-admin|wp-login|phpmyadmin|server-data|server\/|database\/|clinic-server\.js|clinic-api\/(admin|debug|config|env|sql))|^\/@fs\/.*(server-data|\.env|clinic-server)/i
const tools = /sqlmap|nikto|nmap|nuclei|acunetix|wpscan|dirbuster|gobuster|havij|masscan/i

export const attackIn = value =>
  typeof value === 'string'
    ? attacks.some(a => a.test(value))
    : !!value && typeof value === 'object' && Object.values(value).some(attackIn)

export function probing(url, agent = '') {
  let path = String(url || '')
  try {
    path = decodeURIComponent(path.replace(/\+/g, ' '))
  } catch {
    return true
  }
  // Le code de l'application (src, node_modules, Vite) n'est pas inspecté.
  const [route, query = ''] = path.split(/\?(.*)/s)
  return traps.test(route) || tools.test(agent) || attackIn(query)
}

// Blocages gardés en mémoire : 24 h, levés au redémarrage du serveur.
export function banList(hours = 24, now = Date.now) {
  const until = new Map()
  return {
    add: key => until.set(key, now() + hours * 3600_000),
    has: key => {
      const end = until.get(key)
      if (end && end < now()) until.delete(key)
      return until.has(key)
    }
  }
}
