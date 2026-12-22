import 'server-only'
import { nameKey } from '../../domain/breeding'
import { boxAround, type Place, type Point } from '../../domain/places'
import type { Horse } from '../../domain/types'
import { db } from '../db'

/** Places whose name, or PIN code, starts with this. */
export async function suggestPlaces(q: string): Promise<Place[]> {
  const sql = db(), first = q.split(',')[0], pin = /^\s*(\d{3,6})\s*$/.exec(q)?.[1], key = nameKey(first)
  if (!pin && key.length < 2) return []
  return sql<Place[]>`select id, name, district, state, pin, lat, lng from places where ${pin ? sql`pin like ${pin + '%'}` : sql`name_key like ${key + '%'}`}
    order by ${pin ? sql`` : sql`(name_key = ${key} and size >= 1000) desc,`} size desc, name limit 7`
}
export const getPlace = async (id: number): Promise<Place | null> => Number.isInteger(id) && id > 0 && id < 1e7
  ? (await db()<Place[]>`select id, name, district, state, pin, lat, lng from places where id = ${id}`)[0] ?? null : null

/** Members whose village is inside the circle, with the distance. The village is all that is known, never the farm itself. */
const around = (at: Point, km: number) => {
  const b = boxAround(at, km), sql = db()
  return sql`select p.id as person_id, l.id as place_id, l.name as place_name, l.lat, l.lng, km(${at.lat}, ${at.lng}, l.lat, l.lng) as km
    from people p join places l on l.id = p.place_id
    where p.status = 'active' and l.lat between ${b.south} and ${b.north} and l.lng between ${b.west} and ${b.east} and km(${at.lat}, ${at.lng}, l.lat, l.lng) <= ${km}`
}
type Spot = { place_id: number; place_name: string; lat: number; lng: number; km: number }
export type NearHorse = Horse & Spot
export type NearFarm = Spot & { id: number; name: string; farm: string; place: string; n: number; stallions: number }

export const horsesNear = (at: Point, km: number, atStud: boolean, limit = 60) => db()<NearHorse[]>`
  with near as (${around(at, km)}), picked as (select h.id, n.* from horses h join near n on n.person_id = h.owner_id where h.hold is null ${atStud ? db()`and h.at_stud` : db()``} order by n.km, h.born desc nulls last, h.id limit ${limit})
  select h.*, n.place_id, n.place_name, n.lat, n.lng, n.km from picked n join horse_now h on h.id = n.id order by n.km, h.born desc nulls last, h.id`

export const farmsNear = (at: Point, km: number, limit = 100) => db()<NearFarm[]>`
  with near as (${around(at, km)})
  select n.*, p.id, p.name, p.farm, p.place, count(h.id)::int as n, (count(h.id) filter (where h.at_stud))::int as stallions
  from near n join people p on p.id = n.person_id left join horses h on h.owner_id = p.id and h.hold is null
  where p.phone is not null and p.role = 'member' group by p.id, n.person_id, n.place_id, n.place_name, n.lat, n.lng, n.km order by n.km, p.id limit ${limit}`
