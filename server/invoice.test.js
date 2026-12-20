// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import test from 'node:test'
import assert from 'node:assert/strict'
import { invoiceSource, tex, dh } from './invoice.js'

test('la facture neutralise le code LaTeX saisi', () => {
  assert.equal(tex('\\input{x} 50% & #'), '\\textbackslash{}input\\{x\\} 50\\% \\& \\#')
  const source = invoiceSource(
    {
      number: 'FAC-0001',
      date: '2026-12-19',
      client: { name: '\\write18{calc}' },
      lines: [
        { label: 'Consultation', amount: 150 },
        { label: 'Rage', amount: 90 }
      ]
    },
    {}
  )
  assert.ok(!source.includes('\\write18{'))
  assert.ok(source.includes('240,00 DH') && source.includes('26 décembre 2026') && source.includes('Non réglée'))
})

test('montants en dirhams', () => assert.equal(dh(1234.5), '1~234,50 DH'))
