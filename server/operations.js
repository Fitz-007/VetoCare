// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
// Suivi du cabinet avec une base : mêmes règles qu'en démonstration, puis seules les lignes changées sont écrites.
import { tables, keyOf } from '../src/clinic/model.js'
import { canSee, canWrite, can } from '../src/clinic/roles.js'

export function allowedCommand(user, type, db) {
  if (!user) return true
  if (user.role === 'owner') return type === 'cancel' || type === 'move'
  const job = user.job
  const rules = {
    status: () => canWrite(job, 'appointments'),
    cancel: () => canWrite(job, 'appointments'),
    move: () => canWrite(job, 'appointments'),
    complete_visit: () => canWrite(job, 'consultations'),
    invoice: () => canSee(job, 'opsInvoices'),
    payment: () => canSee(job, 'opsInvoices'),
    slots: () => canWrite(job, 'slots'),
    weight: () => canWrite(job, 'animals'),
    plan_reminders: () => can(job, 'contact') || canWrite(job, 'appointments'),
    settings: () => !!user.admin
  }
  return !!rules[type]?.()
}

export function changes(before, after) {
  const inserts = [],
    updates = [],
    deletes = []
  for (const [kind, t] of Object.entries(tables)) {
    const old = new Map(before[kind].map(r => [keyOf(kind, r), r]))
    const kept = new Set()
    for (const row of after[kind]) {
      const key = keyOf(kind, row),
        previous = old.get(key)
      kept.add(key)
      const fields = t.fields.filter(f => Object.hasOwn(row, f))
      if (!previous)
        inserts.push({
          sql:
            'INSERT INTO ' + t.table + ' (' + fields.join(',') + ') VALUES (' + fields.map(() => '?').join(',') + ')',
          values: fields.map(f => row[f])
        })
      else {
        const changed = fields.filter(f => String(row[f]) !== String(previous[f]))
        if (changed.length)
          updates.push({
            sql:
              'UPDATE ' +
              t.table +
              ' SET ' +
              changed.map(f => f + '=?').join(',') +
              ' WHERE ' +
              t.keys.map(f => f + '=?').join(' AND '),
            values: [...changed.map(f => row[f]), ...t.keys.map(f => row[f])]
          })
      }
    }
    for (const [key, row] of old)
      if (!kept.has(key))
        deletes.unshift({
          sql: 'DELETE FROM ' + t.table + ' WHERE ' + t.keys.map(f => f + '=?').join(' AND '),
          values: t.keys.map(f => row[f])
        })
  }
  return [...inserts, ...updates, ...deletes]
}

// Un client ne reçoit que le suivi de ses propres rendez-vous, factures et animaux.
export function ownerOperations(ops, view, num_client) {
  const rdv = new Set(view.appointments.map(r => String(r.num_rdv))),
    pets = new Set(view.animals.map(a => String(a.num_animal)))
  return {
    ...ops,
    journal: [],
    messages: [],
    statuses: Object.fromEntries(Object.entries(ops.statuses).filter(([k]) => rdv.has(k))),
    history: ops.history.filter(h => rdv.has(String(h.num_rdv)) || pets.has(String(h.num_animal))),
    invoices: ops.invoices.filter(i => num_client != null && String(i.num_client) === String(num_client)),
    weights: ops.weights.filter(w => pets.has(String(w.num_animal)))
  }
}

// Après une suppression, le suivi des lignes disparues est retiré : un numéro réutilisé repart à zéro.
export function prune(ops, db) {
  const has = (rows, field) => {
    const set = new Set(rows.map(r => String(r[field])))
    return v => set.has(String(v))
  }
  const rdv = has(db.appointments, 'num_rdv'),
    visit = has(db.consultations, 'num_consultation'),
    pet = has(db.animals, 'num_animal')
  return {
    ...ops,
    statuses: Object.fromEntries(Object.entries(ops.statuses).filter(([k]) => rdv(k))),
    invoices: ops.invoices.filter(i => visit(i.num_consultation)),
    weights: ops.weights.filter(w => pet(w.num_animal))
  }
}
