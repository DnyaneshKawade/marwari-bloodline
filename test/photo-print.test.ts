import test from 'node:test'
import assert from 'node:assert/strict'
import { SAME, SIZE, likeness, ready } from '../domain/photo-print.ts'

/** A made-up picture: soft spots, of which "from" to "to" is looked at, so that a cut one can be made. */
const picture = (seed: number, from = 0, to = 1, light = 1) => {
  const spots = Array.from({ length: 12 }, (_, i) => [1, 2, 3, 4].map(k => { const x = Math.sin(seed * 97 + i * 13.7 + k * 41.3) * 43758.5; return x - Math.floor(x) }))
  return ready(Uint8Array.from({ length: SIZE * SIZE }, (_, p) => {
    const x = from + (p % SIZE + 0.5) / SIZE * (to - from), y = from + (Math.floor(p / SIZE) + 0.5) / SIZE * (to - from)
    return Math.min(255, light * (30 + spots.reduce((s, [a, b, c, d]) => s + 90 * c * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (0.005 + d * 0.03)), 0)))
  }))
}
test('the same picture is known again when it is cut or lighter', () => {
  assert.ok(likeness(picture(1), picture(1)) > 0.999)
  assert.ok(likeness(picture(1), picture(1, 0.08, 0.93)) >= SAME); assert.ok(likeness(picture(1, 0.08, 0.93), picture(1)) >= SAME)
  assert.ok(likeness(picture(2), picture(2, 0, 1, 0.8)) >= SAME)
})
test('other pictures are not', () => { for (let i = 1; i < 20; i++) for (let j = i + 1; j < 20; j++) assert.ok(likeness(picture(i), picture(j)) < SAME, `${i} and ${j}`) })
test('a plain colour is like nothing', () => { const plain = () => ready(new Uint8Array(SIZE * SIZE).fill(120)); assert.equal(likeness(plain(), plain()), 0) })
