import 'server-only'
import type { Tx } from './db'

/** The address, once it can be given to this member. It has been confirmed who it belongs to, so somebody who only typed it loses it. */
export async function freeEmail(t: Tx, email: string, id = 0): Promise<string | null> {
  if (!email) return null
  await t`update people set email = null where lower(email) = ${email} and not email_verified and id <> ${id}`
  return (await t`select 1 from people where lower(email) = ${email} and id <> ${id}`).length ? null : email
}
