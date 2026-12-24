import { type Birth, days } from './breeding.ts'
import { later } from './language.ts'
import { BEST_FIRST } from './shows.ts'
import type { Show, Status } from './types.ts'

/** Good news about a horse that its owner may want to show around. title is translated; the class of a show too. */
export type Moment = { key: string; title: string; class?: string; show?: string }
type Of = Birth & { late: boolean; dna: string; sire_status: Status | null; dam_status: Status | null }
const FOAL_DAYS = 400, WINS = 3
/** Only what stands in the studbook as checked, or as the birth of a foal. The newest wins first, and the best of a year. */
export function momentsOf(h: Of, shows: Show[], today: string): Moment[] {
  const rank = (s: Show) => BEST_FIRST.indexOf(s.result)
  const wins = shows.filter(s => s.status === 'verified' && s.result !== 'Fourth or consolation').sort((a, b) => b.year - a.year || rank(a) - rank(b)).slice(0, WINS)
  return [
    ...h.born && !h.born_year_only && !h.late && days(h.born, today) < FOAL_DAYS ? [{ key: 'foal', title: later('New foal') }] : [],
    ...wins.map(s => ({ key: 'win-' + s.id, title: s.result, class: s.class, show: `${s.show}, ${s.year}` })),
    // DNA says more than the word of the owners, so one of the two is enough.
    ...h.dna === 'verified' ? [{ key: 'dna', title: 'DNA verified' }] : h.sire_status === 'verified' && h.dam_status === 'verified' ? [{ key: 'parents', title: later('Sire and dam verified') }] : [],
  ]
}
