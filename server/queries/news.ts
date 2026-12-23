import 'server-only'
import { NEWS, addedAs, type NewsKind } from '../../domain/news'
import { db } from '../db'

export type News = { kind: NewsKind; on: string; farm_id: number; farm: string; farm_photo: string | null; farm_checked: boolean; id: number; name: string; late: boolean; colour: string; photo: string | null; /** The sire or dam at the farm. */ parent: string | null; show: string | null; result: string | null; class: string | null }
type Row = News & { born: string | null; born_year_only: boolean }

/** What happened at the farms this member follows, newest first. It is read from the records themselves, so what was corrected or removed is not news any more. */
export async function newsFor(me: number): Promise<News[]> {
  const sql = db(), since = sql`now() - make_interval(days => ${NEWS.days})`
  const rows = await sql<Row[]>`
    with farms as (select p.id, coalesce(nullif(p.farm, ''), p.name) as farm, p.farm_check is not null as farm_checked, (select f.id from files f where f.person_id = p.id) as farm_photo from follows w join people p on p.id = w.farm_id where w.follower_id = ${me} and p.status <> 'blocked'),
    here as (select h.id, h.name, h.owner_id, h.created_at, h.at_stud from horses h join farms f on f.id = h.owner_id where h.hold is null),
    came as (select h.id, max(l.at) as at from here h join history l on l.horse_id = h.id and l.person_id = h.owner_id and l.what in ('Accepted the transfer', 'Accepted the horse as its new owner') group by h.id),
    news as (
      select 'horse' as kind, h.created_at as at, h.owner_id as farm_id, h.id, null::uuid as photo, null::text as parent, null::int as show_id from here h where h.created_at > ${since} and not exists (select 1 from came c where c.id = h.id)
      union all select 'came', c.at, h.owner_id, h.id, null, null, null from came c join here h on h.id = c.id where c.at > ${since}
      union all select distinct on (g.foal_id) 'sired', g.decided_at, h.owner_id, k.id, null, h.name, null from here h join parentage g on g.parent_id = h.id and g.status = 'verified' join horses k on k.id = g.foal_id and k.hold is null
        where g.decided_at > ${since} and k.born > current_date - 800 and not exists (select 1 from farms f where f.id = k.owner_id)
      union all select 'show', l.at, h.owner_id, h.id, null, null, s.id from here h join shows s on s.horse_id = h.id and s.status = 'verified'
        cross join lateral (select coalesce(max(at), s.created_at) as at from history where horse_id = h.id and what = 'Verified show record: ' || s.show || ' ' || s.year) l where l.at > ${since}
      union all (select distinct on (h.id, p.created_at::date) 'photo', p.created_at, h.owner_id, h.id, p.id, null, null from here h join files p on p.horse_id = h.id and p.kind = 'photo'
        where p.created_at > ${since} and p.created_at > h.created_at + interval '1 day' order by h.id, p.created_at::date, p.created_at desc)
      union all select 'stud', max(l.at), h.owner_id, h.id, null, null, null from here h join history l on l.horse_id = h.id and l.what like 'At stud%' where h.at_stud and l.at > ${since} and l.at > h.created_at + interval '1 day' group by h.id, h.owner_id
    )
    select n.kind, (n.at at time zone 'Asia/Kolkata')::date as on, n.farm_id, f.farm, f.farm_photo, f.farm_checked, n.parent, h.id, h.name, h.late, h.colour, h.born, h.born_year_only, coalesce(n.photo, (select id from files where horse_id = h.id and kind = 'photo' order by cover desc, created_at desc limit 1)) as photo, s.show || ' ' || s.year as show, s.result, s.class
    from (select * from news order by at desc limit ${NEWS.most}) n join farms f on f.id = n.farm_id join horses h on h.id = n.id left join shows s on s.id = n.show_id order by n.at desc`
  return rows.map(({ born, born_year_only, ...r }) => ({ ...r, kind: r.kind === 'horse' ? addedAs(born, born_year_only, r.on) : r.kind }))
}

/** Who a member follows, by name. */
export const followedBy = (me: number) => db()<{ id: number; name: string; photo: string | null; checked: boolean }[]>`select p.id, coalesce(nullif(p.farm, ''), p.name) as name, (select f.id from files f where f.person_id = p.id) as photo, p.farm_check is not null as checked
  from follows w join people p on p.id = w.farm_id where w.follower_id = ${me} and p.status <> 'blocked' order by lower(coalesce(nullif(p.farm, ''), p.name)) limit 500`

/** Farms to begin with: those with the most horses that are not followed yet. */
export const farmsToFollow = (me: number) => db()<{ id: number; name: string; photo: string | null; checked: boolean; n: number }[]>`select p.id, coalesce(nullif(p.farm, ''), p.name) as name, (select f.id from files f where f.person_id = p.id) as photo, p.farm_check is not null as checked, count(h.id)::int as n
  from people p join horses h on h.owner_id = p.id and h.hold is null where p.phone is not null and p.status = 'active' and p.role = 'member' and p.id <> ${me} and not exists (select 1 from follows w where w.follower_id = ${me} and w.farm_id = p.id) group by p.id order by p.farm_check is not null desc, n desc, p.id limit 6`
