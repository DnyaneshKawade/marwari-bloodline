import test from 'node:test'
import assert from 'node:assert/strict'
import { inbreeding, kinshipOf, percent, type Family } from '../domain/inbreeding.ts'
import { kind } from '../domain/breeding.ts'
import { areas, pointOf } from '../server/areas.ts'
import { areaName, boxAround, readMapLink, readPoint } from '../domain/places.ts'
import { canStand, readFee, rupees } from '../domain/stud.ts'

const family = (o: Record<number, [number?, number?]>): Family => new Map(Object.entries(o).map(([id, [sire, dam]]) => [+id, { sire, dam }]))

test('inbreeding of pairings that breeders know', () => {
  // 1 and 2 are unrelated; 3 and 4 are their foals; 5 is another mare.
  const full = family({ 3: [1, 2], 4: [1, 2] })
  assert.equal(inbreeding(full, 3, 4), 0.25, 'full brother and sister')
  assert.equal(inbreeding(full, 1, 4), 0.25, 'father and daughter')
  assert.equal(inbreeding(family({ 3: [1, 2], 4: [1, 5] }), 3, 4), 0.125, 'half brother and sister')
  assert.equal(inbreeding(family({ 3: [1, 2], 4: [1, 2], 7: [3, 5], 8: [6, 4] }), 7, 8), 0.0625, 'first cousins')
  assert.equal(inbreeding(full, 1, 2), 0)
  assert.equal(inbreeding(family({}), 1, 2), 0)
})
test('an inbred ancestor counts for more', () => {
  // 5 comes from a full brother and sister, so F(5) = 0.25 and its two foals by unrelated mates share more.
  const f = family({ 3: [1, 2], 4: [1, 2], 5: [3, 4], 8: [5, 6], 9: [5, 7] })
  assert.equal(kinshipOf(f)(5, 5), 0.625)
  assert.equal(inbreeding(f, 8, 9), 0.625 / 4)
})
test('deep trees stay fast, and a loop is refused', () => {
  // Every generation is a full brother and sister: 2^40 paths, but only a few pairs.
  const deep: Family = new Map()
  for (let i = 3; i <= 82; i++) { const s = i % 2 ? i - 2 : i - 3; deep.set(i, { sire: s, dam: s + 1 }) }
  const f = inbreeding(deep, 81, 82)
  assert.ok(f > 0.99 && f < 1)
  assert.throws(() => inbreeding(family({ 1: [2], 2: [1] }), 1, 2), /own ancestor/)
})
test('percent keeps small numbers readable', () => {
  assert.equal(percent(0.0625), '6.25%'); assert.equal(percent(0.00391), '0.39%'); assert.equal(percent(0), '0%')
})
test('covering charge as people type it', () => {
  for (const s of ['25000', '25,000', '₹ 25,000', 'Rs. 25000/-', 'INR 25000']) assert.equal(readFee(s), 25000, s)
  assert.equal(readFee(' '), null)
  for (const s of ['free', '0', '-5', '12.5', '9999999999']) assert.ok(Number.isNaN(readFee(s)), s)
  assert.equal(rupees(125000), '₹1,25,000')
})
test('only grown males stand at stud', () => {
  const h = (sex: string, born: string | null, gelding = false) => ({ sex, born, born_year_only: false, gelding })
  assert.equal(canStand(h('male', '2015-01-01', true)), false); assert.equal(kind(h('male', '2015-01-01', true)), 'Gelding'); assert.equal(kind(h('male', '2015-01-01')), 'Stallion'); assert.equal(kind(h('female', new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 10))), 'Filly')
  assert.equal(canStand(h('male', '2015-01-01')), true); assert.equal(canStand(h('male', null)), true)
  assert.equal(canStand(h('female', '2015-01-01')), false)
  assert.equal(canStand(h('male', new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 10))), false)
})
test('points and places', () => {
  assert.deepEqual(readPoint('26.268401,73.005899'), { lat: 26.27, lng: 73.01 })
  for (const s of ['', '26', '51.5,-0.1', '26.2,abc', '1e9,73']) assert.equal(readPoint(s), null, s)
  assert.equal(areaName({ taluka: 'Pali', district: 'Pali', state: 'Rajasthan' }), 'Pali, Rajasthan')
  const b = boxAround({ lat: 26, lng: 73 }, 100)
  assert.ok(b.north - 26 > 0.9 && b.north - 26 < 0.92 && b.east - 73 > b.north - 26)
})

test('only a Google Maps link is accepted', () => {
  assert.equal(readMapLink('My farm https://maps.app.goo.gl/AbC123?g_st=ic'), 'https://maps.app.goo.gl/AbC123?g_st=ic')
  assert.ok(readMapLink('https://www.google.com/maps/place/Pali/@25.77,73.32,12z'))
  for (const s of ['', 'my farm', 'http://maps.app.goo.gl/x', 'https://maps.app.goo.gl.evil.com/x', 'https://evil.com/maps', 'https://www.google.com/url?q=https://evil.com', 'https://goo.gl/abc', 'https://a@maps.google.com/x', 'javascript:alert(1)']) assert.equal(readMapLink(s), '', s)
})

test('state, district and taluka', () => {
  const a = areas({ state: 'Rajasthan', district: 'Pali', taluka: 'Nowhere' })
  assert.ok(a.states.includes('Gujarat') && a.districts.includes('Jodhpur') && a.talukas.includes('Sojat')); assert.equal(a.taluka, '')
  assert.deepEqual(areas({ state: 'constructor', district: 'x', taluka: '' }).districts, [])
  for (const state of a.states) for (const district of areas({ state, district: '', taluka: '' }).districts) for (const taluka of ['', ...areas({ state, district, taluka: '' }).talukas]) {
    const p = pointOf({ state, district, taluka }); assert.ok(p && p.lat > 6 && p.lat < 38 && p.lng > 67 && p.lng < 98, [state, district, taluka].join())
  }
  assert.equal(pointOf({ state: 'Rajasthan', district: 'Pune', taluka: '' }), null)
})
