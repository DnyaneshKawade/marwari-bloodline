'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { endOtherSessions, endSession, ip, startSession, tooMany } from '../auth'
import { readMapLink } from '../../domain/places'
import { backTo } from '../../domain/access'
import { cleanReason } from '../../domain/members'
import { later } from '../../domain/language'
import { approveMember } from '../answer'
import { can } from '../../domain/rights'
import { db } from '../db'
import { Say, type State, admin, lines, location, member, num, refuse, run, signedIn, text } from '../form'
import { freeEmail, getSignup } from '../google-login'
import { blockedSay } from '../blocked'
import { checkPassword, cleanEmail, cleanPhone, hashPassword } from '../password'
import { log } from '../records'

type NewMember = { password: string; email: string | null } | { google_sub: string; email: string }
/** One way in for every new member. They wait for admin, however they log in. */
async function join(f: FormData, by: NewMember) {
  const name = text(f, 'name'), farm = text(f, 'farm'), at = location(f), phone = cleanPhone(text(f, 'phone'))
  if (!name || !at.place) throw new Say('Enter your name, and choose your state, district and taluka.')
  if (!phone) throw new Say('Enter a 10-digit Indian mobile number.')
  if (await tooMany('reg:' + await ip(), 10)) throw new Say('Too many tries. Please wait 15 minutes.')
  const google = 'google_sub' in by
  // Thrown inside, so that a refused registration changes nobody else's email either.
  const taken = google ? later('This mobile number already has an account. Log in with it and your password, then connect Google in Settings.') : later('This mobile number or email already has an account. Log in instead.')
  const p = await db().begin(async t => {
    const email = google ? await freeEmail(t, by.email) : by.email
    const row = { name, farm, ...at, phone, contact: f.get('show') ? phone : null, ...by, email, email_verified: google && !!email }
    const [made] = await t<{ id: number }[]>`insert into people ${t(row)} on conflict do nothing returning id`
    if (!made) throw new Say(taken)
    return made
  })
  await startSession(p.id)
}

/** null when left empty. */
function typedEmail(f: FormData) {
  const s = text(f, 'email', 200), e = cleanEmail(s)
  if (s && !e) throw new Say('Enter a full email address, such as name@gmail.com, or leave it empty.')
  return e || null
}

export async function register(_: State, f: FormData) {
  return run(async () => {
    const pw = String(f.get('password') ?? '')
    if (pw.length < 8 || pw.length > 200) throw new Say('Use a password of at least 8 characters.')
    await join(f, { email: typedEmail(f), password: await hashPassword(pw) })
    return { to: '/' }
  })
}

/** The last step for somebody Google has confirmed. Who they are comes from our own record, never from the form. */
export async function registerGoogle(_: State, f: FormData) {
  return run(async () => {
    const s = await getSignup()
    if (!s) throw new Say('This took too long. Go to Log in and continue with Google again.')
    await join(f, { google_sub: s.google_sub, email: s.email })
    await db()`delete from signups where token_hash = ${s.token_hash}`
    return { to: '/' }
  })
}

export async function login(_: State, f: FormData) {
  return run(async () => {
    const typed = text(f, 'login', 200), phone = cleanPhone(typed), email = phone ? '' : cleanEmail(typed), pw = String(f.get('password') ?? '').slice(0, 200)
    if (!phone && !email) throw new Say('Enter your 10-digit mobile number or your email address.')
    if (await tooMany('in:' + (phone || email), 8) || await tooMany('ip:' + await ip(), 40)) throw new Say('Too many tries. Please wait 15 minutes.')
    const [p] = await db()<{ id: number; password: string | null; status: string; block_reason: string }[]>`select id, password, status, block_reason from people where ${phone ? db()`phone = ${phone}` : db()`lower(email) = ${email}`}`
    if (p && !p.password) throw new Say('This account uses Google. Press Continue with Google.')
    if (!p?.password || !(await checkPassword(pw, p.password))) throw new Say('The mobile number, email or password is not right.')
    if (p.status === 'blocked') throw new Say(...blockedSay(p.block_reason))
    await db()`delete from login_attempts where key = ${'in:' + (phone || email)}`
    await startSession(p.id)
    return { to: backTo(f.get('next')) }
  })
}

