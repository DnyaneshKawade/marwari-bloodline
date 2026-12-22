import 'server-only'
import type { Person } from '../../domain/types'
import { db } from '../db'

export const getPerson = async (id: number): Promise<Person | null> => Number.isInteger(id) && id > 0 && id <= 2147483647
  ? (await db()<Person[]>`select id, name, farm, place, phone is not null as member, case when status = 'active' then contact end as contact, place_id from people where id = ${id} and status <> 'blocked'`)[0] ?? null : null

/** What a member can change about themselves. The phone is their login, so only they get it. */
export const ownDetails = async (id: number) => (await db()<{ name: string; farm: string; place: string; place_id: number | null; phone: string; contact: string | null }[]>`select name, farm, place, place_id, phone, contact from people where id = ${id}`)[0]
