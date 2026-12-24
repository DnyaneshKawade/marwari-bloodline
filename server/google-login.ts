import 'server-only'
import { cookies } from 'next/headers'
import { BLOCKED, getMe, shortCookie, startSession } from './auth'
import { db } from './db'
import { accountOf, openAccount, startSignup } from './email-login'
import { freeEmail } from './free-email'
import type { GooglePerson } from './google'

/** What happens once Google has confirmed somebody. Returns the page to open.
 *  This must stay out of server/actions: anything exported there can be called by a browser. */
export async function finishGoogle(who: GooglePerson, link: boolean, next: string): Promise<string> {
  const sql = db(), [found] = await sql<{ id: number; status: string; block_reason: string }[]>`select id, status, block_reason from people where google_sub = ${who.sub}`
  if (link) {
    const me = await getMe()
    if (me?.look) return '/settings'
    if (!me) return '/login?google=failed'
    if (found && found.id !== me.id) return '/settings?google=taken'
    await sql.begin(async t => {
      const free = await freeEmail(t, who.email, me.id)
      await openAccount(t, me.id)
      await t`update people set google_sub = ${who.sub}, email_verified = email_verified or coalesce(lower(email), ${free}) is not distinct from ${who.email}, email = coalesce(email, ${free}) where id = ${me.id}`
    })
    return '/settings?google=connected'
  }
  let known = found
  if (!known && who.email) {
    // Somebody who joined with a code to the same address. Another Google account there means that the address changed hands.
    const p = await accountOf(who.email)
    if (p && !p.google_sub) { await sql`update people set google_sub = ${who.sub} where id = ${p.id} and google_sub is null`; known = p }
  }
  // The reason goes in a cookie, because text in the address could be written by anybody.
  if (known?.status === 'blocked') (await cookies()).set(BLOCKED, known.block_reason, shortCookie)
  if (known?.status === 'blocked') return '/login?google=blocked'
  if (known) { await startSession(known.id); return '/' }
  await startSignup({ google_sub: who.sub, email: who.email, name: who.name }, next)
  return '/register/details'
}
