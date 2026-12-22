import { COLOURS } from './colours.ts'
import { colourIn, type T } from './language.ts'

export const KINDS = { stallion: 'Stallions', mare: 'Mares', colt: 'Colts', filly: 'Fillies', gelding: 'Geldings' } as const
export type Kind = keyof typeof KINDS
/** Ages in years: from, and up to but not including. */
export const AGES = { '0-2': ['Under 2 years', 0, 2], '2-4': ['2 to 4 years', 2, 4], '4-10': ['4 to 10 years', 4, 10], '10-16': ['10 to 16 years', 10, 16], '16-': ['16 years and older', 16, 200] } as const
export type Age = keyof typeof AGES
/** Everything a list of horses can be narrowed by. The address of the page holds the same words, so any list can be shared. */
export type Filters = { q: string; type: Kind | ''; state: string; district: string; colour: string; age: Age | ''; stud: boolean; dna: boolean }
export const NO_FILTERS: Filters = { q: '', type: '', state: '', district: '', colour: '', age: '', stud: false, dna: false }

const known = <K extends string>(o: Record<K, unknown>, k: string): K | '' => Object.hasOwn(o, k) ? k as K : ''
/** Reads the address of the page. Anything we do not know is left out. */
export function readFilters(get: (k: string) => string): Filters {
  const state = get('state').slice(0, 60), colour = get('colour')
  return { q: get('q').trim().slice(0, 60), type: known(KINDS, get('type')), state, district: state && get('district').slice(0, 60), colour: COLOURS.some(c => c.id === colour) ? colour : '', age: known(AGES, get('age')), stud: get('stud') === '1', dna: get('dna') === '1' }
}
export function filterUrl(f: Filters, page = 1) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(f)) if (v && (k !== 'district' || f.state)) p.set(k, v === true ? '1' : String(v))
  if (page > 1) p.set('page', String(page))
  return p.size ? '/?' + p : '/'
}
/** The filters in use, each with the list that is left when it is taken away. The type has its own row of buttons. */
export function inUse(f: Filters, t: T = s => s): { name: string; without: Filters }[] {
  const out: { name: string; without: Filters }[] = []
  if (f.state) out.push({ name: f.district ? `${f.district}, ${f.state}` : f.state, without: { ...f, state: f.district ? f.state : '', district: '' } })
  if (f.colour) out.push({ name: colourIn(t, f.colour, t('Other')), without: { ...f, colour: '' } })
  if (f.age) out.push({ name: t(AGES[f.age][0]), without: { ...f, age: '' } })
  if (f.stud) out.push({ name: t('At stud'), without: { ...f, stud: false } })
  if (f.dna) out.push({ name: t('DNA verified'), without: { ...f, dna: false } })
  return out
}
