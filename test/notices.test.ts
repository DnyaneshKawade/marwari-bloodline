import assert from 'node:assert/strict'
import test from 'node:test'
import { addClosed, readClosed, stage, wordsFor } from '../domain/notices.ts'

const body = { en: 'Fair', hi: 'मेला', ta: 'சந்தை' }
test('each reader gets their own language, or the nearest that was written', () => {
  assert.deepEqual(wordsFor(body, 'ta'), { lang: 'ta', text: 'சந்தை' })
  for (const l of ['mr', 'pa', 'gu', 'hi'] as const) assert.deepEqual(wordsFor(body, l), { lang: 'hi', text: 'मेला' })
  for (const l of ['te', 'kn', 'ml', 'en'] as const) assert.deepEqual(wordsFor(body, l), { lang: 'en', text: 'Fair' })
})
test('the first and the last day are included', () => {
  const n = { from_day: '2026-12-23', to_day: '2026-12-25' }
  assert.deepEqual(['2026-12-22', '2026-12-23', '2026-12-25', '2026-12-26'].map(d => stage(n, d)), ['Not started', 'Showing now', 'Showing now', 'Ended'])
})
test('the cookie keeps the last 50 and survives nonsense', () => {
  assert.deepEqual(readClosed("3.x.-1.0.7.99999999999.' or 1"), [3, 7]); assert.deepEqual(readClosed(undefined), [])
  assert.equal(addClosed('3.7', 3), '7.3'); assert.equal(readClosed(Array.from({ length: 80 }, (_, i) => i + 1).join('.')).length, 50)
})
