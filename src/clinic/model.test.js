// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import test from 'node:test'
import assert from 'node:assert/strict'
import { seed, tables, keyOf, nextId, invoice, validate, dateISO, offsetDate } from './model.js'

test('la démonstration contient les neuf tables et des références cohérentes', () => {
  const d = seed()
  assert.equal(Object.keys(tables).length, 9)
  for (const [kind, t] of Object.entries(tables)) {
    assert.ok(Array.isArray(d[kind]))
    assert.equal(new Set(d[kind].map(r => keyOf(kind, r))).size, d[kind].length)
    for (const r of d[kind]) for (const key of t.keys) assert.notEqual(r[key], undefined)
  }
  for (const a of d.animals) {
    assert.ok(d.owners.some(o => o.num_client === a.num_client))
    assert.ok(d.species.some(s => s.code_espece === a.code_espece))
  }
  for (const a of d.appointments) {
    assert.ok(d.animals.some(p => p.num_animal === a.num_animal))
    assert.ok(d.slots.some(s => s.num_creneau === a.num_creneau))
  }
})
test('facture et rappel vaccinal', () => {
  const d = seed()
  assert.equal(invoice(d, d.consultations[0]), 240)
  assert.equal(invoice(d, d.consultations[1]), 180)
  assert.equal(d.slots[0].date_creneau, dateISO())
  assert.equal(offsetDate(0), dateISO())
})
test('créneau et rendez-vous déjà réservés', () => {
  const d = seed()
  assert.ok(validate(d, 'appointments', { num_rdv: 99, num_animal: 1, num_creneau: 1 }))
  assert.equal(validate(d, 'appointments', { num_rdv: 99, num_animal: 1, num_creneau: 99 }), '')
  assert.ok(validate(d, 'slots', { ...d.slots[0], num_creneau: 99 }))
  assert.equal(nextId(d.animals, 'num_animal'), 5)
})
test('consultation liée au bon patient et au bon vétérinaire', () => {
  const d = seed()
  assert.ok(validate(d, 'consultations', { num_consultation: 99, num_rdv: 1, num_animal: 2, cin: 'TEST001' }))
  assert.equal(validate(d, 'consultations', { num_consultation: 99, num_rdv: 1, num_animal: 1, cin: 'TEST001' }), '')
})

test('retirer un client emporte son dossier ; un vétérinaire actif est conservé', async () => {
  const { seed, removal } = await import('./model.js')
  const data = seed()
  const gone = removal(data, 'owners', 1).data
  assert.ok(!gone.owners.some(o => o.num_client === 1) && !gone.animals.some(a => a.num_client === 1))
  assert.ok(gone.appointments.every(r => gone.animals.some(a => a.num_animal === r.num_animal)))
  assert.ok(gone.administrations.every(v => gone.consultations.some(c => c.num_consultation === v.num_consultation)))
  assert.ok(removal(data, 'vets', data.consultations[0].cin).error)
})
