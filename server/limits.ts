import 'server-only'
import { createHash } from 'node:crypto'
import { cache } from 'react'
import { today } from '../domain/breeding'
import { A_DAY, A_MINUTE, KEPT_DAYS, TELL_AT, perMinute, type Kind } from '../domain/limits'
import { getMe, ip } from './auth'
import { db } from './db'

/** The address of a visitor is not kept, only a code that changes every day. */
const visitor = async () => 'v' + createHash('sha256').update(`${today()} ${await ip()}`).digest('hex').slice(0, 20)

/** Writes down that this was opened and says whether it may be shown. The same thing counts once a day. Admin has no limit, also not while looking as a member. */
export const mayOpen = cache(async (kind: Kind, what: string) => {
  const me = await getMe()
  if (me && (me.role === 'admin' || me.look)) return true
  const who = me ? 'm' + me.id : await visitor(), most = A_DAY[me ? 'member' : 'visitor'][kind]
  // What is over the limit is not written down, so nobody can fill the table. What was open before stays open.
  const [r] = await db()<{ ok: boolean }[]>`with before as (select count(*) as n, coalesce(bool_or(what = ${what}), false) as known from opened where who = ${who} and day = ${today()} and kind = ${kind}),
    noted as (insert into opened (who, day, kind, what) select ${who}, ${today()}, ${kind}, ${what} from before where n < ${most} and not known on conflict do nothing)
    select n < ${most} or known as ok from before`
  return r.ok
})

const quick = perMinute(A_MINUTE)
export const maySearch = async () => { const me = await getMe(); return quick(me ? 'm' + me.id : await visitor()) }

export type Busy = { id: number; name: string; day: string; horses: number; lists: number }
/** Members who opened far more than usual in the last days, the busiest first. */
export const busyReaders = () => db()<Busy[]>`select p.id, coalesce(nullif(p.farm, ''), p.name) as name, o.day, o.horses, o.lists from (
    select who, day, (count(*) filter (where kind = 'horse'))::int as horses, (count(*) filter (where kind = 'list'))::int as lists from opened where who like 'm%' and day > ${today()}::date - ${KEPT_DAYS}::int group by who, day) o
  join people p on 'm' || p.id = o.who where p.role <> 'admin' and (o.horses >= ${TELL_AT.horse} or o.lists >= ${TELL_AT.list}) order by o.horses + o.lists desc limit 20`

export const forgetOpened = () => db()`delete from opened where day <= ${today()}::date - ${KEPT_DAYS}::int or (who like 'v%' and day < ${today()}::date)`
