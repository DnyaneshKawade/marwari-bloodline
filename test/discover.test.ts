import assert from 'node:assert/strict'
import test from 'node:test'
import { STEP, letters, shade, wanted } from '../domain/discover.ts'

test('a farm without a photo shows the first letters of two words', () => {
  for (const [name, two] of [['Lal Haveli Stud', 'LH'], ['rathore', 'R'], ['  (New) Patil  Farm', 'NP'], ['24 Stud', '2S'], ['...', ''], ['', '']]) assert.equal(letters(name), two)
  assert.ok(letters('किशन स्टड').startsWith('कि'), 'a vowel sign stays with its letter')
  assert.equal(shade('Rathore Stud', 6), shade('Rathore Stud', 6)); assert.ok(shade('राठौड़', 6) < 6)
})
test('Discover comes in whole steps, whatever the address says', () => {
  for (const [n, most] of [[undefined, STEP], ['x', STEP], ['-5', STEP], ['13', 24], ['24', 24], ['999999', 1200], [['24', '36'], STEP]] as const) assert.equal(wanted(n), most)
})
