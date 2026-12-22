'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { endSession, ip, startSession, tooMany } from '../auth'
import { db } from '../db'
import { Say, type State, admin, num, place, run, signedIn, text } from '../form'
import { checkPassword, cleanPhone, hashPassword } from '../password'
import { log } from '../records'

export async function register(_: State, f: FormData) {
  return run(async () => {
    const name = text(f, 'name'), farm = text(f, 'farm'), at = await place(f), phone = cleanPhone(text(f, 'phone')), pw = String(f.get('password') ?? '')
    if (!name || !at.name) throw new Say('Enter your name and your village or city.')
    if (!phone) throw new Say('Enter a 10-digit Indian mobile number.')
    if (pw.length < 8 || pw.length > 200) throw new Say('Use a password of at least 8 characters.')
    if (await tooMany('reg:' + await ip(), 10)) throw new Say('Too many tries. Please wait 15 minutes.')
    const [p] = await db()<{ id: number }[]>`insert into people (name, farm, place, place_id, phone, contact, password) values (${name}, ${farm}, ${at.name}, ${at.id}, ${phone}, ${f.get('show') ? phone : null}, ${await hashPassword(pw)}) on conflict (phone) do nothing returning id`
    if (!p) throw new Say('This mobile number already has an account. Log in instead.')
    await startSession(p.id)
    return { to: '/' }
  })
}

export async function login(_: State, f: FormData) {
  return run(async () => {
    const phone = cleanPhone(text(f, 'phone')), pw = String(f.get('password') ?? '').slice(0, 200)
    if (await tooMany('in:' + phone, 8) || await tooMany('ip:' + await ip(), 40)) throw new Say('Too many tries. Please wait 15 minutes.')
    const [p] = await db()<{ id: number; password: string; status: string }[]>`select id, password, status from people where phone = ${phone}`
    if (!p || !(await checkPassword(pw, p.password))) throw new Say('The mobile number or password is not right.')
    if (p.status === 'blocked') throw new Say('This account is blocked. Please contact admin.')
    await db()`delete from login_attempts where key = ${'in:' + phone}`
    await startSession(p.id)
    return { to: '/' }
  })
}

/** What others see about a member. The number is shown only when the member asks for it. */
export async function saveProfile(_: State, f: FormData) {
  return run(async () => {
    const me = await signedIn(), farm = text(f, 'farm'), at = await place(f), show = !!f.get('show'), contact = show ? cleanPhone(text(f, 'contact')) : null
    if (!at.name) throw new Say('Enter your village or city.')
    if (show && !contact) throw new Say('Enter the 10-digit mobile number to show.')
    await db()`update people set farm = ${farm}, place = ${at.name}, place_id = ${at.id}, contact = ${contact} where id = ${me.id}`
    return { ok: 'Saved.' }
  })
}

export async function logout() { await endSession(); revalidatePath('/', 'layout'); redirect('/') }

export async function setMember(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), id = num(f, 'id'), status = text(f, 'status')
    if (id === me.id) throw new Say('You cannot change your own account here.')
    if (status !== 'active' && status !== 'blocked') throw new Say('Choose what to do.')
    await db().begin(async t => {
      const [p] = await t`update people set status = ${status} where id = ${id} and phone is not null returning name`
      if (!p) throw new Say('This member was not found.')
      if (status === 'blocked') await t`delete from sessions where person_id = ${id}`
      await log(t, me, null, `${status === 'active' ? 'Approved' : 'Blocked'} member ${p.name}`)
    })
    return { ok: status === 'active' ? 'Member approved.' : 'Member blocked.' }
  })
}

export async function resetPassword(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), id = num(f, 'id'), pw = String(f.get('password') ?? '')
    if (pw.length < 8 || pw.length > 200) throw new Say('Use a password of at least 8 characters.')
    const hashed = await hashPassword(pw)
    await db().begin(async t => {
      const [p] = await t`update people set password = ${hashed} where id = ${id} and phone is not null returning name`
      if (!p) throw new Say('This member was not found.')
      await t`delete from sessions where person_id = ${id}`
      await log(t, me, null, `Set a new password for ${p.name}`)
    })
    return { ok: 'New password set. Tell it to the member yourself.' }
  })
}
