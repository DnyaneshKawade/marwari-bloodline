import assert from 'node:assert/strict'
import { test } from 'node:test'
import { A_DAY, TELL_AT, perMinute } from '../domain/limits.ts'

test('searches are counted by reader and by minute', () => {
  const ok = perMinute(3), at = 1_000_000
  assert.deepEqual([1, 2, 3, 4].map(() => ok('a', at)), [true, true, true, false]); assert.equal(ok('b', at), true)
  assert.equal(ok('a', at + 59_999), false); assert.equal(ok('a', at + 60_000), true)
})
test('admin hears of a member before the limit is reached', () => { for (const k of ['horse', 'list'] as const) assert.ok(TELL_AT[k] < A_DAY.member[k]) })
