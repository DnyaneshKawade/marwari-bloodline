import 'server-only'
import type { Me } from '../domain/types'
import type { Right } from '../domain/rights'
import { db, type Sql } from './db'

/** Which questions this person answers. Admin also takes those that nobody else can: no known owner, or a blocked one. */
export const isMine = (t: Sql, me: Me) => me.role === 'admin' ? t`(approver_id = ${me.id} or approver_id is null or approver_id in (select id from people where status = 'blocked'))` : t`approver_id = ${me.id}`
/** Admin may also answer for owners who are not members. Those wait on the horse's page and not in the list, because old records have thousands. */
export const mayAnswer = (t: Sql, me: Me) => me.role === 'admin' ? t`(${isMine(t, me)} or approver_id in (select id from people where phone is null))` : isMine(t, me)

/** Nobody but admin decides about a horse of their own. h is the horse in the query. */
export const notOwn = (t: Sql, me: Me) => me.role === 'admin' ? t`` : t`and h.owner_id is distinct from ${me.id} and h.listed_by <> ${me.id}`
export async function ownCase(me: Me, what: Right, id: number) {
  if (me.role === 'admin' || what === 'member') return false
  const t = db(), horse = what === 'show' ? t`(select horse_id from shows where id = ${id})` : what === 'report' ? t`(select horse_id from reports where id = ${id})` : t`${id}`
  return (await t`select 1 from horses where id = ${horse} and ${me.id} in (owner_id, listed_by)`).length > 0
}
