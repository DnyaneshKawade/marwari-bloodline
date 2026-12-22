import 'server-only'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { createHash, randomBytes } from 'node:crypto'
import { db } from './db'

export type Me = { id: number; name: string; farm: string; role: 'member' | 'admin'; status: 'new' | 'active' }
const COOKIE = 'sid', DAYS = 90
const hash = (t: string) => createHash('sha256').update(t).digest('hex')

export const getMe = cache(async (): Promise<Me | null> => {
  const t = (await cookies()).get(COOKIE)?.value
  if (!t) return null
  const [me] = await db()<Me[]>`select p.id, p.name, p.farm, p.role, p.status from sessions s join people p on p.id = s.person_id
    where s.token_hash = ${hash(t)} and s.expires_at > now() and p.status <> 'blocked'`
  return me ?? null
})
export async function startSession(id: number) {
  const t = randomBytes(32).toString('base64url')
  await db()`insert into sessions values (${hash(t)}, ${id}, now() + ${DAYS + ' days'}::interval)`
  await db()`delete from sessions where expires_at < now()`
  ;(await cookies()).set(COOKIE, t, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: DAYS * 86400 })
}
export async function endSession() {
  const jar = await cookies(), t = jar.get(COOKIE)?.value
  if (t) await db()`delete from sessions where token_hash = ${hash(t)}`
  jar.delete(COOKIE)
}
/** Records one try and says whether this key has had too many in 15 minutes. */
export async function tooMany(key: string, max: number) {
  await db()`delete from login_attempts where at < now() - interval '1 day'`
  await db()`insert into login_attempts (key) values (${key})`
  const [r] = await db()<{ n: number }[]>`select count(*)::int as n from login_attempts where key = ${key} and at > now() - interval '15 minutes'`
  return r.n > max
}
export const ip = async () => (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'local'
