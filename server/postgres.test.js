// © 2026 Mohammed Talbani. Tous droits réservés ; usage éducatif autorisé. Voir LICENSE.
import test from 'node:test'
import assert from 'node:assert/strict'
import { translate } from './postgres.js'

test('requêtes MySQL traduites pour PostgreSQL', () => {
  assert.equal(
    translate('UPDATE `ANIMAL` SET `nom2`=? WHERE `num_animal`=? AND num_client=?'),
    'UPDATE ANIMAL SET nom2=$1 WHERE num_animal=$2 AND num_client=$3'
  )
})
