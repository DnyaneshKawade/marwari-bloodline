import 'server-only'
import { cookies } from 'next/headers'
import { today } from '../../domain/breeding'
import { type Body, CLOSED_COOKIE, NOTICES_SHOWN, readClosed } from '../../domain/notices'
import { db } from '../db'

/** What this member or visitor should see now. Every page asks this. */
export async function noticesFor(id: number | null) {
  const closed = id ? [] : readClosed((await cookies()).get(CLOSED_COOKIE)?.value), day = today()
  return db()<{ id: number; body: Body }[]>`select n.id, n.body from notices n where n.to_day >= ${day} and n.from_day <= ${day}
    and (n.state is null or n.state = (select state from people where id = ${id}))
    and not exists (select from closed_notices c where c.notice_id = n.id and c.person_id = ${id}) and n.id <> all(${closed}::int[]) order by n.id desc limit ${NOTICES_SHOWN}`
}
export const allNotices = () => db()<{ id: number; body: Body; state: string | null; from_day: string; to_day: string; closed: number }[]>`
  select id, body, state, from_day, to_day, (select count(*)::int from closed_notices where notice_id = n.id) as closed from notices n order by id desc limit 50`
