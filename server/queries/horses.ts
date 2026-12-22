import 'server-only'
import { cache } from 'react'
import type { Horse, Link, Node, Show, Status } from '../../domain/types'
import { db } from '../db'

export const getHorse = cache(async (id: number): Promise<Horse | null> => {
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null
  return (await db()<Horse[]>`select * from horse_now where id = ${id}`)[0] ?? null
})

export const parentsOf = (ids: number[]) => ids.length ? db()<Link[]>`select g.*, case when p.role = 'admin' then 'admin' else p.name end as approver_name, p.phone is not null as approver_member from parentage g left join people p on p.id = g.approver_id where foal_id in ${db()(ids)}` : Promise.resolve([] as Link[])

/** Ancestors by path: 's' is the sire, 'sd' the sire's dam. Goes back four generations in one query. */
export const ancestorsOf = (id: number) => db()<Node[]>`with recursive up as (
    select parent_id, status, left(role, 1) as path from parentage where foal_id = ${id}
    union all select g.parent_id, g.status, up.path || left(g.role, 1) from up join parentage g on g.foal_id = up.parent_id where length(up.path) < 4 and up.status <> 'rejected')
  select up.path, h.id, h.name, extract(year from h.born)::text as year, up.status, h.hold is not null as held, h.colour, case when h.hold is null then (select id from files where horse_id = h.id and kind = 'photo' order by created_at desc limit 1) end as photo from up join horses h on h.id = up.parent_id order by length(up.path), up.path desc`

export const foalsOf = (id: number) => db()<(Horse & { link: Status })[]>`select h.*, g.status as link from parentage g join horse_now h on h.id = g.foal_id
  where g.parent_id = ${id} and g.status <> 'rejected' and h.hold is null order by (g.status = 'verified') desc, h.born desc nulls last`

export const ownersOf = (id: number) => db()<{ person_id: number | null; from_date: string | null; name: string | null; farm: string | null; member: boolean | null }[]>`
  select o.person_id, o.from_date, p.name, p.farm, p.phone is not null as member from ownerships o left join people p on p.id = o.person_id where horse_id = ${id} order by seq`

export const pregnancyOf = async (id: number) => (await db()<{ stallion_id: number; stallion: string; covered_on: string; status: Status; approver_name: string | null }[]>`
  select g.*, h.name as stallion, p.name as approver_name from pregnancies g join horses h on h.id = g.stallion_id left join people p on p.id = g.approver_id where mare_id = ${id}`)[0] ?? null

export const showsOf = (id: number) => db()<Show[]>`select id, show, place, year, class, result, status from shows where horse_id = ${id} order by year desc, id desc`

export const filesOf = (id: number, kind: string) => db()<{ id: string; mime: string }[]>`select id, mime from files where horse_id = ${id} and kind = ${kind} order by created_at desc`
