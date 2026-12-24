import 'server-only'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { type Birth, today } from '../domain/breeding'
import { COLOURS, UNKNOWN } from '../domain/colours'
import { HEIGHT, readHeight } from '../domain/height'
import { MAX_FEE, readFee, rupees } from '../domain/stud'
import type { Me } from '../domain/types'
import { areaName, type Whereabouts } from '../domain/places'
import { getMe } from './auth'
import { getT } from './language'
import { areas, pointOf } from './areas'
import { tellWaiting } from './notify'

export type State = { error?: string; ok?: string }

/** A message meant for the person who sent the form. */
export class Say extends Error {
  values?: Values
  constructor(english: string, values?: Values) { super(english); this.values = values }
}
/** The same for what only admin can meet. It is in English and not in the lists of words. */
export const refuse = (why: string) => new Say(why)
type Values = Record<string, string | number>

export type Result = { to?: string; ok?: string; values?: Values }

export async function run(work: () => Promise<Result>): Promise<State> {
  const t = await getT()
  let r: Result
  try { r = await work() } catch (e) {
    if (e instanceof Say) return { error: t(e.message, e.values) }
    if ((e as { constraint_name?: string }).constraint_name === 'horses_microchip_key') return { error: t('This microchip already belongs to another horse in the register.') }
    console.error(e)
    return { error: t('Something went wrong and nothing was saved. Please try again.') }
  }
  revalidatePath('/', 'layout')
  // Whatever was saved may have put a question to somebody. They hear of it once this answer has gone out.
  after(tellWaiting)
  if (r.to) redirect(r.to)
  return { ok: r.ok && t(r.ok, r.values) }
}

/** Only admin can meet this, so it is in English. */
const LOOK_ONLY = 'You are looking as a member, so nothing was saved. Press Leave at the top to go back to your own account.'

/** Every action that changes something begins here, or with member() or admin(). */
export async function signedIn(): Promise<Me> {
  const me = await getMe()
  if (!me) throw new Say('Please log in first.')
  if (me.look) throw new Say(LOOK_ONLY)
  return me
}

/** Someone whose account admin has approved. */
export async function member(): Promise<Me> {
  const me = await signedIn()
  if (me.status !== 'active') throw new Say('Admin has not approved your account yet.')
  return me
}

export async function admin(): Promise<Me> {
  const me = await member()
  if (me.role !== 'admin') throw new Say('Only admin can do this.')
  return me
}

export const text = (f: FormData, k: string, max = 60) => String(f.get(k) ?? '').trim().replace(/\s+/g, ' ').slice(0, max)
/** Text of several lines. Browsers send a line end as two characters, which would not fit the limit shown. */
export const lines = (f: FormData, k: string, max: number) => String(f.get(k) ?? '').replace(/\r\n?/g, '\n').trim().replace(/\n{3,}/g, '\n\n').slice(0, max)
/** Available for stud service or not, with the charge and terms. The charge may stay empty. */
export function stud(f: FormData) {
  if (f.get('at_stud') !== 'yes') return { at_stud: false, stud_fee: null, stud_note: '' }
  const fee = readFee(text(f, 'fee', 20))
  if (Number.isNaN(fee)) throw new Say('Enter the charge in rupees, such as 25,000. The most is {most}.', { most: rupees(MAX_FEE) })
  return { at_stud: true, stud_fee: fee, stud_note: text(f, 'note', 160) }
}

export function sale(f: FormData) {
  if (f.get('for_sale') !== 'yes') return { for_sale: false, sale_price: null, sale_note: '' }
  const price = readFee(text(f, 'price', 20))
  if (Number.isNaN(price)) throw new Say('Enter the price in rupees, such as 2,50,000. The most is {most}.', { most: rupees(MAX_FEE) })
  return { for_sale: true, sale_price: price, sale_note: text(f, 'sale_note', 160) }
}

/** Height with the day it was measured. A day without a height says nothing, so it is left out. */
export function height(f: FormData, born: string | null) {
  const h = readHeight(text(f, 'height', 12)), on = date(f, 'measured')
  if (Number.isNaN(h)) throw new Say('Enter the height in inches, from {least} to {most}, such as 62.5.', HEIGHT)
  if (h && on && born && on < born) throw new Say('The height cannot be measured before the horse was born.')
  return { height: h, measured_on: h ? on : null }
}

export const num = (f: FormData, k: string) => { const n = Number(f.get(k)); return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : 0 }

export function date(f: FormData, k: string, ahead = false) {
  const v = text(f, k)
  if (!v) return null
  if (!/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v) throw new Say('Enter a valid date.')
  if (!ahead && v > today()) throw new Say('The date cannot be in the future.')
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

/** State, district and taluka from our list, and an address as typed. Only the state is needed for a place. All empty when no state is chosen. */
export function location(f: FormData): Whereabouts {
  const q = { state: text(f, 'state'), district: text(f, 'district'), taluka: text(f, 'taluka') }, address = text(f, 'address', 160)
  if (!q.state) return { ...q, district: '', taluka: '', lat: null, lng: null, address, place: address }
  const { state, district, taluka } = areas(q), at = { state, district, taluka }
  if (!state) throw new Say('Choose the state.')
  return { ...at, ...pointOf(at) ?? { lat: null, lng: null }, address, place: areaName(at) }
}
