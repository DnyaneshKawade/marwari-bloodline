'use server'
import { REPORT_REASONS } from '../../domain/reports'
import { canSee } from '../../domain/access'
import { db } from '../db'
import { Say, type State, member, num, run, text } from '../form'
import { lockHorse, log } from '../records'

/** Any member can tell admin that a record is wrong. */
export async function reportHorse(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), reason = text(f, 'reason'), note = text(f, 'note', 400)
    if (!REPORT_REASONS.includes(reason)) throw new Say('Choose what is wrong.')
    await db().begin(async t => {
      if (!canSee(me, await lockHorse(t, id))) throw new Say('This horse was not found.')
      const [r] = await t`insert into reports (horse_id, person_id, reason, note) values (${id}, ${me.id}, ${reason}, ${note}) on conflict (horse_id, person_id) where open do nothing returning 1`
      if (!r) throw new Say('Admin already has your report on this horse.')
      await log(t, me, id, 'Reported: ' + reason)
    })
    return { ok: 'Sent. Admin will check this record.' }
  })
}
