import type { Metadata } from 'next'
import Link from 'next/link'
import { FeedEnd, Posts } from '@/components/Post'
import { ToFollow } from '@/components/News'
import { Face } from '@/components/ui'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'
import { farmsToFollow, followedBy, newsFor } from '@/server/queries/news'

export const metadata: Metadata = { title: 'New at the farms you follow' }

/** What happened at the farms this member follows. Those who follow few are shown farms to begin with. */
export default async function Following() {
  const me = await needMember(), [t, farms, news] = await Promise.all([getT(), followedBy(me.id), newsFor(me.id)]), more = me.status === 'active' && farms.length < 5 ? await farmsToFollow(me.id) : []
  return <div className="w page"><h1>{t('New at the farms you follow')}</h1>
    {farms.length ? <ul className="followed">{farms.map(f => <li key={f.id}><Link href={`/farm/${f.id}`} prefetch={false}><Face p={f} /><span>{f.name}</span></Link></li>)}</ul> : null}
    {news.length ? <div className="feed"><Posts news={news} me={me.id} first /><FeedEnd /></div>
      : <p>{t(farms.length ? 'Nothing new in the last six months. New horses, foals, photos and show wins will show here.' : 'Follow stud farms to see their new horses, foals, photos and show wins here.')}</p>}
    {more.length ? <section><h2>{t('Stud farms you could follow')}</h2><ToFollow farms={more} /></section> : null}
    <p><Link className="ghost" href="/farms">{t('See all stud farms')}</Link></p></div>
}
