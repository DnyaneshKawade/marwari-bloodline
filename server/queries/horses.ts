import 'server-only'
import { cache } from 'react'
import type { Side } from '../../domain/photos'
import type { Horse, Link, Node, Show, Status } from '../../domain/types'
import { PREGNANCY } from '../../domain/breeding'
import { KINDS, type Kind } from '../../domain/search'
import { db, type Sql } from '../db'
import { ofTypes } from './search'

export const getHorse = cache(async (id: number): Promise<Horse | null> => {
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null
  return (await db()<Horse[]>`select * from horse_now where id = ${id}`)[0] ?? null
})

export const parentsOf = (ids: number[]) => ids.length ? db()<Link[]>`select g.*, case when p.role = 'admin' then 'admin' else p.name end as approver_name, p.phone is not null as approver_member from parentage g left join people p on p.id = g.approver_id where foal_id in ${db()(ids)}` : Promise.resolve([] as Link[])

/** Ancestors by path: 's' is the sire, 'sd' the sire's dam. Goes back four generations in one query. */
/** Ancestors, nearest first. Every generation can double the list, so ask only for as many as are used. */
export const ancestorsOf = (id: number, generations = 4) => db()<Node[]>`with recursive up as (
    select parent_id, status, left(role, 1) as path from parentage where foal_id = ${id}
    union all select g.parent_id, g.status, up.path || left(g.role, 1) from up join parentage g on g.foal_id = up.parent_id where length(up.path) < ${generations} and up.status <> 'rejected')
  select up.path, h.id, h.name, h.late, extract(year from h.born)::text as year, up.status, h.hold is not null as held, h.colour, case when h.hold is null then (select id from files where horse_id = h.id and kind = 'photo' order by cover desc, created_at desc limit 1) end as photo from up join horses h on h.id = up.parent_id order by length(up.path), up.path desc`

/** Foals, verified ones first. A popular stallion has hundreds, so only `most` are read; `of` and `sure` count them all. */
export const foalsOf = (id: number, most: number, only?: 'male' | 'female' | Kind) => db()<(Horse & { link: Status; of: number; sure: number })[]>`select h.*, g.status as link, (count(*) over ())::int as of, (count(*) filter (where g.status = 'verified') over ())::int as sure from parentage g join horse_now h on h.id = g.foal_id
  where g.parent_id = ${id} and g.status <> 'rejected' and h.hold is null ${!only ? db()`` : only === 'male' || only === 'female' ? db()`and h.sex = ${only}` : ofTypes([only])} order by (g.status = 'verified') desc, h.born desc nulls last, h.id desc limit ${most}`
/** How many foals of each type, for the numbers and the filter on the page of a horse. */
export type FoalCounts = Record<Kind | 'all' | 'sure', number>
export async function foalCounts(id: number): Promise<FoalCounts> {
  const sql = db(), kinds = (Object.keys(KINDS) as Kind[]).map(k => sql`(count(*) filter (where true ${ofTypes([k])}))::int as ${sql(k)}`)
  return (await sql<FoalCounts[]>`select count(*)::int as all, (count(*) filter (where g.status = 'verified'))::int as sure, ${kinds.reduce((a, b) => sql`${a}, ${b}`)} from parentage g join horses h on h.id = g.foal_id where g.parent_id = ${id} and g.status <> 'rejected' and h.hold is null`)[0]
}

const siblings = (id: number, sex: string | null) => db()`select o.foal_id as id, count(*)::int as shared, min(o.role) as by from parentage m join parentage o on o.role = m.role and o.parent_id = m.parent_id and o.foal_id <> m.foal_id and o.status <> 'rejected'
  join horses f on f.id = o.foal_id and f.hold is null and (${sex}::text is null or f.sex = ${sex}) where m.foal_id = ${id} and m.status <> 'rejected' group by 1`
/** Horses with the same sire, the same dam, or both. Those with both come first. `by` is the parent they share, when it is one. */
export const siblingsOf = (id: number, sex: string | null) => db()<{ id: number; shared: number; by: 'sire' | 'dam' }[]>`${siblings(id, sex)} order by 2 desc, 1 desc`
export const siblingHorses = (id: number, most: number) => db()<(Horse & { shared: number; by: 'sire' | 'dam'; of: number })[]>`with kin as (${siblings(id, null)}), top as (select *, (count(*) over ())::int as of from kin order by shared desc, id desc limit ${most})
  select h.*, top.shared, top.by, top.of from top join horse_now h on h.id = top.id order by top.shared desc, h.id desc`

export const ownersOf = (id: number) => db()<{ person_id: number | null; from_date: string | null; name: string | null; farm: string | null; member: boolean | null }[]>`
  select o.person_id, o.from_date, p.name, p.farm, p.phone is not null as member from ownerships o left join people p on p.id = o.person_id where horse_id = ${id} order by seq`

/** A covering counts until the longest pregnancy is over. */
export const expecting = (sql: Sql) => sql`covered_on >= current_date - ${PREGNANCY.max}::int`

export const pregnancyOf = async (id: number) => (await db()<{ stallion_id: number; stallion: string; late: boolean; covered_on: string; status: Status; approver_name: string | null }[]>`
  select g.*, h.name as stallion, h.late, p.name as approver_name from pregnancies g join horses h on h.id = g.stallion_id left join people p on p.id = g.approver_id where mare_id = ${id} and ${expecting(db())}`)[0] ?? null

export const showsOf = (id: number) => db()<Show[]>`select id, show, place, year, class, result, status from shows where horse_id = ${id} order by year desc, id desc`

export const filesOf = (id: number, kind: string) => db()<{ id: string; mime: string; cover: boolean; side: Side | null }[]>`select id, mime, cover, side from files where horse_id = ${id} and kind = ${kind} order by cover desc, array_position(array['left', 'right', 'front', 'back'], side), created_at desc`

/** The breeder of a horse, or null when not known. A blocked member's page is closed, so they are not linked. */
export const breederOfHorse = async (id: number) => (await db()<{ id: number; name: string; farm: string; member: boolean }[]>`
  select p.id, p.name, p.farm, p.phone is not null as member from horses h join people p on p.id = h.breeder_id where h.id = ${id} and p.status <> 'blocked'`)[0] ?? null
