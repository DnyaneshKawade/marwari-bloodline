import 'server-only'
import { db } from '../db'

/** Horses of this member about which something good was confirmed in the last week. */
export const goodNews = (me: number) => db()<{ id: number; name: string; late: boolean; at: Date }[]>`select h.id, h.name, h.late, max(l.at) as at from horses h join history l on l.horse_id = h.id where h.owner_id = ${me} and h.hold is null and l.at > now() - interval '7 days'
  and (l.what = 'DNA report: verified' and h.dna = 'verified' or exists (select 1 from shows s where s.horse_id = h.id and s.status = 'verified' and s.result <> 'Fourth or consolation' and l.what = 'Verified show record: ' || s.show || ' ' || s.year)) group by h.id order by max(l.at) desc limit 3`
