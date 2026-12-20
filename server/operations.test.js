// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import test from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../src/clinic/model.js'
import { applyCommand, emptyOperations } from '../src/clinic/operations.js'
import { allowedCommand, changes, ownerOperations, prune } from './operations.js'

test('suivi en base : seules les lignes modifiées sont écrites', () => {
  const db = seed()
  const done = applyCommand(db, emptyOperations(), { type: 'weight', num_animal: 1, weight: 5, day: '2026-12-20' })
  const list = changes(db, done.db)
  assert.equal(list.length, 1)
  assert.match(list[0].sql, /^UPDATE ANIMAL SET poids=\? WHERE num_animal=\?$/)
  const cancelled = applyCommand(
    db,
    emptyOperations(),
    { type: 'cancel', num_rdv: 6, staff: true },
    Date.parse('2000-01-01')
  )
  assert.match(changes(db, cancelled.db)[0].sql, /^DELETE FROM RENDEZ_VOUS/)
})

test('droits, vue client et nettoyage', () => {
  assert.equal(allowedCommand({ role: 'owner' }, 'payment'), false)
  assert.equal(allowedCommand({ role: 'owner' }, 'cancel'), true)
  assert.equal(allowedCommand({ role: 'staff', job: 'kennel' }, 'complete_visit'), false)
  assert.equal(allowedCommand({ role: 'staff', job: 'admin', admin: true }, 'settings'), true)
  const ops = {
    ...emptyOperations(),
    invoices: [
      { num_client: 1, num_consultation: 1 },
      { num_client: 2, num_consultation: 99 }
    ],
    journal: [{}]
  }
  const db = seed()
  assert.equal(ownerOperations(ops, { appointments: [], animals: [] }, 1).invoices.length, 1)
  assert.equal(prune(ops, db).invoices.length, 1)
})
