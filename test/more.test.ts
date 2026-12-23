import assert from 'node:assert/strict'
import test from 'node:test'
import { isKnown, readQuestion, wordsOf } from '../domain/ask.ts'
import { possiblePeople, readMore } from '../domain/ask-more.ts'
import { placesNamed } from '../server/place-names.ts'
import { MORE, PEOPLE } from './more-questions.ts'
import { FIND } from './find-questions.ts'
import { HORSES, QUESTIONS } from './questions.ts'

const short = (q: string) => {
  const words = wordsOf(q), r = readQuestion(words, s => HORSES.includes(s), placesNamed), names = r.parts.flatMap(p => 'name' in p && HORSES.includes(p.name) ? [p.name] : [])
  const run = names.length ? null : possiblePeople(words, isKnown).filter(x => PEOPLE.includes(x)).sort((a, b) => b.length - a.length)[0] ?? null, m = names.length ? null : readMore(words, run, placesNamed)
  if (!m) { const a = r.ask; return `horse ${names.length && a.do !== 'no' ? [names.join(), a.do === 'family' ? a.paths.join('+') : '', 'facts' in a ? a.facts?.join('+') : ''].filter(Boolean).join(' ') : 'none'}` }
  if (m.do === 'person') return `${run}: ${m.topics.join('+')}${m.topics[0] === 'horses' ? ['', ...m.wish.type, ...m.wish.colour, ...m.wish.stud ? ['stud'] : []].join(' ') : ''}`
  return [m.do, 'about' in m && m.about, 'what' in m && m.what, 'status' in m && m.status, 'place' in m && m.place.map(p => p.taluka ?? p.district ?? p.state).join('+'), 'days' in m && m.days, 'year' in m && m.year, 'silent' in m && m.silent && 'silent'].filter(Boolean).join(' ')
}
test('questions about farms, members and the studbook are understood', () => {
  const wrong = MORE.flatMap(([q, wanted]) => { const got = short(q); return got === wanted ? [] : [`${q}  wanted ${wanted}, got ${got}`] })
  console.log(`${MORE.length - wrong.length} of ${MORE.length} questions understood`)
  for (const w of wrong) console.log('  ' + w)
  assert.ok(wrong.length <= MORE.length * 0.03, `${wrong.length} questions were not understood`)
})
test('questions about horses stay with the horses', () => {
  const taken = [...QUESTIONS, ...FIND].map(q => q[0]).filter(q => { const s = short(q); return !s.startsWith('horse') && !/^(?:rathore: horses|help)/.test(s) })
  assert.deepEqual(taken, [])
})
