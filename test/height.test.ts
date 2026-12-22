import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cm, readHeight } from '../domain/height.ts'
import { filterUrl, NO_FILTERS, readFilters } from '../domain/search.ts'

test('height in inches', () => {
  for (const [typed, inches] of [['62.5', 62.5], ['64', 64], ['68,5', 68.5], ['65"', 65], ['60 inches', 60], ['', null]] as const) assert.equal(readHeight(typed), inches)
  for (const wrong of ['162', '19', '81', '6.2', 'tall', '-60']) assert.ok(Number.isNaN(readHeight(wrong)), wrong)
  assert.equal(cm(62.5), 159)
})
test('several heights in one address', () => {
  const p = new URL(filterUrl({ ...NO_FILTERS, height: ['60-62', '66-'] }), 'http://x').searchParams
  assert.deepEqual(readFilters(k => p.getAll(k)).height, ['60-62', '66-'])
  assert.deepEqual(readFilters(k => k === 'height' ? ['1-2'] : []).height, [])
})
