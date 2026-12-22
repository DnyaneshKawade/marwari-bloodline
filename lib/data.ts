import 'server-only'
import { cache } from 'react'
import { db } from './db'
import { nameKey } from './rules'
import type { Me } from './auth'

export type Horse = {
  id: number; name: string; name_key: string; sex: 'male' | 'female'; born: string | null; born_year_only: boolean
  colour: string; markings: string; microchip: string | null; dna: 'none' | 'sent' | 'verified' | 'mismatch'
  listed_by: number; hold: string | null; photo: string | null
  owner_id: number | null; owner_name: string | null; owner_farm: string | null; owner_place: string | null; owner_member: boolean | null
}
export type Person = { id: number; name: string; farm: string; place: string; member: boolean }
export type Status = 'pending' | 'verified' | 'rejected'
export type Link = { foal_id: number; role: 'sire' | 'dam'; parent_id: number; status: Status; approver_id: number | null; approver_name: string | null; approver_member: boolean | null; covered_on: string | null }

export const publicId = (id: number) => 'MBR-' + String(id).padStart(4, '0')
export const isOwner = (me: Me | null, h: Horse) => !!me && h.owner_id === me.id
/** The owner, or the member who listed it while its owner is not a member. */
export const canEdit = (me: Me | null, h: Horse) => !!me && (me.role === 'admin' || isOwner(me, h) || (!h.owner_member && h.listed_by === me.id))
export const canSee = (me: Me | null, h: Horse) => !h.hold || canEdit(me, h) || h.listed_by === me?.id

export const getHorse = cache(async (id: number): Promise<Horse | null> => {
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null
  return (await db()<Horse[]>`select * from horse_now where id = ${id}`)[0] ?? null
})
export const PAGE = 48
export async function searchHorses(q: string, type: string, page = 1) {
  const sql = db(), like = '%' + q.trim().replace(/[\\%_]/g, '\\$&') + '%', key = nameKey(q), num = /^(?:mbr-?)?0*(\d{1,9})$/i.exec(q.trim())?.[1]
  const young = sql`born > (current_date - 1461)`
  const rows = await sql<Horse[]>`select * from horse_now where hold is null
    ${q.trim() ? sql`and (${key ? sql`name_key like ${'%' + key + '%'} or` : sql``} name ilike ${like} or owner_name ilike ${like} or owner_farm ilike ${like} ${num ? sql`or id = ${+num}` : sql``})` : sql``}
    ${type === 'stallion' ? sql`and sex = 'male' and (${young}) is not true` : type === 'mare' ? sql`and sex = 'female' and (${young}) is not true` : type === 'colt' ? sql`and sex = 'male' and ${young}` : type === 'filly' ? sql`and sex = 'female' and ${young}` : sql``}
    order by born desc nulls last, id desc limit ${PAGE + 1} offset ${(page - 1) * PAGE}`
  return { rows: rows.slice(0, PAGE), more: rows.length > PAGE }
}
export const parentsOf = (ids: number[]) => ids.length ? db()<Link[]>`select g.*, case when p.role = 'admin' then 'admin' else p.name end as approver_name, p.phone is not null as approver_member from parentage g left join people p on p.id = g.approver_id where foal_id in ${db()(ids)}` : Promise.resolve([] as Link[])

/** Horses and links for the tree, going back three generations. */
export async function treeOf(root: Horse) {
  const horses = new Map([[root.id, root]]), links = new Map<string, Link>()
  let level = [root.id]
  for (let i = 0; i < 3 && level.length; i++) {
    const found = await parentsOf(level)
    for (const l of found) links.set(l.foal_id + l.role, l)
    const need = [...new Set(found.map(l => l.parent_id))].filter(id => !horses.has(id))
    if (need.length) for (const h of await db()<Horse[]>`select * from horse_now where id in ${db()(need)}`) horses.set(h.id, h)
    level = [...new Set(found.filter(l => l.status !== 'rejected').map(l => l.parent_id))]
  }
  return { horses, links }
}
export const foalsOf = (id: number) => db()<(Horse & { link: Status })[]>`select h.*, g.status as link from parentage g join horse_now h on h.id = g.foal_id
  where g.parent_id = ${id} and g.status <> 'rejected' and h.hold is null order by (g.status = 'verified') desc, h.born desc nulls last`
