import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NO_FILTERS, filterUrl, inUse, readFilters, toggle, type Filters } from '../domain/search.ts'

const read = (url: string) => { const p = new URLSearchParams(url.split('?')[1]); return readFilters(k => p.getAll(k)) }
test('filters survive the address of the page', () => {
  const f = { ...NO_FILTERS, q: 'raja & co', type: ['stallion', 'mare'], state: ['Gujarat', 'Rajasthan'], district: ['Jodhpur, Rajasthan', 'Pali, Rajasthan'], colour: ['bay', 'white'], age: ['2-4', '4-10'], stud: true } satisfies Filters
  assert.deepEqual(read(filterUrl(f)), f); assert.equal(filterUrl(NO_FILTERS), '/horses'); assert.equal(filterUrl(NO_FILTERS, 2), '/horses?page=2')
})
test('unknown filters are left out', () => {
  assert.deepEqual(read('/?type=male&colour=pink&age=constructor&stud=yes&district=Pali, Rajasthan'), NO_FILTERS)
})
test('each filter in use can be taken away', () => {
  const f = read('/?state=Rajasthan&district=Jodhpur, Rajasthan&district=Pali, Rajasthan&colour=white&dna=1'), used = inUse(f)
  assert.deepEqual(used.map(u => u.name), ['Jodhpur, Rajasthan', 'Pali, Rajasthan', 'Nukra (white)', 'DNA verified'])
  assert.deepEqual(read(filterUrl(used[0].without)).district, ['Pali, Rajasthan']); assert.equal(inUse(NO_FILTERS).length, 0)
})
test('a choice is added, then taken away', () => {
  assert.deepEqual(toggle(['a'], 'b'), ['a', 'b']); assert.deepEqual(toggle(['a', 'b'], 'a'), ['b'])
})
test('an old link with a bare district still opens its state', () => {
  assert.deepEqual(read('/?state=Rajasthan&district=Pali'), { ...NO_FILTERS, state: ['Rajasthan'] })
})
