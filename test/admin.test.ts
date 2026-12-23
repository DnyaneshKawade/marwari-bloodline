import assert from 'node:assert/strict'
import test from 'node:test'
import { FREE_BYTES, waited, warnings } from '../domain/admin.ts'

const now = new Date('2026-12-23T06:00:00Z'), ago = (days: number) => new Date(+now - days * 864e5)
test('a healthy site has no warnings, and a new one neither', () => {
  assert.deepEqual(warnings({ bytes: FREE_BYTES * 0.79, backup: ago(4), daily: ago(1), contact: 'desk@studbook.in' }, now), [])
  assert.deepEqual(warnings({ bytes: 0, backup: null, daily: null, contact: 'desk@studbook.in' }, now), [])
})
test('80% of the storage, an old backup and a missing daily run are told', () => {
  const w = warnings({ bytes: FREE_BYTES * 0.8, backup: ago(5), daily: ago(2), contact: 'desk@studbook.in' }, now)
  assert.equal(w.length, 3); assert.match(w[0], /80% full/); assert.match(w[1], /5 days ago/)
})
test('waiting time is said in days', () => assert.deepEqual([0, 1, 9].map(n => waited(ago(n), now)), ['The oldest came today', 'The oldest waits for 1 day', 'The oldest waits for 9 days']))
test('a dummy complaints contact is told', () => assert.match(warnings({ bytes: 0, backup: null, daily: null, contact: 'complaints@example.com' }, now).join(), /still a dummy/))
