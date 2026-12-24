import 'server-only'
import { db, type Sql } from '../db'

/** Whether one of the two has blocked the other. */
export const apart = async (a: number, b: number, t: Sql = db()) => (await t`select 1 from blocks where (person_id = ${a} and blocked_id = ${b}) or (person_id = ${b} and blocked_id = ${a})`).length > 0
/** What this member can do about another one: nothing about admin or somebody who has not joined. */
export const between = async (me: number, other: number) => (await db()<{ blocked: boolean; can: boolean }[]>`select exists (select 1 from blocks where person_id = ${me} and blocked_id = p.id) as blocked, p.role = 'member' and p.phone is not null and p.id <> ${me} as can from people p where p.id = ${other}`)[0] ?? { blocked: false, can: false }
export const blockedBy = (me: number) => db()<{ id: number; name: string }[]>`select p.id, coalesce(nullif(p.farm, ''), p.name) as name from blocks b join people p on p.id = b.blocked_id where b.person_id = ${me} order by b.at desc`
