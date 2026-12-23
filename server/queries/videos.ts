import 'server-only'
import { db } from '../db'
export type Kept = { id: number; url: string }
export const videosOf = (of: { horse: number } | { farm: number }) => 'horse' in of ? db()<Kept[]>`select id, url from videos where horse_id = ${of.horse} order by id desc` : db()<Kept[]>`select id, url from videos where person_id = ${of.farm} order by id desc`
