'use server'
import { MANY, readPicks } from '../../domain/picks'
import { answer, approveMember } from '../answer'
import { Say, type Result, type State, member, num, run, text } from '../form'

/** One form action for every yes or no. What an answer does lives in server/decisions.ts. */
export async function decide(_: State, f: FormData) {
  return run(async () => {
    const me = await member()
    await answer(me, text(f, 'what'), num(f, 'id'), f.get('answer') === 'yes', f)
    return { ok: 'Saved.' }
  })
}

/** Yes to several ticked questions. One that fails does not stop the others. */
export async function approveMany(_: State, f: FormData) {
  return run(async (): Promise<Result> => {
    const me = await member(), picks = readPicks(f.getAll('pick').map(String))
    if (!picks.length) throw new Say('Tick at least one first.')
    if (picks.length > MANY) throw new Say('Tick {n} at most at a time.', { n: MANY })
    let done = 0
    for (const { what, id, parent } of picks) {
      const one = new FormData()
      one.set('parent', String(parent))
      try { await (what === 'member' ? approveMember(me, id) : answer(me, what, id, true, one)); done++ } catch (e) { if (!(e instanceof Say)) console.error('many', what, id, e) }
    }
    if (!done) throw new Say('This was already answered. Refresh the page.')
    if (done === picks.length) return { ok: '{n} approved.', values: { n: done } }
    return { ok: '{n} approved, {left} not. Look at those one by one.', values: { n: done, left: picks.length - done } }
  })
}
