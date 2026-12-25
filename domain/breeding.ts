
// Bloodline rules with no database or framework, so they can be tested alone. Dates are 'YYYY-MM-DD'.

import { later, type T } from './language.ts'
export type Owned = { person_id: number | null; from_date: string | null }
export type Birth = { born: string | null; born_year_only: boolean }

/** ICAR study of Marwari mares: mean 344 days, seen range 315 to 388. */
export const PREGNANCY = { usual: 345, min: 315, max: 388 }
/** Two-teeth age, about 30 months. */
export const MIN_MARE_DAYS = 913
export const MIN_STALLION_DAYS = 700

const DAY = 864e5
export const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY
export const plus = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10)
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
export const dueDate = (covered: string) => plus(covered, PREGNANCY.usual)

/** Same key for spellings such as Raja, Raaja and RAJA. */
export const nameKey = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '').replace(/(.)\1+/gu, '$1')

/** Owners in order, oldest first. */
export function ownerOn(owners: Owned[], date: string) {
  let who = owners[0]?.person_id ?? null
  for (const o of owners) if (!o.from_date || o.from_date <= date) who = o.person_id
  return who
}
/** Why a horse cannot have been sold on this day. null = it can. */
export function saleProblem(on: string, owners: Owned[], born: string | null) {
  const last = owners.at(-1)?.from_date
  return born && on < born ? 'unborn' : last && on < last ? 'early' : null
}
const same = (a: number | null, b: number | null) => a === b ? a : null

/** Who confirms the sire: the stallion's owner on the covering day. null = admin.
 *  With no covering date the possible window is used, and admin decides if the owner changed inside it. */
export function sireApprover(owners: Owned[], foal: Birth, covered: string | null) {
  if (covered) return ownerOn(owners, covered)
  if (!foal.born) return owners.length === 1 ? owners[0].person_id : null
  const slack = foal.born_year_only ? 184 : 0
  return same(ownerOn(owners, plus(foal.born, -PREGNANCY.max - slack)), ownerOn(owners, plus(foal.born, -PREGNANCY.min + slack)))
}
/** Who confirms the dam: the mare's owner on the day of birth. null = admin. */
export function damApprover(owners: Owned[], foal: Birth) {
  if (!foal.born) return owners.length === 1 ? owners[0].person_id : null
  if (!foal.born_year_only) return ownerOn(owners, foal.born)
  return same(ownerOn(owners, plus(foal.born, -184)), ownerOn(owners, plus(foal.born, 184)))
}
/** Oldest the horse could have been on that day; null when its birth is not known. */
export const ageOn = (h: Birth, date: string) => h.born ? days(h.born, date) + (h.born_year_only ? 184 : 0) : null

