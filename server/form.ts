import 'server-only'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { type Birth, today } from '../domain/breeding'
import { COLOURS, UNKNOWN } from '../domain/colours'
import type { Me } from '../domain/types'
import { fullPlace, placeName } from '../domain/places'
import { getMe } from './auth'
import { getPlace, mainTown } from './queries/places'

export type State = { error?: string; ok?: string }

/** A message meant for the person who sent the form. */
export class Say extends Error {}

export type Result = { to?: string; ok?: string }

export async function run(work: () => Promise<Result>): Promise<State> {
  let r: Result
  try { r = await work() } catch (e) {
    if (e instanceof Say) return { error: e.message }
    if ((e as { constraint_name?: string }).constraint_name === 'horses_microchip_key') return { error: 'This microchip already belongs to another horse in the register.' }
    console.error(e)
    return { error: 'Something went wrong and nothing was saved. Please try again.' }
  }
  revalidatePath('/', 'layout')
  if (r.to) redirect(r.to)
  return { ok: r.ok }
}

export async function signedIn(): Promise<Me> {
  const me = await getMe()
  if (!me) throw new Say('Please log in first.')
  return me
}

/** Someone whose account admin has approved. */
export async function member(): Promise<Me> {
  const me = await signedIn()
  if (me.status !== 'active') throw new Say('Admin has not approved your account yet. You can look around until then.')
  return me
}

export async function admin(): Promise<Me> {
  const me = await member()
  if (me.role !== 'admin') throw new Say('Only admin can do this.')
  return me
}

export const text = (f: FormData, k: string, max = 60) => String(f.get(k) ?? '').trim().replace(/\s+/g, ' ').slice(0, max)

export const num = (f: FormData, k: string) => { const n = Number(f.get(k)); return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : 0 }

export function date(f: FormData, k: string) {
  const v = text(f, k)
  if (!v) return null
  if (!/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v) throw new Say('Enter a valid date.')
  if (v > today()) throw new Say('The date cannot be in the future.')
  if (v < '1900-01-01') throw new Say('That date is too long ago.')
  return v
}

export function year(v: string) {
  if (!v) return null
  if (!/^\d{4}$/.test(v) || +v < 1900 || +v > +today().slice(0, 4)) throw new Say('Enter the birth year as four digits, such as 2015.')
  // The middle of the year, but never a day that has not come yet.
  return [v + '-07-01', today()].sort()[0]
}

export function colour(f: FormData) {
  const id = text(f, 'colour'), typed = text(f, 'colour_name', 30)
  if (!COLOURS.some(c => c.id === id)) throw new Say('Choose the colour.')
  if (id === 'other' && !typed) throw new Say('Type the colour.')
  return { colour: id, colour_name: id === 'other' ? typed : '' }
}

export const parentColour = (v: string) => COLOURS.some(c => c.id === v && c.id !== 'other') ? v : UNKNOWN

export function birth(f: FormData): Birth {
  const day = date(f, 'born')
  return day ? { born: day, born_year_only: false } : (b => ({ born: b, born_year_only: !!b }))(year(text(f, 'year')))
}

export const chip = (f: FormData) => {
  const c = text(f, 'chip', 30).replace(/[\s-]/g, '').toUpperCase()
  if (c && !/^[0-9A-Z]{9,20}$/.test(c)) throw new Say('Check the microchip number. It usually has 15 digits.')
  return c || null
}

/** A place chosen step by step. A village that is not in our list is placed at the main town of its taluka. */
async function chosen(f: FormData) {
  const village = text(f, 'village')
  if (!village) { const p = await getPlace(num(f, 'place_id')); return p ? { name: placeName(p), id: p.id } : { name: '', id: null } }
  const p = await mainTown({ state: text(f, 'state'), district: text(f, 'district'), taluka: text(f, 'taluka') })
  return p ? { name: fullPlace({ ...p, name: village }), id: p.id } : { name: '', id: null }
}

/** A place as typed, with its id when it was chosen from the list. */
export async function place(f: FormData, k = 'place') {
  if (f.has('taluka')) return chosen(f)
  const name = text(f, k, 90), p = name ? await getPlace(num(f, k + '_id')) : null
  return { name, id: p && placeName(p) === name ? p.id : null }
}
