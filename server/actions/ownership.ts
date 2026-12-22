'use server'
import { isOwner } from '../../domain/access'
import { tooMany } from '../auth'
import { db } from '../db'
import { Say, type State, member, num, run, text } from '../form'
import { cleanPhone } from '../password'
import { lockHorse, log } from '../records'

export async function sendTransfer(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), phone = cleanPhone(text(f, 'phone'))
    if (!phone) throw new Say("Enter the new owner's 10-digit mobile number.")
    if (await tooMany('move:' + me.id, 20)) throw new Say('Too many tries. Please wait 15 minutes.')
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!isOwner(me, h)) throw new Say('Only the current owner can transfer this horse.')
      const [to] = await t<{ id: number; name: string }[]>`select id, name from people where phone = ${phone} and status = 'active'`
      if (!to) throw new Say('No approved member has this number. Ask the new owner to register first.')
      if (to.id === me.id) throw new Say('This horse is already yours.')
      await t`insert into transfers (horse_id, from_id, to_id) values (${id}, ${me.id}, ${to.id}) on conflict (horse_id) do update set to_id = excluded.to_id, from_id = excluded.from_id, created_at = now()`
      await log(t, me, id, 'Transfer sent to ' + to.name)
    })
    return { to: '/horse/' + id }
  })
}

export async function cancelTransfer(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    await db().begin(async t => {
      const [x] = await t`delete from transfers where horse_id = ${id} and from_id = ${me.id} returning 1`
      if (x) await log(t, me, id, 'Transfer cancelled')
    })
    return { ok: 'Transfer cancelled.' }
  })
}

export async function claimHorse(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (h.owner_member || h.hold) throw new Say('This horse cannot be claimed.')
      const [c] = await t`insert into claims values (${id}, ${me.id}) on conflict do nothing returning 1`
      if (!c) throw new Say('A claim for this horse is already with admin.')
      await log(t, me, id, 'Claimed as owner')
    })
    return { ok: 'Sent. Admin will check it and may ask for papers.' }
  })
}
