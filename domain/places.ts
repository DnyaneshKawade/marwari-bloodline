export type Area = { state: string; district: string; taluka: string }
/** What is chosen so far, and what can be chosen next. */
export type Areas = Area & { states: string[]; districts: string[]; talukas: string[] }
export type Point = { lat: number; lng: number }
/** Where somebody is: the point is their taluka's main town, the address is their own words, and place is the short form for lists. */
export type Whereabouts = Area & { lat: number | null; lng: number | null; address: string; place: string }

export const RADII = [25, 50, 100, 250, 500]
/** "Osian, Jodhpur, Rajasthan", without saying Pali twice for Pali in Pali. */
export const areaName = (a: Area) => [...new Set([a.taluka, a.district, a.state])].filter(Boolean).join(', ')

/** The Google Maps link inside what somebody pasted. Empty when there is none, so that no other site can be linked. */
export function readMapLink(s: string) {
  try {
    const u = new URL(/https:\/\/\S+/.exec(s)?.[0] ?? ''), path = u.pathname
    const ok = u.host === 'maps.app.goo.gl' || u.host === 'maps.google.com' || (u.host === 'goo.gl' && path.startsWith('/maps/')) || (/^(www\.)?google\.(com|co\.in)$/.test(u.host) && path.startsWith('/maps'))
    return ok && !u.username && u.href.length <= 600 ? u.href : ''
  } catch { return '' }
}

/** Two decimals, about one kilometre: enough for a search, and not somebody's exact position. */
export const rough = (n: number) => Math.round(n * 100) / 100
/** A point from an address such as "26.27,73.01". Only points around India are accepted. */
export function readPoint(s: string): Point | null {
  const m = /^(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(s), lat = m ? +m[1] : NaN, lng = m ? +m[2] : NaN
  return lat >= 5 && lat <= 38 && lng >= 67 && lng <= 98 ? { lat: rough(lat), lng: rough(lng) } : null
}
/** Degrees that surely contain the circle, so an index can throw away most places first. */
export function boxAround({ lat, lng }: Point, km: number) {
  const dLat = km / 110.5, dLng = km / (111.3 * Math.cos((Math.min(80, Math.abs(lat) + dLat) * Math.PI) / 180))
  return { south: lat - dLat, north: lat + dLat, west: lng - dLng, east: lng + dLng }
}
/** Whole kilometres to show, or 0 for the same area. */
export const distance = (km: number) => km < 2 ? 0 : Math.round(km)
