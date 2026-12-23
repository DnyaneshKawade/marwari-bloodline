'use server'
import { canEdit } from '../../domain/access'
import { today } from '../../domain/breeding'
import { hasBegun } from '../../domain/fairs'
import { SHOW_CLASSES, SHOW_RESULTS } from '../../domain/shows'
import { db } from '../db'
import { Say, type State, member, num, run, text } from '../form'
import { getFair } from '../queries/fairs'
import { lockHorse, log } from '../records'

export async function addShow(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), cls = text(f, 'class'), result = text(f, 'result'), chosen = text(f, 'fair'), fair = chosen && chosen !== 'other' ? await getFair(num(f, 'fair')) : null
    if (chosen && chosen !== 'other' && (!fair || !hasBegun(fair, today()))) throw new Say('Choose the show from the list again.')
    const { show, place, y } = fair ? { show: fair.name, place: fair.place, y: +fair.from_day.slice(0, 4) } : { show: text(f, 'show', 80), place: text(f, 'place'), y: num(f, 'year') }
    if (!show) throw new Say('Enter the name of the show.')
    if (y < 1950 || y > +today().slice(0, 4)) throw new Say('Enter the year of the show as four digits, such as 2023.')
    if (!SHOW_CLASSES.includes(cls) || !SHOW_RESULTS.includes(result)) throw new Say('Choose the class and the result.')
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      if (h.born && y < +h.born.slice(0, 4)) throw new Say('{name} was not born yet in {year}.', { name: h.name, year: y })
      const [r] = await t`insert into shows (horse_id, show, place, year, class, result, fair_id, status, added_by) values (${id}, ${show}, ${place}, ${y}, ${cls}, ${result}, ${fair?.id ?? null}, ${me.role === 'admin' ? 'verified' : 'pending'}, ${me.id}) on conflict do nothing returning 1`
      if (!r) throw new Say('This show and class are already recorded for this horse.')
      await log(t, me, id, `Added show record: ${result}, ${cls}, ${show} ${y}`)
    })
    return { ok: me.role === 'admin' ? 'Show record added.' : 'Show record added. It shows as not verified until admin checks it.' }
  })
}

export async function removeShow(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    await db().begin(async t => {
      if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
      const [r] = await t`delete from shows where id = ${num(f, 'show')} and horse_id = ${id} returning show, year, class, result`
      if (r) await log(t, me, id, `Removed show record: ${r.result}, ${r.class}, ${r.show} ${r.year}`)
    })
    return { ok: 'Show record removed.' }
  })
}
