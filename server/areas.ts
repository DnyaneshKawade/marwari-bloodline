import data from '../data/areas.json' with { type: 'json' }
import type { Area, Areas, Point } from '../domain/places.ts'

/** States, districts and talukas of India, with the point of the main town of each. */
type Pair = [number, number]
const all = data as unknown as Record<string, Record<string, { at: Pair; talukas: Record<string, Pair> }>>
const own = <T>(o: Record<string, T> | undefined, k: string) => o && Object.hasOwn(o, k) ? o[k] : undefined
const names = (o: object | undefined) => Object.keys(o ?? {}).sort((a, b) => a.localeCompare(b, 'en'))

/** The lists for choosing step by step. A name that we do not have counts as not chosen. */
export function areas(q: Area): Areas {
  const s = own(all, q.state), d = own(s, q.district), t = own(d?.talukas, q.taluka)
  return { state: s ? q.state : '', district: d ? q.district : '', taluka: t ? q.taluka : '', states: names(all), districts: names(s), talukas: names(d?.talukas) }
}
/** The main town of a taluka, or of the whole district when no taluka is given. */
export function pointOf(q: Area): Point | null {
  const d = own(own(all, q.state), q.district), at = q.taluka ? own(d?.talukas, q.taluka) : d?.at
  return at ? { lat: at[0], lng: at[1] } : null
}
