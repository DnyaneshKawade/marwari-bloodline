import 'server-only'
import type { Me } from '../../domain/types'
import { isMine } from '../approver'
import { db } from '../db'
import { expecting } from './horses'

export type Waiting = { kind: string; n: number; oldest: Date | null }
/** The open questions of the Approvals page by kind, with the oldest one where its date is known. */
export async function waitingByKind(me: Me) {
  const sql = db(), mine = isMine(sql, me), none = sql`null::timestamptz as oldest`
  return sql<Waiting[]>`select * from (
    select 'member' as kind, count(*)::int as n, min(created_at) as oldest from people where status = 'new' and phone is not null
    union all select 'hold', count(*)::int, min(created_at) from horses where hold is not null
    union all select 'parent', count(*)::int, ${none} from parentage g join horses f on f.id = g.foal_id where g.status = 'pending' and f.hold is null and ${mine}
    union all select 'covering', count(*)::int, min(created_at) from coverings where status = 'pending' and ${mine}
    union all select 'foal', count(*)::int, ${none} from pregnancies g where status = 'pending' and ${expecting(sql)} and ${mine}
    union all select 'claim', count(*)::int, ${none} from claims
    union all select 'show', count(*)::int, min(s.created_at) from shows s join horses h on h.id = s.horse_id where s.status = 'pending' and h.hold is null
    union all select 'report', count(*)::int, min(created_at) from reports where open
    union all select 'conduct', count(*)::int, min(created_at) from member_reports where open
    union all select 'dna', count(*)::int, min((select max(created_at) from files where horse_id = h.id and kind = 'dna')) from horses h where dna = 'sent'
    union all select 'transfer', count(*)::int, min(created_at) from transfers where to_id = ${me.id}
    union all select 'sale', count(*)::int, min(s.created_at) from sales s join people b on b.phone = s.phone where b.id = ${me.id} and not exists (select 1 from claims c where c.horse_id = s.horse_id and c.person_id = b.id)) w where n > 0`
}

export type Week = { from: string; to: string; members: number; horses: number; photos: number }
export const WEEKS = 8
/** What was added in each of the last weeks, from Monday to Sunday in India, newest first. */
export const byWeek = () => {
  const sql = db(), week = sql`date_trunc('week', created_at at time zone 'Asia/Kolkata')::date`
  const first = sql`(date_trunc('week', now() at time zone 'Asia/Kolkata') - make_interval(weeks => ${WEEKS - 1}::int))`, recent = sql`created_at >= ${first} at time zone 'Asia/Kolkata'`
  return sql<Week[]>`with added as (
      select ${week} as monday, 1 as member, 0 as horse, 0 as photo from people where phone is not null and ${recent}
      union all select ${week}, 0, 1, 0 from horses where ${recent}
      union all select ${week}, 0, 0, 1 from files where kind = 'photo' and ${recent})
    select d::date::text as from, (d::date + 6)::text as to, count(member) filter (where member = 1)::int as members, count(horse) filter (where horse = 1)::int as horses, count(photo) filter (where photo = 1)::int as photos
    from generate_series(${first}, now() at time zone 'Asia/Kolkata', interval '7 days') d left join added on monday = d::date group by d order by d desc`
}

export const databaseBytes = async () => +(await db()<{ bytes: string }[]>`select pg_database_size(current_database())::text as bytes`)[0].bytes
export const siteState = async () => (await db()<{ members: number; horses: number; photos: number; photo_bytes: number; backup: Date | null; daily: Date | null }[]>`select
  (select count(*)::int from people where phone is not null) as members, (select count(*)::int from horses) as horses, (select count(*)::int from files where kind = 'photo') as photos,
  pg_total_relation_size('files')::float8 as photo_bytes, (select at from backup_done) as backup, (select ran_on::timestamp at time zone 'Asia/Kolkata' from push_key) as daily`)[0]
