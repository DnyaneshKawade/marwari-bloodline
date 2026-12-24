import 'server-only'
import { today } from '../../domain/breeding'
import { db } from '../db'

const WEEK = 7
/** How many other members opened the horses of this member in the last week, and which horse most of them opened. Read from the notes against copying, which are kept for eight days. Never says who. */
export const attention = async (me: number) => (await db()<{ n: number; id: number; name: string; late: boolean }[]>`with looks as (
    select o.who, h.id, h.name, h.late from opened o join horses h on h.id::text = o.what where o.kind = 'horse' and o.tapped and o.who like 'm%' and o.who <> ${'m' + me} and o.day > ${today()}::date - ${WEEK}::int and h.owner_id = ${me} and h.hold is null)
  select (select count(distinct who)::int from looks) as n, id, name, late from looks group by id, name, late order by count(distinct who) desc, id limit 1`)[0] ?? null
export const lookedAt = async (horse: number, owner: number) => (await db()<{ n: number }[]>`select count(distinct who)::int as n from opened where kind = 'horse' and tapped and what = ${String(horse)} and who like 'm%' and who <> ${'m' + owner} and day > ${today()}::date - ${WEEK}::int`)[0].n
