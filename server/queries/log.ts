import 'server-only'
import { type Change, publicChange } from '../../domain/history'
import { db } from '../db'

export type LogFilter = { who: string; q: string; from: string; to: string; before: number }
export type Entry = { id: number; at: Date; what: string; who: string | null; horse_id: number | null; horse: string | null; about_id: number | null; about: string | null; about_member: boolean }
export const LOG_PAGE = 50

/** What people did, newest first. who: "admins", "all", or the number of one person. */
export async function readLog(f: LogFilter) {
  const sql = db(), all = sql``, like = '%' + f.q.replace(/[\\%_]/g, '\\$&') + '%'
  const rows = await sql<Entry[]>`select l.id::int, l.at, l.what, p.name as who, l.horse_id, h.name as horse, l.about_id, a.name as about, a.phone is not null as about_member from history l
    left join people p on p.id = l.person_id left join horses h on h.id = l.horse_id left join people a on a.id = l.about_id
    where ${f.who === 'all' ? sql`true` : f.who === 'admins' ? sql`l.person_id in (select id from people where role = 'admin' or helps is not null)` : sql`l.person_id = ${+f.who}`}
    ${f.q ? sql`and (l.what ilike ${like} or h.name ilike ${like} or a.name ilike ${like})` : all}
    ${f.from ? sql`and l.at >= ${f.from}::date::timestamp at time zone 'Asia/Kolkata'` : all} ${f.to ? sql`and l.at < (${f.to}::date + 1)::timestamp at time zone 'Asia/Kolkata'` : all}
    ${f.before ? sql`and l.id < ${f.before}` : all} order by l.id desc limit ${LOG_PAGE + 1}`
  return { rows: rows.slice(0, LOG_PAGE), more: rows.length > LOG_PAGE }
}
export const admins = () => db()<{ id: number; name: string }[]>`select id, name from people where role = 'admin' or helps is not null order by role, id`
/** For the member: when admin looked at the site as them, and why. */
export const looksAt = (member: number) => db()<{ id: number; started_at: Date; reason: string }[]>`select id, started_at, reason from support_views where member_id = ${member} order by id desc limit 10`

export type PublicChange = Change & { id: number; at: Date; who: { id: number; name: string; member: boolean } | null }
/** The changes of a horse that everybody may see, newest first. Who did it is left out for a blocked member. */
export async function changesOf(horse: number): Promise<PublicChange[]> {
  const rows = await db()<{ id: number; at: Date; what: string; person_id: number | null; name: string | null; staff: boolean; member: boolean }[]>`select l.id::int, l.at, l.what, p.id as person_id, coalesce(nullif(p.farm, ''), p.name) as name, coalesce(p.role = 'admin', false) as staff, p.phone is not null as member
    from history l left join people p on p.id = l.person_id and p.status <> 'blocked' where l.horse_id = ${horse} order by l.id desc limit 300`
  return rows.flatMap(r => { const c = publicChange(r.what); return c ? [{ ...c, id: r.id, at: r.at, byAdmin: c.byAdmin || r.staff, who: r.person_id && r.name ? { id: r.person_id, name: r.name, member: r.member } : null }] : [] })
}
