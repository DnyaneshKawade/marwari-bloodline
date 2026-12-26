import 'server-only'
import { PREGNANCY, today } from '../../domain/breeding'
import { REMIND } from '../../domain/notify'
import { NEWS, SUGGESTED, addedAs, type NewsKind } from '../../domain/news'
import type { Horse, Status } from '../../domain/types'
import { db } from '../db'
import { expecting } from './horses'

export type News = { kind: NewsKind; on: string; at: Date; farm_id: number; farm: string; farm_photo: string | null; farm_coat: string | null; farm_checked: boolean; id: number; name: string; late: boolean; colour: string; photo: string | null; /** The sire or dam at the farm. */ parent: string | null; show: string | null; result: string | null; class: string | null; /** The words of an update. */ said: string | null; post_id: number | null
  /** Told with a new horse or foal. */ sire_name: string | null; sire_late: boolean | null; dam_name: string | null; dam_late: boolean | null }
type Row = News & { born: string | null; born_year_only: boolean; sire_status: Status | null; dam_status: Status | null }

/** The kind of a new horse depends on its age. A parent that was turned down is not named. */
const told = ({ born, born_year_only, sire_status, dam_status, ...r }: Row): News => ({ ...r, sire_name: sire_status === 'rejected' ? null : r.sire_name, dam_name: dam_status === 'rejected' ? null : r.dam_name, kind: r.kind === 'horse' ? addedAs(born, born_year_only, r.on) : r.kind })

/** Farms this member does not follow where something was added lately. Only the latest entries of the whole studbook are read, so the work does not grow with it. known: farms whose horses the member liked, they come first. */
export const livelyFarms = (me: number, known: number[] = [], sql = db()): ReturnType<typeof sql> => sql`select r.owner_id from (
      select unnest(${known}::int[]) as owner_id, now() as at union all
      select owner_id, created_at as at from (select owner_id, created_at from horses where hold is null order by id desc limit ${SUGGESTED.read}) h
      union all select h.owner_id, p.created_at from (select horse_id, created_at from posts order by id desc limit ${SUGGESTED.read}) p join horses h on h.id = p.horse_id
      union all select h.owner_id, s.created_at from (select horse_id, created_at from shows where status = 'verified' order by id desc limit ${SUGGESTED.read}) s join horses h on h.id = s.horse_id) r
    join people o on o.id = r.owner_id where o.id <> ${me} and o.phone is not null and o.status = 'active' and o.role = 'member' and not exists (select 1 from follows w where w.follower_id = ${me} and w.farm_id = o.id)
      and not exists (select 1 from blocks b where (b.person_id = ${me} and b.blocked_id = o.id) or (b.person_id = o.id and b.blocked_id = ${me})) group by r.owner_id order by max(r.at) desc limit ${SUGGESTED.farms}`

