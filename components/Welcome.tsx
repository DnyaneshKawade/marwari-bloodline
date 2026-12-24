import Link from 'next/link'
import { GoogleButton } from './GoogleButton'
import { Locked } from './Locked'
import { HitRow, SearchBox } from './Search'
import { Blurred, Teaser } from './Teaser'
import { coatUrl } from '@/domain/colours'
import { getT } from '@/server/language'
import { glimpse, newestGlances } from '@/server/queries/search'

const FEW = 8
/** The home page of somebody who is not logged in: the search and a few horses. to: the list they asked for, when it was not the home page. */
export async function Welcome({ q, to }: { q: string; to: string | null }) {
  const [t, found, newest] = await Promise.all([getT(), q ? glimpse(q) : null, to ? [] : newestGlances(FEW)]), some = !!found && found.horses.length + found.farms.length > 0
  return <><section className={to ? 'hero welcome asked' : 'hero welcome'}><div className="w">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {to ? null : <img className="welcomeart" src={coatUrl('skewbald')} alt="" width={916} height={900} fetchPriority="high" />}
    <div className="herotext"><h1>{q ? t('Results for “{q}”', { q }) : t('Trace any Marwari horse')}</h1>{to ? null : <p>{t('Bloodline, foals and owners in one place.')}</p>}<SearchBox start={q} key={q} />{to ? null : <GoogleButton>{t('Continue with Google')}</GoogleButton>}</div>
    {found && !some ? <p>{t('No horse or owner matches “{q}”. Try a shorter name.', { q })}</p> : null}
    {found?.similar ? <p>{t('No exact match. Similar names:')}</p> : null}
    {some ? <ul className="glimpses">{found.horses.map(h => <li key={h.id}><Link href={`/horse/${h.id}`} prefetch={false}><HitRow h={h} /></Link></li>)}
      {found.farms.map(f => <li key={'f' + f.id}><Link href={`/farm/${f.id}`} prefetch={false}><span><b>{f.name}</b><small>{t('Stud farm')}</small></span></Link></li>)}</ul> : null}
    {some ? <Blurred n={2} /> : null}{to ? <Locked next={to} sheet={some}>{t('Log in to see all horses and to use the filters.')}</Locked> : null}</div></section>
    {newest.length ? <section className="w newest"><h2>{t('Newest horses')}</h2><Teaser rows={newest} /><Blurred /><Locked next="/horses" sheet>{t('Log in to see all horses, their bloodlines and the stud farms.')}</Locked></section> : null}</>
}
