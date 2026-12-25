import type { Metadata } from 'next'
import Link from 'next/link'
import { Confirm } from '@/components/Confirm'
import { RequestCard } from '@/components/CoveringRequest'
import { Icon } from '@/components/Icon'
import { Mark, showDate } from '@/components/ui'
import { dropRequest } from '@/server/actions/requests'
import { later } from '@/domain/language'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'
import { askedBy, askedOf } from '@/server/queries/requests'

export const metadata: Metadata = { title: 'Covering requests' }
const SAYS = { pending: later('Waiting for the stallion owner'), accepted: later('Accepted'), declined: later('Declined') }

/** What I asked for, and what I agreed to for my stallions. New questions are under Approvals. */
export default async function Requests({ searchParams }: { searchParams: Promise<{ sent?: string | string[] }> }) {
  const me = await needMember(), t = await getT(), [mine, agreed, open] = await Promise.all([askedBy(me.id), askedOf(me.id, 'accepted'), askedOf(me.id, 'pending')]), { sent } = await searchParams
  return <div className="w page"><h1>{t('Covering requests')}</h1>
    {sent !== undefined && mine.length ? <p className="ok" role="status">{t('Request sent. The answer will show here.')}</p> : null}
    {open.length ? <p className="note"><Link href="/approvals#request">{t('{n} requests are waiting for your answer', { n: open.length })}</Link></p> : null}
    <section><h2>{t('Sent by you')}</h2>{mine.length ? <ul className="asks">{mine.map(r => <RequestCard key={r.id} r={r} mine t={t}>
      <Mark look={r.status === 'accepted' ? 'yes' : r.status === 'declined' ? 'no' : 'wait'}>{r.covered_on ? t('Covered {date}', { date: showDate(r.covered_on) }) : t(SAYS[r.status])}</Mark>
      {r.status === 'pending' ? <div><Confirm action={dropRequest} ask={t('Take this request back?')} text={t('Take back')} yes={t('Yes, take back')}><input type="hidden" name="id" value={r.id} /></Confirm></div> : null}</RequestCard>)}</ul>
      : <div className="blank small"><Icon name="chat" size={44} /><p>{t('Open a stallion that is available for stud service and press "Request a covering".')}</p><Link className="btn" href="/horses?stud=1">{t('See stallions at stud')}</Link></div>}</section>
    {agreed.length ? <section><h2>{t('Accepted by you')}</h2><ul className="asks">{agreed.map(r => <RequestCard key={r.id} r={r} mine={false} t={t}>
      {r.covered_on ? <Mark look="yes">{t('Covered {date}', { date: showDate(r.covered_on) })}</Mark> : <div><Link className="btn" href={`/horse/${r.stallion_id}/coverings`}>{t('Add the covering date')}</Link></div>}</RequestCard>)}</ul></section> : null}</div>
}
