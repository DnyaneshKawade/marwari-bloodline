import 'server-only'
import { boxAround, type Point } from '../../domain/places'
import type { Horse } from '../../domain/types'
import { db } from '../db'

/** Members whose taluka is inside the circle, with the distance to its main town. That is all we know, never the farm itself. */
const around = (at: Point, km: number) => {
  const b = boxAround(at, km), sql = db()
  return sql`select p.id as person_id, coalesce(nullif(p.taluka, ''), p.district) as place_name, p.lat, p.lng, km(${at.lat}, ${at.lng}, p.lat, p.lng) as km
    from people p
    where p.status = 'active' and p.lat between ${b.south} and ${b.north} and p.lng between ${b.west} and ${b.east} and km(${at.lat}, ${at.lng}, p.lat, p.lng) <= ${km}`
}
type Spot = { place_name: string; lat: number; lng: number; km: number }
export type NearHorse = Horse & Spot
export type NearFarm = Spot & { id: number; name: string; farm: string; place: string; n: number; stallions: number }

export const horsesNear = (at: Point, km: number, atStud: boolean, limit = 60) => db()<NearHorse[]>`
  with near as (${around(at, km)}), picked as (select h.id, n.* from horses h join near n on n.person_id = h.owner_id where h.hold is null ${atStud ? db()`and h.at_stud` : db()``} order by n.km, h.born desc nulls last, h.id limit ${limit})
  select h.*, n.place_name, n.lat, n.lng, n.km from picked n join horse_now h on h.id = n.id order by n.km, h.born desc nulls last, h.id`

export const farmsNear = (at: Point, km: number, limit = 100) => db()<NearFarm[]>`
  with near as (${around(at, km)})
  select n.*, p.id, p.name, p.farm, p.place, count(h.id)::int as n, (count(h.id) filter (where h.at_stud))::int as stallions
  from near n join people p on p.id = n.person_id left join horses h on h.owner_id = p.id and h.hold is null
  where p.phone is not null and p.role = 'member' group by p.id, n.person_id, n.place_name, n.lat, n.lng, n.km order by n.km, p.id limit ${limit}`
