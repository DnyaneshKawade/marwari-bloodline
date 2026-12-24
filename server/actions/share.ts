'use server'
import { today } from '../../domain/breeding'
import { db } from '../db'
import { type State, run, signedIn } from '../form'

/** Notes the first time a member shares a horse. Which horse, and with whom, is not kept. */
export async function noteShare(): Promise<State> {
  return run(async () => {
    const me = await signedIn()
    await db()`update people set first_shared_on = ${today()} where id = ${me.id} and first_shared_on is null`
    return {}
  })
}
