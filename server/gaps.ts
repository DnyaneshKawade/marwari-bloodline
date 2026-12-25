import 'server-only'
import { canEdit, publicId } from '../domain/access'
import { tooLate } from '../domain/breeding'
import { ancestorInEnglish } from '../domain/relation'
import type { Horse, Me } from '../domain/types'
import type { Tx } from './db'
import { Say } from './form'
import { link, log, type Parent } from './records'

export const roleOf = (path: string) => path.at(-1) === 's' ? 'sire' as const : 'dam' as const
const sideOf = (path: string) => path[0] === 's' ? 'sire' as const : 'dam' as const

/** Those that stood behind an unknown horse move behind the one that is now named there, when this member may edit it. Else they go, because the named horse has a bloodline of its own. */
export async function settle(t: Tx, me: Me, foal: number, path: string, named: number) {
  const behind = await t<{ path: string; ancestor_id: number }[]>`delete from gaps where foal_id = ${foal} and path like ${path + '_%'} returning path, ancestor_id`
  if (!behind.length) return
  const [h] = await t<Horse[]>`select * from horse_now where id = ${named}`
  if (!canEdit(me, h)) return
  for (const b of behind.sort((x, y) => x.path.length - y.path.length)) {
    const rest = b.path.slice(path.length)
    if ((await t`select 1 from parentage where foal_id = ${named} and role = ${sideOf(rest)}`).length) continue
    const [p] = await t<Horse[]>`select * from horse_now where id = ${b.ancestor_id}`
    if (rest.length === 1) await link(t, me, h, sideOf(rest), p, null)
    else await t`insert into gaps (foal_id, path, ancestor_id, added_by) values (${named}, ${rest}, ${p.id}, ${me.id}) on conflict do nothing`
  }
}

/** Names an ancestor behind a parent that is not known. */
export async function nameBehind(t: Tx, me: Me, foal: Horse, path: string, p: Parent) {
  if (tooLate(foal, p, path.length)) throw new Say('{name} is too young to be this ancestor.', { name: p.name })
  const id = p.add ? await p.add() : p.id
  const [loop] = await t`with recursive up(id) as (select ${id}::int union select g.parent_id from ways g join up on g.foal_id = up.id) select 1 from up where id = ${foal.id}`
  if (loop) throw new Say('{name} is already a descendant of this horse, so it cannot be its parent.', { name: p.name })
  // Between the horse and this ancestor nobody is known, so nobody may stand there.
  await t`delete from gaps where foal_id = ${foal.id} and ${path} like path || '_%'`
  await t`insert into gaps (foal_id, path, ancestor_id, added_by) values (${foal.id}, ${path}, ${id}, ${me.id}) on conflict (foal_id, path) do update set ancestor_id = excluded.ancestor_id, added_by = excluded.added_by, at = now()`
  await settle(t, me, foal.id, path, id)
  await log(t, me, foal.id, `Named ${p.name} (${publicId(id)}) as ${ancestorInEnglish(path)}, ${sideOf(path)} not known`)
}
