import { later } from './language.ts'
import type { Horse } from './types.ts'

export type Step = { name: string; done: boolean; to: string }
/** What makes the record of a horse complete, with the place where each is added. */
export const horseSteps = (h: Horse, has: { photo: boolean; sire: boolean; dam: boolean }): Step[] => [
  { name: later('Name and colour'), done: true, to: '' }, { name: later('Birth date'), done: !!h.born, to: '#details' }, { name: later('Photo'), done: has.photo, to: '#photos' },
  { name: later('Sire'), done: has.sire, to: `/horse/${h.id}/parent/sire` }, { name: later('Dam'), done: has.dam, to: `/horse/${h.id}/parent/dam` }, { name: later('DNA report'), done: h.dna !== 'none', to: '#dna' },
]
