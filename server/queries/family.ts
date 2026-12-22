import 'server-only'
import type { Family } from '../../domain/inbreeding'
import { db } from '../db'

/** All recorded ancestors of these horses. "union" visits each ancestor once, however often it repeats. */
export async function familyOf(ids: number[]): Promise<Family> {
  const rows = await db()<{ foal_id: number; role: 'sire' | 'dam'; parent_id: number }[]>`
    with recursive up(id) as (select unnest(${ids}::int[]) union select g.parent_id from up join parentage g on g.foal_id = up.id and g.status <> 'rejected')
    select g.foal_id, g.role, g.parent_id from up join parentage g on g.foal_id = up.id and g.status <> 'rejected'`
  const family: Family = new Map()
  for (const r of rows) family.set(r.foal_id, { ...family.get(r.foal_id), [r.role]: r.parent_id })
  return family
}
