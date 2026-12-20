// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import test from 'node:test'
import assert from 'node:assert/strict'
import { checkAuthorship } from './authorship.js'

test('la mention de propriété est intacte, toute modification est refusée', () => {
  checkAuthorship()
  assert.throws(() => checkAuthorship('Autre Personne'))
  assert.throws(() => checkAuthorship(undefined, () => ''))
  assert.throws(() => checkAuthorship(undefined, undefined, () => '{"author":"Autre"}'))
})
