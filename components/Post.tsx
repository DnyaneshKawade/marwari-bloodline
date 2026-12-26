import Link from 'next/link'
import { CardLink } from './CardLink'
import { FollowHere } from './Follow'
import { Form } from './Form'
import { Icon } from './Icon'
import { PostWithMenu } from './Less'
import { ground, Pic } from './Pic'
import { Portrait } from './Portrait'
import { Reach } from './Reach'
import { SaveButton } from './Save'
import { ShareHorse } from './ShareHorse'
import { Face, FarmTick, showDate, topOf } from './ui'
import { publicId } from '@/domain/access'
import { called, days, kind, today } from '@/domain/breeding'
import { coatIn, type T } from '@/domain/language'
import { NEWS_IS, NEWS_SAYS } from '@/domain/news'
import { decide } from '@/server/actions/approvals'
import { cardUrl } from '@/server/card'
import { getT, getWords } from '@/server/language'
import { feedDetails, type Asked } from '@/server/queries/feed'
import type { News } from '@/server/queries/news'
import { horsePath, shareCode } from '@/server/share'
import { siteUrl } from '@/server/site'

const when = (on: string, t: T) => { const ago = days(on, today()); return ago === 0 ? t('Today').toLowerCase() : ago === 1 ? t('Yesterday').toLowerCase() : showDate(on) }

/** News as posts: the horse fills the picture, and all about it floats on glass. at: whose news it is, for "Message". */
export async function Posts({ news, me, first, headed }: { news: (News & { /** Of a farm this member does not follow: it says so and has a button to follow. */ suggested?: boolean })[]; me: number; /** These are in sight at once. */ first?: boolean; /** The heading above says already that they are suggested. */ headed?: boolean }) {
  const [t, { language }, d] = await Promise.all([getT(), getWords(), feedDetails([...new Set(news.map(n => n.id))], [...new Set(news.map(n => n.farm_id))])])
  return <>{await Promise.all(news.map(async (n, i) => {
    const h = d.horses.get(n.id), farm = d.farms.get(n.farm_id), kin = d.kin.get(n.id) ?? [], name = called(n, t)
    if (!h) return null
    const code = await shareCode(h.id), what = [t(kind(h)), coatIn(t, h)].filter(Boolean).join(' · ')
    const by = <Link className="postby" href={`/farm/${n.farm_id}`} prefetch={false}><Face p={{ photo: n.farm_photo, name: n.farm, coat: n.farm_coat }} /><span><b>{n.farm}{n.farm_checked ? <FarmTick /> : null}</b><small>{[n.suggested && !headed && t('Suggested for you'), farm?.district, `${t(NEWS_IS[n.kind])}, ${when(n.on, t)}`].filter(Boolean).join('. ')}</small></span></Link>
    return <article className="post" key={`${n.kind} ${n.id} ${n.on} ${n.show ?? ''} ${n.post_id ?? ''}`}>
      <PostWithMenu horse={n.id} kind={n.kind} name={name} head={<>{by}{n.suggested ? <FollowHere farm={n.farm_id} name={n.farm} /> : null}</>}>
      <div className="stage"><CardLink href={`/horse/${n.id}`} className="ph" top={await topOf(h)} ground={ground(n.colour)}><Portrait h={{ ...n, name }} big eager={first && !i} /></CardLink>
        <div className="glass postacts"><SaveButton id={h.id} name={h.name} look="post" /><ShareHorse look="post" card={cardUrl(h, 'story', language, code)} file={`marwari-studbook-${h.id}.jpg`} title={name} text={`${name}, ${publicId(h.id)}`} url={siteUrl + horsePath(h.id, code)} />
          {farm?.reach && n.farm_id !== me ? <Reach farm={n.farm_id} only="sign" text={`${t('Hello, I saw {name} on Marwari Studbook.', { name })} ${siteUrl}/horse/${h.id}`} /> : null}</div>
        <div className="glass posttext"><h2>{t(NEWS_SAYS[n.kind], { name, parent: n.parent ?? '', show: n.show ?? '' })}</h2><p>{n.said ?? (n.result ? `${t(n.result)}, ${t(n.class!)}` : what)}</p>
          <div className="postkin">{kin.map(k => <Link key={k.role} href={`/horse/${k.id}`} prefetch={false}><Pic h={{ ...k, name: '' }} head /><span><small>{t(k.role === 'sire' ? 'Sire' : 'Dam')}</small><b>{called(k, t)}</b></span></Link>)}
            <Link className="tobloodline" href={`/horse/${h.id}#bloodline`} prefetch={false} aria-label={t('Bloodline of {name}', { name })}><Icon name="tree" size={24} /></Link></div></div></div></PostWithMenu></article>
  }))}</>
}

/** A question about a parent, answered where the member is reading. */
export async function AskCard({ a }: { a: Asked }) {
  const t = await getT(), he = a.role === 'sire'
  return <section className="askcard"><div className="duo"><Pic h={{ name: a.foal, photo: a.foal_photo, colour: a.foal_colour }} /><Pic h={{ name: a.parent, photo: a.parent_photo, colour: a.parent_colour }} /></div>
    <h2>{t(he ? 'Is {parent} the sire of {foal}?' : 'Is {parent} the dam of {foal}?', { parent: a.parent, foal: a.foal })}</h2><p>{t('{name} says so. Only you can confirm it.', { name: a.lister })}</p>
    <Form action={decide}><input type="hidden" name="what" value={a.role} /><input type="hidden" name="id" value={a.foal_id} /><input type="hidden" name="parent" value={a.parent_id} />
      <div className="duobtn"><button name="answer" value="yes">{t(he ? 'Yes, he is' : 'Yes, she is')}</button><button className="soft" name="answer" value="no">{t('No')}</button></div></Form></section>
}
/** The end is said, so that nobody scrolls on for nothing. */
export async function FeedEnd() { const t = await getT(); return <div className="feedend"><Icon name="check" size={34} /><b>{t('You have seen everything new')}</b><p>{t('New posts from your farms will show here.')}</p></div> }
