import { COLOURS } from './colours.ts'
import { colourIn, type T } from './language.ts'
import { rupees } from './stud.ts'

export const KINDS = { stallion: 'Stallions', mare: 'Mares', colt: 'Colts', filly: 'Fillies', gelding: 'Geldings' } as const
export type Kind = keyof typeof KINDS
/** Ages in years: from, and up to but not including. */
export const AGES = { '0-2': ['Under 2 years', 0, 2], '2-4': ['2 to 4 years', 2, 4], '4-10': ['4 to 10 years', 4, 10], '10-16': ['10 to 16 years', 10, 16], '16-': ['16 years and older', 16, 200] } as const
export type Age = keyof typeof AGES
/** Inches: from, and up to but not including. */
export const HEIGHTS = { '-58': ['Under 58 inches', 0, 58], '58-60': ['58 to 60 inches', 58, 60], '60-62': ['60 to 62 inches', 60, 62], '62-64': ['62 to 64 inches', 62, 64], '64-66': ['64 to 66 inches', 64, 66], '66-': ['66 inches and taller', 66, 100] } as const
export type Height = keyof typeof HEIGHTS
/** Limits that come from a sentence, written "10000..25000", "..25000" or "64..": the charge and the price in rupees, the age in months, the height in inches, the year of birth. The end of an age is not included. */
export const BETWEEN = ['fee', 'price', 'months', 'inches', 'born'] as const
export type Between = (typeof BETWEEN)[number]
export const limits = (s: string) => { const m = /^(\d{1,8}(?:\.\d{1,2})?)?\.\.(\d{1,8}(?:\.\d{1,2})?)?$/.exec(s); return m && (m[1] || m[2]) ? { from: m[1] ? +m[1] : undefined, to: m[2] ? +m[2] : undefined } : null }
/** Everything a list of horses can be narrowed by. Inside one filter any choice may fit; all filters together must fit.
 *  A district is written "Pali, Rajasthan", because two states can have a district of the same name. */
export type Filters = { q: string; type: Kind[]; state: string[]; district: string[]; colour: string[]; age: Age[]; height: Height[]; stud: boolean; sale: boolean; dna: boolean } & Record<Between, string>
export const NO_FILTERS: Filters = { q: '', type: [], state: [], district: [], colour: [], age: [], height: [], stud: false, sale: false, dna: false, fee: '', price: '', months: '', inches: '', born: '' }

export const districtKey = (a: { state: string; district: string }) => `${a.district}, ${a.state}`
export const stateOf = (district: string) => district.slice(district.lastIndexOf(', ') + 2)
/** The chosen ones, in the order of the full list, so that the same choice always has the same address. */
const known = <K extends string>(all: K[], chosen: string[]) => all.filter(k => chosen.includes(k))
const places = (chosen: string[]) => [...new Set(chosen.map(s => s.trim().slice(0, 120)).filter(Boolean))].slice(0, 60).sort()
/** Reads the address of the page. Anything we do not know is left out. */
export function readFilters(get: (k: string) => string[]): Filters {
  const state = places(get('state')), is = (k: string) => get(k)[0] === '1', between = (k: Between) => { const v = get(k)[0] ?? ''; return limits(v) ? v : '' }
  return { q: (get('q')[0] ?? '').trim().slice(0, 60), type: known(Object.keys(KINDS) as Kind[], get('type')), state, district: places(get('district')).filter(d => state.includes(stateOf(d))),
    colour: known(COLOURS.map(c => c.id), get('colour')), age: known(Object.keys(AGES) as Age[], get('age')), height: known(Object.keys(HEIGHTS) as Height[], get('height')), stud: is('stud'), sale: is('sale'), dna: is('dna'), fee: between('fee'), price: between('price'), months: between('months'), inches: between('inches'), born: between('born') }
}
/** The page holds the filters in its address, so any list can be shared. A filter with several choices is repeated. */
export function filterUrl(f: Filters, page = 1) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(f)) if (Array.isArray(v)) for (const x of v) p.append(k, x); else if (v) p.set(k, v === true ? '1' : v)
  if (page > 1) p.set('page', String(page))
  return p.size ? '/horses?' + p : '/horses'
}
/** The number of a page from an address. */
export const pageOf = (v: unknown) => Math.min(500, Math.max(1, Math.trunc(Number(v ?? 1)) || 1))
/** Adds a choice, or takes it away when it is there. */
export const toggle = <K extends string>(list: K[], k: K) => list.includes(k) ? list.filter(x => x !== k) : [...list, k]
const said = (t: T, v: string, show: (n: number) => string, under = false) => { const { from, to } = limits(v)!; return from !== undefined && to !== undefined ? from === to ? show(from) : t('{from} to {to}', { from: show(from), to: show(to) }) : from !== undefined ? t('{n} or more', { n: show(from) }) : t(under ? 'Under {n}' : 'Up to {n}', { n: show(to!) }) }
const tenth = (n: number) => String(Math.round(n * 10) / 10)
const NAMES: Record<Between, (t: T, v: string) => string> = {
  fee: (t, v) => t('{fee} covering', { fee: said(t, v, rupees) }),
  price: (t, v) => `${t('Price')}: ${said(t, v, rupees)}`,
  // The end of an age is not included, so "4 to 8 years" is kept as 48..108.
  months: (t, v) => { const { from, to } = limits(v)!; return `${t('Age')}: ${t('{n} years', { n: said(t, from !== undefined && to !== undefined ? `${from}..${Math.max(from, to - 12)}` : v, n => tenth(n / 12), true) })}` },
  // 64 inches is kept as 64..64.99.
  inches: (t, v) => { const { from, to } = limits(v)!; return `${t('Height')}: ${t('{n} inches', { n: said(t, from !== undefined && to === from + 0.99 ? `${from}..${from}` : v, tenth) })}` },
  born: (t, v) => `${t('Born')}: ${said(t, v, String)}`,
}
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
    ...BETWEEN.filter(k => f[k]).map(k => ({ name: NAMES[k](t, f[k]), without: { ...f, [k]: '' } })),
    ...f.stud ? [{ name: t('Available for stud service'), without: { ...f, stud: false } }] : [],
    ...f.sale ? [{ name: t('For sale'), without: { ...f, sale: false } }] : [],
    ...f.dna ? [{ name: t('DNA verified'), without: { ...f, dna: false } }] : [],
  ]
}
