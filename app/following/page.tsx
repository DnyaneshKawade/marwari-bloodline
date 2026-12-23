import type { Metadata } from 'next'
import Link from 'next/link'
import { FollowButton, FollowProblem, FollowState } from '@/components/Follow'
import { Portrait } from '@/components/Portrait'
import { Face, FarmTick, showDate } from '@/components/ui'
import { called } from '@/domain/breeding'
import { NEWS_SAYS } from '@/domain/news'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'
import { farmsToFollow, followedBy, newsFor } from '@/server/queries/news'

export const metadata: Metadata = { title: 'New at the farms you follow' }

/** What happened at the farms this member follows. Those who follow few are shown farms to begin with. */
export default async function Following() {
  const me = await needMember(), [t, farms, news] = await Promise.all([getT(), followedBy(me.id), newsFor(me.id)]), more = me.status === 'active' && farms.length < 5 ? await farmsToFollow(me.id) : []
  return <div className="w page"><h1>{t('New at the farms you follow')}</h1>
    {farms.length ? <ul className="followed">{farms.map(f => <li key={f.id}><Link href={`/farm/${f.id}`} prefetch={false}><Face p={f} /><span>{f.name}</span></Link></li>)}</ul> : null}
    {news.length ? <ul className="news">{news.map((n, i) => <li key={i}><Link className="newsfarm" href={`/farm/${n.farm_id}`} prefetch={false}><Face p={{ photo: n.farm_photo }} /><span><b>{n.farm}{n.farm_checked ? <FarmTick /> : null}</b><small>{showDate(n.on)}</small></span></Link>
      <Link className="newshorse" href={`/horse/${n.id}`} prefetch={false}><span className="newspic"><Portrait h={n} eager={i < 2} /></span><span><b>{t(NEWS_SAYS[n.kind], { name: called(n, t), parent: n.parent ?? '', show: n.show ?? '' })}</b>{n.result ? <small>{t(n.result)}, {t(n.class!)}</small> : null}</span></Link></li>)}</ul>
      : <p>{t(farms.length ? 'Nothing new in the last six months. New horses, foals, photos and show wins will show here.' : 'Follow stud farms to see their new horses, foals, photos and show wins here.')}</p>}
    {more.length ? <section><h2>{t('Stud farms you could follow')}</h2><ul className="tofollow">{more.map(f => <li key={f.id}><FollowState farm={f.id} on={false} count={0}><Link className="newsfarm" href={`/farm/${f.id}`} prefetch={false}><Face p={f} /><span><b>{f.name}{f.checked ? <FarmTick /> : null}</b><small>{t(f.n === 1 ? '{n} horse' : '{n} horses', { n: f.n })}</small></span></Link><FollowButton member /><FollowProblem /></FollowState></li>)}</ul></section> : null}
    <p><Link className="ghost" href="/farms">{t('See all stud farms')}</Link></p></div>
}
