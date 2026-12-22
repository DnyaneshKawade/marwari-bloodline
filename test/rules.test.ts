import test from 'node:test'
import assert from 'node:assert/strict'
import { damApprover, dueDate, nameKey, ownerOn, parentProblem, plus, sireApprover, tooClose, today, typeProblem } from '../domain/breeding.ts'
import { commonAncestors } from '../domain/pedigree.ts'
import { cleanPhone, hashPassword, checkPassword } from '../server/password.ts'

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
test('common ancestors on both sides', () => {
  const n = (path: string, id: number, status = 'verified') => ({ path, id, name: 'H' + id, status })
  // Horse 9 is the sire's sire and the dam's dam's sire. Its own sire 10 repeats only through it.
  const tree = [n('s', 1), n('d', 2), n('ss', 9), n('dd', 3), n('dds', 9), n('sss', 10), n('ddss', 10)]
  assert.deepEqual(commonAncestors(tree), [{ id: 9, name: 'H9', sire: [2], dam: [3] }])
  assert.deepEqual(commonAncestors([n('s', 1), n('d', 2), n('ss', 9), n('ds', 9, 'rejected')]), [])
  // Half brother and sister: the same sire on both sides.
  assert.deepEqual(commonAncestors([n('s', 1), n('d', 2), n('ss', 7), n('ds', 7)]), [{ id: 7, name: 'H7', sire: [2], dam: [2] }])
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
