import test from 'node:test'
import assert from 'node:assert/strict'
import { TERMS, isDummy } from '../domain/terms.ts'

test('Hindi and English have the same rules, line by line', () => {
  assert.deepEqual(TERMS.hi.rules.map(r => r.lines.length), TERMS.en.rules.map(r => r.lines.length))
  assert.equal(TERMS.hi.contact.lines.length, TERMS.en.contact.lines.length)
})
test('the dummy address is known', () => { assert.ok(isDummy('complaints@example.com')); assert.ok(!isDummy('dk@notexample.com')) })
