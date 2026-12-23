import assert from 'node:assert/strict'
import test from 'node:test'
import { addedAs } from '../domain/news.ts'

test('a young horse is news as a foal, an older one or an unknown one as a horse', () => {
  assert.equal(addedAs('2026-03-01', false, '2026-04-01'), 'foal')
  for (const [born, yearOnly] of [['2019-03-01', false], ['2026-01-01', true], [null, false]] as const) assert.equal(addedAs(born, yearOnly, '2026-04-01'), 'horse')
})
