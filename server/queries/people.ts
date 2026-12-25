import 'server-only'
import type { Person } from '../../domain/types'
import { db } from '../db'

export const getPerson = async (id: number): Promise<Person | null> => Number.isInteger(id) && id > 0 && id <= 2147483647
  ? (await db()<Person[]>`select id, name, farm, place, phone is not null as member, role = 'admin' as admin, case when status = 'active' then contact end as contact, address, state, district, taluka, lat, lng, about, founded, map_url,
    (select f.id from files f where f.person_id = people.id) as photo, to_char(created_at, 'YYYY') as joined, farm_check, farm_checked_on from people where id = ${id} and status <> 'blocked'`)[0] ?? null : null

/** What a member can change about themselves. The phone is their login, so only they get it. */
type Own = { about: string; founded: number | null; map_url: string; photo: string | null; checked: boolean; name: string; farm: string; place: string; address: string; state: string; district: string; taluka: string; phone: string; contact: string | null; email: string | null; confirmed: boolean; google: boolean; password: boolean }
export const ownDetails = async (id: number) => (await db()<Own[]>`select farm_check is not null as checked, name, farm, place, address, state, district, taluka, phone, contact, email, email_verified as confirmed, google_sub is not null as google, password is not null as password, about, founded, map_url, (select f.id from files f where f.person_id = people.id) as photo from people where id = ${id}`)[0]

export type FarmRow = { id: number; name: string; farm: string; place: string; photo: string | null; n: number; stallions: number; checked: boolean }
export const isAdminId = async (id: number) => (await db()`select 1 from people where id = ${id} and role = 'admin'`).length > 0
/** Members with their horses counted, in one state or district when asked. */
export const farms = (state: string, district: string) => db()<FarmRow[]>`select p.id, p.name, p.farm, p.place, p.farm_check is not null as checked, (select f.id from files f where f.person_id = p.id) as photo, count(h.id)::int as n, (count(h.id) filter (where h.at_stud))::int as stallions
  from people p left join horses h on h.owner_id = p.id and h.hold is null
  where p.phone is not null and p.status = 'active' and p.role = 'member' ${state ? db()`and p.state = ${state}` : db()``} ${district ? db()`and p.district = ${district}` : db()``} group by p.id order by n desc, p.id limit 500`
export const farmAreas = () => db()<{ state: string; district: string }[]>`select distinct p.state, p.district from people p where p.state <> '' and p.phone is not null and p.status = 'active' and p.role = 'member' order by 1, 2`
