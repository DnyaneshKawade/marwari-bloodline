import 'server-only'
import { db } from '../db'

/** So long after joining the first steps are shown, in days. Then somebody who does not want them has peace. */
const SHOWN_FOR = 60
export type Beginning = { horse: number | null; photo: boolean; shared: boolean }
/** How far a new member has come, or null when they joined long ago. */
export const beginningOf = async (me: number) => (await db()<Beginning[]>`select h.id as horse, exists (select 1 from files f join horses o on o.id = f.horse_id where o.owner_id = p.id and f.kind = 'photo') as photo, p.first_shared_on is not null as shared
  from people p left join lateral (select id from horses where owner_id = p.id and hold is null order by id limit 1) h on true where p.id = ${me} and p.created_at > now() - make_interval(days => ${SHOWN_FOR})`)[0] ?? null

/** Horses of this member about which something good was confirmed in the last week. */
export const goodNews = (me: number) => db()<{ id: number; name: string; late: boolean }[]>`select h.id, h.name, h.late from horses h join history l on l.horse_id = h.id where h.owner_id = ${me} and h.hold is null and l.at > now() - interval '7 days'
  and (l.what = 'DNA report: verified' and h.dna = 'verified' or exists (select 1 from shows s where s.horse_id = h.id and s.status = 'verified' and s.result <> 'Fourth or consolation' and l.what = 'Verified show record: ' || s.show || ' ' || s.year)) group by h.id order by max(l.at) desc limit 3`
