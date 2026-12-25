import 'server-only'
import type { Work } from '../../domain/levels'
import { db } from '../db'

/** Counted afresh each time, so that points go when a record is removed. A horse that admin still has to check does not count. Null while admin has turned levels off. */
export const workOf = async (id: number) => (await db()<Work[]>`with mine as (
    select h.id, h.born, (select count(*) from parentage g where g.foal_id = h.id and g.status <> 'rejected') as parents from horses h
    where h.listed_by = ${id} and h.hold is null and exists (select 1 from files f where f.horse_id = h.id and f.kind = 'photo'))
  select (select count(*)::int from mine) as horses, (select count(*)::int from mine where born is not null and parents = 2) as full,
    (select count(*)::int from parentage g join horses h on h.id = g.foal_id where h.listed_by = ${id} and h.hold is null and g.status = 'verified' and g.approver_id <> ${id}) as parents,
    (select count(*)::int from horses h where h.dna = 'verified' and h.hold is null and exists (select 1 from files f where f.horse_id = h.id and f.kind = 'dna' and f.added_by = ${id})) as dna,
    (select count(*)::int from shows s join horses h on h.id = s.horse_id where s.added_by = ${id} and s.status = 'verified' and h.hold is null) as shows,
    (select count(*)::int from parentage g join horses h on h.id = g.foal_id where g.approver_id = ${id} and g.status <> 'pending' and g.decided_at is not null and h.listed_by <> ${id})
      + (select count(*)::int from coverings c where c.approver_id = ${id} and c.status <> 'pending' and c.decided_at is not null and c.recorded_by <> ${id}) as answers
  where (select is_on from features where name = 'levels')`)[0] ?? null

export type Gap = { id: number; name: string; late: boolean; photo: boolean }
/** Own horses that lack a photo, or else the birth date, sire or dam. Those without a photo come first. */
export const gapsOf = (id: number, most: number) => db()<Gap[]>`select h.id, h.name, h.late, f.photo from horses h
  cross join lateral (select exists (select 1 from files where horse_id = h.id and kind = 'photo') as photo) f
  where h.listed_by = ${id} and h.owner_id = ${id} and h.hold is null and (not f.photo or h.born is null or (select count(*) from parentage g where g.foal_id = h.id and g.status <> 'rejected') < 2)
  order by f.photo, h.id desc limit ${most}`

export const levelSeen = async (id: number) => (await db()<{ level_seen: number }[]>`select level_seen from people where id = ${id}`)[0]?.level_seen ?? 0
export const noteLevel = (id: number, at: number) => db()`update people set level_seen = ${at} where id = ${id} and level_seen < ${at}`
