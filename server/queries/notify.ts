import 'server-only'
import type { Me } from '../../domain/types'
import { sessionHash } from '../auth'
import { db } from '../db'

/** What the member chose, and whether this login gets notifications. */
export async function notifyChoice(me: Me) {
  const [r] = await db()<{ approvals: boolean; foals: boolean; news: boolean; here: boolean }[]>`select notify_approvals as approvals, notify_foals as foals, notify_news as news, exists (select 1 from push_devices where session_hash = ${me.look ? null : await sessionHash()}) as here from people where id = ${me.id}`
  return r
}
