import 'server-only'
import type { Horse, Me } from '../../domain/types'
import { isMine } from '../approver'
import { db } from '../db'

export type Kin = { role: 'sire' | 'dam'; id: number; name: string; late: boolean; colour: string; photo: string | null }
export type Face = { photo: string | null; colour: string | null }
const photoOf = (sql: ReturnType<typeof db>, id: string) => sql`(select pic.id from files pic where pic.horse_id = ${sql(id)} and pic.kind = 'photo' order by pic.cover desc, pic.created_at desc limit 1)`

/** What a post shows besides the news itself: the horse, its parents, and where the farm is. One question each for all posts together. */
export async function feedDetails(horses: number[], farms: number[]) {
  if (!horses.length) return { horses: new Map<number, Horse>(), kin: new Map<number, Kin[]>(), farms: new Map<number, { district: string; reach: boolean }>() }
  const sql = db(), [rows, parents, places] = await Promise.all([
    sql<Horse[]>`select * from horse_now where id = any(${horses})`,
    sql<(Kin & { foal: number })[]>`select g.foal_id as foal, g.role, p.id, p.name, p.late, p.colour, ${photoOf(sql, 'p.id')} as photo from parentage g join horses p on p.id = g.parent_id and p.hold is null where g.foal_id = any(${horses}) and g.status <> 'rejected' order by g.role desc`,
    sql<{ id: number; district: string; reach: boolean }[]>`select id, coalesce(nullif(district, ''), state) as district, contact is not null as reach from people where id = any(${farms})`])
  const kin = new Map<number, Kin[]>()
  for (const { foal, ...k } of parents) kin.set(foal, [...kin.get(foal) ?? [], k])
  return { horses: new Map(rows.map(h => [h.id, h])), kin, farms: new Map(places.map(p => [p.id, p])) }
}

export type Asked = { foal_id: number; role: 'sire' | 'dam'; parent_id: number; foal: string; parent: string; lister: string; foal_photo: string | null; foal_colour: string; parent_photo: string | null; parent_colour: string }
/** The oldest question about a parent that waits for this member, to be answered between the posts. */
export async function firstAsk(me: Me): Promise<Asked | undefined> {
  const sql = db(), [a] = await sql<Asked[]>`select g.foal_id, g.role, g.parent_id, f.name as foal, p.name as parent, coalesce(nullif(l.farm, ''), l.name) as lister, f.colour as foal_colour, p.colour as parent_colour, ${photoOf(sql, 'f.id')} as foal_photo, ${photoOf(sql, 'p.id')} as parent_photo
    from parentage g join horses f on f.id = g.foal_id join horses p on p.id = g.parent_id join people l on l.id = f.listed_by where g.status = 'pending' and f.hold is null and ${isMine(sql, me)} order by f.id limit 1`
  return a
}
/** How many members keep this horse. Never who. */
export const savedBy = async (horse: number) => (await db()<{ n: number }[]>`select count(*)::int as n from saved_horses where horse_id = ${horse}`)[0].n
/** The names of this member's own horses, to say "your". */
export const ownNames = async (me: number) => new Set((await db()<{ name: string }[]>`select name from horses where owner_id = ${me} and hold is null`).map(h => h.name))
/** This member's horses to choose from, those added last first. */
export const ownToShare = (me: number) => { const sql = db(); return sql<{ id: number; name: string; late: boolean; colour: string; photo: string | null }[]>`select h.id, h.name, h.late, h.colour, ${photoOf(sql, 'h.id')} as photo from horses h where h.owner_id = ${me} and h.hold is null order by h.id desc limit 300` }
/** The round picture of this member's own page. */
export const ownFace = async (me: number) => (await db()<{ name: string; photo: string | null; coat: string | null }[]>`select coalesce(nullif(p.farm, ''), p.name) as name, (select f.id from files f where f.person_id = p.id) as photo, (select h.colour from horses h where h.owner_id = p.id and h.hold is null order by h.id limit 1) as coat from people p where p.id = ${me}`)[0]
