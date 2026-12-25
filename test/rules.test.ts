import test from 'node:test'
import assert from 'node:assert/strict'
import { ageShown, damApprover, dueDate, nameKey, ownerOn, parentProblem, plus, saleProblem, sireApprover, titled, tooClose, today, typeProblem } from '../domain/breeding.ts'
import { coatIn } from '../domain/language.ts'
import { cleanPhone, hashPassword, checkPassword } from '../server/password.ts'

test('the name on the page of a horse begins with its type', () => {
  const h = { name: 'Dev', sex: 'male', gelding: false, late: false, ...{ born: '2001-01-01', born_year_only: false } }
  assert.equal(titled(h), 'Stallion Dev')
  assert.equal(titled({ ...h, name: 'Alamara', sex: 'female', late: true }), 'Late Mare Alamara')
  assert.equal(titled({ ...h, name: 'Pathedi Stallion' }), 'Pathedi Stallion')
})
test('the colour is left out where it is not known', () => {
  assert.equal(coatIn(s => s, { colour: 'unknown', colour_name: '' }), '')
  assert.equal(coatIn(s => s, { colour: 'bay', colour_name: '' }), 'Kumed (bay)')
})

const ROHIT = 1, VIRAT = 2
const owners = [{ person_id: ROHIT, from_date: null }, { person_id: VIRAT, from_date: '2026-01-01' }]
const foal = (born: string | null, born_year_only = false) => ({ born, born_year_only })

test('owner on a day', () => {
  assert.equal(ownerOn(owners, '2025-12-31'), ROHIT)
  assert.equal(ownerOn(owners, '2026-01-01'), VIRAT)
  assert.equal(ownerOn([], '2026-01-01'), null)
})
test('sire is confirmed by the owner on the covering day, even after a sale', () => {
  assert.equal(sireApprover(owners, foal('2026-11-20'), '2025-12-15'), ROHIT)
  assert.equal(sireApprover(owners, foal('2027-01-20'), '2026-02-10'), VIRAT)
})
test('without a covering date admin decides only when the owner is unclear', () => {
  assert.equal(sireApprover(owners, foal(plus('2026-01-01', 314)), null), ROHIT)
  assert.equal(sireApprover(owners, foal(plus('2026-01-01', 315)), null), null)
  assert.equal(sireApprover(owners, foal(plus('2026-01-01', 387)), null), null)
  assert.equal(sireApprover(owners, foal(plus('2026-01-01', 388)), null), VIRAT)
  assert.equal(sireApprover(owners, foal(null), null), null)
})
test('dam is confirmed by the owner on the day of birth', () => {
  assert.equal(damApprover(owners, foal('2025-12-31')), ROHIT)
  assert.equal(damApprover(owners, foal('2026-03-01')), VIRAT)
  assert.equal(damApprover(owners, foal('2026-07-01', true)), null)
  assert.equal(damApprover(owners, foal('2020-07-01', true)), ROHIT)
})
test('parents must be old enough and dates must fit', () => {
  const h = (born: string | null) => ({ name: 'X', ...foal(born) })
  assert.match(parentProblem(foal('2024-01-01'), null, h('2022-01-01'), null)![0], /too young/)
  assert.match(parentProblem(foal('2024-01-01'), h('2022-06-01'), null, null)![0], /too young/)
  assert.match(parentProblem(foal('2024-01-01'), null, null, '2023-10-01')![0], /pregnancy/)
  assert.equal(parentProblem(foal('2024-01-01'), h('2015-01-01'), h('2016-01-01'), '2023-01-20'), null)
  assert.equal(parentProblem(foal('2024-01-01'), h(null), h(null), null), null)
})
test('two foals of one mare', () => {
  assert.equal(tooClose(foal('2024-01-01'), foal('2024-06-01')), true)
  assert.equal(tooClose(foal('2024-01-01'), foal('2024-12-20')), false)
  assert.equal(tooClose(foal('2024-07-01', true), foal('2025-02-01')), false)
})
test('names, due date, phone and password', async () => {
  assert.equal(nameKey('Raaja'), nameKey(' RAJA '))
  assert.notEqual(nameKey('राजा'), nameKey('रानी'))
  assert.equal(dueDate('2026-06-10'), '2027-05-21')
  assert.equal(cleanPhone('+91 98765 43210'), '9876543210')
  assert.equal(cleanPhone('09876543210'), '9876543210')
  assert.equal(cleanPhone('9187654321'), '9187654321')
  assert.equal(cleanPhone('12345'), '')
  const h = await hashPassword('correct horse')
  assert.equal(await checkPassword('correct horse', h), true)
  assert.equal(await checkPassword('wrong', h), false)
})
test('the chosen type has to fit the birth date', () => {
  const lastYear = String(Number(today().slice(0, 4)) - 1), edge = String(Number(today().slice(0, 4)) - 4)
  assert.equal(typeProblem('stallion', foal('2015-03-01')), null)
  assert.match(typeProblem('colt', foal('2015-03-01'))!, /four years old or more/)
  assert.match(typeProblem('mare', foal(lastYear + '-03-01'))!, /under four/)
  assert.equal(typeProblem('filly', foal(lastYear + '-03-01')), null)
  for (const type of ['colt', 'stallion', 'filly', 'mare'] as const) assert.equal(typeProblem(type, foal(edge + '-07-01', true)), null) // only the year is known, so both can be right
  assert.equal(typeProblem('stallion', foal(null)), null)
  assert.match(typeProblem('filly', foal(null))!, /birth date or year/)
  assert.equal(typeProblem('gelding', foal(null)), null)
})

test('date of sale', () => {
  const own = [{ person_id: 1, from_date: '2020-03-01' }, { person_id: 2, from_date: '2023-06-10' }]
  assert.equal(saleProblem('2024-01-01', own, '2020-03-01'), null)
  assert.equal(saleProblem('2023-06-10', own, '2020-03-01'), null)
  assert.equal(saleProblem('2023-06-09', own, '2020-03-01'), 'early')
  assert.equal(saleProblem('2020-02-28', own, '2020-03-01'), 'unborn')
  assert.equal(saleProblem('2001-01-01', [{ person_id: 1, from_date: null }], null), null)
})
test('the age is told in years, for a young foal in months, and not for a late horse', () => {
  const at = (born: string | null, date: string, more = {}) => ageShown({ born, born_year_only: false, late: false, ...more }, date)
  assert.deepEqual(at('2015-03-02', '2026-03-01'), { n: 10, unit: 'year' })
  assert.deepEqual(at('2015-03-02', '2026-03-02'), { n: 11, unit: 'year' })
  assert.deepEqual(at('2025-11-20', '2026-01-19'), { n: 1, unit: 'month' })
  assert.deepEqual(at('2025-12-20', '2025-12-25'), { n: 0, unit: 'month' })
  assert.deepEqual(at('2004-01-01', '2026-12-23', { born_year_only: true }), { n: 22, unit: 'year' })
  assert.equal(at('2004-01-01', '2026-12-23', { late: true }), null)
  assert.equal(at(null, '2026-12-23'), null)
})
