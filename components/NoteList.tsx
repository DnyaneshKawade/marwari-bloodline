import Link from 'next/link'
import { Icon } from './Icon'
import { showDate } from './ui'
import { days, today } from '@/domain/breeding'
import type { T } from '@/domain/language'
import type { Me } from '@/domain/types'
import { getT } from '@/server/language'
import { noteSeen, notesFor, type Note } from '@/server/queries/notes'
import { notifyChoice } from '@/server/queries/notify'

const inIndia = (d: Date) => new Date(+d + 19_800_000).toISOString().slice(0, 10)
const when = (d: Date, t: T) => { const on = inIndia(d), ago = days(on, today()); return ago <= 0 ? t('Today') : ago === 1 ? t('Yesterday') : showDate(on) }

/** All notifications, for the panel and for the page. */
export async function NoteList({ me }: { me: Me }) {
  const t = await getT(), [notes, { here }] = await Promise.all([notesFor(me, t), notifyChoice(me)]), { waiting, rest } = notes
  if (!me.look) await noteSeen(me.id, notes)
  const row = (n: Note) => <li key={n.key} className={n.fresh ? 'fresh' : undefined}><Link href={n.to} prefetch={false}><span className="noteicon"><Icon name={n.icon} size={22} /></span><span><b>{n.title}</b>{n.more || n.at ? <small>{[n.more, n.at && when(n.at, t)].filter(Boolean).join(', ')}</small> : null}</span>{n.fresh ? <span className="sr">{t('New')}</span> : null}</Link></li>
  const fresh = rest.filter(n => n.fresh), old = rest.filter(n => !n.fresh)
  return <div className="notelist">
    {here || me.look ? null : <Link className="noteask" href="/settings#notifications" prefetch={false}><Icon name="phone" size={22} /><span><b>{t('Turn on notifications')}</b><small>{t('Hear about it on your phone too.')}</small></span><Icon name="next" size={20} /></Link>}
    {waiting.length ? <section><h2>{t('Waiting for your answer')}</h2><ul>{waiting.map(row)}</ul></section> : null}
    {fresh.length ? <section><h2>{t('New')}</h2><ul>{fresh.map(row)}</ul></section> : null}
    {old.length ? <section><h2>{t('Earlier')}</h2><ul>{old.map(row)}</ul></section> : null}
    {waiting.length || rest.length ? null : <p className="hint">{t('Nothing yet. Approvals, new followers and news of farms you follow will show here.')}</p>}</div>
}
