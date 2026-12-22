import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { LANGUAGES, translator } from '../domain/language.ts'
import { sentences } from './words.ts'

const blanks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()
for (const l of Object.keys(LANGUAGES).filter(l => l !== 'en')) test(`every sentence is in ${l}`, () => {
  const words: Record<string, string> = JSON.parse(readFileSync(new URL(`../languages/${l}.json`, import.meta.url), 'utf8')), all = sentences()
  assert.deepEqual(all.filter(s => !words[s]), [], 'missing')
  assert.deepEqual(Object.keys(words).filter(s => !all.includes(s)), [], 'no longer used')
  assert.deepEqual(all.filter(s => blanks(s) !== blanks(words[s])), [], 'blanks differ')
})
test('blanks are filled, and a missing sentence stays English', () => {
  const t = translator({ '{n} horses': '{n} घोड़े' })
  assert.equal(t('{n} horses', { n: 3 }), '3 घोड़े')
  assert.equal(t('Owner'), 'Owner')
  assert.equal(t('Owner {name}', { name: '{n}' }), 'Owner {n}')
})
