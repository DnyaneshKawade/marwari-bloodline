import 'server-only'
import type { Tx } from './db'
import { refuse } from './form'

/** Closes the account of a member for good. What is left is a name, like an owner that a member wrote down: the horses, their bloodline and the log need it.
 *  Returns the files to forget once this is saved. */
export async function closeAccount(t: Tx, id: number) {
  const [p] = await t<{ name: string; phone: string }[]>`select name, phone from people where id = ${id} and role = 'member' and phone is not null for update`
  if (!p) throw refuse('This member was not found.')
  // Admin answers what was waiting for them.
  for (const table of ['parentage', 'pregnancies', 'coverings']) await t`update ${t(table)} set approver_id = null where approver_id = ${id} and status = 'pending'`
  await t`delete from transfers where ${id} in (from_id, to_id)`
  await t`delete from claims where person_id = ${id}`
  await t`delete from sales where phone = ${p.phone}`
  await t`delete from covering_requests r using horses s where s.id = r.stallion_id and ${id} in (r.by_id, s.owner_id)`
  // Nobody can be called about these stallions any more.
  await t`update horses set at_stud = false, stud_fee = null, stud_note = '', for_sale = false, sale_price = null, sale_note = '' where owner_id = ${id} and (at_stud or for_sale)`
  // Everything that belongs to the account and not to a horse. Logging out also ends the notifications.
  for (const [table, column] of [['sessions', 'person_id'], ['push_told', 'person_id'], ['saved_horses', 'person_id'], ['lists', 'person_id'], ['closed_notices', 'person_id'], ['follows', 'follower_id'], ['member_notes', 'member_id'], ['support_views', 'member_id'], ['videos', 'person_id'], ['posts', 'person_id'], ['blocks', 'person_id'], ['show_less', 'person_id'], ['show_less', 'farm_id'], ['blocks', 'blocked_id'], ['member_reports', 'person_id'], ['member_reports', 'about_id']]) await t`delete from ${t(table)} where ${t(column)} = ${id}`
  const files = await t<{ id: string; stored: boolean }[]>`delete from files where person_id = ${id} returning id, stored`
  await t`delete from login_attempts where key = ${'in:' + p.phone}`
  // A blocked member stays blocked, so that their name does not come back to the pages.
  await t`update people set phone = null, password = null, google_sub = null, email = null, email_verified = false, contact = null, address = '', map_url = '', lat = null, lng = null, about = '', founded = null,
    helps = null, farm_check = null, farm_checked_on = null, last_login = null, seen_on = null, visit_at = null, visit_before = null, first_shared_on = null, level_seen = 0, block_reason = '', status = case when status = 'blocked' then status else 'active' end where id = ${id}`
  return { name: p.name, files }
}
