import assert from 'node:assert/strict'
import test from 'node:test'
import { inEnglishLetters } from '../domain/devanagari.ts'
import { NO_FILTERS, filterUrl, inUse, readFilters } from '../domain/search.ts'
import { filtersOf } from '../domain/sentence.ts'
import { placesNamed } from '../server/place-names.ts'
import { SENTENCES } from './sentences.ts'

const address = (q: string) => { const f = filtersOf(q, placesNamed); return f ? decodeURIComponent(filterUrl(f)).replaceAll('+', ' ').split('?')[1] : '' }
test('100 sentences in Hindi, Hinglish and English set the right filters', () => {
  assert.ok(SENTENCES.length >= 100)
  assert.deepEqual(SENTENCES.map(([q]) => [q, address(q)]), SENTENCES)
})
test('a sentence is read in much less than 0.1 second', () => { const at = performance.now(); for (const [q] of SENTENCES) filtersOf(q, placesNamed); assert.ok((performance.now() - at) / SENTENCES.length < 20) })
test('Hindi is written the way people type it', () => assert.equal(inEnglishLetters('पुणे में काला घोड़ा, ५ साल, 25 हज़ार तक'), 'pune mein kala ghoda, 5 saal, 25 hazar tak'))
test('limits are kept in the address, said in words, and can be taken away one by one', () => {
  const f = { ...NO_FILTERS, fee: '..25000', months: '48..108', inches: '64..64.99', born: '2016..' }
  const back = new URL(filterUrl(f), 'http://x').searchParams
  assert.deepEqual(readFilters(k => back.getAll(k)), f)
  assert.deepEqual(inUse(f).map(u => u.name), ['{fee} covering', 'Age: {n} years', 'Height: {n} inches', 'Born: {n} or more'])
  assert.equal(inUse(f)[0].without.fee, '')
})
test('limits that make no sense are left out', () => { for (const v of ['..', 'x..5', '1..2..3', '..999999999', "1..2'"]) assert.equal(readFilters(k => k === 'fee' ? [v] : []).fee, '') })
