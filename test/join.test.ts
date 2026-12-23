import assert from 'node:assert/strict'
import test from 'node:test'
import { compare, doubts, joined, type Entry } from '../domain/join.ts'

const base = { id: 1, name: 'Raja', name_key: 'raja', sex: 'male', gelding: false, born: null, born_year_only: false, colour: 'unknown', colour_name: '', markings: '', about: '', height: null, measured_on: null, microchip: null, dna: 'none', late: false, listed_by: 1, lister: 'Asha', owners: 'not known', owner_member: false,
  at_state: '', at_district: '', at_taluka: '', at_address: '', at_place: '', at_stud: false, stud_fee: null, stud_note: '', for_sale: false, sale_price: null, sale_note: '', breeder_id: null, breeder: null, sire_id: null, dam_id: null, sire_name: null, dam_name: null, sire_status: null, dam_status: null } as unknown as Entry
const entry = (x: Partial<Entry>) => ({ ...base, ...x }) as Entry
const row = (a: Entry, b: Entry, key: string, keep: 'a' | 'b' = 'a') => compare(a, b, keep).find(r => r.key === key)

test('what only one entry knows is taken without a question', () => {
  const r = row(entry({}), entry({ height: 62, measured_on: '2024-01-01' }), 'height')
  assert.equal(r?.ask, false); assert.equal(r?.pick, 'b'); assert.equal(row(entry({}), entry({}), 'height'), undefined)
})
test('a full birth date is offered before a year, and a verified sire before an unverified one', () => {
  const r = row(entry({ born: '2015-07-01', born_year_only: true }), entry({ born: '2015-03-04' }), 'born'); assert.equal(r?.ask, true); assert.equal(r?.pick, 'b')
  assert.equal(row(entry({ sire_id: 5, sire_name: 'X', sire_status: 'pending' }), entry({ sire_id: 6, sire_name: 'Y', sire_status: 'verified' }), 'sire')?.pick, 'b')
  assert.equal(row(entry({ name: 'Raaja' }), entry({}), 'name', 'b')?.pick, 'b')
})
test('columns that belong together come from one side, and rules of the register hold', () => {
  const a = entry({ at_stud: true, stud_fee: 5000 }), b = entry({ late: true, height: 60, measured_on: '2020-01-01' })
  assert.deepEqual((({ at_stud, stud_fee, late, height, measured_on }) => ({ at_stud, stud_fee, late, height, measured_on }))(joined(a, b, { stud: 'a', late: 'b', height: 'b' })), { at_stud: false, stud_fee: null, late: true, height: 60, measured_on: '2020-01-01' })
})
test('signs of two different horses are named', () => {
  assert.equal(doubts(entry({}), entry({})).length, 0)
  assert.equal(doubts(entry({ microchip: '1', born: '2015-01-01', sire_id: 3 }), entry({ microchip: '2', born: '2016-01-01', sire_id: 4 })).length, 3)
})
