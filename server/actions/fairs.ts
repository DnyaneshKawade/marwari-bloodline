'use server'
import { daysWork } from '../../domain/fairs'
import { areas } from '../areas'
import { db } from '../db'
import { type State, admin, date, lines, num, refuse, run, text } from '../form'
import { log } from '../records'

/** Adds a fair, or corrects one. What owners chose it for follows the correction. */
export async function saveFair(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), id = f.get('id') ? num(f, 'id') : 0, name = text(f, 'name', 80), place = text(f, 'place'), state = areas({ state: text(f, 'state'), district: '', taluka: '' }).state, from = date(f, 'from', true), to = date(f, 'to', true) ?? from, note = lines(f, 'note', 600)
    if (!name || !place) throw refuse('Enter the name of the fair and the city.')
    if (!from || !to) throw refuse('Choose the first day.')
    if (!daysWork(from, to)) throw refuse('The last day must be after the first one, and within a month of it.')
    const row = { name, place, state, from_day: from, to_day: to, note }, year = +from.slice(0, 4)
    const at = await db().begin(async t => {
      const [twin] = await t`select 1 from fairs where lower(name) = lower(${name}) and extract(year from from_day) = ${year} and id <> ${id}`
      if (twin) throw refuse('This fair is already in the calendar for that year.')
      const [r] = id ? await t<{ id: number }[]>`update fairs set ${t(row)} where id = ${id} returning id` : await t<{ id: number }[]>`insert into fairs ${t(row)} returning id`
      if (!r) throw refuse('This fair was not found.')
      // Unless the horse already has the same record typed by hand.
      await t`update shows s set show = ${name}, place = ${place}, year = ${year} where fair_id = ${r.id} and not exists (select 1 from shows k where k.id <> s.id and k.horse_id = s.horse_id and k.show = ${name} and k.year = ${year} and k.class = s.class)`
      // Records that were typed before the fair was in the calendar belong to it.
      await t`update shows set fair_id = ${r.id} where fair_id is null and lower(show) = lower(${name}) and year = ${year}`
      await log(t, me, null, `${id ? 'Corrected' : 'Added'} the fair ${name}, ${place}, ${from} to ${to}`)
      return r.id
    })
    return id ? { ok: 'Saved.' } : { to: `/fairs/${at}` }
  })
}

export async function removeFair(_: State, f: FormData) {
  return run(async () => {
    const me = await admin()
    await db().begin(async t => {
      const [r] = await t<{ name: string; from_day: string }[]>`delete from fairs where id = ${num(f, 'id')} returning name, from_day`
      if (!r) throw refuse('This fair was not found.')
      await log(t, me, null, `Removed the fair ${r.name}, ${r.from_day}`)
    })
    return { to: '/fairs' }
  })
}
