import assert from 'node:assert/strict'
import test from 'node:test'
import { cleanReason, readQuery } from '../domain/members.ts'

test('a number is searched as a number, however it is typed', () => {
  assert.deepEqual(readQuery('+91 98290 12345'), { phone: '9829012345' }); assert.deepEqual(readQuery('0982-901'), { phone: '0982901' })
})
test('names, farms and places are words', () => {
  assert.deepEqual(readQuery('rathore, pali'), { words: ['rathore', 'pali'] }); assert.deepEqual(readQuery('Farm 21'), { words: ['Farm', '21'] }); assert.deepEqual(readQuery(''), { words: [] })
})
test('a reason fits into the sentence', () => assert.equal(cleanReason('Sold a false horse. '), 'Sold a false horse'))
