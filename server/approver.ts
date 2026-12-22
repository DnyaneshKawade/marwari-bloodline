import 'server-only'
import type { Me } from '../domain/types'
import type { Sql } from './db'

/** Which questions this person answers. Admin also takes those that nobody else can: no known owner, or a blocked one. */
export const isMine = (t: Sql, me: Me) => me.role === 'admin' ? t`(approver_id = ${me.id} or approver_id is null or approver_id in (select id from people where status = 'blocked'))` : t`approver_id = ${me.id}`
/** Admin may also answer for owners who are not members. Those wait on the horse's page and not in the list, because old records have thousands. */
export const mayAnswer = (t: Sql, me: Me) => me.role === 'admin' ? t`(${isMine(t, me)} or approver_id in (select id from people where phone is null))` : isMine(t, me)
