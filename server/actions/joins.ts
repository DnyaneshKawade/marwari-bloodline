'use server'
import type { Side } from '../../domain/join'
import { db } from '../db'
import { admin, num, run, type State } from '../form'
import { join, refuse, unjoin } from '../joins'

// Only admin can do these, so the answers are in English.
export async function joinHorses(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), a = num(f, 'a'), b = num(f, 'b')
    if (f.get('sure') !== 'yes') throw refuse('Tick that both are the same horse.')
    const keepB = f.get('keep') === 'b', picks: Record<string, Side> = {}
    // The page calls the two a and b. The work calls the one that stays a.
    for (const [k, v] of f) if (k.startsWith('pick_')) picks[k.slice(5)] = (v === 'b') === keepB ? 'a' : 'b'
    const [kept, gone] = keepB ? [b, a] : [a, b]
    await db().begin(t => join(t, me, kept, gone, picks))
    return { to: '/horse/' + kept }
  })
}

export async function undoJoin(_: State, f: FormData) {
  return run(async () => {
    const me = await admin()
    await db().begin(t => unjoin(t, me, num(f, 'join')))
    return {}
  })
}

export async function notSame(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), a = num(f, 'a'), b = num(f, 'b')
    if (!me || !a || !b || a === b) throw refuse('Choose two different horses.')
    await db()`insert into not_same select ${Math.min(a, b)}, ${Math.max(a, b)} where 2 = (select count(*) from horses where id in (${a}, ${b})) on conflict do nothing`
    return { to: '/duplicates' }
  })
}
