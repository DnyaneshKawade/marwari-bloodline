import 'server-only'
import { db } from '../db'

export type Request = { id: number; mare_id: number; mare: string; mare_late: boolean; stallion_id: number; stallion: string; stallion_late: boolean; wanted_on: string | null; note: string; status: 'pending' | 'accepted' | 'declined'; reply: string; sent_on: string
  /** The other side: who they are, and their number if they share it. */ who_id: number; who: string; phone: string | null; /** The covering that came of it. */ covered_on: string | null }

const pick = () => db()`r.id, r.mare_id, m.name as mare, m.late as mare_late, r.stallion_id, s.name as stallion, s.late as stallion_late, r.wanted_on, r.note, r.status, r.reply, (r.created_at at time zone 'Asia/Kolkata')::date as sent_on, p.id as who_id, coalesce(nullif(p.farm, ''), p.name) as who,
  (select max(c.covered_on) from coverings c where c.mare_id = r.mare_id and c.stallion_id = r.stallion_id and c.status <> 'rejected' and c.covered_on >= (r.created_at at time zone 'Asia/Kolkata')::date) as covered_on`

/** One of the two has blocked the other, so neither sees a number. */
const parted = (me: number) => db()`exists (select 1 from blocks b where (b.person_id = ${me} and b.blocked_id = p.id) or (b.person_id = p.id and b.blocked_id = ${me}))`

/** What this member asked for, newest first. */
export const askedBy = (me: number) => db()<Request[]>`select ${pick()}, case when p.status = 'active' and not ${parted(me)} then coalesce(p.contact, case when r.reply_phone then p.phone end) end as phone
  from covering_requests r join horses m on m.id = r.mare_id join horses s on s.id = r.stallion_id join people p on p.id = s.owner_id where r.by_id = ${me} order by r.id desc limit 100`

/** Requests for the stallions of this member. A blocked member's requests are not shown. */
export const askedOf = (me: number, status: 'pending' | 'accepted', stallion: number | null = null) => db()<Request[]>`select ${pick()}, case when not ${parted(me)} then coalesce(p.contact, case when r.share_phone then p.phone end) end as phone
  from covering_requests r join horses m on m.id = r.mare_id join horses s on s.id = r.stallion_id join people p on p.id = r.by_id
  where s.owner_id = ${me} and r.status = ${status} and p.status = 'active' ${stallion ? db()`and s.id = ${stallion}` : db()``} order by r.id desc limit 100`

/** The mares this member could ask for. The rules are checked again when the request is sent. */
export const maresOf = (me: number) => db()<{ id: number; name: string; born: string | null; born_year_only: boolean; sex: string; late: boolean; hold: string | null }[]>`select id, name, born, born_year_only, sex, late, hold from horses where owner_id = ${me} and sex = 'female' and not late and hold is null order by name limit 500`
