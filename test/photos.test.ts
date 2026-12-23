import test from 'node:test'
import assert from 'node:assert/strict'
import { emptySides, type Side } from '../domain/photos.ts'

const photos = (...sides: (Side | null)[]) => sides.map(side => ({ side }))
test('a slot for each side that has no photo', () => {
  assert.deepEqual(emptySides([]), ['left', 'right', 'front', 'back'])
  assert.deepEqual(emptySides(photos('left', 'back', null)), ['right', 'front'])
})
test('no more slots than there is room for', () => {
  assert.deepEqual(emptySides(photos(null, null, null)), ['left', 'right'])
  assert.deepEqual(emptySides(photos(null, null, null, null, null)), [])
})
