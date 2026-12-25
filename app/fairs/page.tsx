import type { Metadata } from 'next'
import Link from 'next/link'
import { FairForm } from '@/components/FairForm'
import { Icon } from '@/components/Icon'
import { fairDays } from '@/components/ui'
import { today } from '@/domain/breeding'
import { inOrder } from '@/domain/fairs'
import { getMe } from '@/server/auth'
import { getT } from '@/server/language'
import { allFairs } from '@/server/queries/fairs'

export const metadata: Metadata = { title: 'Fairs and shows', description: 'Horse fairs and Marwari horse shows, with their dates, places and winners.' }

export default async function Fairs() {
  const [me, t, all] = await Promise.all([getMe(), getT(), allFairs()]), { coming, over } = inOrder(all, today())
  const list = (rows: typeof coming) => <ul className="fairs">{rows.map(f => <li key={f.id}><Link href={`/fairs/${f.id}`} prefetch={false}><time dateTime={f.from_day}><b>{+f.from_day.slice(8)}</b>{new Date(f.from_day).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })}</time>
    <span><b>{f.name}</b><small>{[f.place, f.state].filter(Boolean).join(', ')}</small><small>{fairDays(f)}{f.results ? `. ${t(f.results === 1 ? '{n} result' : '{n} results', { n: f.results })}` : ''}</small></span><Icon name="next" size={18} /></Link></li>)}</ul>
  return <div className="w page"><h1>{t('Fairs and shows')}</h1>
    {me?.role === 'admin' && me.status === 'active' ? <details><summary className="btn quiet"><Icon name="plus" />Add a fair</summary><FairForm /></details> : null}
    <section><h2>{t('Coming up')}</h2>{coming.length ? list(coming) : <div className="blank small"><Icon name="calendar" size={44} /><p>{t('No fair is in the calendar yet.')}</p></div>}</section>
    {over.length ? <section><h2>{t('Already held')}</h2>{list(over)}</section> : null}</div>
}
