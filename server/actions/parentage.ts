'use server'
import { canEdit } from '../../domain/access'
import { parentProblem } from '../../domain/breeding'
import { db } from '../db'
import { Say, type State, date, member, num, run } from '../form'
import { crowded, link, lockHorse, readParent } from '../records'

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
      if (h.dna === 'verified') await t`update horses set dna = 'sent' where id = ${id}` // the report must be checked against the new parent
    })
    return { to: '/horse/' + id }
  })
}
