'use server'
import { tooMany } from '../auth'
import { db } from '../db'
import { Say, type State, admin, member, refuse, run, text } from '../form'
import { getT } from '../language'
import { cleanEmail } from '../password'
import { apart } from '../queries/blocks'
import { getPerson } from '../queries/people'
import { log } from '../records'

/** So many numbers a member can open in a day. Nobody calls more farms than this. */
const NUMBERS = 40, FRESH_NUMBERS = 10
/** The number a member chose to show, for one tap of an approved member. It is never in a page, so it cannot be collected from there. */
export async function numberOf(farm: number): Promise<{ phone: string; error: string }> {
  const t = await getT()
  try {
    const me = await member()
    if (await tooMany('number:' + me.id, me.fresh ? FRESH_NUMBERS : NUMBERS, 1440)) throw new Say('You have opened many numbers today. Please try again tomorrow.')
    const p = await getPerson(farm)
    if (!p?.contact || await apart(me.id, farm)) throw new Say('This member does not show a number now.')
    return { phone: p.contact, error: '' }
  } catch (e) {
    if (e instanceof Say) return { phone: '', error: t(e.message, e.values) }
    throw e
  }
}

/** The name and address on the Terms page for complaints. */
export async function saveContact(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), name = text(f, 'name', 60), email = cleanEmail(text(f, 'email', 120))
    if (!name) throw refuse('Write the name.')
    if (!email) throw refuse('Enter a full email address, such as name@gmail.com.')
    await db().begin(async t => { await t`update complaints_contact set name = ${name}, email = ${email}`; await log(t, me, null, `Changed the complaints contact to ${name}, ${email}`) })
    return { ok: 'Saved.' }
  })
}
