import assert from 'node:assert/strict'
import { test } from 'node:test'
import { momentsOf } from '../domain/moments.ts'
import { memberSteps } from '../domain/steps.ts'
import type { Show } from '../domain/types.ts'

const h = { born: '2020-01-01', born_year_only: false, late: false, dna: 'none', sire_status: null, dam_status: null }
const show = (id: number, year: number, result: string, status: Show['status'] = 'verified'): Show => ({ id, show: 'Pushkar', place: '', year, class: 'Stallion', result, status, fair_id: null })
const keys = (x: Partial<Parameters<typeof momentsOf>[0]>, shows: Show[] = []) => momentsOf({ ...h, ...x }, shows, '2026-12-24').map(m => m.key).join()

test('only what is checked is good news', () => {
  assert.equal(keys({}), ''); assert.equal(keys({ dna: 'sent' }), '')
  assert.equal(keys({}, [show(1, 2026, 'First', 'pending'), show(2, 2026, 'Fourth or consolation')]), '')
  assert.equal(keys({ sire_status: 'verified', dam_status: 'pending' }), '')
})
test('a foal is new for about a year, and never with a birth year only or after its death', () => {
  assert.equal(keys({ born: '2026-06-01' }), 'foal'); assert.equal(keys({ born: '2025-06-01' }), '')
  assert.equal(keys({ born: '2026-01-01', born_year_only: true }), ''); assert.equal(keys({ born: '2026-06-01', late: true }), '')
})
test('the newest and best wins come first, three at most', () => {
  assert.equal(keys({}, [show(1, 2024, 'Champion'), show(2, 2025, 'Third'), show(3, 2025, 'Champion'), show(4, 2020, 'First')]), 'win-3,win-2,win-1')
})
test('DNA stands for the parents too', () => {
  assert.equal(keys({ dna: 'verified', sire_status: 'verified', dam_status: 'verified' }), 'dna'); assert.equal(keys({ sire_status: 'verified', dam_status: 'verified' }), 'parents')
})
test('a new member has two of five steps behind them', () => {
  const done = (horse: number | null, photo: boolean, shared: boolean) => memberSteps({ horse, photo, shared }).map(s => +s.done).join('')
  assert.equal(done(null, false, false), '11000'); assert.equal(done(7, true, true), '11111')
})
