import 'server-only'
import type { Horse } from '../../domain/types'
import { db } from '../db'

/** Every page asks this, for the marks on the horses. */
export const savedIds = async (me: number) => (await db()<{ horse_id: number }[]>`select horse_id from saved_horses where person_id = ${me}`).map(r => r.horse_id)
export type List = { id: number; name: string; n: number; has: boolean }
/** The lists of a member with the number of public horses in each. has: whether this horse is in it. */
export const listsOf = (me: number, horse = 0) => db()<List[]>`select l.id, l.name, (count(h.id))::int as n, coalesce(bool_or(x.horse_id = ${horse}), false) as has
  from lists l left join list_horses x on x.list_id = l.id left join horses h on h.id = x.horse_id and h.hold is null where l.person_id = ${me} group by l.id order by lower(l.name)`
/** Saved horses, the last one first. One that is not public now is left out until it is. */
export const savedHorses = (me: number, list: number | null) => db()<Horse[]>`select h.* from saved_horses s join horse_now h on h.id = s.horse_id
  where s.person_id = ${me} and h.hold is null ${list ? db()`and exists (select 1 from list_horses x where x.list_id = ${list} and x.person_id = ${me} and x.horse_id = h.id)` : db()``} order by s.at desc, h.id desc`
