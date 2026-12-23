'use server'
import { db } from '../db'
import { type State, admin, refuse, run, text } from '../form'
import { cleanEmail } from '../password'
import { log } from '../records'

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
