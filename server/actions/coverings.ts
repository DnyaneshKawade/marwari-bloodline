'use server'
import { canEdit, publicId } from '../../domain/access'
import { ownerOn } from '../../domain/breeding'
import { tooMany } from '../auth'
import { checkAges, checkDay, settleFoals } from '../coverings'
import { db } from '../db'
import { Say, type State, date, member, num, run } from '../form'
import { lockHorse, log, owners, readParent } from '../records'

/** The owner of the stallion writes a covering down, and the owner of the mare is asked. */
export async function recordCovering(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), covered = date(f, 'covered')
    checkDay(covered)
    if (me.role !== 'admin' && await tooMany('cover:' + me.id, 60)) throw new Say('Too many tries. Please wait 15 minutes.')
    const done = await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)`
      const s = await lockHorse(t, id), admin = me.role === 'admin'
      if (s.sex !== 'male' || s.gelding) throw new Say('Only a stallion or colt can cover a mare.')
      if (!canEdit(me, s)) throw new Say('Only the owner can do this.')
      if (!admin && ownerOn(await owners(t, id), covered) !== me.id) throw new Say('{name} was not yours on that date.', { name: s.name })
      const m = await readParent(t, me, f, 'mare', 'female')
      if (!m) throw new Say('Choose the mare.')
      checkAges(m, s, covered)
      const mare = m.add ? await m.add() : m.id
      const [old] = await t`select 1 from coverings where mare_id = ${mare} and stallion_id = ${id} and covered_on = ${covered} and status <> 'rejected'`
      if (old) throw new Say('This covering is already in the register.')
      const by = ownerOn(await owners(t, mare), covered)
      // Nobody else can confirm for a mare whose owner is not a member, so what admin writes down counts.
      const sure = by === me.id || (admin && !(by && (await t`select 1 from people where id = ${by} and phone is not null`).length))
      await t`insert into coverings (mare_id, stallion_id, covered_on, status, approver_id, recorded_by, decided_at) values (${mare}, ${id}, ${covered}, ${sure ? 'verified' : 'pending'}, ${by}, ${me.id}, ${sure ? new Date() : null})
        on conflict (mare_id, stallion_id, covered_on) do update set status = excluded.status, approver_id = excluded.approver_id, recorded_by = excluded.recorded_by, created_at = now(), decided_at = excluded.decided_at`
      if (sure) await settleFoals(t, mare, id)
      await log(t, me, id, `Covered ${m.name} (${publicId(mare)}) on ${covered}`); await log(t, me, mare, `Covered by ${s.name} (${publicId(id)}) on ${covered}`)
      return sure
    })
    return { ok: done ? 'Covering saved.' : 'Covering saved. The mare owner is asked to confirm it.' }
  })
}

/** A covering that both owners confirmed stays. Admin can take out a wrong one. */
export async function removeCovering(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), covering = num(f, 'covering')
    await db().begin(async t => {
      const s = await lockHorse(t, id)
      if (!canEdit(me, s)) throw new Say('Only the owner can do this.')
      const [c] = await t<{ mare_id: number; covered_on: string }[]>`delete from coverings where id = ${covering} and stallion_id = ${id} and (status <> 'verified' or ${me.role === 'admin'}) returning mare_id, covered_on`
      if (!c) throw new Say('Both owners confirmed this covering, so only admin can remove it.')
      await log(t, me, id, `Removed the covering of ${publicId(c.mare_id)} on ${c.covered_on}`); await log(t, me, c.mare_id, `Removed the covering by ${publicId(id)} on ${c.covered_on}`)
    })
    return { ok: 'Covering removed.' }
  })
}
