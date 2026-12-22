export type Area = { state: string; district: string; taluka: string }
/** What is chosen so far, and what can be chosen next. */
export type Areas = Area & { states: string[]; districts: string[]; talukas: string[] }
export type Point = { lat: number; lng: number }
/** Where somebody is: the point is their taluka's main town, the address is their own words, and place is the short form for lists. */
export type Whereabouts = Area & { lat: number | null; lng: number | null; address: string; place: string }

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