export type Noted = { kind: NewsKind; at: Date; farm_id: number; id: number; photo_id: string | null; parent: string | null; show_id: number | null; post_id: number | null }
/** The farms a member follows. One who has not joined, or has left, has no page and no news. */
export const followedFarms = (me: number, sql = db()): ReturnType<typeof sql> => sql`select f.farm_id from follows f join people p on p.id = f.farm_id where f.follower_id = ${me} and p.phone is not null`
/** All that is new at these farms, as the table "news" for the question that follows. */
export function entries(farms: ReturnType<ReturnType<typeof db>>) {
  const sql = db(), since = sql`now() - make_interval(days => ${NEWS.days})`
  return sql`with farms as (select p.id, coalesce(nullif(p.farm, ''), p.name) as farm, p.farm_check is not null as farm_checked, (select f.id from files f where f.person_id = p.id) as farm_photo, (select h.colour from horses h where h.owner_id = p.id and h.hold is null order by h.id limit 1) as farm_coat from people p where p.status <> 'blocked' and p.id in (${farms})),
    here as (select h.id, h.name, h.owner_id, h.created_at, h.at_stud from horses h join farms f on f.id = h.owner_id where h.hold is null),
    came as (select h.id, max(l.at) as at from here h join history l on l.horse_id = h.id and l.person_id = h.owner_id and l.what in ('Accepted the transfer', 'Accepted the horse as its new owner') group by h.id),
    noted as (
      select 'horse' as kind, h.created_at as at, h.owner_id as farm_id, h.id, null::uuid as photo_id, null::text as parent, null::int as show_id from here h where h.created_at > ${since} and not exists (select 1 from came c where c.id = h.id)
      union all select 'came', c.at, h.owner_id, h.id, null, null, null from came c join here h on h.id = c.id where c.at > ${since}
      union all select distinct on (g.foal_id) 'sired', g.decided_at, h.owner_id, k.id, null, h.name, null from here h join parentage g on g.parent_id = h.id and g.status = 'verified' join horses k on k.id = g.foal_id and k.hold is null
        where g.decided_at > ${since} and k.born > current_date - 800 and not exists (select 1 from farms f where f.id = k.owner_id)
      union all select 'show', l.at, h.owner_id, h.id, null, null, s.id from here h join shows s on s.horse_id = h.id and s.status = 'verified'
        cross join lateral (select coalesce(max(at), s.created_at) as at from history where horse_id = h.id and what = 'Verified show record: ' || s.show || ' ' || s.year) l where l.at > ${since}
      union all (select distinct on (h.id, p.created_at::date) 'photo', p.created_at, h.owner_id, h.id, p.id, null, null from here h join files p on p.horse_id = h.id and p.kind = 'photo'
        where p.created_at > ${since} and p.created_at > h.created_at + interval '1 day' and not exists (select 1 from posts where file_id = p.id) order by h.id, p.created_at::date, p.created_at desc)
      union all select 'stud', max(l.at), h.owner_id, h.id, null, null, null from here h join history l on l.horse_id = h.id and l.what like 'At stud%' where h.at_stud and l.at > ${since} and l.at > h.created_at + interval '1 day' group by h.id, h.owner_id
    ),
    news as (select *, null::text as said, null::int as post_id from noted
      union all select 'post', p.created_at, h.owner_id, h.id, p.file_id, null, null, p.text, p.id from here h join posts p on p.horse_id = h.id and p.person_id = h.owner_id where p.created_at > ${since})`
}
/** What happened at the farms this member follows, newest first. It is read from the records themselves, so what was corrected or removed is not news any more.
 *  With 'suggested' it is news of other farms: a few entries of each, first the newest of every farm, so that no farm fills the page. */
export async function newsFor(me: number, most: number = NEWS.most, from: 'followed' | 'suggested' = 'followed'): Promise<News[]> {
  const sql = db(), other = from === 'suggested'
  const rows = await sql<Row[]>`
    ${entries(other ? livelyFarms(me) : followedFarms(me))}
    select n.kind, n.said, n.post_id, n.at, (n.at at time zone 'Asia/Kolkata')::date as on, n.farm_id, f.farm, f.farm_photo, f.farm_coat, f.farm_checked, n.parent, h.id, h.name, h.late, h.colour, h.born, h.born_year_only, h.sire_name, h.sire_late, h.sire_status, h.dam_name, h.dam_late, h.dam_status, coalesce(n.photo_id, (select id from files where horse_id = h.id and kind = 'photo' order by cover desc, created_at desc limit 1)) as photo, s.show || ' ' || s.year as show, s.result, s.class
    from (${other ? sql`select * from (select one.*, row_number() over (partition by farm_id order by at desc) as nth from (select distinct on (id) * from news where kind <> 'sired' order by id, at desc) one) x where nth <= ${SUGGESTED.each} order by nth, at desc limit ${most}` : sql`select *, 1 as nth from news order by at desc limit ${most}`}) n join farms f on f.id = n.farm_id join horse_now h on h.id = n.id left join shows s on s.id = n.show_id order by n.nth, n.at desc`
  return rows.map(told)
}

