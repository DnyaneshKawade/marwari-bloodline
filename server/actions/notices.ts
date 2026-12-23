'use server'
import { today } from '../../domain/breeding'
import { LANGUAGES, isLanguage } from '../../domain/language'
import { NOTICE_MAX } from '../../domain/notices'
import { areas } from '../areas'
import { db } from '../db'
import { type State, admin, num, refuse, run, signedIn, text } from '../form'
import { log } from '../records'

const day = (v: string) => /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v

export async function addNotice(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), body = Object.fromEntries(Object.keys(LANGUAGES).filter(isLanguage).map(l => [l, text(f, 'body_' + l, NOTICE_MAX)]).filter(x => x[1]))
    if (!body.en || !body.hi) throw refuse('Write the notice in English and in Hindi.')
    const state = text(f, 'state'), from = text(f, 'from'), to = text(f, 'to')
    if (state && !areas({ state, district: '', taluka: '' }).state) throw refuse('Choose the state.')
    if (!day(from) || !day(to)) throw refuse('Choose the first and the last day.')
    if (to < from) throw refuse('The last day cannot be before the first day.')
    if (to < today()) throw refuse('The last day is over already.')
    await db().begin(async t => {
      await t`insert into notices (body, state, from_day, to_day) values (${t.json(body)}, ${state || null}, ${from}, ${to})`
      await log(t, me, null, `Wrote a notice for ${state || 'everybody'}, ${from} to ${to}: ${body.en}`)
    })
    return { to: '/notices' }
  })
}
export async function removeNotice(_: State, f: FormData) {
  return run(async () => {
    const me = await admin()
    await db().begin(async t => {
      const [n] = await t<{ en: string }[]>`delete from notices where id = ${num(f, 'id')} returning body->>'en' as en`
      if (!n) throw refuse('This notice is gone already.')
      await log(t, me, null, `Removed a notice: ${n.en}`)
    })
    return { ok: 'Saved.' }
  })
}
/** A member closes a notice for good. Someone who still waits for admin can do this too. */
export async function closeNotice(id: number) {
  const me = await signedIn()
  await db()`insert into closed_notices (notice_id, person_id) select id, ${me.id} from notices where id = ${Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : 0} on conflict do nothing`
}
