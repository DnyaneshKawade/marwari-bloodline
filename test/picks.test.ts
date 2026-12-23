import assert from 'node:assert/strict'
import test from 'node:test'
import { TOGETHER, pickOf, readPicks } from '../domain/picks.ts'

test('what was ticked is read back', () => {
  assert.deepEqual(readPicks([pickOf('member', 4), pickOf('sire', 9, 3)]), [{ what: 'member', id: 4, parent: 0 }, { what: 'sire', id: 9, parent: 3 }])
})
test('a double tick counts once, and anything else is left out', () => {
  assert.equal(readPicks(['show:4:0', 'show:4:0']).length, 1)
  assert.deepEqual(readPicks(['dna:4:0', 'claim:4:0', 'transfer:4:0', 'constructor:4:0', 'show:0:0', 'show:-1:0', 'show:4', 'show:4:0 ', '']), [])
})
test('questions that need a paper or a call are never answered together', () => {
  for (const what of ['claim', 'dna', 'report', 'transfer', 'sale', 'covering', 'foal']) assert.ok(!(TOGETHER as readonly string[]).includes(what))
})
