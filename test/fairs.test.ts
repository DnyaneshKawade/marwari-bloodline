import assert from 'node:assert/strict'
import test from 'node:test'
import { daysWork, hasBegun, inOrder } from '../domain/fairs.ts'

const fair = (id: number, from_day: string, to_day = from_day) => ({ id, name: 'F' + id, place: 'P', state: '', from_day, to_day, note: '' })
test('the next fair comes first, and of those that are over the last one', () => {
  const { coming, over } = inOrder([fair(1, '2026-01-10'), fair(2, '2026-11-20', '2026-11-28'), fair(3, '2027-02-01'), fair(4, '2026-10-01')], '2026-11-24')
  assert.deepEqual(coming.map(f => f.id), [2, 3]); assert.deepEqual(over.map(f => f.id), [4, 1])
})
test('a result can be given from the first day on', () => { assert.equal(hasBegun({ from_day: '2026-11-20' }, '2026-11-20'), true); assert.equal(hasBegun({ from_day: '2026-11-21' }, '2026-11-20'), false) })
test('the days of a fair must make sense', () => { assert.equal(daysWork('2026-11-20', '2026-11-28'), true); assert.equal(daysWork('2026-11-20', '2026-11-19'), false); assert.equal(daysWork('2026-11-20', '2027-11-28'), false) })
