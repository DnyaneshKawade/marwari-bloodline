import Link from 'next/link'
import type { ReactNode } from 'react'
import { called } from '@/domain/breeding'
import type { T } from '@/domain/language'
import type { Request } from '@/server/queries/requests'
import { Contact } from './Contact'
import { showDate } from './ui'

/** One request for a covering, as the side that is looking sees it. children: what they can do now. */
export function RequestCard({ r, mine, t, id, children }: { r: Request; /** I asked. */ mine: boolean; t: T; id?: string; children?: ReactNode }) {
  const mare = <Link href={`/horse/${r.mare_id}`} prefetch={false}>{called({ name: r.mare, late: r.mare_late }, t)}</Link>, stallion = <Link href={`/horse/${r.stallion_id}`} prefetch={false}>{called({ name: r.stallion, late: r.stallion_late }, t)}</Link>
  return <li className="ask" id={id}><h2>{mare} × {stallion}</h2>
    <p>{t(mine ? 'Stallion owner' : 'Mare owner')}: <Link href={`/farm/${r.who_id}`} prefetch={false}>{r.who}</Link>. {t('Sent {date}', { date: showDate(r.sent_on) })}.{r.wanted_on ? ` ${t('Wished for about {date}', { date: showDate(r.wanted_on) })}.` : ''}</p>
    {r.note ? <p className="asked">{r.note}</p> : null}
    {r.reply ? <p className="asked"><b>{t('Answer')}:</b> {r.reply}</p> : null}
    {r.phone && r.status !== 'declined' ? <div className="row"><Contact phone={r.phone} text={t('Hello, this is about the covering of {mare} by {stallion} on Marwari Studbook.', { mare: r.mare, stallion: r.stallion })} /></div> : null}
    {children}</li>
}
