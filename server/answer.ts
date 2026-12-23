import 'server-only'
import { can, isRight } from '../domain/rights'
import type { Me } from '../domain/types'
import { ownCase } from './approver'
import { db } from './db'
import { DECISIONS } from './decisions'
import { Say, refuse } from './form'
import { log } from './records'

/** One answer to one question, in its own transaction, with its own rule and its own entry in the log. */
export async function answer(me: Me, what: string, id: number, yes: boolean, form: FormData) {
  const decision = Object.hasOwn(DECISIONS, what) ? DECISIONS[what] : null
  if (!decision) throw new Say('Choose what to do.')
  if (isRight(what) && !can(me, what)) throw new Say('Only admin can do this.')
  if (isRight(what) && await ownCase(me, what, id)) throw refuse('This is about your own horse, so admin decides.')
  const after = await db().begin(async t => ({ run: await decision.apply({ t, me, id, yes, form }) }))
  await after.run?.()
}

/** Lets a member in. A helper may do this for who is waiting, and only admin for who was blocked. */
export async function approveMember(me: Me, id: number) {
  if (!can(me, 'member')) throw new Say('Only admin can do this.')
  await db().begin(async t => {
    const [p] = await t<{ name: string }[]>`update people set status = 'active', phone_checked = true, block_reason = '' where id = ${id} and phone is not null and (status = 'new' or (status = 'blocked' and ${me.role === 'admin'})) returning name`
    if (!p) throw new Say('This was already answered. Refresh the page.')
    await log(t, me, null, `Approved member ${p.name}`, id)
  })
}
