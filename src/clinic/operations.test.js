// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import test from 'node:test'
import assert from 'node:assert/strict'
import { seed } from './model.js'
import {
  applyCommand,
  canChange,
  clinicInstant,
  emptyOperations,
  statusFor,
  totalOf,
  invoiceLines,
  weekStart
} from './operations.js'

const now = Date.parse('2027-01-01T08:00:00Z')
function fixture() {
  const db = seed()
  db.slots[0].date_creneau = '2027-01-05'
  db.slots[1].date_creneau = '2027-01-06'
  return db
}
test('les changements respectent les 24 heures et les consultations terminées', () => {
  const db = fixture(),
    ops = emptyOperations()
  assert.equal(canChange(db, ops, db.appointments[0], now), '')
  assert.match(canChange(db, ops, db.appointments[0], Date.parse('2027-01-05T08:00:00Z')), /24 heures/)
  assert.match(canChange(db, ops, db.appointments[3], now, true), /modifié/)
})
test('déplacement et annulation libèrent le créneau sans modifier les données initiales', () => {
  const db = fixture(),
    ops = emptyOperations()
  db.slots.push({ num_creneau: 90, cin: 'TEST001', date_creneau: '2027-01-08', heure_debut: '10:00:00' })
  const moved = applyCommand(db, ops, { type: 'move', num_rdv: 1, num_creneau: 90 }, now)
  assert.equal(db.appointments[0].num_creneau, 1)
  assert.equal(moved.db.appointments[0].num_creneau, 90)
  assert.equal(moved.ops.history[0].oldSlot, 1)
  const cancelled = applyCommand(moved.db, moved.ops, { type: 'cancel', num_rdv: 1 }, now)
  assert.equal(
    cancelled.db.appointments.some(r => r.num_rdv === 1),
    false
  )
  assert.equal(cancelled.ops.history.length, 2)
})
test('clôture, vaccin et paiement conservent une facture figée', () => {
  const db = fixture(),
    ops = emptyOperations()
  const result = applyCommand(
    db,
    ops,
    {
      type: 'complete_visit',
      num_rdv: 1,
      diagnostic: 'Contrôle',
      price: 150,
      vaccines: [{ code: 'VAC01', price: 90, due: '2028-01-05' }]
    },
    now
  )
  assert.equal(statusFor(result.db, result.ops, result.db.appointments[0]), 'completed')
  assert.equal(result.ops.invoices[0].total, 240)
  const c = result.db.consultations.at(-1)
  assert.equal(totalOf(invoiceLines(result.db, c)), 240)
  c.prix = 200
  assert.equal(result.ops.invoices[0].total, 240)
  const paid = applyCommand(result.db, result.ops, { type: 'payment', id: result.ops.invoices[0].id, amount: 100 }, now)
  assert.equal(paid.ops.invoices[0].paid, 100)
  assert.throws(() =>
    applyCommand(paid.db, paid.ops, { type: 'payment', id: paid.ops.invoices[0].id, amount: 200 }, now)
  )
})
test('créneaux hebdomadaires et rappels ne sont pas dupliqués', () => {
  const db = fixture(),
    ops = emptyOperations()
  assert.equal(weekStart('2027-01-08'), '2027-01-04')
  assert.ok(Number.isFinite(clinicInstant('2027-01-05', '09:00')))
  const generated = applyCommand(db, ops, { type: 'slots', cin: 'TEST001', day: '2027-01-11' }, now)
  assert.equal(generated.db.slots.length, db.slots.length + 80)
  assert.throws(() =>
    applyCommand(generated.db, generated.ops, { type: 'slots', cin: 'TEST001', day: '2027-01-11' }, now)
  )
  const planned = applyCommand(generated.db, generated.ops, { type: 'plan_reminders' }, now)
  const again = applyCommand(planned.db, planned.ops, { type: 'plan_reminders' }, now)
  assert.equal(again.ops.messages.length, planned.ops.messages.length)
})
test('les transitions invalides et les vaccins en double sont refusés', () => {
  const db = fixture(),
    ops = emptyOperations()
  assert.throws(() => applyCommand(db, ops, { type: 'status', num_rdv: 1, status: 'completed' }, now))
  const arrived = applyCommand(db, ops, { type: 'status', num_rdv: 1, status: 'arrived' }, now)
  assert.equal(statusFor(arrived.db, arrived.ops, arrived.db.appointments[0]), 'arrived')
  assert.throws(() =>
    applyCommand(
      db,
      ops,
      {
        type: 'complete_visit',
        num_rdv: 1,
        diagnostic: 'Test',
        price: 100,
        vaccines: [
          { code: 'VAC01', price: 90, due: '2028-01-01' },
          { code: 'VAC01', price: 90, due: '2028-01-01' }
        ]
      },
      now
    )
  )
})
