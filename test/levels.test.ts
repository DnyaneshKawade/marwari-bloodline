import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BADGES, LEVELS, UNCHECKED_MOST, earned, levelOf, pointsOf } from '../domain/levels.ts'

const none = { horses: 0, full: 0, parents: 0, dna: 0, shows: 0, answers: 0 }
test('a new member is a beginner, and the first horses bring the next level', () => {
  assert.equal(levelOf(pointsOf(none)).name, 'Beginner')
  assert.equal(levelOf(pointsOf({ ...none, horses: 2, full: 2 })).name, 'Contributor')
  assert.deepEqual(levelOf(10).next, { name: 'Contributor', left: 20, done: 10, all: 30 })
})
test('horses that nobody checked never bring the upper levels', () => {
  assert.equal(pointsOf({ ...none, horses: 5000, full: 5000 }), UNCHECKED_MOST)
  assert.equal(levelOf(UNCHECKED_MOST).name, 'Active contributor')
  assert.equal(levelOf(pointsOf({ ...none, horses: 20, full: 20, parents: 15 })).name, 'Top contributor')
})
test('each level begins exactly at its points, and the last has no next', () => {
  for (const [i, l] of LEVELS.entries()) { assert.equal(levelOf(l.from).at, i); if (i) assert.equal(levelOf(l.from - 1).at, i - 1) }
  assert.equal(levelOf(1e6).next, null)
})
test('badges come with the work', () => {
  assert.deepEqual(earned(none), [])
  assert.deepEqual(earned({ ...none, horses: 10, answers: 9 }).map(b => b.name), ['First horse', 'Ten horses'])
  assert.equal(earned({ horses: 10, full: 0, parents: 5, dna: 1, shows: 1, answers: 10 }).length, BADGES.length)
})
