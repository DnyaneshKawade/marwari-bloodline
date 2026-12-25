import { Videos } from '@/components/Videos'
import { videosOf } from '@/server/queries/videos'
import { mayOpen } from '@/server/limits'
import { getT } from '@/server/language'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { FollowButton, FollowerCount, FollowProblem, FollowState } from '@/components/Follow'
import { Form } from '@/components/Form'
import { Enough } from '@/components/Enough'
import { Icon } from '@/components/Icon'
import { LevelBar, LevelChip } from '@/components/Level'
import { Locked } from '@/components/Locked'
import { Reach } from '@/components/Reach'
import { Back } from '@/components/Back'
import { ground } from '@/components/Pic'
import { ProfileTop } from '@/components/Profile'
import { Share } from '@/components/Share'
import { Shelves } from '@/components/Shelves'
import { Story } from '@/components/Story'
import { Blurred, Teaser } from '@/components/Teaser'
import { Face, Mark, Tiles, showDate } from '@/components/ui'
import { seesAll, withoutNumbers } from '@/domain/access'
import { farmSteps } from '@/domain/farm'
import { KINDS, type Kind } from '@/domain/search'
import { MEMBER_REASONS } from '@/domain/reports'
import { reportMember, setBlock } from '@/server/actions/blocks'
import { getMe } from '@/server/auth'
import { between } from '@/server/queries/blocks'
import { farmCounts, farmHorses, isShelf, type Shelf } from '@/server/queries/farm'
import { workOf } from '@/server/queries/levels'
import { getPerson } from '@/server/queries/people'
import { farmGlances } from '@/server/queries/search'
import type { Person } from '@/domain/types'
import { siteUrl } from '@/server/site'

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ all?: string | string[]; show?: string | string[] }> }
/** A farm can own hundreds of horses. The first ones come at once, the rest when asked. */
const FIRST = 24, MOST = 500
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getPerson(+(await params).id)
  if (!p) return { title: 'Not found' }
  const title = p.farm || p.name, description = withoutNumbers(p.about.split('\n')[0]) || `Marwari horses of ${title}${p.district ? ', ' + p.district : ''}`
  return { title, description, openGraph: { title, description, ...(p.photo ? { images: [`/file/${p.photo}?small`] } : {}) } }
}
/** What a visitor sees of a farm. The rest is not sent at all. */
async function ShortFarm({ p }: { p: Person }) {
  const [t, n, rows] = await Promise.all([getT(), farmCounts(p.id, 0), farmGlances(p.id, 6)]), where = [p.district, p.state].filter(Boolean).join(', ')
  return <div className="w page farmpage short"><ProfileTop picture={<Face p={p} />} counts={[{ n: n.all.toLocaleString('en-IN'), name: t('Horses') }]} />
    <div className="proname"><div><h1>{p.farm || p.name}</h1></div></div>
    {where ? <p className="place"><Icon name="pin" size={20} /><span>{where}</span></p> : null}
    {p.about ? <Story text={withoutNumbers(p.about)} /> : null}
    {rows.length ? <><Teaser rows={rows} /><Blurred n={2} /></> : null}
    <Locked next={`/farm/${p.id}`} sheet>{t('Log in to see everything about this farm and to contact it.')}</Locked></div>
}
export default async function Farm({ params, searchParams }: P) {
  const s = await searchParams, asked: Shelf = isShelf(s.show) ? s.show : 'all'
  const [p, me, t] = await Promise.all([getPerson(+(await params).id), getMe(), getT()])
  if (!p) notFound()
  if (me?.id !== p.id && !await mayOpen('list', `/farm/${p.id}`)) return <Enough next={`/farm/${p.id}`} />
  if (!me || !seesAll(me) && me.id !== p.id) return <ShortFarm p={p} />
  const [n, { blocked, can }] = await Promise.all([farmCounts(p.id, me.id), between(me.id, p.id)]), who = <input type="hidden" name="member" value={p.id} />, path = `/farm/${p.id}`, name = p.farm || p.name, mine = me.id === p.id, left = farmSteps(p).filter(x => !x.done)
  // An empty tab is not shown. "All" stays, so that a farm without horses says so.
  const tabs = (['all', ...Object.keys(KINDS) as Kind[], 'bred', 'earlier'] as Shelf[]).filter(x => x === 'all' || n[x]).map(x => ({ id: x, n: n[x], name: t(x === 'all' ? 'All' : x === 'bred' ? 'Bred here' : x === 'earlier' ? 'Owned earlier' : KINDS[x]), to: x === 'all' ? path : `${path}?show=${x}` }))
  const now = n[asked] ? asked : 'all', [rows, videos, work] = await Promise.all([farmHorses(p.id, now, s.all ? MOST : FIRST), videosOf({ farm: p.id }), p.member && !p.admin ? workOf(p.id) : null])
  const where = p.state && p.address ? `${p.address}, ${p.place}` : p.place, hello = `${t('Hello, I saw {name} on Marwari Studbook.', { name })} ${siteUrl}${path}`
  const share = { title: name, text: `${name} on Marwari Studbook`, url: siteUrl + path }
  const coat = rows[0]?.colour
  return <div className="w page profile farmpage"><i className="wash" style={ground(coat ?? 'other')} /><header className="phead"><Back /><p className="pname">{name}</p>{mine || !p.member ? <span className="headbtn" /> : <Share {...share} round />}</header><FollowState farm={p.id} on={n.followed} count={n.followers}>
    <ProfileTop picture={<Face p={{ ...p, coat }} />} counts={[{ n: n.all.toLocaleString('en-IN'), name: t('Horses') }, { n: <FollowerCount />, name: t('Followers') }, ...!mine ? [] : [{ n: n.following.toLocaleString('en-IN'), name: t('Following'), to: '/following' }]]} />
    <div className="bio"><h1>{name}</h1>{where ? <p className="place">{where}</p> : null}{work ? <LevelChip work={work} mine={mine} /> : null}</div>
    <div className="proacts">{mine ? <><Link className="btn" href="/profile">{t('Edit profile')}</Link><Share {...share} label={t('Share profile')} /></>
      : blocked ? <Form action={setBlock}>{who}<p className="note">{t('You blocked this member.')}</p><button className="quiet">{t('Unblock')}</button></Form> : <><FollowButton />{p.contact ? <Reach farm={p.id} text={hello} first={false} only="wide" /> : null}</>}</div>
    <FollowProblem /></FollowState>
    {mine && left.length ? <p className="hint">{t('Still to add: {list}', { list: left.map(x => t(x.name)).join(', ') })}</p> : null}
    {mine && work ? <LevelBar work={work} /> : null}
    {n.all > 9 || now !== 'all' ? <Shelves now={now} tabs={tabs} label={t('Horses')} grid="horses" /> : null}
    <section id="horses" className="three">{rows.length ? <Tiles rows={rows} /> : <p>{t('None yet.')}</p>}
      {n[now] > rows.length && !s.all ? <p><Link className="btn quiet" href={`${path}?${new URLSearchParams({ ...(now !== 'all' && { show: now }), all: '1' })}`} scroll={false} replace>{t('See all {n}', { n: n[now] })}</Link></p> : null}</section><Videos urls={videos.map(v => v.url)} />
    <section className="farminfo">
    {p.farm_check ? <details className="checked"><summary><Mark look="yes">{t('Verified stud farm')}</Mark><span className="link">{t('What was checked?')}</span></summary><p>{t(p.farm_check === 'visit' ? 'Admin visited this farm on {date}.' : 'Admin spoke to this farm by phone on {date}.', { date: showDate(p.farm_checked_on) })} {t('The farm name, the place and the mobile number were checked. The horses have their own marks. This mark cannot be bought.')}</p></details> : null}
    {n.shows ? <p className="place"><Icon name="award" size={20} /><span>{t('Verified show results')}: {n.shows}</span></p> : null}
    {p.about ? <Story text={p.about} /> : null}
    {p.farm || p.founded ? <p className="hint">{[p.farm && p.name, p.founded && t('since {year}', { year: p.founded })].filter(Boolean).join(', ')}</p> : null}
    <p className="hint">{p.member ? t('On Marwari Studbook since {date}', { date: p.joined }) : t('Not registered. Details were added by other members.')}</p>
    {p.map_url ? <p><a className="link" href={p.map_url} target="_blank" rel="noopener noreferrer nofollow">{t('Way to the farm on Google Maps')}</a></p>
      : p.lat !== null ? <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.lat},${p.lng}`)}`} target="_blank" rel="noopener noreferrer">{t('See {place} on Google Maps', { place: p.taluka || p.district })}</a> <span className="hint">{t('Shows the town, not the farm.')}</span></p> : null}
    </section>
    {can && seesAll(me) ? <div className="row report"><details><summary className="btn quiet"><Icon name="flag" />{t('Report this member')}</summary><Form action={reportMember} className="fields panel">{who}<label>{t('What is wrong?')}<select name="reason" required defaultValue=""><option value="" disabled>{t('Choose')}</option>{MEMBER_REASONS.map(r => <option key={r} value={r}>{t(r)}</option>)}</select></label><label>{t('Details')}<textarea name="note" rows={3} maxLength={600} /></label><p className="hint">{t('Only admin sees this.')}</p><div><button>{t('Send to admin')}</button></div></Form></details>
      {blocked ? null : <details><summary className="btn quiet"><Icon name="lock" />{t('Block this member')}</summary><Form action={setBlock} className="fields panel">{who}<input type="hidden" name="block" value="yes" /><p>{t('You will not see the updates of each other, and neither can follow the other, open the number or ask for a covering. The horses stay in the studbook for both. They are not told.')}</p><div><button>{t('Block {name}', { name })}</button></div></Form></details>}</div> : null}</div>
}
