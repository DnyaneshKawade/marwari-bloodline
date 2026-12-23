import 'server-only'
import { UNDO_DAYS } from '../../domain/join'
import { db } from '../db'

/** The horse that this ID leads to since it was joined, or null. */
export const joinedInto = async (id: number) => Number.isInteger(id) && id > 0 && id <= 2147483647 ? (await db()<{ kept_id: number }[]>`select kept_id from joins where gone_id = ${id} and undone_at is null`)[0]?.kept_id ?? null : null

type Pair = { a: number; b: number; a_name: string; b_name: string; why: string }
/** Pairs that sound the same or nearly so, best evidence first. Nearly the same is looked for among the newest entries only, because comparing every horse with every other would take far too long. */
export const likelyPairs = () => db()<Pair[]>`
  with same as (select a.id as a, b.id as b, 2 as points from horses a join horses b on b.sound = a.sound and b.id > a.id where a.sound <> '' and a.sound in (select sound from horses group by sound having count(*) between 2 and 12)),
  newest as (select id, sound from horses where sound <> '' order by id desc limit 150),
  near as (select least(n.id, x.id) as a, greatest(n.id, x.id) as b, 1 as points from newest n join lateral (select id from horses h where h.sound % n.sound and h.sound <> n.sound and h.id <> n.id order by similarity(h.sound, n.sound) desc limit 5) x on true),
  pairs as (select a, b, max(points) as points from (select * from same union all select * from near) p group by a, b)
  select p.a, p.b, a.name as a_name, b.name as b_name, concat_ws(', ', case when p.points = 2 then 'same name' else 'similar name' end, case when sa.parent_id = sb.parent_id then 'same sire' end, case when da.parent_id = db.parent_id then 'same dam' end,
      case when extract(year from a.born) = extract(year from b.born) then 'same birth year' end, case when a.owner_id = b.owner_id then 'same owner' end) as why
  from pairs p join horses a on a.id = p.a join horses b on b.id = p.b
    left join parentage sa on sa.foal_id = a.id and sa.role = 'sire' left join parentage sb on sb.foal_id = b.id and sb.role = 'sire' left join parentage da on da.foal_id = a.id and da.role = 'dam' left join parentage db on db.foal_id = b.id and db.role = 'dam'
  where a.sex = b.sex and (a.born is null or b.born is null or extract(year from a.born) = extract(year from b.born)) and (a.microchip is null or b.microchip is null)
    and not exists (select 1 from not_same n where n.low_id = p.a and n.high_id = p.b)
    and not exists (select 1 from parentage g where (g.foal_id = a.id and g.parent_id = b.id) or (g.foal_id = b.id and g.parent_id = a.id))
  order by p.points + (sa.parent_id is not distinct from sb.parent_id and sa.parent_id is not null)::int * 2 + (da.parent_id is not distinct from db.parent_id and da.parent_id is not null)::int * 2 + (a.born is not null and b.born is not null)::int + (a.owner_id = b.owner_id)::int desc nulls last, p.b desc limit 40`

export const recentJoins = () => db()<{ id: number; gone_id: number; gone_name: string; kept_id: number; name: string; who: string; at: Date }[]>`
  select j.id, j.gone_id, j.gone_name, j.kept_id, h.name, p.name as who, j.at from joins j join horses h on h.id = j.kept_id join people p on p.id = j.by_id where j.undone_at is null and j.at > now() - make_interval(days => ${UNDO_DAYS}) order by j.id desc limit 50`

/** What moves along with an entry. */
export const attached = async (id: number) => (await db()<{ foals: number; photos: number; reports: number; shows: number; coverings: number; open: string }[]>`select (select count(*)::int from parentage where parent_id = ${id}) as foals, (select count(*)::int from files where horse_id = ${id} and kind = 'photo') as photos, (select count(*)::int from files where horse_id = ${id} and kind = 'dna') as reports,
  (select count(*)::int from shows where horse_id = ${id}) as shows, (select count(*)::int from coverings where ${id} in (mare_id, stallion_id)) as coverings,
  concat_ws(', ', (select 'transfer to ' || p.name from transfers x join people p on p.id = x.to_id where horse_id = ${id}), (select 'sale to ' || p.name from sales x join people p on p.id = x.to_id where horse_id = ${id}), (select 'claim by ' || p.name from claims x join people p on p.id = x.person_id where horse_id = ${id})) as open`)[0]
