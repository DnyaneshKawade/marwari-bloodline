'use server'
import { db } from '../db'
import { DECISIONS } from '../decisions'
import { Say, type State, member, num, run, text } from '../form'

/** One form action for every yes or no. What an answer does lives in server/decisions.ts. */
export async function decide(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), what = text(f, 'what')
    const decision = Object.hasOwn(DECISIONS, what) ? DECISIONS[what] : null
    if (!decision) throw new Say('Choose what to do.')
    if (decision.adminOnly && me.role !== 'admin') throw new Say('Only admin can do this.')
    await db().begin(t => decision.apply({ t, me, id: num(f, 'id'), yes: f.get('answer') === 'yes', form: f }))
    return { ok: 'Saved.' }
  })
}
