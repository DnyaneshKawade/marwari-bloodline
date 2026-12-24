import { readQuestion, wordsOf } from './ask.ts'
import { inEnglishLetters } from './devanagari.ts'
import type { Place, Range } from './find.ts'
import { NO_FILTERS, districtKey, readFilters, type Filters } from './search.ts'

const range = (r: Range | undefined) => r ? `${r.from ?? ''}..${r.to ?? ''}` : ''
/** "Black stallion in Pune under 25,000" as filters. null when it is not such a sentence, or when a part of it would be lost. */
export function filtersOf(sentence: string, places: (name: string, sure: boolean) => Place[]): Filters | null {
  const { ask, wish: w, lost } = readQuestion(wordsOf(inEnglishLetters(sentence)), () => false, places)
  if (ask.do !== 'find' || lost.length || w.sort) return null
  const f: Filters = { ...NO_FILTERS, q: w.q ?? '', type: w.type, colour: w.colour, state: [...new Set(w.place.map(p => p.state))], stud: !!w.stud, sale: !!w.sale, dna: !!w.dna,
    // The filters go down to the district, so a taluka stands for the district it is in.
    district: w.place.flatMap(p => p.district ? [districtKey({ state: p.state, district: p.district })] : []), fee: range(w.fee), price: range(w.price), months: range(w.age), inches: range(w.height), born: range(w.born) }
  // Through the reader of addresses, so that the same wish always has the same address.
  return readFilters(k => { const v = f[k as keyof Filters]; return Array.isArray(v) ? v : typeof v === 'string' ? [v] : v ? ['1'] : [] })
}
