import 'server-only'
import { PREGNANCY, ageOn, MIN_MARE_DAYS, MIN_STALLION_DAYS, days, today, type Birth } from '../domain/breeding'
import type { Tx } from './db'
import { Say } from './form'

/** What must be true of the day and of both horses, whoever writes the covering down. */
export function checkDay(covered: string | null): asserts covered is string {
  if (!covered) throw new Say('Enter the covering date.')
  if (days(covered, today()) > 400) throw new Say('That covering was more than 13 months ago. Add the foal instead.')
}
export function checkAges(mare: Birth & { name: string }, stallion: Birth & { name: string }, covered: string) {
  const m = ageOn(mare, covered), s = ageOn(stallion, covered)
  if (m !== null && m < MIN_MARE_DAYS) throw new Say('{name} was under 30 months old on that date.', { name: mare.name })
  if (s !== null && s < MIN_STALLION_DAYS) throw new Say('{name} was too young on that date.', { name: stallion.name })
}

/** Both sides agree on this covering: it goes into the register, or what was waiting there is settled.
 *  Whoever listed the mare of an owner who is not a member may say that she is in foal, but cannot speak for that owner here. */
export const agree = (t: Tx, mare: number, stallion: number, covered: string, by: number) => t`insert into coverings (mare_id, stallion_id, covered_on, status, recorded_by, decided_at)
  select id, ${stallion}::int, ${covered}::date, 'verified', ${by}::int, now() from horse_now where id = ${mare} and owner_member
  on conflict (mare_id, stallion_id, covered_on) do update set status = 'verified', decided_at = now() where coverings.status <> 'verified'`

/** A foal whose dam is confirmed, born when a covering in the register expects it, needs no second yes from the stallion owner. */
export const settleSire = (t: Tx, foal: number) => t`update parentage g set status = 'verified', covered_on = c.covered_on, decided_at = now()
  from horses f, parentage d, (select mare_id, stallion_id, covered_on from coverings where status = 'verified' union select mare_id, stallion_id, covered_on from pregnancies where status = 'verified') c
  where g.foal_id = ${foal} and g.role = 'sire' and g.status = 'pending' and f.id = g.foal_id and f.born is not null and not f.born_year_only
    and d.foal_id = g.foal_id and d.role = 'dam' and d.status = 'verified' and c.mare_id = d.parent_id and c.stallion_id = g.parent_id
    and abs(f.born - c.covered_on - ${PREGNANCY.usual}::int) < 45 and (g.covered_on is null or g.covered_on = c.covered_on)`

/** A covering can be confirmed after its foal was added. */
export async function settleFoals(t: Tx, mare: number, stallion: number) {
  for (const f of await t<{ foal_id: number }[]>`select s.foal_id from parentage s join parentage d on d.foal_id = s.foal_id and d.role = 'dam' where s.role = 'sire' and s.status = 'pending' and s.parent_id = ${stallion} and d.parent_id = ${mare}`) await settleSire(t, f.foal_id)
}
