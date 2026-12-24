'use server'
import { publicId } from '../../domain/access'
import { LIMITS, canBeCovered, dayWorks } from '../../domain/request'
import type { Horse } from '../../domain/types'
import { tooMany } from '../auth'
import { db } from '../db'
import { Say, type State, date, lines, member, num, run } from '../form'
import { apart } from '../queries/blocks'
import { log } from '../records'

/** The owner of a mare asks for a covering. */
export async function askCovering(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), stallion = num(f, 'stallion'), wanted = date(f, 'wanted', true)
    if (await tooMany('ask-cover:' + me.id, 30)) throw new Say('Too many tries. Please wait 15 minutes.')
    if (!dayWorks(wanted)) throw new Say('Choose a day from today up to about a year ahead.')
    await db().begin(async t => {
      // One at a time for each member, so that two quick presses cannot pass the limits.
      await t`select 1 from people where id = ${me.id} for update`
      const [s] = await t<Horse[]>`select * from horse_now where id = ${stallion} and at_stud and hold is null and owner_member`
      if (!s || !(await t`select 1 from people where id = ${s.owner_id} and status = 'active'`).length || await apart(me.id, s.owner_id!, t)) throw new Say('This stallion is not available for stud service now.')
      if (s.owner_id === me.id) throw new Say('This stallion is yours. Write the covering into its covering register.')
      const [m] = await t<Horse[]>`select * from horse_now where id = ${num(f, 'mare')} and owner_id = ${me.id}`
      if (!m || !canBeCovered(m)) throw new Say('Choose one of your mares.')
      const [n] = await t<{ open: number; day: number }[]>`select (count(*) filter (where status = 'pending'))::int as open, (count(*) filter (where created_at > now() - interval '1 day'))::int as day from covering_requests where by_id = ${me.id}`
      if (n.open >= LIMITS.open) throw new Say('{n} of your requests have no answer yet. Wait for those, or take one back.', { n: n.open })
      if (n.day >= LIMITS.day) throw new Say('You can send {n} requests in a day. Please try again tomorrow.', { n: LIMITS.day })
      const [last] = await t<{ status: string }[]>`select status from covering_requests where mare_id = ${m.id} and stallion_id = ${s.id} and (status = 'pending' or (status = 'declined' and decided_at > now() - make_interval(days => ${LIMITS.again}))) order by id desc limit 1`
      if (last?.status === 'pending') throw new Say('You have already asked for this mare. The stallion owner has not answered yet.')
      if (last) throw new Say('The owner declined this mare. You can ask again {n} days after that.', { n: LIMITS.again })
      await t`insert into covering_requests (mare_id, stallion_id, by_id, wanted_on, note, share_phone) values (${m.id}, ${s.id}, ${me.id}, ${wanted}, ${lines(f, 'note', 300)}, ${f.get('phone') === 'yes'})`
    })
    return { to: '/requests?sent' }
  })
}

/** The owner of the stallion says yes or no. Nobody else can, not even admin. */
export async function answerRequest(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), yes = f.get('answer') === 'yes'
    await db().begin(async t => {
      const [r] = await t<{ mare_id: number; stallion_id: number }[]>`update covering_requests r set status = ${yes ? 'accepted' : 'declined'}, reply = ${lines(f, 'reply', 300)}, reply_phone = ${yes && f.get('phone') === 'yes'}, decided_at = now()
        from horses s where r.id = ${num(f, 'id')} and r.status = 'pending' and s.id = r.stallion_id and s.owner_id = ${me.id} returning r.mare_id, r.stallion_id`
      if (!r) throw new Say('This was already answered. Refresh the page.')
      if (yes) await log(t, me, r.stallion_id, `Accepted a request to cover ${publicId(r.mare_id)}`)
    })
    return { ok: yes ? 'Accepted. It is now in the covering register, where you add the date once the mare is covered.' : 'Saved.' }
  })
}

/** Whoever asked can take the request back until it is answered. */
export async function dropRequest(_: State, f: FormData) {
  return run(async () => {
    const me = await member()
    if (!(await db()`delete from covering_requests where id = ${num(f, 'id')} and by_id = ${me.id} and status = 'pending' returning 1`).length) throw new Say('This was already answered. Refresh the page.')
    return { ok: 'Request taken back.' }
  })
}
