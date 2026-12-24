import type { Metadata } from 'next'
import Link from 'next/link'
import { AreaFilter } from '@/components/AreaFilter'
import { Icon } from '@/components/Icon'
import { Locked } from '@/components/Locked'
import { FarmTick } from '@/components/ui'
import { seesAll } from '@/domain/access'
import { getMe } from '@/server/auth'
import { getT } from '@/server/language'
import { farmAreas, farms } from '@/server/queries/people'

export const metadata: Metadata = { title: 'Stud farms' }
type Q = { searchParams: Promise<Record<string, string | string[] | undefined>> }
export default async function Farms({ searchParams }: Q) {
  const q = await searchParams, t = await getT()
  if (!seesAll(await getMe())) return <div className="w page"><h1>{t('Stud farms')}</h1><Locked next="/farms">{t('Log in to see the stud farms.')}</Locked></div>
  const known = await farmAreas(), one = (k: string) => typeof q[k] === 'string' ? q[k] : ''
  const state = known.some(a => a.state === one('state')) ? one('state') : '', inState = known.filter(a => a.state === state), district = inState.some(a => a.district === one('district')) ? one('district') : ''
  const rows = await farms(state, district)
  return <div className="w page"><h1>{t('Stud farms')}</h1>
    {known.length ? <AreaFilter path="/farms" state={state} district={district} states={[...new Set(known.map(a => a.state))]} districts={inState.map(a => a.district).filter(Boolean)} /> : null}
    {rows.length ? <ul className="farmlist">{rows.map(p => <li key={p.id}><Link href={`/farm/${p.id}`} prefetch={false}><span className="shot">{p.photo ?
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/file/${p.photo}?small`} alt="" loading="lazy" decoding="async" /> : <Icon name="home" size={32} />}</span><span><b>{p.farm || p.name}{p.checked ? <FarmTick /> : null}</b><small>{p.farm ? p.name + ', ' : ''}{p.place}</small><small>{t(p.n === 1 ? '{n} horse' : '{n} horses', { n: p.n })}{p.stallions ? ', ' + t('{n} for stud service', { n: p.stallions }) : ''}</small></span></Link></li>)}</ul> : <p>{t('No stud farms have joined yet.')}</p>}</div>
}
