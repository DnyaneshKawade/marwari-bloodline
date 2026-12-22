import test from 'node:test'
import assert from 'node:assert/strict'
import { kind } from '../domain/breeding.ts'
import { areas, pointOf } from '../server/areas.ts'
import { areaName, readMapLink } from '../domain/places.ts'
import { canStand, readFee, rupees } from '../domain/stud.ts'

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
test('names of places', () => {
  assert.equal(areaName({ taluka: 'Pali', district: 'Pali', state: 'Rajasthan' }), 'Pali, Rajasthan')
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
