// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Le serveur ne démarre pas si la mention de propriété a été retirée ou remplacée.
import crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import { AUTHOR } from '../src/clinic/author.js'

const seal = 'ef40908e985b6c274ff7e634170901109e67b8432e7cfa2255e6562f117c80f3'
const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')

export function checkAuthorship(
  author = AUTHOR,
  licence = () => read('LICENSE'),
  manifest = () => read('package.json')
) {
  const intact = () =>
    crypto.createHash('sha256').update(author).digest('hex') === seal &&
    licence().includes('Copyright (c) 2026 ' + author + '.') &&
    JSON.parse(manifest()).author === author
  let ok = false
  try {
    ok = intact()
  } catch {}
  if (!ok) throw Error('VétoCare : la mention de propriété (LICENSE, package.json, author.js) a été modifiée.')
}
