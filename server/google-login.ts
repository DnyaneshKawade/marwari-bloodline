import 'server-only'
import { cookies } from 'next/headers'
import { BLOCKED, SIGNUP, getMe, hashToken, newToken, shortCookie, startSession } from './auth'
import { db, type Tx } from './db'
import type { GooglePerson } from './google'

/** The address, once it can be given to this member. Google has confirmed who it belongs to, so somebody who only typed it loses it. */
export async function freeEmail(t: Tx, email: string, id = 0): Promise<string | null> {
  if (!email) return null
  await t`update people set email = null where lower(email) = ${email} and not email_verified and id <> ${id}`
  return (await t`select 1 from people where lower(email) = ${email} and id <> ${id}`).length ? null : email
}

/** What happens once Google has confirmed somebody. Returns the page to open.
 *  This must stay out of server/actions: anything exported there can be called by a browser. */
export async function finishGoogle(who: GooglePerson, link: boolean): Promise<string> {
  const sql = db(), [known] = await sql<{ id: number; status: string; block_reason: string }[]>`select id, status, block_reason from people where google_sub = ${who.sub}`
  if (link) {
    const me = await getMe()
    if (me?.look) return '/settings'
    if (!me) return '/login?google=failed'
    if (known && known.id !== me.id) return '/settings?google=taken'
    await sql.begin(async t => {
      const free = await freeEmail(t, who.email, me.id)
      await t`update people set google_sub = ${who.sub}, email_verified = coalesce(lower(email), ${free}) is not distinct from ${who.email}, email = coalesce(email, ${free}) where id = ${me.id}`
    })
    return '/settings?google=connected'
  }
  // The reason goes in a cookie, because text in the address could be written by anybody.
  if (known?.status === 'blocked') (await cookies()).set(BLOCKED, known.block_reason, shortCookie)
  if (known?.status === 'blocked') return '/login?google=blocked'
  if (known) { await startSession(known.id); return '/' }
  const token = newToken()
  await sql`delete from signups where expires_at < now()`
  await sql`insert into signups values (${hashToken(token)}, ${who.sub}, ${who.email}, ${who.name}, now() + interval '30 minutes')`
  ;(await cookies()).set(SIGNUP, token, { ...shortCookie, maxAge: 1800 })
  return '/register/google'
}

export type Signup = { token_hash: string; google_sub: string; email: string; name: string }
/** The person who came from Google in this browser and still has to finish registering. */
export async function getSignup(): Promise<Signup | null> {
  const t = (await cookies()).get(SIGNUP)?.value
  return t ? (await db()<Signup[]>`select token_hash, google_sub, email, name from signups where token_hash = ${hashToken(t)} and expires_at > now()`)[0] ?? null : null
}
