import assert from 'node:assert/strict'
import test from 'node:test'
import { FEED, WALL, mix, nearTo, rankFeed, rankWall, tasteOf, type Entry, type Liked, type Shown } from '../domain/rank.ts'

const NOW = new Date('2026-06-15T12:00:00Z'), ago = (days: number) => new Date(+NOW - days * 86_400_000), OLD = new Date('2020-01-01')
const entry = (id: number, farm_id: number, days: number, more: Partial<Entry> = {}): Entry => ({ id, farm_id, at: ago(days), kind: 'photo', photo: true, colour: 'bay', type: 'Mare', joined: OLD, ...more })
const nothing = tasteOf([], [], [], 1), ids = (l: { id: number }[]) => l.map(x => x.id)
const like = (id: number, w: number, more: Partial<Liked> = {}): Liked => ({ id, w, owner_id: 1, colour: 'black', type: 'Stallion', ...more })
const horse = (id: number, farm_id: number, more: Partial<Shown> = {}): Shown => ({ id, farm_id, colour: 'c' + id, type: 'Mare', opened: 0, age: 100, dna: false, parents: 0, won: false, seen: false, luck: 0.5, ...more })

test('without any signs equal news stands newest first', () => assert.deepEqual(ids(rankFeed([entry(1, 1, 9), entry(2, 2, 1), entry(3, 3, 5)], nothing, null, NOW, 9)), [2, 3, 1]))
test('a farm that adds thirty horses at once does not fill the feed', () => {
  const many = Array.from({ length: 30 }, (_, i) => entry(100 + i, 1, 0.1)), top = rankFeed([...many, entry(1, 2, 2), entry(2, 3, 2), entry(3, 4, 3)], nothing, null, NOW, 8)
  for (const id of [1, 2, 3]) assert.ok(ids(top).includes(id)); assert.notEqual(top[1].farm_id, top[0].farm_id)
})
test('a show win stands before a mere new entry of the same day, and a win of last month does not', () => {
  assert.equal(rankFeed([entry(1, 1, 0, { kind: 'horse' }), entry(2, 2, 0.5, { kind: 'show' })], nothing, null, NOW, 2)[0].id, 2)
  assert.equal(rankFeed([entry(1, 1, 0, { kind: 'horse' }), entry(2, 2, 30, { kind: 'show' })], nothing, null, NOW, 2)[0].id, 1)
})
test('what came since the last visit stands before what was there then', () => {
  const l = [entry(1, 1, 3, { kind: 'post' }), entry(2, 2, 1)]
  assert.equal(rankFeed(l, nothing, null, NOW, 2)[0].id, 2); assert.equal(rankFeed([entry(1, 1, 2.1, { kind: 'show' }), entry(2, 2, 1.9)], nothing, ago(2), NOW, 2)[0].id, 2)
})
test('news of a new farm is lifted', () => assert.equal(rankFeed([entry(1, 1, 1), entry(2, 2, 2, { joined: ago(5) })], nothing, null, NOW, 2)[0].id, 2))
test('farms and families the member cares for come first', () => {
  const t = tasteOf([like(50, 3, { owner_id: 2 })], [], [], 1), kin = tasteOf([like(50, 2)], [], [{ foal_id: 3, parent_id: 50 }], 1)
  assert.equal(rankFeed([entry(1, 1, 1), entry(2, 2, 2)], t, null, NOW, 2)[0].id, 2); assert.equal(rankFeed([entry(4, 1, 1), entry(3, 2, 2)], kin, null, NOW, 2)[0].id, 3)
})
test('relatives are found: foal, parent and a shared parent, and a horse is not its own relative', () => {
  const near = nearTo(tasteOf([like(5, 2)], [], [{ foal_id: 5, parent_id: 1 }, { foal_id: 6, parent_id: 1 }, { foal_id: 7, parent_id: 5 }], 1), [1, 6, 7, 8])
  assert.ok(near.get(7)! > near.get(6)! && near.get(1)! > near.get(6)! && near.get(6)! > 0); assert.equal(near.get(8), 0)
  assert.equal(nearTo(tasteOf([], [], [{ foal_id: 5, parent_id: 1 }], 1), [5]).get(5), 0)
})
test('going on never changes what was shown, and waiting does not either', () => {
  const l = Array.from({ length: 80 }, (_, i) => entry(i, i % 7, (i * 37) % 40, { kind: ['photo', 'show', 'horse', 'post'][i % 4] })), all = ids(rankFeed(l, nothing, ago(3), NOW, 80))
  assert.deepEqual(ids(rankFeed(l, nothing, ago(3), NOW, 20)), all.slice(0, 20)); assert.deepEqual(ids(rankFeed(l, nothing, ago(3), new Date(+NOW + 9e6), 80)), all); assert.equal(new Set(all).size, 80)
})
test('suggested posts stand between, never two together, and none is lost', () => {
  const own = Array.from({ length: 9 }, (_, i) => i), { flow, left } = mix(own, ['a', 'b', 'c'])
  assert.deepEqual(flow, [0, 1, 2, 3, 'a', 4, 5, 6, 7, 'b', 8]); assert.deepEqual(left, ['c']); assert.deepEqual(mix([], ['a']), { flow: [], left: ['a'] })
  assert.deepEqual(mix(own.slice(0, FEED.every), ['a']).left, ['a'])
})
test('the wall spreads the farms, puts opened horses later and keeps every horse once', () => {
  const l = [...Array.from({ length: 20 }, (_, i) => horse(i, 1, { luck: 0.9 })), ...Array.from({ length: 10 }, (_, i) => horse(100 + i, 10 + i))], w = rankWall(l, nothing)
  assert.equal(new Set(ids(w)).size, 30); assert.ok(w.slice(0, 10).filter(h => h.farm_id === 1).length <= 5)
  assert.deepEqual(ids(rankWall([horse(1, 1, { seen: true }), horse(2, 2)], nothing)), [2, 1])
})
test('one member alone does not make a horse popular', () => {
  assert.deepEqual(ids(rankWall([horse(1, 1, { luck: 0.51 }), horse(2, 2, { opened: 1 })], nothing)), [1, 2]); assert.deepEqual(ids(rankWall([horse(1, 1, { luck: 0.51 }), horse(2, 2, { opened: 5 })], nothing)), [2, 1])
})
test('the wall has an upper limit', () => assert.equal(rankWall(Array.from({ length: 500 }, (_, i) => horse(i, i)), nothing).length, WALL.most))
test('a farm turned down stands lower, but never disappears', () => {
  const no = (n: number) => tasteOf([], [], [], 1, Array.from({ length: n }, (_, i) => ({ horse_id: 90 + i, farm_id: 1, kind: 'show' })))
  assert.deepEqual(ids(rankFeed([entry(1, 1, 1), entry(2, 2, 2)], no(1), null, NOW, 2)), [2, 1]); assert.deepEqual(ids(rankWall([horse(1, 1, { luck: 0.9 }), horse(2, 2)], no(1))), [2, 1])
  assert.equal(no(9).lessFarm.get(1), no(3).lessFarm.get(1)); assert.ok(no(9).lessKind.get('show')! > 0.5)
})
