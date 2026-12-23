import 'server-only'
import type { Fair } from '../../domain/fairs'
import { BEST_FIRST } from '../../domain/shows'
import type { Horse } from '../../domain/types'
import { db } from '../db'

const columns = () => db()`f.id, f.name, f.place, f.state, f.from_day, f.to_day, f.note`
export const allFairs = () => db()<(Fair & { results: number })[]>`select ${columns()}, (select count(*)::int from shows s join horses h on h.id = s.horse_id where s.fair_id = f.id and s.status = 'verified' and h.hold is null) as results from fairs f order by f.from_day desc limit 500`
export const getFair = async (id: number) => Number.isInteger(id) && id > 0 && id <= 2147483647 ? (await db()<Fair[]>`select ${columns()} from fairs f where f.id = ${id}`)[0] ?? null : null
/** Those an owner can choose for a result. */
export const begunFairs = (now: string) => db()<{ id: number; name: string; place: string; from_day: string }[]>`select id, name, place, from_day from fairs where from_day <= ${now} order by from_day desc limit 60`

/** The verified results of a fair, the best first in each class. */
export const winnersOf = (fair: number) => db()<(Horse & { show_id: number; class: string; result: string })[]>`select h.*, s.id as show_id, s.class, s.result from shows s join horse_now h on h.id = s.horse_id
  where s.fair_id = ${fair} and s.status = 'verified' and h.hold is null order by array_position(${[...BEST_FIRST]}::text[], s.result), h.name limit 500`
