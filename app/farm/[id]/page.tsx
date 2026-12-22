import { getT } from '@/server/language'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Contact } from '@/components/Contact'
import { Icon } from '@/components/Icon'
import { Share } from '@/components/Share'
import { Story } from '@/components/Story'
import { Cards, Face } from '@/components/ui'
import { farmSteps } from '@/domain/farm'
import type { Horse } from '@/domain/types'
import { getMe } from '@/server/auth'
import { db } from '@/server/db'
import { getPerson } from '@/server/queries/people'
import { siteUrl } from '@/server/site'

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ all?: string | string[] }> }
/** A farm can own hundreds of horses. The first ones come at once, the rest when asked. */
const FIRST = 24, MOST = 500
type Counted = Horse & { of: number; stud: number }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getPerson(+(await params).id)
  if (!p) return { title: 'Not found' }
  const title = p.farm || p.name, description = p.about.split('\n')[0] || `Marwari horses of ${title}${p.place ? ', ' + p.place : ''}`
  return { title, description, openGraph: { title, description, ...(p.photo ? { images: [`/file/${p.photo}`] } : {}) } }
}
export default async function Farm({ params, searchParams }: P) {
  const most = (await searchParams).all ? MOST : FIRST
  const [p, me] = await Promise.all([getPerson(+(await params).id), getMe()]), t = await getT()
  if (!p) notFound()
  const [now, past, [won]] = await Promise.all([
    db()<Counted[]>`select *, (count(*) over ())::int as of, (count(*) filter (where at_stud) over ())::int as stud from horse_now where owner_id = ${p.id} and hold is null order by at_stud desc, born desc nulls last, id limit ${most}`,
    db()<Counted[]>`select *, (count(*) over ())::int as of, 0 as stud from horse_now h where hold is null and owner_id is distinct from ${p.id} and exists (select 1 from ownerships where horse_id = h.id and person_id = ${p.id}) order by born desc nulls last, id limit ${most}`,
    db()<{ n: number }[]>`select count(*)::int as n from shows s join horses h on h.id = s.horse_id where h.owner_id = ${p.id} and h.hold is null and s.status = 'verified'`,
  ])
  const name = p.farm || p.name, stallions = now.filter(h => h.at_stud), rest = now.filter(h => !h.at_stud), mine = me?.id === p.id, left = farmSteps(p).filter(s => !s.done)
  const where = p.state && p.address ? `${p.address}, ${p.place}` : p.place
  const total = now[0]?.of ?? 0, atStud = now[0]?.stud ?? 0, before = past[0]?.of ?? 0
  // Only numbers that say something: an empty shelf convinces nobody. Each one leads to its horses.
  const counts = ([[t('Horses'), total, atStud ? '#stud' : '#horses'], [t('For stud service'), atStud, '#stud'], [t('Verified show results'), won.n, ''], [t('Owned earlier'), before, '#earlier']] as const).filter(c => c[1])
  const contact = p.contact && !mine ? <Contact phone={p.contact} text={`${t('Hello, I saw {name} on Marwari Studbook.', { name })} ${siteUrl}/farm/${p.id}`} /> : null
  const more = (n: number, shown: number) => n > shown && most === FIRST ? <p><Link className="btn quiet" href={`/farm/${p.id}?all=1`} scroll={false}>{t('See all {n}', { n })}</Link></p> : null
  return <div className="w page farmpage">{p.photo ?
    // eslint-disable-next-line @next/next/no-img-element
    <img className="farmpic" src={`/file/${p.photo}`} alt={name} fetchPriority="high" /> : null}
    <header className="farmhead">{p.photo ? null : <Face p={p} />}<div><h1>{name}</h1><p>{[p.farm && p.name, p.founded && t('since {year}', { year: p.founded })].filter(Boolean).join(', ')}</p></div></header>
    {counts.length ? <ul className="counts">{counts.map(([k, n, to]) => <li key={k}>{to ? <a href={to}><b>{n}</b><span>{k}</span></a> : <span><b>{n}</b><span>{k}</span></span>}</li>)}</ul> : null}
    {where ? <p className="place"><Icon name="pin" size={20} /><span>{where}</span></p> : null}
    {p.about ? <Story text={p.about} /> : null}
    <p className="hint">{p.member ? t('On Marwari Studbook since {date}', { date: p.joined }) : t('Not registered. Details were added by other members.')}</p>
    <div className="row">{contact ? <span className="row wideonly">{contact}</span> : null}{p.member ? <Share title={name} text={`${name} on Marwari Studbook`} url={`${siteUrl}/farm/${p.id}`} /> : null}{p.map_url ? <a className="ghost" href={p.map_url} target="_blank" rel="noopener noreferrer nofollow"><Icon name="pin" />{t('Way to the farm on Google Maps')}</a> : null}</div>
    {mine ? <div className="panel narrow">{left.length ? <><b>{t('Farms with a photo and a few lines are easier to trust')}</b><p className="hint">{t('Still to add: {list}', { list: left.map(s => t(s.name)).join(', ') })}</p></> : null}<div><Link className="btn quiet" href="/profile">{t(left.length ? 'Finish my page' : 'Change my details')}</Link></div></div> : null}
    {stallions.length ? <section id="stud"><h2>{t('Available for stud service')}</h2><Cards rows={stallions} />{rest.length ? null : more(total, now.length)}</section> : null}
    {rest.length || !stallions.length ? <section id="horses"><h2>{t(stallions.length ? 'More horses here' : 'Horses here now')}</h2>{rest.length ? <Cards rows={rest} /> : <p>{t('None yet.')}</p>}{more(total, now.length)}</section> : null}
    {past.length ? <section id="earlier"><h2>{t('Owned earlier')}</h2><Cards rows={past} />{more(before, past.length)}</section> : null}
    {!p.map_url && p.lat !== null ? <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.lat},${p.lng}`)}`} target="_blank" rel="noopener noreferrer">{t('See {place} on Google Maps', { place: p.taluka || p.district })}</a> <span className="hint">{t('Shows the town, not the farm.')}</span></p> : null}
    {contact ? <div className="reach">{contact}</div> : null}</div>
}
