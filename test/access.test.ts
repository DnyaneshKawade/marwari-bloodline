import assert from 'node:assert/strict'
import { test } from 'node:test'
import { backTo, seesAll, seesHorse, withoutNumbers } from '../domain/access.ts'
import type { Horse, Me } from '../domain/types.ts'

const me = (id: number, status: Me['status']) => ({ id, status, role: 'member' }) as Me, horse = { owner_id: 5, listed_by: 6 } as Horse
test('only approved members see everything, those who wait see their own horses', () => {
  assert.equal(seesAll(null), false); assert.equal(seesAll(me(1, 'new')), false); assert.equal(seesAll(me(1, 'active')), true)
  assert.deepEqual([null, me(1, 'new'), me(5, 'new'), me(6, 'new'), me(1, 'active')].map(x => seesHorse(x, horse)), [false, false, true, true, true])
})
test('after the login only a page of this site is opened', () => {
  for (const ok of ['/', '/horse/9', '/?type=mare&state=Gujarat', '/ask?q=raja%20ka%20baap']) assert.equal(backTo(ok), ok)
  for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example', 'horse/9', '/a b', '/a\nb', '/' + 'x'.repeat(400), undefined, ['/horse/9']]) assert.equal(backTo(bad), '/')
})
test('a number in a description is not shown to visitors', () => {
  for (const s of ['Call 9829012345 now', 'Call +91 98290 12345 now', 'Call 98290-12345 now', 'Call 0291 (234) 5678 now', 'फोन ९८२९० १२३४५']) assert.ok(!/\p{Nd}/u.test(withoutNumbers(s)), s)
  assert.equal(withoutNumbers('Since 1998, 62.5 inches, 12 mares'), 'Since 1998, 62.5 inches, 12 mares')
})
