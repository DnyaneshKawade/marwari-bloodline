export type Place = { id: number; name: string; district: string; state: string; pin: string; lat: number; lng: number }
export type Point = { lat: number; lng: number }

export const RADII = [25, 50, 100, 250, 500]
export const placeName = (p: Pick<Place, 'name' | 'district' | 'state'>) => [p.name, p.district === p.name ? '' : p.district, p.state].filter(Boolean).join(', ')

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
export const distance = (km: number) => km < 2 ? 'In the same place' : `About ${Math.round(km)} km away`
