'use server'
import { isOwner } from '../../domain/access'
import { MAX_FEE, canStand, readFee, rupees } from '../../domain/stud'
import { db } from '../db'
import { Say, type State, member, num, run, text } from '../form'
import { lockHorse, log } from '../records'

/** Whether a stallion is at stud, and the charge for a covering. */
export async function saveStud(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), atStud = f.get('at_stud') === 'yes', fee = readFee(text(f, 'fee', 20)), note = text(f, 'note', 160)
    if (Number.isNaN(fee)) throw new Say('Enter the charge in rupees, such as 25,000. The most is {most}.', { most: rupees(MAX_FEE) })
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!isOwner(me, h) && me.role !== 'admin') throw new Say('Only the owner can do this.')
      if (atStud && !canStand(h)) throw new Say(h.sex === 'male' && !h.gelding ? `${h.name} is too young to stand at stud.` : 'Only a stallion can stand at stud.')
      await t`update horses set at_stud = ${atStud}, stud_fee = ${atStud ? fee : null}, stud_note = ${atStud ? note : ''} where id = ${id}`
      await log(t, me, id, atStud ? `At stud, covering charge ${fee ? rupees(fee) : 'on request'}` : 'Not at stud')
    })
    return { to: '/horse/' + id }
  })
}
