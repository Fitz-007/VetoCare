// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import test from 'node:test'
import assert from 'node:assert/strict'
import { attackIn, probing, banList } from './guard.js'

test('attaques reconnues, textes ordinaires acceptés', () => {
  for (const bad of [
    "' OR '1'='1",
    '1 UNION SELECT null, null',
    "x'; DROP TABLE animal",
    '<script>alert(1)</script>',
    '../../etc/passwd',
    { row: { nom: "a' or 1=1 --" } }
  ])
    assert.equal(attackIn(bad), true, JSON.stringify(bad))
  for (const good of [
    "L'animal d'Omar ne mange plus ; il dort.",
    'Please select a date from the list',
    'Vaccin 1 = rage, et contrôle',
    "Rue de l'Union, n°5",
    { a: 3, b: null }
  ])
    assert.equal(attackIn(good), false, JSON.stringify(good))
})

test('fouille des fichiers et outils d’attaque', () => {
  for (const url of [
    '/.env',
    '/server-data/app.json',
    '/clinic-server.js',
    '/server/security.js?raw',
    '/clinic-api/data?id=1%27%20OR%201=1'
  ])
    assert.equal(probing(url), true, url)
  assert.equal(probing('/clinic-api/mode', 'sqlmap/1.8'), true)
  for (const url of [
    '/',
    '/src/main.jsx',
    '/src/clinic/ClinicApp.jsx?t=1',
    '/clinic-api/cities?country=MA',
    '/@vite/client',
    '/clinic-mark.svg'
  ])
    assert.equal(probing(url), false, url)
})

test('le blocage expire', () => {
  let time = 0
  const bans = banList(1, () => time)
  bans.add('a')
  assert.equal(bans.has('a'), true)
  time = 3600_001
  assert.equal(bans.has('a'), false)
})
