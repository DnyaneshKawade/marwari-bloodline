import { getT } from '@/server/language'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Contact } from '@/components/Contact'
import { Icon } from '@/components/Icon'
import { Share } from '@/components/Share'
import { Cards } from '@/components/ui'
import { farmSteps } from '@/domain/farm'
import type { Horse } from '@/domain/types'
import { getMe } from '@/server/auth'
import { db } from '@/server/db'
import { getPerson } from '@/server/queries/people'
import { siteUrl } from '@/server/site'

type P = { params: Promise<{ id: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getPerson(+(await params).id)
  if (!p) return { title: 'Not found' }
  const title = p.farm || p.name, description = p.about.split('\n')[0] || `Marwari horses of ${title}${p.place ? ', ' + p.place : ''}`
  return { title, description, openGraph: { title, description, ...(p.photo ? { images: [`/file/${p.photo}`] } : {}) } }
}
export default async function Farm({ params }: P) {
  const [p, me] = await Promise.all([getPerson(+(await params).id), getMe()]), t = await getT()
  if (!p) notFound()
  const [now, past, [won]] = await Promise.all([
    db()<Horse[]>`select * from horse_now where owner_id = ${p.id} and hold is null order by at_stud desc, born desc nulls last`,
    db()<Horse[]>`select * from horse_now h where hold is null and owner_id is distinct from ${p.id} and exists (select 1 from ownerships where horse_id = h.id and person_id = ${p.id}) order by born desc nulls last`,
    db()<{ n: number }[]>`select count(*)::int as n from shows s join horses h on h.id = s.horse_id where h.owner_id = ${p.id} and h.hold is null and s.status = 'verified'`,
  ])
  const name = p.farm || p.name, stallions = now.filter(h => h.at_stud), rest = now.filter(h => !h.at_stud), mine = me?.id === p.id, left = farmSteps(p).filter(s => !s.done)
  const where = p.state && p.address ? `${p.address}, ${p.place}` : p.place
  // Only numbers that say something: an empty shelf convinces nobody.
  const counts = ([[t('Horses'), now.length], [t('For stud service'), stallions.length], [t('Verified show results'), won.n]] as const).filter(([, n]) => n)
  return <div className="w page"><div className="farm">{p.photo ?
    // eslint-disable-next-line @next/next/no-img-element
    <img className="farmpic" src={`/file/${p.photo}`} alt={name} fetchPriority="high" /> : null}
    <div><h1>{name}</h1><p>{[p.farm && p.name, p.founded && t('since {year}', { year: p.founded })].filter(Boolean).join(', ')}</p>
      {where ? <p className="row"><Icon name="pin" size={20} /><span>{where}</span></p> : null}
      {p.member ? <p className="hint">{t('On Marwari Studbook since {date}', { date: p.joined })}</p> : <p className="hint">{t('Not registered. Details were added by other members.')}</p>}
      {counts.length ? <dl className="counts">{counts.map(([k, n]) => <div key={k}><dt>{k}</dt><dd>{n}</dd></div>)}</dl> : null}
      <div className={p.contact && !mine ? 'row reach' : 'row'}>{p.contact ? <Contact phone={p.contact} text={`${t('Hello, I saw {name} on Marwari Studbook.', { name })} ${siteUrl}/farm/${p.id}`} /> : null}{p.member ? <Share title={name} text={`${name} on Marwari Studbook`} url={`${siteUrl}/farm/${p.id}`} /> : null}</div></div></div>
    {mine ? <div className="panel narrow">{left.length ? <><b>{t('Farms with a photo and a few lines are easier to trust')}</b><p className="hint">{t('Still to add: {list}', { list: left.map(s => t(s.name)).join(', ') })}</p></> : null}<div><Link className="btn quiet" href="/profile">{t(left.length ? 'Finish my page' : 'Change my details')}</Link></div></div> : null}
    {p.about ? <section className="fields"><h2>{t('About')}</h2><p className="about">{p.about}</p></section> : null}
    {stallions.length ? <><h2>{t('Available for stud service')}</h2><Cards rows={stallions} /></> : null}
    {rest.length || !stallions.length ? <><h2>{t(stallions.length ? 'More horses here' : 'Horses here now')}</h2>{rest.length ? <Cards rows={rest} /> : <p>{t('None yet.')}</p>}</> : null}
    {past.length ? <><h2>{t('Owned earlier')}</h2><Cards rows={past} /></> : null}
    {p.map_url ? <p><a className="btn quiet" href={p.map_url} target="_blank" rel="noopener noreferrer nofollow"><Icon name="pin" />{t('Way to the farm on Google Maps')}</a></p>
      : p.lat !== null ? <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.lat},${p.lng}`)}`} target="_blank" rel="noopener noreferrer">{t('See {place} on Google Maps', { place: p.taluka || p.district })}</a> <span className="hint">{t('Shows the town, not the farm.')}</span></p> : null}</div>
}
