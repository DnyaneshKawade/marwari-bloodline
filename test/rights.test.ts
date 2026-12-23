import assert from 'node:assert/strict'
import test from 'node:test'
import { canSee } from '../domain/access.ts'
import { HELPS, RIGHTS, can, type Helps, type Right } from '../domain/rights.ts'
import type { Horse } from '../domain/types.ts'

const who = (role: 'member' | 'admin', helps: Helps | null = null, status: 'new' | 'active' = 'active') => ({ id: 7, name: '', farm: '', look: null, role, helps, status })
const may = (me: ReturnType<typeof who> | null) => RIGHTS.filter(r => can(me, r))

test('each role answers its own questions and no others', () => {
  assert.deepEqual(may(who('admin')), [...RIGHTS])
  assert.deepEqual(may(who('member', 'helper')), ['member', 'hold', 'show', 'report'])
  assert.deepEqual(may(who('member', 'dna')), ['dna'])
  assert.deepEqual(may(who('member')), [])
  assert.deepEqual(may(null), [])
})
test('an account that is not approved has no rights', () => {
  for (const h of Object.keys(HELPS) as Helps[]) assert.deepEqual(may(who('member', h, 'new')), [])
  assert.deepEqual(may(who('admin', null, 'new')), [])
})
test('ownership is never decided by a helper', () => assert.ok(Object.values(HELPS).every(h => !(h.rights as readonly Right[]).includes('claim'))))
test('only those who check held horses can see them', () => {
  const held = { hold: 'May be a duplicate', owner_id: 1, listed_by: 2, owner_member: true } as Horse
  assert.deepEqual([who('admin'), who('member', 'helper'), who('member', 'dna'), who('member'), null].map(m => canSee(m, held)), [true, true, false, false, false])
})
