import { later } from './language.ts'
import type { Horse } from './types.ts'

export type Step = { name: string; done: boolean; to: string }
/** What makes the record of a horse complete, with the place where each is added. */
export const horseSteps = (h: Horse, has: { photo: boolean; sire: boolean; dam: boolean }): Step[] => [
  { name: later('Name and colour'), done: true, to: '' }, { name: later('Birth date'), done: !!h.born, to: '#details' }, { name: later('Photo'), done: has.photo, to: '#photos' },
  { name: later('Sire'), done: has.sire, to: `/horse/${h.id}/parent/sire` }, { name: later('Dam'), done: has.dam, to: `/horse/${h.id}/parent/dam` }, { name: later('DNA report'), done: h.dna !== 'none', to: '#dna' },
]

/** The first steps of a new member. Two are done with the registration, because people more often finish a list that has begun. horse: their first one. */
export const memberSteps = (m: { horse: number | null; photo: boolean; shared: boolean }): Step[] => [
  { name: later('Account opened'), done: true, to: '' }, { name: later('Name and place given'), done: true, to: '' }, { name: later('First horse added'), done: !!m.horse, to: '/add' },
  { name: later('Photo of the horse'), done: m.photo, to: m.horse ? `/horse/${m.horse}/edit#photos` : '' }, { name: later('Horse shared'), done: m.shared, to: m.horse ? `/horse/${m.horse}#share` : '' },
]
