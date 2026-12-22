import assert from 'node:assert/strict'
import test from 'node:test'
import { inHinglish, partsOf, understand, wordsOf, type Ask } from '../domain/ask.ts'
import { HORSES, QUESTIONS } from './questions.ts'

const short = (a: Ask) => {
  if (a.do !== 'family') return a.do
  const e = a.end, end = !e ? '' : e.do === 'foals' ? e.sex === 'male' ? 'sons' : e.sex === 'female' ? 'daughters' : 'foals' : e.do === 'siblings' ? [e.only ?? 'siblings', e.sex].filter(Boolean).join(' ') : e.do === 'grandfoals' ? `${e.great ? 'great ' : ''}grand${e.sex === 'male' ? 'sons' : e.sex ? 'daughters' : 'foals'}${e.via ? ' via ' + e.via : ''}` : e.do
  return [a.paths.join('+'), end].filter(Boolean).join(' ')
}
const read = (q: string) => partsOf(wordsOf(q), s => HORSES.includes(s))

test('questions about bloodlines are understood', () => {
  const wrong = QUESTIONS.flatMap(([q, horses, steps]) => {
    const parts = read(q), names = parts.flatMap(p => 'name' in p ? [p.name] : []).join(), got = short(understand(parts))
    // Which horse it was does not matter once the answer is that this is no bloodline question.
    return got === steps && (steps === 'no' || steps === 'word' || names === horses) ? [] : [`${q}  wanted ${horses} ${steps}, got ${names} ${got}`]
  })
  console.log(`${QUESTIONS.length - wrong.length} of ${QUESTIONS.length} questions understood`)
  for (const w of wrong) console.log('  ' + w)
  assert.ok(wrong.length <= QUESTIONS.length * 0.03, `${wrong.length} questions were not understood`)
})
test('answers in the language of the question', () => {
  for (const q of ['Sultan ka baap kaun hai?', 'Rani ki 3 pidhi', 'sire ka matlab']) assert.equal(inHinglish(read(q)), true, q)
  for (const q of ['Who is the dam of Rani?', 'mother of dil ki rani', 'Sultan progeny', 'foals of Sultan']) assert.equal(inHinglish(read(q)), false, q)
})
test('an unknown word beside a name is not ignored', () => {
  assert.deepEqual(read('Sultan Khan ka baap').find(p => 'name' in p), { name: 'sultan khan', sure: false })
  assert.deepEqual(read('kya tumhara Sultan').at(-1), { name: 'tumhara sultan', sure: false })
})
test('"uska" stands for the horse of the last answer', () => assert.deepEqual(wordsOf('aur uski maa?', 'MBR-0012'), ['aur', 'mbr12', "'s", 'maa']))
