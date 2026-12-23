import data from '../data/areas.json' with { type: 'json' }
import type { Place } from '../domain/find.ts'

/** Finds a place by its name, however it is spelled: "Rajsthan", "Poona", "Sri Ganganagar". */
const OTHER_NAMES: Record<string, string> = { poona: 'Pune', bombay: 'Mumbai', gurgaon: 'Gurugram', allahabad: 'Prayagraj', banaras: 'Varanasi', bangalore: 'Bengaluru Urban', bengaluru: 'Bengaluru Urban', 'sri ganganagar': 'Ganganagar', muktsar: 'Sri Muktsar Sahib', kutch: 'Kachchh', kachh: 'Kachchh', ahilyanagar: 'Ahmednagar', 'sambhaji nagar': 'Aurangabad', orissa: 'Odisha', mp: 'Madhya Pradesh', hp: 'Himachal Pradesh', 'j k': 'Jammu and Kashmir', kashmir: 'Jammu and Kashmir', tamilnadu: 'Tamil Nadu', up: 'Uttar Pradesh' }
/** The same rules as sound_key in the database. */
const sound = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').replaceAll('ph', 'f').replaceAll('w', 'v').replaceAll('z', 'j').replaceAll('x', 'ks').replaceAll('q', 'k').replace(/ck|c(?!h)/g, 'k').replace(/ee|ii|ea|ie|y/g, 'i').replace(/oo|uu|ou/g, 'u').replace(/(?<=[bcdgjkpst])h|h$/g, '').replace(/a+(?=[^aeiou]|$)/g, 'a').replace(/(.)\1+/g, '$1')
type Named = { exact: string; place: Place; small: boolean }
let index: { byName: Map<string, Named[]>; bySound: Map<string, Named[]> } | undefined
function load() {
  const byName = new Map<string, Named[]>(), bySound = new Map<string, Named[]>(), put = (m: Map<string, Named[]>, k: string, n: Named) => m.set(k, [...m.get(k) ?? [], n])
  const add = (name: string, place: Place, small = false) => { const n = { exact: name.toLowerCase(), place, small }; put(byName, n.exact, n); if (name.length > 4) put(bySound, sound(name), n) }
  for (const [state, districts] of Object.entries(data as Record<string, Record<string, { talukas: Record<string, unknown> }>>)) {
    add(state, { state })
    for (const [district, d] of Object.entries(districts)) { add(district, { state, district }); for (const taluka of Object.keys(d.talukas)) if (taluka !== district) add(taluka, { state, district, taluka }, true) }
  }
  return { byName, bySound }
}
/** sure: nothing beside the name says that it is a place, so only states and districts count. */
export function placesNamed(name: string, sure: boolean): Place[] {
  index ??= load()
  const low = name.toLowerCase()
  if (low.length < 3 && sure) return []
  const real = OTHER_NAMES[low]?.toLowerCase() ?? low, exact = index.byName.get(real) ?? [], found = exact.length ? exact : low.length > 4 ? index.bySound.get(sound(real)) ?? [] : []
  const large = found.filter(n => !n.small)
  return (large.length ? large : sure ? [] : found).map(n => n.place)
}
