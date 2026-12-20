// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStore } from './appStore.js'
import { citiesOf } from './cities.js'
import { legalSource } from './legalPdf.js'
import { translations } from '../src/clinic/legalText.js'
import { access } from './clinicServices.js'
import { canSee, canWrite, can, jobs } from '../src/clinic/roles.js'
import { LEGAL_VERSION, REQUIRED, legalDocuments } from '../src/clinic/legalText.js'
import { sendText, channels } from './sms.js'
import { toE164, typedPhone, countries, formatNational, formatPhone } from '../src/clinic/countries.js'
import { sortPlaces, parseCoordinates, mapsUrl } from '../src/clinic/places.js'

test('numéros internationaux', () => {
  assert.equal(toE164('0612 34 56 78'), '+212612345678')
  assert.equal(toE164('06 12 34 56 78', 'FR'), '+33612345678')
  assert.equal(toE164('0033612345678'), '+33612345678')
  assert.equal(toE164('12'), null)
  assert.equal(toE164('+212625951715565656374'), null)
  assert.equal(toE164('061234567'), null)
  assert.equal(toE164('0712345678', 'CI'), '+2250712345678')
  assert.equal(typedPhone('+212 625951715565656374', 'MA'), '625951715')
  assert.equal(typedPhone('06251234567890', 'MA'), '0625123456')
  assert.ok(countries.every(c => c.max < 14 && c.min >= 5))
  assert.deepEqual(
    countries.filter(c => c.min === 6 && c.max === 12).map(c => c.code),
    []
  )
})

test('présentation des numéros par pays', () => {
  assert.equal(formatNational('612345678', 'MA'), '6 12-34-56-78')
  assert.equal(formatNational('0612345678', 'MA'), '06 12-34-56-78')
  assert.equal(formatNational('2025550123', 'US'), '(202) 555-0123')
  assert.equal(formatNational('202', 'US'), '(202')
  assert.equal(formatPhone('+33612345678'), '+33 6 12 34 56 78')
  for (const c of countries) {
    const digits = '612345678901234'.slice(0, c.max)
    assert.equal(formatNational(digits, c.code).replace(/\D/g, ''), digits)
    assert.equal(typedPhone(formatNational(digits, c.code), c.code), digits)
  }
})

test('villes du pays choisi', () => {
  const morocco = citiesOf('MA')
  assert.ok(morocco.includes('Safi') && morocco.includes('Smara'))
  assert.equal(new Set(morocco).size, morocco.length)
  assert.deepEqual(citiesOf('??'), [])
})

test('rôles : droits et équipe', () => {
  const env = { CLINIC_STAFF_EMAILS: 'boss@a.co,desk@a.co', CLINIC_ADMIN_EMAILS: 'boss@a.co' }
  assert.equal(access('boss@a.co', {}, env).job, 'admin')
  assert.equal(access('desk@a.co', {}, env).job, 'reception')
  assert.equal(access('vet@a.co', { 'vet@a.co': 'veterinarian' }, env).role, 'staff')
  assert.equal(access('someone@a.co', {}, env).role, 'owner')
  assert.ok(canWrite('veterinarian', 'consultations') && !canWrite('reception', 'consultations'))
  assert.ok(can('reception', 'registrations') && !can('kennel', 'contact'))
  assert.ok(canSee('admin', 'team') && !canSee('veterinarian', 'team'))
  for (const job of Object.keys(jobs)) assert.ok(canSee(job, 'legal') && canSee(job, 'contact'))
  const ids = legalDocuments().map(d => d.id)
  assert.ok(REQUIRED.every(id => ids.includes(id)))
})

test('source LaTeX des documents juridiques', () => {
  const source = legalSource('all', { name: 'A & B_{x}' })
  assert.ok(source.includes('A \\& B\\_\\{x\\}'))
  assert.equal(source.match(/\\masthead\n\\phantomsection/g).length, 5)
  assert.ok(!source.includes('___'))
  assert.throws(() => legalSource('inconnu'))
})

test('traductions des documents juridiques complètes et alignées sur le français', () => {
  const shape = docs =>
    docs.map(d => [d.id, d.sections.map(([, parts]) => parts.map(p => (Array.isArray(p) ? p.length : 0)))])
  const info = { name: 'N', email: 'E', phone: 'P', director: 'D', host: 'H' }
  const french = shape(legalDocuments(info))
  for (const lang of Object.keys(translations)) assert.deepEqual(shape(legalDocuments(info, lang)), french, lang)
})

