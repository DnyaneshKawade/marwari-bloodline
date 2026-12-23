import 'server-only'
import { type Birth, damApprover, ownerOn, sireApprover } from '../domain/breeding'
import type { Horse } from '../domain/types'
import type { Tx } from './db'
import { owners } from './records'

/** Sends each open question about this horse that was with "from" to whoever owned the horse on the day that counts. */
async function resend(t: Tx, horse: number, from: number | null) {
  if (from === null) return // with admin, for reasons that a change of owner does not settle
  const own = await owners(t, horse)
  const foals = await t<(Birth & { foal_id: number; role: 'sire' | 'dam'; covered_on: string | null })[]>`select g.foal_id, g.role, g.covered_on, f.born, f.born_year_only from parentage g join horses f on f.id = g.foal_id where g.parent_id = ${horse} and g.status = 'pending' and g.approver_id = ${from}`
  for (const f of foals) {
    const by = f.role === 'sire' ? sireApprover(own, f, f.covered_on) : damApprover(own, f)
    if (by !== from) await t`update parentage set approver_id = ${by} where foal_id = ${f.foal_id} and role = ${f.role}`
  }
  const covers = await t<{ mare_id: number; covered_on: string }[]>`select mare_id, covered_on from pregnancies where stallion_id = ${horse} and status = 'pending' and approver_id = ${from}`
  for (const c of covers) {
    const by = ownerOn(own, c.covered_on)
    if (by !== from) await t`update pregnancies set approver_id = ${by} where mare_id = ${c.mare_id}`
  }
  for (const c of await t<{ id: number; covered_on: string }[]>`select id, covered_on from coverings where mare_id = ${horse} and status = 'pending' and approver_id = ${from}`) {
    const by = ownerOn(own, c.covered_on)
    if (by !== from) await t`update coverings set approver_id = ${by} where id = ${c.id}`
  }
}

/** Requests to or from an owner who is no longer the owner. */
const settle = async (t: Tx, horse: number) => { await t`delete from transfers where horse_id = ${horse}`; await t`delete from sales where horse_id = ${horse}`; await t`delete from claims where horse_id = ${horse}`; await t`delete from covering_requests where ${horse} in (mare_id, stallion_id)` }

/** The horse has a new owner from this day on. The earlier ones stay in the history. */
export async function moveOwner(t: Tx, h: Horse, to: number, on: string) {
  await settle(t, h.id)
  await t`insert into ownerships (horse_id, person_id, from_date) values (${h.id}, ${to}, ${on})`
  // The charge and the place were set by the old owner, so the new one starts without them.
  await t`update horses set at_state = '', at_district = '', at_taluka = '', at_address = '', at_place = '', at_stud = false, stud_fee = null, stud_note = '', for_sale = false, sale_price = null, sale_note = '' where id = ${h.id}`
  await resend(t, h.id, h.owner_id)
}

/** Takes the last change of owner back. */
export async function undoMove(t: Tx, h: Horse) {
  await settle(t, h.id)
  await t`delete from ownerships where seq = (select max(seq) from ownerships where horse_id = ${h.id})`
  await resend(t, h.id, h.owner_id)
}

/** The owner known only by name turns out to be this member. Nothing was sold, so the dates stay. */
export async function ownerJoined(t: Tx, h: Horse, member: number) {
  await settle(t, h.id)
  await t`update horses set breeder_id = ${member} where id = ${h.id} and breeder_id = ${h.owner_id}`
  await t`update ownerships set person_id = ${member} where seq = (select max(seq) from ownerships where horse_id = ${h.id})`
  await t`update parentage set approver_id = ${member} where parent_id = ${h.id} and status = 'pending' and approver_id is not distinct from ${h.owner_id}`
  await t`update coverings set approver_id = ${member} where mare_id = ${h.id} and status = 'pending' and approver_id is not distinct from ${h.owner_id}`
  await t`update pregnancies set approver_id = ${member} where stallion_id = ${h.id} and status = 'pending' and approver_id is not distinct from ${h.owner_id}`
}