/** The words and pictures of chosen entries, in the same order. */
export async function newsOf(chosen: Noted[]): Promise<News[]> {
  if (!chosen.length) return []
  const sql = db(), of = <K extends keyof Noted>(k: K) => chosen.map(n => n[k])
  const rows = await sql<(Row & { nth: number })[]>`select n.nth, p.text as said, n.farm_id, coalesce(nullif(o.farm, ''), o.name) as farm, o.farm_check is not null as farm_checked, (select id from files where person_id = o.id) as farm_photo, (select k.colour from horses k where k.owner_id = o.id and k.hold is null order by k.id limit 1) as farm_coat,
      h.id, h.name, h.late, h.colour, h.born, h.born_year_only, h.sire_name, h.sire_late, h.sire_status, h.dam_name, h.dam_late, h.dam_status, coalesce(n.photo_id, h.photo) as photo, s.show || ' ' || s.year as show, s.result, s.class
    from unnest(${of('id')}::int[], ${of('farm_id')}::int[], ${of('photo_id')}::uuid[], ${of('show_id')}::int[], ${of('post_id')}::int[]) with ordinality n (id, farm_id, photo_id, show_id, post_id, nth)
    join people o on o.id = n.farm_id join horse_now h on h.id = n.id left join shows s on s.id = n.show_id left join posts p on p.id = n.post_id order by n.nth`
  return rows.map(({ nth, ...r }) => { const n = chosen[Number(nth) - 1]; return { ...told({ ...r, kind: n.kind, at: n.at, on: dayOf(n.at) }), parent: n.parent, post_id: n.post_id, kind: n.kind } })
}
const dayOf = (at: Date) => at.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

/** Who a member follows, by name. */
/** coat: the colour of a horse there, for the round picture of a farm without a photo. */
export const followedBy = (me: number) => db()<{ id: number; name: string; photo: string | null; checked: boolean; coat: string | null }[]>`select p.id, (select h.colour from horses h where h.owner_id = p.id and h.hold is null order by h.id limit 1) as coat, coalesce(nullif(p.farm, ''), p.name) as name, (select f.id from files f where f.person_id = p.id) as photo, p.farm_check is not null as checked
  from follows w join people p on p.id = w.farm_id where w.follower_id = ${me} and p.phone is not null and p.status <> 'blocked' order by lower(coalesce(nullif(p.farm, ''), p.name)) limit 500`

/** Farms to begin with: those with the most horses that are not followed yet. */
export type FarmToFollow = { id: number; name: string; photo: string | null; checked: boolean; n: number }
export const farmsToFollow = (me: number) => db()<FarmToFollow[]>`select p.id, coalesce(nullif(p.farm, ''), p.name) as name, (select f.id from files f where f.person_id = p.id) as photo, p.farm_check is not null as checked, count(h.id)::int as n
  from people p join horses h on h.owner_id = p.id and h.hold is null where p.phone is not null and p.status = 'active' and p.role = 'member' and p.id <> ${me} and not exists (select 1 from follows w where w.follower_id = ${me} and w.farm_id = p.id) and not exists (select 1 from blocks b where (b.person_id = ${me} and b.blocked_id = p.id) or (b.person_id = p.id and b.blocked_id = ${me})) group by p.id order by p.farm_check is not null desc, n desc, p.id limit 6`

/** The horses added last, for a home page without news. */
export const newestHorses = (most: number) => db()<Horse[]>`select * from horse_now where id in (select id from horses where hold is null order by id desc limit ${most}) order by id desc`

/** Mares of this member whose foal is due within a month, or was due and is not yet recorded. */
export const maresDue = (me: number) => db()<{ id: number; name: string; due: string }[]>`select h.id, h.name, g.covered_on + ${PREGNANCY.usual}::int as due from pregnancies g join horses h on h.id = g.mare_id
  where h.owner_id = ${me} and not h.late and g.status <> 'rejected' and ${expecting(db())} and g.covered_on + ${PREGNANCY.usual}::int <= ${today()}::date + ${REMIND.early}::int order by due limit 5`
