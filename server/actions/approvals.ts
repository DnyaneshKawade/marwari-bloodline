'use server'
import { can, isRight } from '../../domain/rights'
import { ownCase } from '../approver'
import { db } from '../db'
import { DECISIONS } from '../decisions'
import { Say, refuse, type State, member, num, run, text } from '../form'

/** One form action for every yes or no. What an answer does lives in server/decisions.ts. */
export async function decide(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), what = text(f, 'what')
    const decision = Object.hasOwn(DECISIONS, what) ? DECISIONS[what] : null
    if (!decision) throw new Say('Choose what to do.')
    if (isRight(what) && !can(me, what)) throw new Say('Only admin can do this.')
    const id = num(f, 'id')
    if (isRight(what) && await ownCase(me, what, id)) throw refuse('This is about your own horse, so admin decides.')
    const after = await db().begin(async t => ({ run: await decision.apply({ t, me, id, yes: f.get('answer') === 'yes', form: f }) }))
    await after.run?.()
    return { ok: 'Saved.' }
  })
}
