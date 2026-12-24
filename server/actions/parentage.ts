'use server'
import { canEdit, mayChangeParent } from '../../domain/access'
import { parentProblem } from '../../domain/breeding'
import { settleSire } from '../coverings'
import { type Tx, db } from '../db'
import { Say, type State, date, member, num, run } from '../form'
import { crowded, link, lockHorse, log, readParent } from '../records'

type Old = { parent_id: number; status: string; approver_id: number | null; name: string }
const parentNow = async (t: Tx, foal: number, role: 'sire' | 'dam') => (await t<Old[]>`select g.parent_id, g.status, g.approver_id, p.name from parentage g join horses p on p.id = g.parent_id where foal_id = ${foal} and role = ${role}`)[0]
const locked = () => new Say('This parent was verified by its owner, so only admin can change or remove it.')

/** Names a parent, in place of the one that is recorded when there is one. */
export async function setParent(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), role = f.get('role') === 'dam' ? 'dam' : 'sire', covered = role === 'sire' ? date(f, 'covered') : null
    await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)`
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      const old = await parentNow(t, id, role), stands = old && old.status !== 'rejected'
      if (old && !mayChangeParent(me, old)) throw locked()
      const p = await readParent(t, me, f, 'parent', role === 'sire' ? 'male' : 'female')
      if (!p) throw new Say('Choose a horse, or add one that is not in the list.')
      if (stands && p.id === old.parent_id && !covered) return
      const bad = parentProblem(h, role === 'sire' ? p : null, role === 'dam' ? p : null, covered)
      if (bad) throw new Say(...bad)
      if (stands && p.id !== old.parent_id) await log(t, me, id, `Removed ${old.name} as ${role}`)
      await link(t, me, h, role, p, covered, role === 'dam' && !!(await crowded(t, p, h, id)))
      await settleSire(t, id)
      if (h.dna === 'verified') await t`update horses set dna = 'sent' where id = ${id}` // the report must be checked against the new parent
    })
    return { to: '/horse/' + id }
  })
}

/** Takes a wrong parent away. */
export async function removeParent(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), role = f.get('role') === 'dam' ? 'dam' : 'sire'
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      const g = await parentNow(t, id, role)
      if (!g) return
      if (!mayChangeParent(me, g)) throw locked()
      await t`delete from parentage where foal_id = ${id} and role = ${role}`
      if (h.dna === 'verified') await t`update horses set dna = 'sent' where id = ${id}`
      await log(t, me, id, `Removed ${g.name} as ${role}`)
    })
    return { ok: 'Parent removed.' }
  })
}