type Named = Birth & { name: string }
/** Returns the problem, as a sentence and its blanks, or null when the parents can fit. */
export function parentProblem(foal: Birth, sire: Named | null, dam: Named | null, covered: string | null): [string, Record<string, string | number>] | null {
  if (!foal.born) return null
  const slack = foal.born_year_only ? 184 : 0
  if (covered && !foal.born_year_only) {
    const n = days(covered, foal.born)
    if (n < 300 || n > 400) return [later('Covering and birth dates do not fit a normal pregnancy (about {n} days).'), { n: PREGNANCY.usual }]
  }
  const s = sire && ageOn(sire, foal.born), d = dam && ageOn(dam, foal.born)
  if (sire && s !== null && s + slack < MIN_STALLION_DAYS + PREGNANCY.min) return [later('{name} was too young to be the sire.'), { name: sire.name }]
  if (dam && d !== null && d + slack < MIN_MARE_DAYS + PREGNANCY.min) return [later('{name} was too young to have this foal.'), { name: dam.name }]
  return null
}
/** Is an ancestor so many generations back too young for this foal? Unknown birth dates never are. */
export const tooLate = (foal: Birth, ancestor: Birth, back: number) => !!foal.born && !!ancestor.born && days(ancestor.born, foal.born) + (foal.born_year_only || ancestor.born_year_only ? 366 : 0) < back * (MIN_STALLION_DAYS + PREGNANCY.min)
/** A mare cannot normally have two foals this close together. */
export function tooClose(a: Birth, b: Birth) {
  if (!a.born || !b.born) return false
  if (a.born_year_only || b.born_year_only) return a.born.slice(0, 4) === b.born.slice(0, 4)
  return Math.abs(days(a.born, b.born)) < PREGNANCY.min
}
const GROWN = 1461
export const TYPES = { stallion: 'Stallion', colt: 'Colt', mare: 'Mare', filly: 'Filly', gelding: 'Gelding' } as const
export type HorseType = keyof typeof TYPES
export const sexOf = (t: HorseType) => t === 'mare' || t === 'filly' ? 'female' as const : 'male' as const
/** Why the chosen type and the birth date cannot both be right. With only a year known, the whole year counts. */
export function typeProblem(type: HorseType, b: Birth): string | null {
  if (type === 'gelding') return null
  const young = type === 'colt' || type === 'filly'
  if (!b.born) return young ? later('Enter the birth date or year of a colt or filly.') : null
  const year = b.born.slice(0, 4), oldest = days(b.born_year_only ? year + '-01-01' : b.born, today()), youngest = days(b.born_year_only ? year + '-12-31' : b.born, today())
  if (young && youngest >= GROWN) return later('By this birth date the horse is four years old or more. Choose stallion or mare, or change the date.')
  if (!young && oldest < GROWN) return later('By this birth date the horse is under four years old. Choose colt or filly, or change the date.')
  return null
}
/** What horse people call it. The age decides between colt and stallion, and between filly and mare. */
export function kind(h: Birth & { sex: string; gelding: boolean }) {
  if (h.gelding) return 'Gelding'
  const young = h.born !== null && days(h.born, today()) < GROWN
  return h.sex === 'male' ? (young ? 'Colt' : 'Stallion') : (young ? 'Filly' : 'Mare')
}
/** The name as people say it: a horse that has died is called "Late Sultan". */
export const called = (h: { name: string; late?: boolean | null }, t?: T) => !h.late ? h.name : t ? t('Late {name}', { name: h.name }) : `Late ${h.name}`
/** The name with its type before it: "Stallion Dev". A name that says it already, such as "Pathedi Stallion", stays as it is. */
export function titled(h: Birth & { name: string; sex: string; gelding: boolean; late: boolean }, t?: T) {
  const said = h.name.toLowerCase().split(/[^\p{L}\p{M}]+/u), type = kind(h), own = t ? t(type) : type
  return called({ name: [type, own].some(x => said.includes(x.toLowerCase())) ? h.name : `${own} ${h.name}`, late: h.late }, t)
}
/** "Sultan × Rani" */
export const parentsLine = (h: { sire_name: string | null; sire_late: boolean | null; dam_name: string | null; dam_late: boolean | null }, t?: T) =>
  [[h.sire_name, h.sire_late], [h.dam_name, h.dam_late]].flatMap(([name, late]) => name ? [called({ name: name as string, late: !!late }, t)] : []).join(' × ')
/** The age as a number and its unit. Null when the birth date is not known; a late horse has no age any more. */
export function ageShown(h: Birth & { late: boolean }, date: string): { n: number; unit: 'year' | 'month' } | null {
  const age = h.late ? null : ageOn(h, date)
  if (age === null) return null
  if (h.born_year_only) { const n = +date.slice(0, 4) - +h.born!.slice(0, 4); return { n: Math.max(n, 1), unit: 'year' } }
  const [y, m, d] = [date, h.born!].map(x => x.split('-').map(Number)).reduce((now, born) => now.map((v, i) => v - born[i])), months = Math.max(0, y * 12 + m - (d < 0 ? 1 : 0))
  return months < 12 ? { n: months, unit: 'month' } : { n: Math.floor(months / 12), unit: 'year' }
}
