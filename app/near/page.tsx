import type { Metadata } from 'next'
import Link from 'next/link'
import { NearForm } from '@/components/NearForm'
import { PlaceMap, type Pin } from '@/components/PlaceMap'
import { Cards } from '@/components/ui'
import { RADII, distance, readPoint } from '@/domain/places'
import { rupees } from '@/domain/stud'
import { areas, pointOf } from '@/server/areas'
import { farmsNear, horsesNear, type NearHorse } from '@/server/queries/near'

export const metadata: Metadata = { title: 'Near me', description: 'Find Marwari stallions at stud, horses and stud farms near you.' }
const SHOWS = { stud: 'Stallions at stud', horses: 'All horses', farms: 'Stud farms' }
type Show = keyof typeof SHOWS

/** One pin for each taluka, with everything found there. */
function pinsOf(rows: { place_name: string; lat: number; lng: number; href: string; label: string }[]): Pin[] {
  const by = new Map<string, Pin>()
  for (const { place_name, lat, lng, href, label } of rows) {
    const key = `${lat},${lng}`, pin = by.get(key) ?? { name: place_name, lat, lng, items: [] }
    pin.items.push({ href, label }); by.set(key, pin)
  }
  return [...by.values()]
}
export default async function Near({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await searchParams, one = (k: string) => { const v = s[k]; return (Array.isArray(v) ? v[0] : v) ?? '' }
  const show: Show = Object.hasOwn(SHOWS, one('show')) ? one('show') as Show : 'stud', km = RADII.includes(+one('km')) ? +one('km') : 100
  const point = readPoint(one('at')), area = areas({ state: point ? '' : one('state'), district: one('district'), taluka: '' }), at = point ?? pointOf(area), place = point ? null : area
  const where: Record<string, string> = point ? { at: `${point.lat},${point.lng}` } : { state: area.state, district: area.district }
  const to = (o: Record<string, string>) => '/near?' + new URLSearchParams({ show, km: String(km), ...where, ...o })
  const horses = at && show !== 'farms' ? await horsesNear(at, km, show === 'stud') : [], farms = at && show === 'farms' ? await farmsNear(at, km) : []
  const count = horses.length + farms.length
  const pins = pinsOf([...horses.map(h => ({ ...h, href: `/horse/${h.id}`, label: h.name })), ...farms.map(f => ({ ...f, href: `/farm/${f.id}`, label: f.farm || f.name }))])
  return <div className="w page"><h1>Find horses nearby</h1><NearForm query={{ show, km: String(km) }} area={area} />
    <nav className="filters" aria-label="Show">{(Object.keys(SHOWS) as Show[]).map(k => <Link key={k} href={to({ show: k })} scroll={false} aria-current={k === show ? 'true' : undefined}>{SHOWS[k]}</Link>)}</nav>
    {at ? <><nav className="filters small" aria-label="Distance">{RADII.map(r => <Link key={r} href={to({ km: String(r) })} scroll={false} aria-current={r === km ? 'true' : undefined}>{r} km</Link>)}</nav>
      <h2>{count ? `${SHOWS[show]} within ${km} km of ${place ? place.district : 'you'}` : `No ${SHOWS[show].toLowerCase()} within ${km} km of ${place ? place.district : 'you'}`}</h2>
      {count ? <PlaceMap key={`${at.lat},${at.lng},${km},${show}`} at={{ lat: at.lat, lng: at.lng }} km={km} pins={pins} /> : <p>{km < 500 ? <Link href={to({ km: '500' })}>Look within 500 km</Link> : 'Try another place.'}</p>}
      {horses.length ? <Cards rows={horses} mark={h => { const n = h as NearHorse; return <><span className="by">{n.at_stud ? n.stud_fee ? `${rupees(n.stud_fee)} covering` : 'Ask for the charge' : ''}</span><span>{distance(n.km)}, {n.place_name}</span></> }} /> : null}
      {farms.length ? <ol className="people">{farms.map(f => <li key={f.id}><b><Link href={`/farm/${f.id}`} prefetch={false}>{f.farm || f.name}</Link></b><small>{distance(f.km)}, {f.place_name}</small><small>{f.n} {f.n === 1 ? 'horse' : 'horses'}{f.stallions ? `, ${f.stallions} at stud` : ''}</small></li>)}</ol> : null}
      {count ? <p className="hint">Distances are in a straight line between the main towns of talukas. The exact farm is not shown; ask the owner.</p> : null}</> : <p className="hint">Use your phone&apos;s location, or choose a district. We round your location to about 1 km and do not save it.</p>}
    <p className="hint">Place names from <a href="https://www.geonames.org">GeoNames</a> (CC BY 4.0) and India Post.</p></div>
}
