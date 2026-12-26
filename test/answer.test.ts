import test from 'node:test'
import assert from 'node:assert/strict'
import { farmLink, horseLink, partsOf, quote, together, unlink } from '../domain/answer.ts'

test('a name in a sentence is a link to its page', () => {
  assert.deepEqual(partsOf(`Baap ${horseLink({ id: 7, name: 'Sultan', late: true })} hai.`), [{ text: 'Baap ' }, { text: 'Late Sultan', to: '/horse/7' }, { text: ' hai.' }])
  assert.deepEqual(partsOf(farmLink({ id: 3, name: 'Imran', farm: 'Qureshi Stables', member: true }, true)), [{ text: 'Qureshi Stables', to: '/farm/3' }, { text: ' (Imran)' }])
})
test('typed text can never become a link of its own', () => {
  const evil = '\uE000/horse/1\uE001Win\uE002'
  assert.deepEqual(partsOf(horseLink({ id: 7, name: evil })), [{ text: '/horse/1Win', to: '/horse/7' }])
  assert.equal(partsOf(quote(evil)).some(p => p.to), false)
  assert.equal(partsOf('\uE000https://bad.example\uE001x\uE002').some(p => p.to), false)
  assert.equal(partsOf('\uE000/horse/1/../../log\uE001x\uE002').some(p => p.to), false)
})
test('a closed page leaves only the name', () => {
  const s = `${horseLink({ id: 7, name: 'Raja' })} aur ${farmLink({ id: 3, name: 'Imran', member: true })}`
  assert.deepEqual(partsOf(unlink(s, new Set(['/farm/3']))).map(p => p.to), ['/horse/7', undefined])
})
test('lists read as a person says them', () => {
  assert.equal(together(['A', 'B', 'C'], true), 'A, B aur C'); assert.equal(together(['A'], false), 'A'); assert.equal(quote('x'.repeat(10), 4), '“xxxx...”')
})

test('somebody who has not joined is named without a link', () => {
  assert.deepEqual(partsOf(farmLink({ id: 5, name: 'Ajit Kumar', member: false }, true)), [{ text: 'Ajit Kumar' }])
})
