import 'server-only'
import { cache } from 'react'
import { db } from './db'
import { nameKey } from './rules'
import type { Me } from './auth'

export type Horse = {
  id: number; name: string; name_key: string; sex: 'male' | 'female'; born: string | null; born_year_only: boolean
  colour: string; colour_name: string; markings: string; microchip: string | null; dna: 'none' | 'sent' | 'verified' | 'mismatch'
  listed_by: number; hold: string | null; photo: string | null
  owner_id: number | null; owner_name: string | null; owner_farm: string | null; owner_place: string | null; owner_member: boolean | null
  sire_name: string | null; sire_status: Status | null; dam_name: string | null; dam_status: Status | null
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
const like = (q: string) => '%' + q.trim().replace(/[\\%_]/g, '\\$&') + '%'
const idIn = (q: string) => { const n = /^(?:mbr-?)?0*(\d{1,9})$/i.exec(q.trim())?.[1]; return n ? +n : 0 }
/** Ids that match by name, owner, stud farm or public ID. Each part can use its own index. */
function matches(q: string) {
  const sql = db(), key = nameKey(q)
  return sql`(select id from horses where ${key ? sql`name_key like ${'%' + key + '%'}` : sql`false`}
    union select id from horses where owner_id in (select id from people where name ilike ${like(q)} or farm ilike ${like(q)})
    union select ${idIn(q)}::int)`
}
export const PAGE = 24
export const TYPES = ['stallion', 'mare', 'colt', 'filly'] as const
export async function searchHorses(q: string, type: string, page = 1, verified = false) {
  const sql = db(), young = sql`born > current_date - 1461`
  const ids = (await sql<{ id: number }[]>`select id from horses h where hold is null ${q.trim() ? sql`and id in ${matches(q)}` : sql``}
    ${type === 'stallion' ? sql`and sex = 'male' and (${young}) is not true` : type === 'mare' ? sql`and sex = 'female' and (${young}) is not true` : type === 'colt' ? sql`and sex = 'male' and ${young}` : type === 'filly' ? sql`and sex = 'female' and ${young}` : sql``}
    ${verified ? sql`and dna = 'verified'` : sql``} order by born desc nulls last, id desc limit ${PAGE + 1} offset ${(page - 1) * PAGE}`).map(r => r.id)
  const rows = ids.length ? await sql<Horse[]>`select * from horse_now where id in ${sql(ids.slice(0, PAGE))} order by born desc nulls last, id desc` : []
  return { rows, more: ids.length > PAGE }
}
export type Hit = { id: number; name: string; code: string; year: string; owner: string; photo: string | null; colour: string; parents: string }
/** Suggestions while typing. Best name matches first. Only what is public anyway. */
export async function suggest(q: string, sex?: 'male' | 'female') {
  const sql = db(), key = nameKey(q)
  if (!key) return { horses: [] as Hit[], farms: [] as { id: number; name: string; place: string }[] }
  const [horses, farms] = await Promise.all([
    sql<Horse[]>`select * from horse_now where id in (select id from horses where hold is null ${sex ? sql`and sex = ${sex}` : sql``} and id in ${matches(q)}
      order by (name_key = ${key}) desc, (name_key like ${key + '%'}) desc, born desc nulls last limit 7) order by (name_key = ${key}) desc, (name_key like ${key + '%'}) desc, born desc nulls last`,
    sex ? [] : sql<{ id: number; name: string; place: string }[]>`select id, case when farm = '' then name else farm end as name, place from people where phone is not null and role = 'member' and status = 'active' and (name ilike ${like(q)} or farm ilike ${like(q)}) order by id limit 3`,
  ])
  return { farms: [...farms], horses: horses.map((h): Hit => ({ id: h.id, name: h.name, code: publicId(h.id), year: h.born?.slice(0, 4) ?? 'year not known', owner: h.owner_farm || h.owner_name || 'owner not known', photo: h.photo, colour: h.colour, parents: [h.sire_name, h.dam_name].filter(Boolean).join(' × ') })) }
}
export const parentsOf = (ids: number[]) => ids.length ? db()<Link[]>`select g.*, case when p.role = 'admin' then 'admin' else p.name end as approver_name, p.phone is not null as approver_member from parentage g left join people p on p.id = g.approver_id where foal_id in ${db()(ids)}` : Promise.resolve([] as Link[])

export type Node = { path: string; id: number; name: string; year: string | null; status: Status; held: boolean; photo: string | null; colour: string }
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
export type Show = { id: number; show: string; place: string; year: number; class: string; result: string; status: 'pending' | 'verified' }
export const showsOf = (id: number) => db()<Show[]>`select id, show, place, year, class, result, status from shows where horse_id = ${id} order by year desc, id desc`
export const filesOf = (id: number, kind: string) => db()<{ id: string; mime: string }[]>`select id, mime from files where horse_id = ${id} and kind = ${kind} order by created_at desc`
export const getPerson = async (id: number): Promise<Person | null> => Number.isInteger(id) && id > 0 && id <= 2147483647
  ? (await db()<Person[]>`select id, name, farm, place, phone is not null as member from people where id = ${id} and status <> 'blocked'`)[0] ?? null : null

/** Everything waiting for this person. */
export async function waitingFor(me: Me) {
  const sql = db(), admin = me.role === 'admin'
  const mine = admin ? sql`(g.approver_id = ${me.id} or g.approver_id is null)` : sql`g.approver_id = ${me.id}`
  const [parents, foals, transfers, holds, claims, dna, members, shows] = await Promise.all([
    sql<{ foal_id: number; role: 'sire' | 'dam'; parent_id: number; foal: string; parent: string; born: string | null; born_year_only: boolean; covered_on: string | null; lister: string; approver_id: number | null; foal_photo: string | null; foal_colour: string; parent_photo: string | null; parent_colour: string }[]>`
      select g.*, f.colour as foal_colour, p.colour as parent_colour, (select id from files where horse_id = f.id and kind = 'photo' order by created_at desc limit 1) as foal_photo, (select id from files where horse_id = p.id and kind = 'photo' order by created_at desc limit 1) as parent_photo, f.name as foal, f.born, f.born_year_only, p.name as parent, l.name as lister from parentage g join horses f on f.id = g.foal_id join horses p on p.id = g.parent_id join people l on l.id = f.listed_by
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
    admin ? sql<(Show & { horse_id: number; name: string; who: string })[]>`select s.*, h.name, p.name as who from shows s join horses h on h.id = s.horse_id join people p on p.id = s.added_by where s.status = 'pending' and h.hold is null order by s.id` : [],
  ])
  return { parents, foals, transfers, holds, claims, dna, members, shows, count: shows.length +  parents.length + foals.length + transfers.length + holds.length + claims.length + dna.length + members.length }
}

/** Number for the badge. One small query, because it runs on every page. */
export async function waitingCount(me: Me) {
  const sql = db(), admin = me.role === 'admin', mine = admin ? sql`(g.approver_id = ${me.id} or g.approver_id is null)` : sql`g.approver_id = ${me.id}`
  const [r] = await sql<{ n: number }[]>`select ((select count(*) from parentage g join horses f on f.id = g.foal_id where g.status = 'pending' and f.hold is null and ${mine})
    + (select count(*) from pregnancies g where status = 'pending' and ${mine}) + (select count(*) from transfers where to_id = ${me.id})
    ${admin ? sql`+ (select count(*) from horses where hold is not null) + (select count(*) from claims) + (select count(*) from shows s join horses h on h.id = s.horse_id where s.status = 'pending' and h.hold is null) + (select count(*) from horses where dna = 'sent') + (select count(*) from people where status = 'new' and phone is not null)` : sql``})::int as n`
  return r.n
}
const g = globalThis as unknown as { totals?: { at: number; v: Promise<{ horses: number; farms: number; dna: number }> } }
/** Totals for the home page, counted at most once a minute. */
export function totals() {
  if (!g.totals || Date.now() - g.totals.at > 60_000) {
    const v = db()<{ horses: number; farms: number; dna: number }[]>`select count(*)::int as horses, (count(*) filter (where dna = 'verified'))::int as dna, (select count(*)::int from people where phone is not null and role = 'member' and status = 'active') as farms from horses where hold is null`.then(r => r[0])
    v.catch(() => { g.totals = undefined })
    g.totals = { at: Date.now(), v }
  }
  return g.totals.v
}
