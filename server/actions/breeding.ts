'use server'
import { canEdit, publicId } from '../../domain/access'
import { ownerOn } from '../../domain/breeding'
import { agree, checkAges, checkDay, settleFoals } from '../coverings'
import { db } from '../db'
import { Say, type State, date, member, num, run } from '../form'
import { lockHorse, log, owners, readParent } from '../records'

export async function setInFoal(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), covered = date(f, 'covered')
    checkDay(covered)
    await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)`
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      if (h.sex !== 'female' || h.late) throw new Say('Only a mare or filly can be in foal.')
      const s = await readParent(t, me, f, 'stallion', 'male')
      if (!s) throw new Say('Choose the stallion.')
      if (s.id && (await t`select 1 from horses where id = ${s.id} and gelding`).length) throw new Say('{name} is a gelding.', { name: s.name })
      checkAges(h, s, covered)
      const stallion = s.add ? await s.add() : s.id, by = ownerOn(await owners(t, stallion), covered), own = by === me.id
      // The covering may already be in the register, written down by the stallion owner. This is then the mare owner's yes.
      const [known] = await t`select 1 from coverings where mare_id = ${id} and stallion_id = ${stallion} and covered_on = ${covered} and status <> 'rejected' and (status = 'verified' or approver_id = ${me.id})`
      const status = own || known ? 'verified' : 'pending'
      await t`insert into pregnancies values (${id}, ${stallion}, ${covered}, ${status}, ${by}) on conflict (mare_id) do update set stallion_id = excluded.stallion_id, covered_on = excluded.covered_on, status = excluded.status, approver_id = excluded.approver_id`
      if (status === 'verified') { await agree(t, id, stallion, covered, me.id); await settleFoals(t, id, stallion) }
      await log(t, me, id, `In foal to ${s.name} (${publicId(stallion)}), covered ${covered}`)
    })
    return { to: '/horse/' + id }
  })
}

export async function clearInFoal(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    await db().begin(async t => {
      if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
      await t`delete from pregnancies where mare_id = ${id}`
      await log(t, me, id, 'Removed in foal')
    })
    return { to: '/horse/' + id }
  })
}
