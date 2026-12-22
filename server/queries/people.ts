import 'server-only'
import type { Person } from '../../domain/types'
import { db } from '../db'

export const getPerson = async (id: number): Promise<Person | null> => Number.isInteger(id) && id > 0 && id <= 2147483647
  ? (await db()<Person[]>`select id, name, farm, place, phone is not null as member from people where id = ${id} and status <> 'blocked'`)[0] ?? null : null