test('inscription, validation et adresses', () => {
  const folder = mkdtempSync(join(tmpdir(), 'vc-'))
  try {
    const store = createStore(join(folder, 'app.json'))
    assert.throws(() => store.saveProfile('a@b.co', { prenom: 'A' }))
    const full = { prenom: 'Sara', nom: 'Amrani', country: 'MA', city: 'Safi', phone: '0612345678' }
    assert.throws(() => store.saveProfile('a@b.co', full), /acceptez/)
    const p = store.saveProfile('a@b.co', {
      accept: LEGAL_VERSION,
      prenom: 'Sara',
      nom: 'Amrani',
      country: 'MA',
      city: 'Safi',
      phone: '0612345678',
      whatsapp: true,
      status: 'approved'
    })
    assert.equal(p.status, 'pending')
    assert.equal(p.telephone, '+212612345678')
    store.setStatus('a@b.co', 'approved')
    assert.equal(store.profile('a@b.co').status, 'approved')
    assert.throws(() => store.addPlace({ name: 'X', city: 'Safi', country: 'MA', link: 'https://example.com' }))
    const place = store.addPlace({ name: 'Centre', city: 'Safi', country: 'MA', position: '32.2994, -9.2372' })
    assert.equal(place.lat, 32.2994)
    assert.equal(store.markSent('r1'), true)
    assert.equal(store.markSent('r1'), false)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})

test('adresses les plus proches et lien Google Maps', () => {
  const places = [
    { name: 'Rabat', city: 'Rabat', country: 'MA', lat: 34.02, lng: -6.83 },
    { name: 'Safi', city: 'Safi', country: 'MA', lat: 32.29, lng: -9.23 }
  ]
  assert.equal(sortPlaces(places, { city: 'Safi', country: 'MA' })[0].name, 'Safi')
  assert.equal(sortPlaces(places, { position: { lat: 34, lng: -6.8 } })[0].name, 'Rabat')
  assert.deepEqual(parseCoordinates('https://www.google.com/maps/place/X/@32.29,-9.23,15z'), { lat: 32.29, lng: -9.23 })
  assert.match(mapsUrl(places[1]), /query=32\.29%2C-9\.23/)
})

test('SMS envoyé par le téléphone du cabinet (SMSGate)', async () => {
  const env = { SMSGATE_URL: 'http://192.168.1.20:8080/', SMSGATE_USER: 'u', SMSGATE_PASSWORD: 'p' }
  assert.equal(channels({}).sms, false)
  let url, body
  await sendText(
    { to: '0612345678', body: 'Bonjour' },
    {
      env,
      send: async (u, o) => {
        url = u
        body = JSON.parse(o.body)
        return { ok: true, json: async () => ({ id: 'm1' }) }
      }
    }
  )
  assert.equal(url, 'http://192.168.1.20:8080/message')
  assert.deepEqual(body, { textMessage: { text: 'Bonjour' }, phoneNumbers: ['+212612345678'] })
  await assert.rejects(sendText({ to: '0612345678', body: 'x' }, { env: {} }))
})

test('un client ne voit que son dossier', async () => {
  const { seed, ownerView } = await import('../src/clinic/model.js')
  const data = typeof seed === 'function' ? seed() : seed
  const mine = ownerView(data, 1)
  assert.deepEqual(
    mine.owners.map(o => o.num_client),
    [data.owners[0].num_client]
  )
  assert.ok(mine.animals.every(a => String(a.num_client) === '1'))
  assert.equal(ownerView(data, null).owners.length, 0)
})

test('bloquer, débloquer, corriger et supprimer une inscription', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vc-reg-'))
  const store = createStore(join(dir, 'app.json'))
  const input = { prenom: 'A', nom: 'B', city: 'Safi', country: 'MA', phone: '0612345678', accept: LEGAL_VERSION }
  store.saveProfile('a@b.ma', input)
  store.setStatus('a@b.ma', 'approved')
  store.setStatus('a@b.ma', 'blocked')
  assert.equal(store.saveProfile('a@b.ma', input).status, 'blocked')
  assert.equal(store.profile('a@b.ma').before, 'approved')
  assert.equal(
    store.updateProfile('a@b.ma', { prenom: 'C', nom: 'D', city: 'Rabat', telephone: '+212699999999' }).status,
    'blocked'
  )
  assert.throws(() => store.updateProfile('a@b.ma', { prenom: 'C', nom: 'D', city: 'Rabat', telephone: '1' }))
  store.removeProfile('a@b.ma')
  assert.equal(store.profile('a@b.ma'), null)
  assert.equal(store.accepted('a@b.ma'), false)
  rmSync(dir, { recursive: true, force: true })
})

test('tarifs : modifier, ajouter, supprimer, refuser un prix invalide', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vc-svc-'))
  const store = createStore(join(dir, 'app.json'))
  const first = store.services()[0],
    count = store.services().length
  assert.equal(store.saveService({ ...first, price: 175 })[0].price, 175)
  const added = store.saveService({ name: 'Bain', category: first.category, price: 90 })
  assert.equal(added.length, count + 1)
  assert.throws(() => store.saveService({ ...first, price: -1 }))
  assert.throws(() => store.saveService({ ...first, price: '' }))
  assert.equal(store.removeService(first.id).length, count)
  rmSync(dir, { recursive: true, force: true })
})
