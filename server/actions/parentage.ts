'use server'
import { canEdit } from '../../domain/access'
import { parentProblem } from '../../domain/breeding'
import { settleSire } from '../coverings'
import { db } from '../db'
import { Say, type State, date, member, num, run } from '../form'
import { crowded, link, lockHorse, log, readParent } from '../records'

export async function addParent(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), role = f.get('role') === 'dam' ? 'dam' : 'sire', covered = role === 'sire' ? date(f, 'covered') : null
    await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)`
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      const [old] = await t`select 1 from parentage where foal_id = ${id} and role = ${role} and status <> 'rejected'`
      if (old) throw new Say(role === 'sire' ? 'The sire is already recorded. Ask admin if it is wrong.' : 'The dam is already recorded. Ask admin if it is wrong.')
      const p = await readParent(t, me, f, 'parent', role === 'sire' ? 'male' : 'female')
      if (!p) throw new Say('Choose a horse, or add one that is not in the list.')
      const bad = parentProblem(h, role === 'sire' ? p : null, role === 'dam' ? p : null, covered)
      if (bad) throw new Say(...bad)
      await link(t, me, h, role, p, covered, role === 'dam' && !!(await crowded(t, p, h, id)))
      await settleSire(t, id)
      if (h.dna === 'verified') await t`update horses set dna = 'sent' where id = ${id}` // the report must be checked against the new parent
    })
    return { to: '/horse/' + id }
  })
}

/** Takes a wrong parent away. What another owner has confirmed can only be undone by admin. */
export async function removeParent(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), role = f.get('role') === 'dam' ? 'dam' : 'sire'
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      const [g] = await t<{ status: string; approver_id: number | null; name: string }[]>`select g.status, g.approver_id, p.name from parentage g join horses p on p.id = g.parent_id where foal_id = ${id} and role = ${role}`
      if (!g) return
      if (g.status === 'verified' && g.approver_id !== me.id && me.role !== 'admin') throw new Say('This parent was verified by its owner, so only admin can remove it.')
      await t`delete from parentage where foal_id = ${id} and role = ${role}`
      if (h.dna === 'verified') await t`update horses set dna = 'sent' where id = ${id}`
      await log(t, me, id, `Removed ${g.name} as ${role}`)
    })
    return { ok: 'Parent removed.' }
  })
}
