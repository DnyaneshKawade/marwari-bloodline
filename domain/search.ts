import { COLOURS } from './colours.ts'
import { colourIn, type T } from './language.ts'

export const KINDS = { stallion: 'Stallions', mare: 'Mares', colt: 'Colts', filly: 'Fillies', gelding: 'Geldings' } as const
export type Kind = keyof typeof KINDS
/** Ages in years: from, and up to but not including. */
export const AGES = { '0-2': ['Under 2 years', 0, 2], '2-4': ['2 to 4 years', 2, 4], '4-10': ['4 to 10 years', 4, 10], '10-16': ['10 to 16 years', 10, 16], '16-': ['16 years and older', 16, 200] } as const
export type Age = keyof typeof AGES
/** Inches: from, and up to but not including. */
export const HEIGHTS = { '-58': ['Under 58 inches', 0, 58], '58-60': ['58 to 60 inches', 58, 60], '60-62': ['60 to 62 inches', 60, 62], '62-64': ['62 to 64 inches', 62, 64], '64-66': ['64 to 66 inches', 64, 66], '66-': ['66 inches and taller', 66, 100] } as const
export type Height = keyof typeof HEIGHTS
/** Everything a list of horses can be narrowed by. Inside one filter any choice may fit; all filters together must fit.
 *  A district is written "Pali, Rajasthan", because two states can have a district of the same name. */
export type Filters = { q: string; type: Kind[]; state: string[]; district: string[]; colour: string[]; age: Age[]; height: Height[]; stud: boolean; dna: boolean }
export const NO_FILTERS: Filters = { q: '', type: [], state: [], district: [], colour: [], age: [], height: [], stud: false, dna: false }

export const districtKey = (a: { state: string; district: string }) => `${a.district}, ${a.state}`
export const stateOf = (district: string) => district.slice(district.lastIndexOf(', ') + 2)
/** The chosen ones, in the order of the full list, so that the same choice always has the same address. */
const known = <K extends string>(all: K[], chosen: string[]) => all.filter(k => chosen.includes(k))
const places = (chosen: string[]) => [...new Set(chosen.map(s => s.trim().slice(0, 120)).filter(Boolean))].slice(0, 60).sort()
/** Reads the address of the page. Anything we do not know is left out. */
export function readFilters(get: (k: string) => string[]): Filters {
  const state = places(get('state')), is = (k: string) => get(k)[0] === '1'
  return { q: (get('q')[0] ?? '').trim().slice(0, 60), type: known(Object.keys(KINDS) as Kind[], get('type')), state, district: places(get('district')).filter(d => state.includes(stateOf(d))),
    colour: known(COLOURS.map(c => c.id), get('colour')), age: known(Object.keys(AGES) as Age[], get('age')), height: known(Object.keys(HEIGHTS) as Height[], get('height')), stud: is('stud'), dna: is('dna') }
}
/** The page holds the filters in its address, so any list can be shared. A filter with several choices is repeated. */
export function filterUrl(f: Filters, page = 1) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(f)) if (Array.isArray(v)) for (const x of v) p.append(k, x); else if (v) p.set(k, v === true ? '1' : v)
  if (page > 1) p.set('page', String(page))
  return p.size ? '/?' + p : '/'
}
/** Adds a choice, or takes it away when it is there. */
export const toggle = <K extends string>(list: K[], k: K) => list.includes(k) ? list.filter(x => x !== k) : [...list, k]
/** The filters in use, each with the list that is left when it is taken away. The type has its own row of buttons. */
export function inUse(f: Filters, t: T = s => s): { name: string; without: Filters }[] {
  return [
    ...f.state.flatMap(s => {
      const inside = f.district.filter(d => stateOf(d) === s)
      return inside.length ? inside.map(d => ({ name: d, without: { ...f, district: toggle(f.district, d) } })) : [{ name: s, without: { ...f, state: toggle(f.state, s) } }]
    }),
    ...f.colour.map(c => ({ name: colourIn(t, c, t('Other')), without: { ...f, colour: toggle(f.colour, c) } })),
    ...f.age.map(a => ({ name: t(AGES[a][0]), without: { ...f, age: toggle(f.age, a) } })),
    ...f.height.map(a => ({ name: t(HEIGHTS[a][0]), without: { ...f, height: toggle(f.height, a) } })),
    ...f.stud ? [{ name: t('Available for stud service'), without: { ...f, stud: false } }] : [],
    ...f.dna ? [{ name: t('DNA verified'), without: { ...f, dna: false } }] : [],
  ]
}
