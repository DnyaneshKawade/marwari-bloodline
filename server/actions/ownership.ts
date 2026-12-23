'use server'
import { canEdit } from '../../domain/access'
import { saleProblem } from '../../domain/breeding'
import { showDate } from '../../components/ui'
import { tooMany } from '../auth'
import { db } from '../db'
import { Say, type State, date, member, num, run, text } from '../form'
import { cleanPhone } from '../password'
import { moveOwner, undoMove } from '../ownership'
import { lockHorse, log, outsider, owners } from '../records'

/** A sale. A member who buys has to accept; anybody else gets the horse in their name and is invited to join. */
export async function changeOwner(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), name = text(f, 'name', 60), typed = text(f, 'phone'), phone = cleanPhone(typed), on = date(f, 'sold')
    if (!name) throw new Say("Enter the new owner's name.")
    if (typed && !phone) throw new Say("Enter the new owner's 10-digit mobile number.")
    if (!on) throw new Say('Enter the date of sale.')
    if (await tooMany('move:' + me.id, 20)) throw new Say('Too many tries. Please wait 15 minutes.')
    await db().begin(async t => {
      const h = await lockHorse(t, id), own = await owners(t, id), problem = saleProblem(on, own, h.born)
      if (!canEdit(me, h)) throw new Say('Only the current owner can transfer this horse.')
      if (problem === 'unborn') throw new Say('The date of sale cannot be before the birth of the horse.')
      if (problem === 'early') throw new Say('The date of sale cannot be before {date}, when the owner last changed.', { date: showDate(own.at(-1)!.from_date) })
      if ((await t`select 1 from claims where horse_id = ${id}`).length) throw new Say('An ownership claim is with admin.')
      const [to] = phone ? await t<{ id: number; name: string; status: string }[]>`select id, name, status from people where phone = ${phone}` : []
      if (to?.status === 'blocked') throw new Say('This number cannot receive a horse. Please contact admin.')
      if (to && to.id === h.owner_id) throw to.id === me.id ? new Say('This horse is already yours.') : new Say('{name} already owns this horse.', { name: to.name })
      if (to) {
        await t`insert into transfers (horse_id, from_id, to_id, sold_on) values (${id}, ${me.id}, ${to.id}, ${on}) on conflict (horse_id) do update set to_id = excluded.to_id, from_id = excluded.from_id, sold_on = excluded.sold_on, created_at = now()`
        await log(t, me, id, 'Transfer sent to ' + to.name)
        return
      }
      const buyer = (await outsider(t, name, { place: text(f, 'place', 80) }))!
      if (buyer === h.owner_id) throw new Say('{name} already owns this horse.', { name })
      await moveOwner(t, h, buyer, on)
      await t`insert into sales (horse_id, by_id, to_id, phone) values (${id}, ${me.id}, ${buyer}, ${phone || null})`
      await log(t, me, id, `Sold to ${name} on ${on}`)
    })
    return { to: '/horse/' + id }
  })
}

/** For a mistake: possible until the new owner has accepted. */
export async function undoSale(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    await db().begin(async t => {
      const h = await lockHorse(t, id), [s] = await t<{ by_id: number; to_id: number }[]>`select by_id, to_id from sales where horse_id = ${id}`
      if (!s || s.to_id !== h.owner_id || (s.by_id !== me.id && me.role !== 'admin')) throw new Say('This sale can no longer be undone.')
      await undoMove(t, h)
      await log(t, me, id, 'Sale undone')
    })
    return { ok: 'The sale was undone.' }
  })
}

export async function cancelTransfer(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    await db().begin(async t => {
      const [x] = await t`delete from transfers where horse_id = ${id} and (from_id = ${me.id} or ${me.role === 'admin'}) returning 1`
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
