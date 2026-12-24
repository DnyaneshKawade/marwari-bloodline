import 'server-only'
import { type MemberSearch, readQuery } from '../../domain/members'
import type { Helps } from '../../domain/rights'
import type { FarmCheck } from '../../domain/types'
import { db } from '../db'

// Everything here is for admin only. Phone numbers, reasons and notes must not reach another page.
export type Member = { id: number; name: string; farm: string; place: string; phone: string; status: string; role: string; helps: Helps | null; of: number }
export const MEMBERS_PAGE = 50

export function findMembers(s: MemberSearch) {
  const sql = db(), all = sql``, asked = readQuery(s.q), like = (w: string) => '%' + w.replace(/[\\%_]/g, '\\$&') + '%'
  const words = 'phone' in asked ? sql`and phone like ${like(asked.phone)}` : asked.words.length ? sql`and concat_ws(' ', name, farm, place, district, state, email) ilike all (${asked.words.map(like)})` : all
  return sql<Member[]>`select id, name, farm, place, phone, status, role, helps, (count(*) over ())::int as of from people where phone is not null ${words}
    ${s.status ? sql`and status = ${s.status}` : all} ${s.district ? sql`and district = ${s.district}` : all} order by id desc limit ${MEMBERS_PAGE} offset ${(s.page - 1) * MEMBERS_PAGE}`
}
export const memberDistricts = () => db()<{ district: string }[]>`select distinct district from people where phone is not null and district <> '' order by 1`

export type FullMember = Omit<Member, 'of'> & { email: string | null; google: boolean; password: boolean; confirmed: boolean; phone_checked: boolean; created_at: Date; last_login: Date | null; block_reason: string; farm_check: FarmCheck | null; farm_checked_on: string | null; owned: number; listed: number; photos: number; asked: number }
export const fullMember = async (id: number) => Number.isInteger(id) && id > 0 && id <= 2147483647 ? (await db()<FullMember[]>`select id, name, farm, place, phone, status, role, helps, email, google_sub is not null as google, password is not null as password, email_verified as confirmed, phone_checked, created_at, last_login, block_reason, farm_check, farm_checked_on,
  (select count(*)::int from horses where owner_id = p.id) as owned, (select count(*)::int from horses where listed_by = p.id) as listed, (select count(*)::int from files where added_by = p.id and kind = 'photo') as photos,
  ((select count(*) from parentage g join horses f on f.id = g.foal_id where g.approver_id = p.id and g.status = 'pending' and f.hold is null) + (select count(*) from pregnancies where approver_id = p.id and status = 'pending') + (select count(*) from coverings where approver_id = p.id and status = 'pending')
    + (select count(*) from transfers where to_id = p.id) + (select count(*) from sales where phone = p.phone))::int as asked
  from people p where id = ${id} and phone is not null`)[0] ?? null : null

export type AboutThem = { id: number; horse_id: number; horse: string; reason: string; open: boolean; who: string; at: Date }
/** Mistakes that others reported on horses this member owns or listed. */
export const reportsAbout = (id: number) => db()<AboutThem[]>`select r.id, r.horse_id, h.name as horse, r.reason, r.open, w.name as who, r.created_at as at from reports r join horses h on h.id = r.horse_id join people w on w.id = r.person_id
  where ${id} in (h.owner_id, h.listed_by) and r.person_id <> ${id} order by r.open desc, r.id desc limit 20`
/** What others told admin about this member. */
export const conductOf = (id: number) => db()<{ id: number; reason: string; note: string; open: boolean; who: string; at: Date }[]>`select r.id, r.reason, r.note, r.open, p.name as who, r.created_at as at from member_reports r join people p on p.id = r.person_id where r.about_id = ${id} order by r.open desc, r.id desc limit 20`
export type Note = { id: number; note: string; at: Date; who: string }
export const notesOn = (id: number) => db()<Note[]>`select n.id, n.note, n.at, p.name as who from member_notes n join people p on p.id = n.by_id where n.member_id = ${id} order by n.id desc limit 50`
