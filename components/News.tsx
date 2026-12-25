import Link from 'next/link'
import { FollowButton, FollowProblem, FollowState } from './Follow'
import { Portrait } from './Portrait'
import { Face, FarmTick, showDate } from './ui'
import { called, days, today } from '@/domain/breeding'
import type { T } from '@/domain/language'
import { NEWS_SAYS } from '@/domain/news'
import { getT } from '@/server/language'
import type { FarmToFollow, News } from '@/server/queries/news'

const NEW = ['horse', 'foal', 'sired']
const when = (on: string, t: T) => { const ago = days(on, today()); return ago === 0 ? t('Today') : ago === 1 ? t('Yesterday') : showDate(on) }
const parents = (n: News, t: T) => (['sire', 'dam'] as const).flatMap(r => n[`${r}_name`] ? [`${t(r === 'sire' ? 'Sire' : 'Dam')} ${called({ name: n[`${r}_name`]!, late: n[`${r}_late`] }, t)}`] : []).join(', ')

/** What happened at farms, one post for each piece of news. */
export async function NewsList({ news }: { news: News[] }) {
  const t = await getT()
  return <ul className="news">{news.map((n, i) => { const line = n.said ?? (n.result ? `${t(n.result)}, ${t(n.class!)}` : NEW.includes(n.kind) ? parents(n, t) : ''); return <li key={`${n.kind} ${n.id} ${n.on} ${n.show ?? ''} ${n.post_id ?? ''}`}>
    <Link className="newsfarm" href={`/farm/${n.farm_id}`} prefetch={false}><Face p={{ photo: n.farm_photo, name: n.farm }} /><span><b>{n.farm}{n.farm_checked ? <FarmTick /> : null}</b><small>{when(n.on, t)}</small></span></Link>
    <Link className="newshorse" href={`/horse/${n.id}`} prefetch={false}><span className="newspic"><Portrait h={n} eager={i < 2} /></span><span><b>{t(NEWS_SAYS[n.kind], { name: called(n, t), parent: n.parent ?? '', show: n.show ?? '' })}</b>{line ? <small>{line}</small> : null}</span></Link></li> })}</ul>
}

/** Farms with a button to follow each. */
export async function ToFollow({ farms }: { farms: FarmToFollow[] }) {
  const t = await getT()
  return <ul className="tofollow">{farms.map(f => <li key={f.id}><FollowState farm={f.id} on={false} count={0}><Link className="newsfarm" href={`/farm/${f.id}`} prefetch={false}><Face p={f} /><span><b>{f.name}{f.checked ? <FarmTick /> : null}</b><small>{t(f.n === 1 ? '{n} horse' : '{n} horses', { n: f.n })}</small></span></Link><FollowButton /><FollowProblem /></FollowState></li>)}</ul>
}
