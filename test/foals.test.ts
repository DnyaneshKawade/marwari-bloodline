import assert from 'node:assert/strict'
import test from 'node:test'
import { topRows } from '../domain/foals.ts'
import { BEST_FIRST, SHOW_RESULTS } from '../domain/shows.ts'

test('many rows become a few without losing a foal', () => {
  const rows = [{ of: '', n: 2 }, ...Array.from({ length: 20 }, (_, i) => ({ of: String(2020 - i), n: i + 1 }))], out = topRows(rows, 10)
  assert.equal(out.length, 11); assert.equal(out[9].of, null); assert.deepEqual(out[10], { of: '', n: 2 })
  assert.equal(out.reduce((a, r) => a + r.n, 0), rows.reduce((a, r) => a + r.n, 0))
  assert.deepEqual(topRows([{ of: '2020', n: 1 }], 10), [{ of: '2020', n: 1 }])
})
test('every show result has its place in the order', () => assert.deepEqual([...BEST_FIRST].sort(), [...SHOW_RESULTS].sort()))
