import 'server-only'
import { cookies, headers } from 'next/headers'
import { createHash, randomBytes } from 'node:crypto'
import { cache } from 'react'
import { today } from '../domain/breeding'
import { FRESH_DAYS } from '../domain/limits'
import type { Me } from '../domain/types'
import { db } from './db'

const COOKIE = 'sid', DAYS = 90
/** Cookies for the few minutes a login with Google or a code takes. "lax" lets them come back with Google's redirect. */
export const ATTEMPT = 'google', SIGNUP = 'signup', MAILED = 'mailed', AFTER = 'after', BLOCKED = 'blocked'
export const shortCookie = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 600 } as const
export const newToken = () => randomBytes(32).toString('base64url')
export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex')

export const getMe = cache(async (): Promise<Me | null> => {
  const t = (await cookies()).get(COOKIE)?.value
  if (!t) return null
  // One question to the database, because every page asks it. m: the member that admin looks at the site as.
  const [r] = await db()<(Omit<Me, 'look'> & { looks_as: string | null; ends_at: Date; over: boolean })[]>`select p.id, p.name, p.farm, p.role, p.status, p.helps, p.google_sub is not null or p.email_verified as sure, p.role = 'member' and not p.phone_checked and p.created_at > now() - make_interval(days => ${FRESH_DAYS}) as fresh, own.id = p.id and own.seen_on is distinct from ${today()}::date as unseen, m.name as looks_as, v.ends_at, v.ends_at <= now() as over
    from sessions s join people own on own.id = s.person_id
    left join support_views v on v.session_hash = s.token_hash and v.ended_at is null and own.role = 'admin'
    left join people m on m.id = v.member_id
    join people p on p.id = case when v.ends_at > now() and m.role = 'member' and m.status <> 'blocked' then m.id else own.id end
    where s.token_hash = ${hashToken(t)} and s.expires_at > now() and own.status <> 'blocked'`
  if (!r) return null
  const { looks_as, ends_at, over, ...me } = r
  return { ...me, look: looks_as === null ? null : { name: looks_as, ends: ends_at.toISOString(), over: over || me.role === 'admin' } }
})
export const sessionHash = async () => { const t = (await cookies()).get(COOKIE)?.value; return t ? hashToken(t) : null }
export async function startSession(id: number) {
  const t = newToken()
  await db()`insert into sessions values (${hashToken(t)}, ${id}, now() + ${DAYS + ' days'}::interval)`
  await db()`update people set last_login = now() where id = ${id}`
  await db()`delete from sessions where expires_at < now()`
  ;(await cookies()).set(COOKIE, t, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: DAYS * 86400 })
}
export async function endSession() {
  const jar = await cookies(), t = jar.get(COOKIE)?.value
  if (t) await db()`delete from sessions where token_hash = ${hashToken(t)}`
  jar.delete(COOKIE)
}
/** After a new password, whoever else was logged in to this account is out. */
export async function endOtherSessions(id: number) {
  await db()`delete from sessions where person_id = ${id} and token_hash <> ${hashToken((await cookies()).get(COOKIE)?.value ?? '')}`
}
/** Records one try and says whether this key has had too many in this time, a day at most. */
export async function tooMany(key: string, max: number, minutes = 15) {
  await db()`delete from login_attempts where at < now() - interval '1 day'`
  await db()`insert into login_attempts (key) values (${key})`
  const [r] = await db()<{ n: number }[]>`select count(*)::int as n from login_attempts where key = ${key} and at > now() - make_interval(mins => ${minutes})`
  return r.n > max
}
export const ip = async () => (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'local'
