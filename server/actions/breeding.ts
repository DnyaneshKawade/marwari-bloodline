'use server'
import { canEdit, publicId } from '../../domain/access'
import { MIN_MARE_DAYS, MIN_STALLION_DAYS, ageOn, days, ownerOn, today } from '../../domain/breeding'
import { db } from '../db'
import { Say, type State, date, member, num, run } from '../form'
import { lockHorse, log, owners, readParent } from '../records'

export async function setInFoal(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), covered = date(f, 'covered')
    if (!covered) throw new Say('Enter the covering date.')
    if (days(covered, today()) > 400) throw new Say('That covering was more than 13 months ago. Add the foal instead.')
    await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)`
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      if (h.sex !== 'female' || h.late) throw new Say('Only a mare or filly can be in foal.')
      const age = ageOn(h, covered)
      if (age !== null && age < MIN_MARE_DAYS) throw new Say('{name} was under 30 months old on that date.', { name: h.name })
      const s = await readParent(t, me, f, 'stallion', 'male')
      if (!s) throw new Say('Choose the stallion.')
      if (s.id && (await t`select 1 from horses where id = ${s.id} and gelding`).length) throw new Say('{name} is a gelding.', { name: s.name })
      const sAge = ageOn(s, covered)
      if (sAge !== null && sAge < MIN_STALLION_DAYS) throw new Say('{name} was too young on that date.', { name: s.name })
      const stallion = s.add ? await s.add() : s.id, by = ownerOn(await owners(t, stallion), covered), status = by === me.id ? 'verified' : 'pending'
      await t`insert into pregnancies values (${id}, ${stallion}, ${covered}, ${status}, ${by}) on conflict (mare_id) do update set stallion_id = excluded.stallion_id, covered_on = excluded.covered_on, status = excluded.status, approver_id = excluded.approver_id`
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
