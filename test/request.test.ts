import assert from 'node:assert/strict'
import test from 'node:test'
import { AHEAD, canBeCovered, dayWorks } from '../domain/request.ts'
import { ANSWERS, ASKS, compose } from '../domain/notify.ts'
import { translator } from '../domain/language.ts'

const mare = { sex: 'female', born: '2020-01-01', born_year_only: false, late: false, hold: null }
test('only a grown, living, public mare can be covered', () => {
  assert.equal(canBeCovered(mare, '2026-01-01'), true)
  assert.equal(canBeCovered({ ...mare, born: null }, '2026-01-01'), true)
  for (const no of [{ sex: 'male' }, { late: true }, { hold: 'New member' }, { born: '2024-06-01' }]) assert.equal(canBeCovered({ ...mare, ...no }, '2026-01-01'), false)
})
test('the wished day is empty, today or later, and not years away', () => {
  for (const ok of [null, '2026-01-01', '2026-06-01']) assert.equal(dayWorks(ok, '2026-01-01'), true)
  for (const no of ['2025-12-31', '2028-01-01']) assert.equal(dayWorks(no, '2026-01-01'), false)
  assert.ok(AHEAD > 365)
})
test('a request asks the stallion owner, and its answer goes to the mare owner alone', () => {
  const values = { mare: 'Tara', stallion: 'Raja' }, t = translator({}), out = compose([{ kind: 'approval', ask: ASKS.request, values, horse: 1 }, { kind: 'answer', ask: ANSWERS.accepted, values, horse: 1 }], t, d => d)
  assert.deepEqual(out.map(n => [n.title, n.body, n.url]), [['An approval is waiting for you', 'Can Tara be covered by Raja?', '/approvals'], ['Raja: your covering request was accepted', 'Mare: Tara', '/requests']])
})