export const ownersOf = (id: number) => db()<{ person_id: number | null; from_date: string | null; name: string | null; farm: string | null; member: boolean | null }[]>`
  select o.person_id, o.from_date, p.name, p.farm, p.phone is not null as member from ownerships o left join people p on p.id = o.person_id where horse_id = ${id} order by seq`
export const pregnancyOf = async (id: number) => (await db()<{ stallion_id: number; stallion: string; covered_on: string; status: Status; approver_name: string | null }[]>`
  select g.*, h.name as stallion, p.name as approver_name from pregnancies g join horses h on h.id = g.stallion_id left join people p on p.id = g.approver_id where mare_id = ${id}`)[0] ?? null
export const filesOf = (id: number, kind: string) => db()<{ id: string; mime: string }[]>`select id, mime from files where horse_id = ${id} and kind = ${kind} order by created_at desc`
export const getPerson = async (id: number): Promise<Person | null> => Number.isInteger(id) && id > 0 && id <= 2147483647
  ? (await db()<Person[]>`select id, name, farm, place, phone is not null as member from people where id = ${id} and status <> 'blocked'`)[0] ?? null : null

/** Everything waiting for this person. */
export async function waitingFor(me: Me) {
  const sql = db(), admin = me.role === 'admin'
  const mine = admin ? sql`(g.approver_id = ${me.id} or g.approver_id is null)` : sql`g.approver_id = ${me.id}`
  const [parents, foals, transfers, holds, claims, dna, members] = await Promise.all([
    sql<{ foal_id: number; role: 'sire' | 'dam'; parent_id: number; foal: string; parent: string; born: string | null; born_year_only: boolean; covered_on: string | null; lister: string; approver_id: number | null }[]>`
      select g.*, f.name as foal, f.born, f.born_year_only, p.name as parent, l.name as lister from parentage g join horses f on f.id = g.foal_id join horses p on p.id = g.parent_id join people l on l.id = f.listed_by
      where g.status = 'pending' and f.hold is null and ${mine} order by f.id`,
    sql<{ mare_id: number; mare: string; stallion_id: number; stallion: string; covered_on: string }[]>`
      select g.*, m.name as mare, s.name as stallion from pregnancies g join horses m on m.id = g.mare_id join horses s on s.id = g.stallion_id where g.status = 'pending' and ${mine}`,
    sql<{ horse_id: number; name: string; from_name: string }[]>`select t.horse_id, h.name, p.name as from_name from transfers t join horses h on h.id = t.horse_id join people p on p.id = t.from_id where to_id = ${me.id}`,
    admin ? sql<{ id: number; name: string; hold: string; lister: string }[]>`select h.id, h.name, h.hold, p.name as lister from horses h join people p on p.id = h.listed_by where hold is not null order by h.id` : [],
    admin ? sql<{ horse_id: number; name: string; who: string; phone: string; owner_name: string | null }[]>`select c.horse_id, h.name, p.name as who, p.phone, h.owner_name from claims c join horse_now h on h.id = c.horse_id join people p on p.id = c.person_id` : [],
    admin ? sql<{ id: number; name: string; file: string; mime: string; sire: string | null; dam: string | null }[]>`select h.id, h.name, f.id as file, f.mime,
      (select p.name from parentage g join horses p on p.id = g.parent_id where g.foal_id = h.id and role = 'sire') as sire,
      (select p.name from parentage g join horses p on p.id = g.parent_id where g.foal_id = h.id and role = 'dam') as dam
      from horses h join lateral (select id, mime from files where horse_id = h.id and kind = 'dna' order by created_at desc limit 1) f on true where h.dna = 'sent' order by h.id` : [],
    admin ? sql<{ id: number; name: string; farm: string; place: string; phone: string }[]>`select id, name, farm, place, phone from people where status = 'new' and phone is not null order by id` : [],
  ])
  return { parents, foals, transfers, holds, claims, dna, members, count: parents.length + foals.length + transfers.length + holds.length + claims.length + dna.length + members.length }
}
