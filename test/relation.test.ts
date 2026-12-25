import assert from 'node:assert/strict'
import test from 'node:test'
import { ANCESTOR, ancestorInEnglish, ancestorInHinglish, ancestorName, descendant, sideways } from '../domain/relation.ts'

test('ancestors have the names breeders use', () => {
  const same = (s: string) => s
  assert.deepEqual(['s', 'ss', 'dd', 'sds', 'ddd', 'ssss', 'dddd'].map(p => ancestorName(same, p)), ['Sire', 'Grandsire', 'Granddam', 'Great-grandsire', 'Great-granddam', 'Great-great-grandsire', 'Great-great-granddam'])
  assert.equal(ancestorName((k, v) => k.replace('{n}', String(v?.n)), 'sdsdsds'), 'Generation 7, sire')
  assert.equal(Object.keys(ANCESTOR).length, 14)
  assert.equal(ancestorInEnglish('ds'), 'maternal grandsire'); assert.equal(ancestorInEnglish('sds'), "great-grandsire (sire's dam's sire)")
  assert.deepEqual(['s', 'sd', 'sss', 'sds', 'dss', 'dds', 'ssss', 'sddd'].map(ancestorInHinglish), ['ka baap', 'ki dadi', 'ka pardada', 'ki dadi ka baap', 'ke nana ka baap', 'ka parnana', 'ke pardada ka baap', 'ki dadi ki maa ki maa'])
})
test('descendants, through sons and through daughters', () => {
  assert.deepEqual(['s', 'ss', 'sd', 'ds', 'dd', 'sss'].map(p => descendant(p, 'male', true)), ['beta', 'pota', 'pota', 'nawasa', 'nawasa', 'parpota'])
  assert.deepEqual(['d', 'ss', 'ds'].map(p => descendant(p, 'female', true)), ['beti', 'poti', 'nawasi'])
  assert.deepEqual([descendant('dss', 'male', true), descendant('sds', 'female', true), descendant('ssss', 'male', true), descendant('sss', 'female', false)], ['poti ka beta', 'nawase ki beti', 'pote ke bete ka beta', 'great-granddaughter'])
})
test('relations through a shared ancestor', () => {
  assert.equal(sideways('s', 'ss', 'male', true), 'chacha'); assert.equal(sideways('d', 'dd', 'female', true), 'mausi'); assert.equal(sideways('s', 'ds', 'male', true), 'mama')
  assert.equal(sideways('ss', 's', 'male', false), 'nephew'); assert.equal(sideways('ss', 'ds', 'male', true), 'cousin'); assert.equal(sideways('sss', 's', 'male', true), null)
})
