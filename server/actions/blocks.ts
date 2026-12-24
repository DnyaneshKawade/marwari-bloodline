'use server'
import { MEMBER_REASONS } from '../../domain/reports'
import { tooMany } from '../auth'
import { db } from '../db'
import { Say, type State, lines, member, num, run, text } from '../form'
import { between } from '../queries/blocks'
import { log } from '../records'

/** Block a member, or take it back. The other one is not told. */
export async function setBlock(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), other = num(f, 'member')
    if (f.get('block') !== 'yes') { await db()`delete from blocks where person_id = ${me.id} and blocked_id = ${other}`; return {} }
    if (!(await between(me.id, other)).can) throw new Say('This member was not found.')
    await db().begin(async t => {
      await t`insert into blocks (person_id, blocked_id) values (${me.id}, ${other}) on conflict do nothing`
      await t`delete from follows where (follower_id = ${me.id} and farm_id = ${other}) or (follower_id = ${other} and farm_id = ${me.id})`
      await t`delete from covering_requests r using horses s where s.id = r.stallion_id and r.status = 'pending' and ((r.by_id = ${other} and s.owner_id = ${me.id}) or (r.by_id = ${me.id} and s.owner_id = ${other}))`
    })
    return {}
  })
}

/** Tell admin about a member. Only admin reads it, not the helpers. */
export async function reportMember(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), about = num(f, 'member'), reason = text(f, 'reason')
    if (!MEMBER_REASONS.includes(reason)) throw new Say('Choose what is wrong.')
    if (!(await between(me.id, about)).can) throw new Say('This member was not found.')
    if (await tooMany('report-member:' + me.id, 10, 1440)) throw new Say('Too many tries. Please try again tomorrow.')
    await db().begin(async t => {
      const [r] = await t`insert into member_reports (about_id, person_id, reason, note) values (${about}, ${me.id}, ${reason}, ${lines(f, 'note', 600)}) on conflict (about_id, person_id) where open do nothing returning 1`
      if (!r) throw new Say('Admin already has your report about this member.')
      await log(t, me, null, 'Reported a member: ' + reason, about)
    })
    return { ok: 'Sent. Admin will look into it.' }
  })
}
