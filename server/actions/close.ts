'use server'
import { endSession } from '../auth'
import { closeAccount } from '../close-account'
import { db } from '../db'
import { Say, type State, run, signedIn } from '../form'
import { log } from '../records'
import { forgetFiles } from '../uploads'

/** A member deletes their own account. There is no way back. */
export async function closeMine(_: State, f: FormData) {
  return run(async () => {
    const me = await signedIn()
    if (me.role === 'admin') throw new Say('The account of admin cannot be deleted here.')
    if (f.get('sure') !== 'yes') throw new Say('Tick the box first.')
    const files = await db().begin(async t => {
      const gone = await closeAccount(t, me.id)
      await log(t, me, null, 'Deleted their own account', me.id)
      return gone.files
    })
    await endSession()
    await forgetFiles(files)
    return { to: '/delete-account?done' }
  })
}
