import assert from 'node:assert/strict'
import test from 'node:test'
import { readQuestion, wordsOf, type Ask } from '../domain/ask.ts'
import { NO_WISH, conditions, type Range, type Wish } from '../domain/find.ts'
import { placesNamed } from '../server/place-names.ts'
import { FIND } from './find-questions.ts'
import { HORSES } from './questions.ts'

const range = (r: Range | undefined) => r && `${r.from ?? ''}..${r.to === undefined ? '' : r.to}`
const shortWish = (w: Wish) => [w.type.length && 'type=' + w.type.join('+'), w.colour.length && 'colour=' + w.colour.join('+'), w.place.length && 'in=' + w.place.map(p => p.taluka ?? p.district ?? p.state).join('+'), w.fee && 'fee=' + range(w.fee), w.height && 'height=' + range(w.height), w.age && 'age=' + range(w.age), w.born && 'born=' + range(w.born), w.price && 'price=' + range(w.price), w.sale && 'sale', w.stud && 'stud', w.dna && 'dna', w.sort && 'sort=' + w.sort, w.q && 'q=' + w.q].filter(Boolean).join(' ')
const read = (q: string) => readQuestion(wordsOf(q), s => HORSES.includes(s), placesNamed)
const short = (q: string) => {
  const r = read(q), a = r.ask as Ask, names = r.parts.flatMap(p => 'name' in p ? [p.name] : []).join()
  const end = a.do !== 'family' || !a.end ? '' : a.end.do === 'foals' ? a.end.sex === 'male' ? 'sons' : a.end.sex ? 'daughters' : 'foals' : a.end.do === 'grandfoals' ? a.end.sex === 'male' ? 'grandsons' : 'grandfoals' : a.end.do
  const facts = 'facts' in a && a.facts ? a.facts.map(f => f + '?').join(' ') : ''
  return (r.ask.do === 'find' ? shortWish(r.wish) + (r.lost.length ? ' lost=' + r.lost.join('+') : '') : a.do === 'no' || a.do === 'word' ? a.do : [names, a.do === 'family' ? a.paths.join('+') : a.do === 'facts' ? '' : a.do, end, facts, shortWish(r.wish)].filter(Boolean).join(' '))
}
test('questions with conditions are understood', () => {
  const wrong = FIND.flatMap(([q, wanted]) => { const got = short(q); return got === wanted ? [] : [`${q}  wanted ${wanted}, got ${got}`] })
  console.log(`${FIND.length - wrong.length} of ${FIND.length} questions understood`)
  for (const w of wrong) console.log('  ' + w)
  assert.ok(wrong.length <= FIND.length * 0.03, `${wrong.length} questions were not understood`)
})
test('a word that means nothing here is named, never ignored', () => assert.deepEqual(read('kala khubsurat stallion').lost, ['khubsurat']))
test('conditions are said in both languages', () => {
  const w: Wish = { ...NO_WISH, colour: ['black'], age: { to: 60 }, fee: { to: 25000 } }
  assert.deepEqual(conditions(w, false).map(c => c.text), ['Black', 'under 5 years', 'covering charge up to ₹25,000'])
  assert.deepEqual(conditions(w, true).map(c => c.text), ['Black', '5 saal se kam umar', 'covering charge ₹25,000 tak'])
})
