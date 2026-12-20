// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Traduction de l’interface. Le code reste écrit en français : le texte affiché est remplacé
// à l’écran d’après les dictionnaires (ordre des colonnes : fr|en|zh|hi|es|ar|ru|de|ja|ko).
import menu from './menu.js'
import pages from './pages.js'
import forms from './forms.js'
import messages, { extra } from './messages.js'

export const languages = [
  ['fr', 'Français', 'fr-FR'],
  ['en', 'English', 'en-GB'],
  ['zh', '中文（普通话）', 'zh-CN'],
  ['hi', 'हिन्दी', 'hi-IN'],
  ['es', 'Español', 'es-ES'],
  ['ar', 'العربية', 'ar-MA'],
  ['ru', 'Русский', 'ru-RU'],
  ['de', 'Deutsch', 'de-DE'],
  ['ja', '日本語', 'ja-JP'],
  ['ko', '한국어', 'ko-KR']
]
const stored = () => {
  try {
    return localStorage.getItem('vetocare-lang')
  } catch {
    return null
  }
}
const found = languages.find(l => l[0] === stored()) || languages[0]
export const lang = found[0]
export const locale = found[2]
export function setLanguage(code) {
  try {
    localStorage.setItem('vetocare-lang', code)
  } catch {}
  location.reload()
}

const column = ['fr', 'en', 'zh', 'hi', 'es', 'ar', 'ru', 'de', 'ja', 'ko'].indexOf(lang)
const squash = s => s.replace(/\s+/g, ' ').trim()
const exact = new Map(),
  patterns = []
for (const row of [...menu, ...pages, ...forms, ...messages, ...extra]) {
  const cells = row.split('|'),
    source = squash(cells[0]),
    target = cells[column]
  if (column < 1 || !target) continue
  if (source.includes('{}'))
    patterns.push([
      new RegExp(
        '^' +
          source
            .split('{}')
            .map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .join('(.*?)') +
          '$'
      ),
      target
    ])
  else exact.set(source, target)
}

export function t(text) {
  if (column < 1 || typeof text !== 'string') return text
  const key = squash(text)
  if (!key) return text
  let out = exact.get(key)
  if (out === undefined)
    for (const [regex, target] of patterns) {
      const match = regex.exec(key)
      if (match) {
        let i = 1
        out = target.replace(/\{\}/g, () => t(match[i++] || ''))
        break
      }
    }
  // Libellés composés : « Chien · Amrani », « Vaccin : Rage ».
  if (out === undefined && key.includes(' · ')) out = key.split(' · ').map(t).join(' · ')
  if (out === undefined) return text
  return text.match(/^\s*/)[0] + out + text.match(/\s*$/)[0]
}

const attributes = ['placeholder', 'aria-label', 'title', 'alt']
const written = new WeakMap()
const skipped = el => !el || el.closest('[translate="no"],script,style,textarea,svg')
function translateText(node) {
  if (written.get(node) === node.nodeValue || skipped(node.parentElement)) return
  const out = t(node.nodeValue)
  if (out !== node.nodeValue) {
    written.set(node, out)
    node.nodeValue = out
  }
}
function translateAttributes(el) {
  if (el.closest('[translate="no"]')) return
  for (const name of attributes) {
    const value = el.getAttribute(name)
    if (!value) continue
    const out = t(value)
    if (out !== value) el.setAttribute(name, out)
  }
}
function walk(root) {
  if (root.nodeType === 3) return translateText(root)
  if (root.nodeType !== 1) return
  translateAttributes(root)
  for (const child of root.childNodes) walk(child)
}

export function startTranslation() {
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  if (column < 1) return
  walk(document.body)
  new MutationObserver(changes => {
    for (const c of changes) {
      if (c.type === 'characterData') translateText(c.target)
      else if (c.type === 'attributes') translateAttributes(c.target)
      else c.addedNodes.forEach(walk)
    }
  }).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: attributes
  })
}
