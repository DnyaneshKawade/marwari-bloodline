import 'server-only'
import type { Status } from '../../domain/types'
import { db } from '../db'

export type Covering = { id: number; mare_id: number; mare: string; mare_late: boolean; stallion_id: number; stallion: string; stallion_late: boolean; covered_on: string; status: Status; foal_id: number | null; foal: string | null }

/** The register of one horse, newest first, with the foal that came of each covering. */
export const coveringsOf = (id: number) => db()<Covering[]>`select c.id, c.mare_id, m.name as mare, m.late as mare_late, c.stallion_id, s.name as stallion, s.late as stallion_late, c.covered_on, c.status, f.id as foal_id, f.name as foal
  from coverings c join horses m on m.id = c.mare_id join horses s on s.id = c.stallion_id
  left join lateral (select h.id, h.name from parentage g join parentage d on d.foal_id = g.foal_id and d.role = 'dam' and d.parent_id = c.mare_id and d.status <> 'rejected' join horses h on h.id = g.foal_id
    where g.role = 'sire' and g.parent_id = c.stallion_id and g.status = 'verified' and g.covered_on = c.covered_on and h.hold is null limit 1) f on true
  where c.mare_id = ${id} or c.stallion_id = ${id} order by c.covered_on desc, c.id desc limit 500`
