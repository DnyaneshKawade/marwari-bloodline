import Link from 'next/link'
import { CardLink } from './CardLink'
import { Icon } from './Icon'
import { MoreNews } from './MoreNews'
import { Pic } from './Pic'
import { Portrait } from './Portrait'
import { SaveButton } from './Save'
import { DnaMark, Face, topOf } from './ui'
import { called, days, kind, parentsLine, today } from '@/domain/breeding'
import { coatIn, type T } from '@/domain/language'
import { STEP, WHY } from '@/domain/discover'
import type { Horse } from '@/domain/types'
import { getT } from '@/server/language'
import type { News } from '@/server/queries/news'
import type { Pick } from '@/server/queries/picks'

/** Why this horse is shown, in words. */
const reason = (h: Pick, t: T) => h.why && h.by ? t(WHY[h.why], { name: called({ name: h.by, late: h.by_late }, t) }) : ''

/** Horses side by side in one line that moves sideways. */
export async function Shelf<H extends Horse>({ rows, note }: { rows: H[]; note?: (h: H, t: T) => string }) {
  const [t, tops] = await Promise.all([getT(), Promise.all(rows.map(topOf))])
  return <ul className="shelf">{rows.map((h, i) => <li key={h.id} className="savable"><CardLink href={`/horse/${h.id}`} top={tops[i]}><Pic h={h} className="pic" /><span className="cardtext"><b>{called(h, t)}</b><span>{note?.(h, t) || t(kind(h))}</span></span></CardLink><SaveButton id={h.id} name={h.name} /></li>)}</ul>
}
export const PickShelf = ({ rows }: { rows: Pick[] }) => <Shelf rows={rows} note={reason} />

/** A farm has a ring while its last news is not older than this. */
const FRESH = 7
/** The followed farms in one line, those with fresh news first. */
export async function FarmRow({ me, farms, news }: { /** The member's own page stands first. */ me: { id: number; name: string; photo: string | null; coat: string | null }; farms: { id: number; name: string; photo: string | null }[]; news: News[] }) {
  const t = await getT(), now = today(), fresh = new Set(news.filter(n => days(n.on, now) < FRESH).map(n => n.farm_id)), rows = [...farms].sort((a, b) => +fresh.has(b.id) - +fresh.has(a.id))
  return <nav aria-label={t('Stud farms')}><ul className="farmrow"><li><Link href={`/farm/${me.id}`} prefetch={false}><Face p={me} /><span>{t('My page')}</span></Link></li>{rows.slice(0, 20).map(f => <li key={f.id}><Link href={`/farm/${f.id}`} prefetch={false} className={fresh.has(f.id) ? 'fresh' : undefined}><Face p={f} /><span>{f.name}</span>{fresh.has(f.id) ? <span className="sr"> {t('New')}</span> : null}</Link></li>)}
    <li><Link href="/farms" prefetch={false}><span className="face plus"><Icon name="plus" size={26} /></span><span>{t('Find farms')}</span></Link></li></ul></nav>
}

/** The way into Discover, with the horse that stands first there. */
export async function DiscoverDoor({ h }: { h: Pick }) {
  const t = await getT()
  return <Link className="door" href="/discover" prefetch={false}><span className="doorpic"><Portrait h={h} eager /></span><span className="doortext"><b>{t('Discover horses')}</b><span>{t('One horse at a time, on the full screen.')}</span></span><span className="go"><Icon name="next" size={24} /></span></Link>
}

/** One horse on each screen. The page itself moves, so the finger, the wheel and the keys all work as usual. */
export async function Reels({ rows, more }: { rows: Pick[]; more: boolean }) {
  const [t, tops] = await Promise.all([getT(), Promise.all(rows.map(topOf))])
  return <><ol className="reels">{rows.map((h, i) => { const parents = parentsLine(h, t), why = reason(h, t); return <li key={h.id} className={h.photo ? 'photo' : 'painted'}>
    {h.photo ? <span className="haze" aria-hidden="true"><Portrait h={{ ...h, name: '' }} eager={i < 2} /></span> : null}
    <CardLink className="reel" href={`/horse/${h.id}`} top={tops[i]}><span className="reelpic"><Portrait h={h} big eager={i < 2} /></span>
      <span className="reeltext">{why ? <span className="why">{why}</span> : null}<b>{called(h, t)}</b><span>{[t(kind(h)), coatIn(t, h)].filter(Boolean).join(' · ')}</span>{parents ? <span>{parents}</span> : null}
        <span className="marks"><DnaMark h={h} />{h.for_sale ? <span className="mark yes">{t('For sale')}</span> : null}{h.at_stud ? <span className="mark yes">{t('For stud service')}</span> : null}</span></span></CardLink>
    <div className="rail"><SaveButton id={h.id} name={h.name} /><Link href={`/horse/${h.id}#bloodline`} prefetch={false}><Icon name="pair" /><span>{t('Bloodline')}</span></Link></div></li> })}
    {more ? null : <li className="reelend"><Icon name="check" size={44} /><h2>{t('You have seen them all')}</h2><p>{t('New horses come here as members add them.')}</p><div className="row"><Link className="btn" href="/">{t('Home')}</Link><Link className="ghost" href="/add">{t('Add horse')}</Link></div></li>}</ol>
    {more ? <MoreNews to={`/discover?n=${rows.length + STEP}`}>{t('More horses')}</MoreNews> : null}</>
}
