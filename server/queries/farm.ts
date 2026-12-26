import 'server-only'
import { KINDS, type Kind } from '../../domain/search'
import type { Horse } from '../../domain/types'
import { db } from '../db'
import { ofTypes } from './search'

/** What the grid on the page of a farm can show: every horse, one type, those born here, or those it owned earlier. */
export type Shelf = 'all' | Kind | 'bred' | 'earlier'
export const isShelf = (s: unknown): s is Shelf => s === 'all' || s === 'bred' || s === 'earlier' || typeof s === 'string' && Object.hasOwn(KINDS, s)
export type FarmCounts = Record<Shelf, number> & { shows: number; followers: number; following: number; followed: boolean }

const before = (id: number) => db()`hold is null and owner_id is distinct from ${id} and id in (select horse_id from ownerships where person_id = ${id})`

/** Born here, whoever owns them now. */
const bred = (id: number) => db()`hold is null and breeder_id = ${id}`

/** Every number on the page of a farm. A blocked member does not count as a follower. */
export async function farmCounts(id: number, me: number): Promise<FarmCounts> {
  const sql = db(), kinds = (Object.keys(KINDS) as Kind[]).map(k => sql`(count(*) filter (where true ${ofTypes([k])}))::int as ${sql(k)}`)
  const [[now], [rest]] = await Promise.all([
    sql<Record<Kind | 'all', number>[]>`select count(*)::int as all, ${kinds.reduce((a, b) => sql`${a}, ${b}`)} from horses where owner_id = ${id} and hold is null`,
    sql<Omit<FarmCounts, Kind | 'all'>[]>`select (select count(*)::int from horses where ${before(id)}) as earlier, (select count(*)::int from horses where ${bred(id)}) as bred,
      (select count(*)::int from shows s join horses h on h.id = s.horse_id where h.owner_id = ${id} and h.hold is null and s.status = 'verified') as shows,
      (select count(*)::int from follows f join people p on p.id = f.follower_id where f.farm_id = ${id} and p.status <> 'blocked') as followers,
      (select count(*)::int from follows f join people p on p.id = f.farm_id where f.follower_id = ${id} and p.phone is not null and p.status <> 'blocked') as following,
      exists (select 1 from follows where follower_id = ${me} and farm_id = ${id}) as followed`,
  ])
  return { ...now, ...rest }
}

/** For the Follow button away from the page of the farm. */
export const follows = async (me: number, farm: number) => (await db()`select 1 from follows where follower_id = ${me} and farm_id = ${farm}`).length > 0

/** Those at stud and those with a photo come first. */
export const farmHorses = (id: number, shelf: Shelf, most: number) => db()<Horse[]>`select * from horse_now where ${shelf === 'earlier' ? before(id) : shelf === 'bred' ? db()`id in (select id from horses where ${bred(id)})` : db()`owner_id = ${id} and hold is null ${shelf === 'all' ? db()`` : ofTypes([shelf])}`}
  order by ${shelf === 'earlier' ? db()`` : db()`at_stud desc,`} photo is null, born desc nulls last, id desc limit ${most}`
