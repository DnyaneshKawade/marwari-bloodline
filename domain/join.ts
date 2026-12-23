/** Two entries of the same horse: what differs, what admin has to choose, and what speaks against it. Only admin sees this, so it is in English. */
import { cm } from './height.ts'
import { colourName } from './colours.ts'
import { rupees } from './stud.ts'
import type { Horse } from './types.ts'

export const UNDO_DAYS = 30
export type Side = 'a' | 'b'
/** An entry with the names that stand behind its ids. */
export type Entry = Horse & { breeder_id: number | null; breeder: string | null; lister: string; owners: string; sire_id: number | null; dam_id: number | null }

type Field = { key: string; label: string; /** Columns that move together. */ columns: (keyof Horse | 'breeder_id')[]; /** Empty means that nothing is known. */ show: (h: Entry) => string }
const FIELDS: Field[] = [
  { key: 'name', label: 'Name', columns: ['name', 'name_key'], show: h => h.name },
  { key: 'type', label: 'Type', columns: ['gelding'], show: h => h.sex === 'female' ? 'Mare or filly' : h.gelding ? 'Gelding' : 'Stallion or colt' },
  { key: 'born', label: 'Born', columns: ['born', 'born_year_only'], show: h => !h.born ? '' : h.born_year_only ? h.born.slice(0, 4) : h.born },
  { key: 'late', label: 'Late', columns: ['late'], show: h => h.late ? 'Yes' : '' },
  { key: 'colour', label: 'Colour', columns: ['colour', 'colour_name'], show: h => h.colour === 'unknown' ? '' : h.colour_name || colourName(h.colour, '') },
  { key: 'height', label: 'Height', columns: ['height', 'measured_on'], show: h => h.height ? `${h.height} in (${cm(h.height)} cm)` : '' },
  { key: 'markings', label: 'Markings', columns: ['markings'], show: h => h.markings },
  { key: 'microchip', label: 'Microchip', columns: ['microchip'], show: h => h.microchip ?? '' },
  { key: 'dna', label: 'DNA', columns: ['dna'], show: h => ({ none: '', sent: 'Report sent', verified: 'Verified', mismatch: 'Did not match' })[h.dna] },
  { key: 'breeder', label: 'Breeder', columns: ['breeder_id'], show: h => h.breeder ?? '' },
  { key: 'stud', label: 'Stud service', columns: ['at_stud', 'stud_fee', 'stud_note'], show: h => h.at_stud ? [h.stud_fee ? rupees(h.stud_fee) : 'Ask the owner', h.stud_note].filter(Boolean).join(', ') : '' },
  { key: 'sale', label: 'For sale', columns: ['for_sale', 'sale_price', 'sale_note'], show: h => h.for_sale ? [h.sale_price ? rupees(h.sale_price) : 'Ask the owner', h.sale_note].filter(Boolean).join(', ') : '' },
  { key: 'place', label: 'Own location', columns: ['at_state', 'at_district', 'at_taluka', 'at_address', 'at_place'], show: h => [h.at_address, h.at_place].filter(Boolean).join(', ') },
  { key: 'about', label: 'Description', columns: ['about'], show: h => h.about },
  { key: 'lister', label: 'Listed by', columns: ['listed_by'], show: h => h.lister },
]
/** Kept in other tables, but chosen in the same way. */
const LINKED: Omit<Field, 'columns'>[] = [
  { key: 'owner', label: 'Owners', show: h => h.owners },
  { key: 'sire', label: 'Sire', show: h => h.sire_id ? `${h.sire_name} (${h.sire_status === 'pending' ? 'not verified' : h.sire_status})` : '' },
  { key: 'dam', label: 'Dam', show: h => h.dam_id ? `${h.dam_name} (${h.dam_status === 'pending' ? 'not verified' : h.dam_status})` : '' },
]
export type Row = { key: string; label: string; a: string; b: string; /** Both know something, and it is not the same. */ ask: boolean; pick: Side }

/** Every line of the comparison. The value that only one side has is taken; where both differ admin chooses, and the more exact one is offered. */
export function compare(a: Entry, b: Entry, keep: Side): Row[] {
  return [...FIELDS.slice(0, 3), ...LINKED, ...FIELDS.slice(3)].map(({ key, label, show }) => {
    const x = show(a), y = show(b), ask = !!x && !!y && x !== y
    let pick: Side = !x === !y ? keep : x ? 'a' : 'b'
    if (key === 'born' && ask && a.born!.slice(0, 4) === b.born!.slice(0, 4)) pick = a.born_year_only ? 'b' : 'a'
    if (key === 'owner' && ask && a.owner_member !== b.owner_member) pick = a.owner_member ? 'a' : 'b'
    if (ask && (key === 'sire' || key === 'dam')) { const [p, q] = [a, b].map(h => h[`${key}_status`] === 'verified'); if (p !== q) pick = p ? 'a' : 'b' }
    return { key, label, a: x, b: y, ask, pick }
  }).filter(r => r.a || r.b)
}

/** The columns of the horse that stays, from what was chosen. */
export function joined(a: Entry, b: Entry, picks: Record<string, Side>): Partial<Horse> {
  const out: Record<string, unknown> = {}
  for (const f of FIELDS) for (const c of f.columns) out[c] = (picks[f.key] === 'b' ? b : a)[c]
  // A gelding or a late horse cannot stand at stud, whichever entry said so.
  if (out.gelding || out.late) Object.assign(out, { at_stud: false, stud_fee: null, stud_note: '' })
  if (out.late) Object.assign(out, { for_sale: false, sale_price: null, sale_note: '' })
  return out as Partial<Horse>
}

/** Signs that these may be two different horses. Admin still decides. */
export function doubts(a: Entry, b: Entry): string[] {
  const out: string[] = []
  if (a.microchip && b.microchip) out.push('They have different microchips.')
  if (a.born && b.born && a.born.slice(0, 4) !== b.born.slice(0, 4)) out.push('They were born in different years.')
  for (const r of ['sire', 'dam'] as const) if (a[`${r}_id`] && b[`${r}_id`] && a[`${r}_id`] !== b[`${r}_id`]) out.push(`They have a different ${r}.`)
  if (a.dna === 'verified' && b.dna === 'verified') out.push('Both have a verified DNA report. Compare the two reports.')
  return out
}