/** What others see about a member. The number is shown only when the member asks for it. */
export async function saveProfile(_: State, f: FormData) {
  return run(async () => {
    const me = await signedIn(), farm = text(f, 'farm'), at = location(f), show = !!f.get('show'), contact = show ? cleanPhone(text(f, 'contact')) : null
    if (!at.place) throw new Say('Choose your state, district and taluka.')
    if (show && !contact) throw new Say('Enter the 10-digit mobile number to show.')
    const about = lines(f, 'about', 800), since = text(f, 'founded'), founded = since ? +since : null, link = text(f, 'map_url', 900), map_url = readMapLink(link)
    if (founded !== null && (!/^\d{4}$/.test(since) || founded < 1500 || founded > new Date().getFullYear())) throw new Say('Enter the year the farm began as four digits, such as 1998.')
    if (link && !map_url) throw new Say('Paste a Google Maps link. In Google Maps, open your farm, press Share and copy the link.')
    const email = typedEmail(f)
    if (email && (await db()`select 1 from people where lower(email) = ${email} and id <> ${me.id}`).length) throw new Say('Another member already uses this email address.')
    // Admin checked this name at this place. For another one the mark does not count.
    const same = db()`farm = ${farm} and state = ${at.state} and district = ${at.district} and taluka = ${at.taluka}`
    await db()`update people set farm_check = case when ${same} then farm_check end, farm_checked_on = case when ${same} then farm_checked_on end, farm = ${farm}, about = ${about}, founded = ${founded}, map_url = ${map_url}, ${db()(at)}, contact = ${contact}, email_verified = email_verified and lower(email) is not distinct from ${email}, email = ${email} where id = ${me.id}`
    return { ok: 'Saved.' }
  })
}

/** A member who joined with Google has no password yet and sets the first one here. */
export async function savePassword(_: State, f: FormData) {
  return run(async () => {
    const me = await signedIn(), pw = String(f.get('password') ?? '')
    if (await tooMany('pw:' + me.id, 8)) throw new Say('Too many tries. Please wait 15 minutes.')
    const [p] = await db()<{ password: string | null }[]>`select password from people where id = ${me.id}`
    if (p.password && !(await checkPassword(String(f.get('old') ?? '').slice(0, 200), p.password))) throw new Say('Your present password is not right.')
    if (pw.length < 8 || pw.length > 200) throw new Say('Use a password of at least 8 characters.')
    await db()`update people set password = ${await hashPassword(pw)} where id = ${me.id}`
    await endOtherSessions(me.id)
    return { ok: 'Password saved. Other phones are logged out.' }
  })
}
export async function logout() { await endSession(); revalidatePath('/', 'layout'); redirect('/') }

export async function setMember(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'id'), status = text(f, 'status'), reason = status === 'blocked' ? cleanReason(text(f, 'reason', 200)) : ''
    if (!can(me, 'member') || (me.role !== 'admin' && status !== 'active')) throw new Say('Only admin can do this.')
    if (id === me.id) throw new Say('You cannot change your own account here.')
    if (status !== 'active' && status !== 'blocked') throw new Say('Choose what to do.')
    if (status === 'active') { await approveMember(me, id); return { ok: 'Member approved.' } }
    if (reason.length < 5) throw refuse('Write why this member is blocked. The member will read it.')
    await db().begin(async t => {
      const [p] = await t`update people set status = 'blocked', block_reason = ${reason}, helps = null, farm_check = null, farm_checked_on = null where id = ${id} and phone is not null returning name`
      if (!p) throw new Say('This member was not found.')
      await t`delete from sessions where person_id = ${id}`
      await log(t, me, null, `Blocked member ${p.name}: ${reason}`, id)
    })
    return { ok: 'Member blocked.' }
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
      await log(t, me, null, `Set a new password for ${p.name}`, id)
    })
    return { ok: 'New password set. Tell it to the member yourself.' }
  })
}
