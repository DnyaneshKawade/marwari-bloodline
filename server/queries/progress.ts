import 'server-only'
import { today } from '../../domain/breeding'
import { db } from '../db'

/** Once a day for each member who opens the site. */
export const noteSeen = (id: number) => db()`update people set seen_on = ${today()} where id = ${id} and seen_on is distinct from ${today()}::date`

export type Progress = { members: number; joined: number; week_old: number; first_horse: number; month_old: number; back: number; shared: number; told: number }
/** How members are getting on. Each share is counted only among those who have been here long enough for it. */
export const progress = async () => (await db()<Progress[]>`select count(*)::int as members, (count(*) filter (where created_at > now() - interval '30 days'))::int as joined,
  (count(*) filter (where created_at <= now() - interval '7 days'))::int as week_old, (count(*) filter (where created_at <= now() - interval '7 days' and exists (select 1 from horses h where h.listed_by = p.id and h.created_at <= p.created_at + interval '7 days')))::int as first_horse,
  (count(*) filter (where created_at <= now() - interval '30 days'))::int as month_old, (count(*) filter (where created_at <= now() - interval '30 days' and seen_on >= (created_at + interval '30 days')::date))::int as back,
  (count(first_shared_on))::int as shared, (count(*) filter (where exists (select 1 from push_devices d where d.person_id = p.id)))::int as told
  from people p where phone is not null and status = 'active' and role = 'member'`)[0]

/** Whether this is the only horse the member has listed. */
export const isFirstHorse = async (me: number) => (await db()<{ n: number }[]>`select count(*)::int as n from horses where listed_by = ${me}`)[0].n === 1
