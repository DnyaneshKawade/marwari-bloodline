import 'server-only'
import { createHash, randomInt } from 'node:crypto'
import { cookies } from 'next/headers'
import { CODE, LETTERS } from '../domain/code'
import type { Me } from '../domain/types'
import { AFTER, BLOCKED, MAILED, SIGNUP, hashToken, ip, newToken, shortCookie, startSession, tooMany } from './auth'
import { db, type Tx } from './db'
import { Say } from './form'
import { freeEmail } from './free-email'
import { getT } from './language'
import { mailReady, sendMail } from './mail'

// This must stay out of server/actions: anything exported there can be called by a browser.

const hashCode = (token: string, code: string) => createHash('sha256').update(`${token} ${code}`).digest('hex')

/** Sends a code. Whoever asks learns nothing about whether this email has an account. */
export async function mailCode(email: string, next: string, me: Me | null) {
  if (!mailReady) throw new Say('Login by email is not ready yet. Continue with Google.')
  if (await tooMany('mail:' + email, LETTERS.address, 60) || await tooMany('mailip:' + await ip(), LETTERS.from, 60)) throw new Say('Too many codes were sent. Please wait an hour, or continue with Google.')
  if (await tooMany('mailday', LETTERS.day, 1440)) throw new Say('Too many codes were sent. Please wait an hour, or continue with Google.')
  const token = newToken(), code = String(randomInt(10 ** CODE.digits)).padStart(CODE.digits, '0'), t = await getT(), sql = db()
  await sql`delete from login_codes where expires_at < now()`
  await sql`insert into login_codes (token_hash, email, code_hash, person_id, next, expires_at) values (${hashToken(token)}, ${email}, ${hashCode(token, code)}, ${me?.id ?? null}, ${next}, now() + make_interval(mins => ${CODE.minutes}))`
  try {
    await sendMail(email, t('{code} is your Marwari Studbook code', { code }), [t('Your code is {code}.', { code }), t('It works for {n} minutes. Never tell it to anybody, not even to admin.', { n: CODE.minutes }), t('If you did not ask for it, you can ignore this email.')].join('\n\n'))
  } catch (e) {
    console.error('mail', (e as { responseCode?: number }).responseCode ?? '', (e as Error).message)
    throw new Say('The email could not be sent. Check the address, or continue with Google.')
  }
  ;(await cookies()).set(MAILED, token, { ...shortCookie, maxAge: CODE.minutes * 60 })
}

type Mailed = { email: string; person_id: number | null; next: string }
/** The email that this browser is waiting for a code for. */
export async function getMailed(): Promise<Mailed | null> {
  const t = (await cookies()).get(MAILED)?.value
  return t ? (await db()<Mailed[]>`select email, person_id, next from login_codes where token_hash = ${hashToken(t)} and expires_at > now() and tries < ${CODE.tries}`)[0] ?? null : null
}

/** Counts the try first, so that many at once are not more than the number allowed. The right code works once. */
async function useCode(code: string): Promise<Mailed> {
  const jar = await cookies(), token = jar.get(MAILED)?.value ?? '', sql = db()
  const [r] = await sql<(Mailed & { code_hash: string })[]>`update login_codes set tries = tries + 1 where token_hash = ${hashToken(token)} and expires_at > now() and tries < ${CODE.tries} returning email, person_id, next, code_hash`
  if (!r) throw new Say('This code no longer works. Ask for a new one.')
  if (r.code_hash !== hashCode(token, code)) throw new Say('This code is not right. Check the newest email from us.')
  if (!(await sql`delete from login_codes where token_hash = ${hashToken(token)} returning 1`).length) throw new Say('This code no longer works. Ask for a new one.')
  jar.delete(MAILED)
  return r
}

/** A first proof of who somebody is opens an account that was waiting. One that was held back although it had a proof keeps waiting for admin. */
export const openAccount = (t: Tx, id: number) => t`update people set status = 'active' where id = ${id} and status = 'new' and google_sub is null and not email_verified`

export type Known = { id: number; status: string; block_reason: string; google_sub: string | null }
/** The account of a confirmed email address. One where somebody only typed this address may belong to another person, so it does not count. */
export const accountOf = async (email: string) => (await db()<Known[]>`select id, status, block_reason, google_sub from people where lower(email) = ${email} and email_verified`)[0] ?? null

/** What a right code does. Returns the page to open. */
export async function finishCode(code: string, me: Me | null): Promise<{ to: string }> {
  const { email, person_id, next } = await useCode(code)
  if (person_id !== null) {
    if (me?.id !== person_id) return { to: '/login' }
    // The code is used up, so the answer has to be on another page.
    const added = await db().begin(async t => {
      if ((await freeEmail(t, email, me.id)) === null) return false
      await openAccount(t, me.id)
      await t`update people set email = ${email}, email_verified = true where id = ${me.id}`
      return true
    })
    return { to: `/settings?email=${added ? 'added' : 'taken'}#login` }
  }
  const known = await accountOf(email)
  if (known?.status === 'blocked') { (await cookies()).set(BLOCKED, known.block_reason, shortCookie); return { to: '/login?google=blocked' } }
  if (known) { await startSession(known.id); return { to: next } }
  await startSignup({ google_sub: null, email, name: '' }, next)
  return { to: '/register/details' }
}

export type Signup = { token_hash: string; google_sub: string | null; email: string; name: string; /** An account that waits for a proof uses this email. */ older?: boolean }
/** Somebody confirmed, who still has to say who they are. next: the page they wanted to see. */
export async function startSignup(who: Omit<Signup, 'token_hash' | 'older'>, next: string) {
  const token = newToken(), sql = db()
  await sql`delete from signups where expires_at < now()`
  await sql`insert into signups (token_hash, google_sub, email, name, expires_at) values (${hashToken(token)}, ${who.google_sub}, ${who.email}, ${who.name}, now() + interval '30 minutes')`
  ;(await cookies()).set(SIGNUP, token, { ...shortCookie, maxAge: 1800 }).set(AFTER, next, { ...shortCookie, maxAge: 1800 })
}
/** The person whom Google or a code confirmed in this browser and who still has to finish registering. */
export async function getSignup(): Promise<Signup | null> {
  const t = (await cookies()).get(SIGNUP)?.value
  return t ? (await db()<Signup[]>`select token_hash, google_sub, email, name, exists (select 1 from people p where lower(p.email) = signups.email and not p.email_verified) as older from signups where token_hash = ${hashToken(t)} and expires_at > now()`)[0] ?? null : null
}
