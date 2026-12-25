import Link from 'next/link'
import { redirect } from 'next/navigation'
import { FirstSteps } from '@/components/FirstSteps'
import { Icon } from '@/components/Icon'
import { MoreNews } from '@/components/MoreNews'
import { ToFollow } from '@/components/News'
import { AskCard, FeedEnd, Posts } from '@/components/Post'
import { DiscoverDoor, FarmRow, PickShelf, Shelf } from '@/components/Picks'
import { Cards, showDate } from '@/components/ui'
import { Welcome } from '@/components/Welcome'
import { called } from '@/domain/breeding'
import { letters } from '@/domain/discover'
import { seesAll } from '@/domain/access'
import { NO_FILTERS, filterUrl, readFilters } from '@/domain/search'
import { getMe } from '@/server/auth'
import { getT } from '@/server/language'
import { mailReady } from '@/server/mail'
import { onlyPasswords } from '@/server/ways'
import { waitingCount } from '@/server/queries/approvals'
import { beginningOf, goodNews } from '@/server/queries/beginning'
import { attention } from '@/server/queries/attention'
import { levelOf, pointsOf } from '@/domain/levels'
import { levelSeen, workOf } from '@/server/queries/levels'
import { farmsToFollow, followedBy, maresDue, newestHorses, newsFor } from '@/server/queries/news'
import { openedLately, picksFor } from '@/server/queries/picks'
import { firstAsk, ownNames } from '@/server/queries/feed'
import { askedOf } from '@/server/queries/requests'

/** So much news comes at once and with every step, up to the most. */
const STEP = 10, MOST = 100, FEW_FARMS = 3, PICKS = 10, LATELY = 10
type V = string | string[] | undefined
const many = (v: V) => v === undefined ? [] : [v].flat()

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, V>> }) {
  const s = await searchParams, page = Math.trunc(+(many(s.page)[0] ?? 1)) || 1, list = filterUrl(readFilters(k => many(s[k])), page)
  // The list stood here until it got its own address. Links to it that people kept or sent still open it.
  if (list !== filterUrl(NO_FILTERS)) redirect(list)
  const me = await getMe()
  if (!me || !seesAll(me)) return <Welcome q="" to={null} />
  const shown = Math.min(MOST, Math.max(STEP, Math.trunc(+(many(s.news)[0] ?? 0)) || 0))
  const [t, waiting, asked, due, farms, found, begun, good, seen, picks, lately, [first], ask, mine, work, told] = await Promise.all([getT(), waitingCount(me), askedOf(me.id, 'pending'), maresDue(me.id), followedBy(me.id), newsFor(me.id, shown + 1), me.role === 'admin' ? null : beginningOf(me.id), goodNews(me.id), attention(me.id), picksFor(me.id, PICKS, 'new relatives', !!me.look), me.look ? [] : openedLately(me.id, LATELY), picksFor(me.id, 1, 'all', !!me.look), me.look ? undefined : firstAsk(me), ownNames(me.id), me.role === 'admin' ? null : workOf(me.id), levelSeen(me.id)])
  const news = found.slice(0, shown), others = news.length ? [] : await farmsToFollow(me.id), newest = !news.length && others.length < FEW_FARMS ? await newestHorses(8) : [], approvals = waiting - asked.length - (ask ? 1 : 0), level = work && levelOf(pointsOf(work))
  const todo = (to: string, icon: 'award' | 'bell' | 'calendar' | 'chat' | 'lock' | 'user', name: string, note?: string) => <li key={to + name}><Link href={to} prefetch={false}><Icon name={icon} /><span><b>{name}</b>{note ? <small>{note}</small> : null}</span><Icon name="next" size={20} /></Link></li>
  const todos = [!onlyPasswords && !me.sure && !me.look && todo('/settings#login', 'lock', t(mailReady ? 'Add your email to log in with' : 'Connect Google'), t('Then you need no password.')),
    approvals > 0 && todo('/approvals', 'bell', approvals === 1 ? t('An approval is waiting for you') : t('{n} approvals are waiting for you', { n: approvals })),
    asked.length > 0 && todo('/approvals', 'chat', `${t('Covering requests')}: ${asked.length}`, asked.slice(0, 3).map(a => `${a.mare}, ${a.stallion}`).join('; ')),
    level && level.at > told && todo('/level', 'award', t('You reached a new level: {level}', { level: t(level.name) }), t('See your badges and the next level.')),
    ...good.map(g => todo(`/horse/${g.id}#share`, 'award', t('Good news about {name}', { name: called(g, t) }), t('Share it with a picture.'))),
    seen && todo(`/horse/${seen.id}`, 'user', seen.n === 1 ? t('One member looked at your horses in 7 days') : t('{n} members looked at your horses in 7 days', { n: seen.n }), t('Most looked at: {name}', { name: called(seen, t) })),
    ...due.map(m => todo(`/horse/${m.id}`, 'calendar', t('Foal expected soon: {mare}', { mare: m.name }), t('Expected date: {date}', { date: showDate(m.due) })))].filter(Boolean)
  const kinOf = picks.find(p => p.by && mine.has(p.by))?.by, family = kinOf ? picks.filter(p => p.by === kinOf) : [], shelf = family.length > 1 ? family : picks
  return <div className="w page home"><header className="homehead"><h1 className="logo">Marwari Studbook</h1><Link className="askpill" href="/ask" prefetch={false}><Icon name="spark" size={24} />{t('Ask')}</Link><Link className="initial" href={`/farm/${me.id}`} prefetch={false} aria-label={t('My page')}>{letters(me.name).slice(0, 1)}</Link></header>
    {farms.length ? <FarmRow farms={farms} news={news} /> : null}
    <div className="feed"><Posts news={news.slice(0, 1)} me={me.id} first />
      {ask ? <AskCard a={ask} /> : null}{begun ? <FirstSteps at={begun} /> : null}
      <Posts news={news.slice(1, 2)} me={me.id} />
      {shelf.length ? <section className="family"><h2>{family.length > 1 ? t('Family of your {name}', { name: kinOf! }) : t('Picked for you')}</h2><PickShelf rows={shelf} /></section> : null}
      <Posts news={news.slice(2)} me={me.id} />
      {found.length > shown && shown < MOST ? <MoreNews to={`/?news=${shown + STEP}`}>{t('More news')}</MoreNews> : news.length ? <FeedEnd /> : farms.length ? <p className="hint">{t('Nothing new in the last six months. New horses, foals, photos and show wins will show here.')}</p> : null}</div>
    {others.length ? <section><h2>{t('Stud farms you could follow')}</h2>{farms.length ? null : <p>{t('Follow stud farms to see their new horses, foals, photos and show wins here.')}</p>}<ToFollow farms={others} /></section> : null}
    {todos.length ? <section><h2>{t('For you')}</h2><ul className="todos">{todos}</ul></section> : null}
    {lately.length ? <section><h2>{t('Opened lately')}</h2><Shelf rows={lately} /></section> : null}
    {first ? <DiscoverDoor h={first} /> : null}
    {newest.length ? <section><h2>{t('Newest horses')}</h2><Cards rows={newest} /></section> : null}</div>
}
