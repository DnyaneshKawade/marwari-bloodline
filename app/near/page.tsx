import { getT } from '@/server/language'
import type { Metadata } from 'next'
import Link from 'next/link'
import { NearForm } from '@/components/NearForm'
import { PlaceMap, type Pin } from '@/components/PlaceMap'
import { Cards } from '@/components/ui'
import { later } from '@/domain/language'
import { RADII, distance, readPoint } from '@/domain/places'
import { rupees } from '@/domain/stud'
import { areas, pointOf } from '@/server/areas'
import { farmsNear, horsesNear, type NearHorse } from '@/server/queries/near'

export const metadata: Metadata = { title: 'Near me', description: 'Find Marwari stallions at stud, horses and stud farms near you.' }
const SHOWS = { stud: later('Stallions at stud'), horses: later('All horses'), farms: later('Stud farms') }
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
  const s = await searchParams, t = await getT(), one = (k: string) => { const v = s[k]; return (Array.isArray(v) ? v[0] : v) ?? '' }
  const show: Show = Object.hasOwn(SHOWS, one('show')) ? one('show') as Show : 'stud', km = RADII.includes(+one('km')) ? +one('km') : 100
  const point = readPoint(one('at')), area = areas({ state: point ? '' : one('state'), district: one('district'), taluka: '' }), at = point ?? pointOf(area), place = point ? null : area
  const where: Record<string, string> = point ? { at: `${point.lat},${point.lng}` } : { state: area.state, district: area.district }
  const to = (o: Record<string, string>) => '/near?' + new URLSearchParams({ show, km: String(km), ...where, ...o })
  const horses = at && show !== 'farms' ? await horsesNear(at, km, show === 'stud') : [], farms = at && show === 'farms' ? await farmsNear(at, km) : []
  const far = (n: number) => { const d = distance(n); return d ? t('About {n} km away', { n: d }) : t('In the same area') }
  const count = horses.length + farms.length
  const pins = pinsOf([...horses.map(h => ({ ...h, href: `/horse/${h.id}`, label: h.name })), ...farms.map(f => ({ ...f, href: `/farm/${f.id}`, label: f.farm || f.name }))])
  return <div className="w page"><h1>{t('Find horses nearby')}</h1><NearForm query={{ show, km: String(km) }} area={area} />
    <nav className="filters" aria-label={t('Show')}>{(Object.keys(SHOWS) as Show[]).map(k => <Link key={k} href={to({ show: k })} scroll={false} aria-current={k === show ? 'true' : undefined}>{t(SHOWS[k])}</Link>)}</nav>
    {at ? <><nav className="filters small" aria-label={t('Distance')}>{RADII.map(r => <Link key={r} href={to({ km: String(r) })} scroll={false} aria-current={r === km ? 'true' : undefined}>{r} km</Link>)}</nav>
      <h2>{place ? t('{what} within {km} km of {place}: {n}', { what: t(SHOWS[show]), km, place: place.district, n: count }) : t('{what} within {km} km of you: {n}', { what: t(SHOWS[show]), km, n: count })}</h2>
      {count ? <PlaceMap key={`${at.lat},${at.lng},${km},${show}`} at={{ lat: at.lat, lng: at.lng }} km={km} pins={pins} /> : <p>{km < 500 ? <Link href={to({ km: '500' })}>{t('Look within 500 km')}</Link> : t('Try another place.')}</p>}
      {horses.length ? <Cards rows={horses} mark={h => { const n = h as NearHorse; return <><span className="by">{n.at_stud ? n.stud_fee ? t('{fee} covering', { fee: rupees(n.stud_fee) }) : t('Ask for the charge') : ''}</span><span>{far(n.km)}, {n.place_name}</span></> }} /> : null}
      {farms.length ? <ol className="people">{farms.map(f => <li key={f.id}><b><Link href={`/farm/${f.id}`} prefetch={false}>{f.farm || f.name}</Link></b><small>{far(f.km)}, {f.place_name}</small><small>{t(f.n === 1 ? '{n} horse' : '{n} horses', { n: f.n })}{f.stallions ? ', ' + t('{n} at stud', { n: f.stallions }) : ''}</small></li>)}</ol> : null}
      {count ? <p className="hint">{t('Distances are in a straight line between the main towns of talukas. The exact farm is not shown; ask the owner.')}</p> : null}</> : <p className="hint">{t('Use your phone\'s location, or choose a district. We round your location to about 1 km and do not save it.')}</p>}
    <p className="hint">{t('Place names:')} <a href="https://www.geonames.org">GeoNames</a> (CC BY 4.0), India Post.</p></div>
}
