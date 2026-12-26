import 'server-only'
import { LESS } from '../../domain/rank'
import type { Horse } from '../../domain/types'
import { db } from '../db'

/** Horses this member chose to see less of, the last one first. */
export const lessOf = (me: number) => db()<Pick<Horse, 'id' | 'name' | 'late'>[]>`select h.id, h.name, h.late from show_less l join horses h on h.id = l.horse_id where l.person_id = ${me} and l.at > now() - make_interval(days => ${LESS.days}) order by l.at desc limit 500`
