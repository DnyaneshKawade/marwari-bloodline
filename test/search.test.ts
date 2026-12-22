import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NO_FILTERS, filterUrl, inUse, readFilters } from '../domain/search.ts'

const read = (url: string) => { const p = new URLSearchParams(url.split('?')[1]); return readFilters(k => p.get(k) ?? '') }
test('filters survive the address of the page', () => {
  const f = { ...NO_FILTERS, q: 'raja & co', type: 'stallion', state: 'Rajasthan', district: 'Jodhpur', colour: 'white', age: '4-10', stud: true } as const
  assert.deepEqual(read(filterUrl(f)), f); assert.equal(filterUrl(NO_FILTERS), '/'); assert.equal(filterUrl(NO_FILTERS, 2), '/?page=2')
})
test('unknown filters are left out', () => {
  assert.deepEqual(read('/?type=male&colour=pink&age=constructor&stud=yes&district=Pali'), NO_FILTERS)
})
test('each filter in use can be taken away', () => {
  const f = read('/?state=Rajasthan&district=Jodhpur&colour=white&dna=1'), used = inUse(f)
  assert.deepEqual(used.map(u => u.name), ['Jodhpur, Rajasthan', 'Nukra (white)', 'DNA verified'])
  assert.equal(filterUrl(used[0].without), '/?state=Rajasthan&colour=white&dna=1'); assert.equal(inUse(NO_FILTERS).length, 0)
})
