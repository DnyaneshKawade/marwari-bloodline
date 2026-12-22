'use server'
import { isOwner } from '../../domain/access'
import { db } from '../db'
import { Say, type State, member, num, run, stud } from '../form'
import { lockHorse, setStud } from '../records'

/** Whether a stallion or colt is available for stud service, and the charge for a covering. */
export async function saveStud(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), terms = stud(f)
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!isOwner(me, h) && me.role !== 'admin') throw new Say('Only the owner can do this.')
      await setStud(t, me, h, terms)
    })
    return { to: '/horse/' + id }
  })
}
