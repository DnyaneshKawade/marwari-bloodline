import 'server-only'
import { today } from '../../domain/breeding'
import { KEPT_DAYS } from '../../domain/limits'
import { WEIGHT, type Why } from '../../domain/discover'
import type { Horse } from '../../domain/types'
import { db } from '../db'

export type Pick = Horse & { why: Why | null; /** The horse the reason speaks of. */ by: string | null; by_late: boolean | null; seen: boolean }

/** Horses for one member, the likeliest first: close relatives of those they saved, own or opened, then all others. What they have opened before comes last.
 *  Within a day the order stays, so that going on or coming back never shifts the page. That is why today's openings count only tomorrow.
 *  look: admin sees the site as this member, and must not learn what they opened. */
export function picksFor(me: number, most: number, only: 'new relatives' | 'all', look = false): Promise<Pick[]> {
  const sql = db(), day = today(), start = sql`(${day}::date::timestamp at time zone 'Asia/Kolkata')`
  return sql<Pick[]>`
    with looked as (select distinct h.id from opened o join horses h on h.id::text = o.what where o.kind = 'horse' and o.tapped and o.who = ${look ? '' : 'm' + me} and o.day < ${day}),
    liked as (select id, sum(w)::int as w from (
        select horse_id as id, ${WEIGHT.saved}::int as w from saved_horses where person_id = ${me} and at < ${start}
        union all select id, ${WEIGHT.own}::int from horses where owner_id = ${me}
        union all select id, ${WEIGHT.opened}::int from looked) x group by id order by 2 desc, id desc limit 60),
    seed as (select l.id, l.w, h.name, h.late from liked l join horses h on h.id = l.id where h.hold is null),
    kin as (
      select g.foal_id as id, s.w, s.name, s.late, 'foal' as why from seed s join parentage g on g.parent_id = s.id and g.status <> 'rejected'
      union all select o.foal_id, s.w, s.name, s.late, g.role::text from seed s join parentage g on g.foal_id = s.id and g.status <> 'rejected' join parentage o on o.parent_id = g.parent_id and o.role = g.role and o.foal_id <> s.id and o.status <> 'rejected'),
    best as (select distinct on (id) id, name, late, why, sum(w) over (partition by id) as score from kin order by id, w desc, why, name)
    select h.*, b.why, b.name as by, b.late as by_late, l.id is not null as seen
    from horse_now h left join best b on b.id = h.id left join looked l on l.id = h.id
    where h.hold is null and h.owner_id is distinct from ${me}
      and not exists (select 1 from blocks x where (x.person_id = ${me} and x.blocked_id = h.owner_id) or (x.person_id = h.owner_id and x.blocked_id = ${me}))
      ${only === 'all' ? sql`` : sql`and b.id is not null and l.id is null and not exists (select 1 from saved_horses s where s.person_id = ${me} and s.horse_id = h.id)`}
    order by l.id is not null, h.photo is null, b.score desc nulls last, md5(h.id::text || ${day}), h.id limit ${most}`
}

/** The horses this member opened last, without their own. */
export const openedLately = (me: number, most: number) => db()<Horse[]>`select h.* from (select what, max(at) as at from opened where kind = 'horse' and tapped and who = ${'m' + me} and day > ${today()}::date - ${KEPT_DAYS}::int group by what) o
  join horse_now h on h.id::text = o.what where h.hold is null and h.owner_id is distinct from ${me} order by o.at desc limit ${most}`
