import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'
import { CardLink, type Top } from './CardLink'
import { Icon } from './Icon'
import { getMe } from '@/server/auth'
import { getT } from '@/server/language'
import { isAdminId } from '@/server/queries/people'
import { Pic } from './Pic'
import { Portrait } from './Portrait'
import { SaveButton } from './Save'
import { publicId, seesHorse } from '@/domain/access'
import { called, kind, parentsLine } from '@/domain/breeding'
import { colourIn, type T } from '@/domain/language'
import { letters, shade } from '@/domain/discover'
import type { Horse, Status } from '@/domain/types'

export const showDate = (d: string | null, t: T = s => s) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : t('Not known')
export const showBorn = (h: { born: string | null; born_year_only: boolean }, t: T = s => s) => h.born && h.born_year_only ? `${h.born.slice(0, 4)} (${t('year only')})` : showDate(h.born, t)
export const yearOf = (h: { born: string | null }) => h.born?.slice(0, 4) ?? 'year not known'

/** A sentence with links in its blanks. */
export const fill = (s: string, parts: Record<string, ReactNode>) => s.split(/\{(\w+)\}/).map((x, i) => <Fragment key={i}>{i % 2 ? parts[x] : x}</Fragment>)

/** The days of a fair as one line. */
export const fairDays = (f: { from_day: string; to_day: string }) => f.from_day === f.to_day ? showDate(f.from_day) : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).formatRange(new Date(f.from_day), new Date(f.to_day))

type Look = 'yes' | 'wait' | 'no'
export const Mark = ({ look, children }: { look: Look; children: ReactNode }) => <span className={'mark ' + look}><Icon name={look === 'yes' ? 'check' : look === 'no' ? 'x' : 'dash'} size={14} />{children}</span>
export const DNA = { none: ['wait', 'DNA not verified'], sent: ['wait', 'DNA report sent, not checked yet'], verified: ['yes', 'DNA verified'], mismatch: ['no', 'DNA did not match'] } as const
export const DnaMark = async ({ h }: { h: Horse }) => <Mark look={DNA[h.dna][0]}>{(await getT())(DNA[h.dna][1])}</Mark>
/** Opens the DNA report itself. */
export async function ReportLink({ id }: { id: string | null }) {
  const t = await getT()
  return id ? <a className="mark openreport" href={`/file/${id}`} target="_blank" rel="noopener noreferrer">{t('Open report')}</a> : null
}
/** Who made the entry. It is no proof of anything, so it does not look like a verified mark. */
export async function AdminTag({ h }: { h: Horse }) {
  const [t, admin] = await Promise.all([getT(), isAdminId(h.listed_by)])
  return admin ? <span className="mark">{t('Uploaded by admin')}</span> : null
}
/** The whole sentence is one key, because each language puts these words in its own order. */
export const OWNER_SAYS = {
  sire: { verified: 'Stallion owner verified', rejected: 'Stallion owner rejected this', pending: 'Stallion owner not verified' },
  dam: { verified: 'Mare owner verified', rejected: 'Mare owner rejected this', pending: 'Mare owner not verified' },
} as const
export async function OwnerMark({ role, status }: { role: 'sire' | 'dam'; status: Status }) {
  const t = await getT()
  return <Mark look={status === 'verified' ? 'yes' : status === 'rejected' ? 'no' : 'wait'}>{t(OWNER_SAYS[role][status])}</Mark>
}
/** Only for who gets the full page: the short page of a visitor looks different. */
export async function topOf(h: Horse): Promise<Top | undefined> {
  const [t, me] = await Promise.all([getT(), getMe()])
  return h.hold || !seesHorse(me, h) ? undefined : { name: called(h, t), what: `${t(kind(h))} · ${colourIn(t, h.colour, h.colour_name)} · ${publicId(h.id)}`, pic: { name: '', photo: h.photo, colour: h.colour } }
}
export async function Card({ h, mark, eager }: { h: Horse; mark?: ReactNode; eager?: boolean }) {
  const t = await getT(), parents = parentsLine(h, t)
  return <div className="savable"><CardLink href={`/horse/${h.id}`} top={await topOf(h)}><span className="pic"><Portrait h={h} eager={eager} /></span>
    <span className="cardtext"><b>{called(h, t)}</b><span>{t(kind(h))}, {t(yearOf(h))}</span>{parents ? <span className="by">{parents}</span> : null}{mark ?? <DnaMark h={h} />}</span></CardLink><SaveButton id={h.id} name={h.name} /></div>
}
export const Cards = ({ rows, mark }: { rows: Horse[]; mark?: (h: Horse) => ReactNode }) => <div className="cards">{rows.map((h, i) => <Card key={h.id} h={h} mark={mark?.(h)} eager={i < 4} />)}</div>

/** One horse in each line, for what was looked for. mark: a price, where one was asked for. */
export async function Rows({ rows, mark }: { rows: Horse[]; mark?: (h: Horse) => ReactNode }) {
  const [t, tops] = await Promise.all([getT(), Promise.all(rows.map(topOf))])
  return <ul className="lines">{rows.map((h, i) => <li key={h.id}><CardLink className="card line" href={`/horse/${h.id}`} top={tops[i]}><Pic h={h} eager={i < 6} /><span><b>{called(h, t)}</b><small>{[`${t(kind(h))}, ${t(yearOf(h))}`, parentsLine(h, t) || h.at_district || h.owner_farm].filter(Boolean).join('. ')}</small>{mark?.(h)}</span></CardLink></li>)}</ul>
}
/** All horses as a wall of pictures. In every twelve, two are large. */
export async function Wall({ rows }: { rows: Horse[] }) {
  const [t, tops] = await Promise.all([getT(), Promise.all(rows.map(topOf))])
  return <ul className="wall">{rows.map((h, i) => { const k = i % 12, wide = k === 0 || k === 7; return <li key={h.id} className={wide ? 'wide' : undefined}><CardLink className="card" href={`/horse/${h.id}`} top={tops[i]}><Pic h={h} head={k % 3 === 1 && !wide && !h.photo} big={wide && !h.photo} eager={i < 6} /><span className="sr">{called(h, t)}, {t(kind(h))}</span></CardLink></li> })}</ul>
}

/** Photos side by side with the name on each. `note` is what stands under the name. Rows that are not in sight at first load their photos later. */
export async function Tiles<H extends Horse>({ rows, note, later }: { rows: H[]; note?: (h: H) => ReactNode; later?: boolean }) {
  const [t, tops] = await Promise.all([getT(), Promise.all(rows.map(topOf))])
  return <div className="tiles">{rows.map((h, i) => <div key={h.id} className="savable"><CardLink className="tile" href={`/horse/${h.id}`} top={tops[i]}><Pic h={h} eager={!later && i < 4} /><span><b>{called(h, t)}</b>{note ? note(h) : h.for_sale ? <small className="good">{t('For sale')}</small> : h.at_stud ? <small className="good">{t('For stud service')}</small> : null}</span></CardLink><SaveButton id={h.id} name={h.name} /></div>)}</div>
}

export async function Owner({ id, name, farm, member }: { id: number | null; name: string | null; farm: string | null; member: boolean | null }) {
  const t = await getT()
  if (!id) return <>{t('Not known')}</>
  return member ? <><Link href={`/farm/${id}`} prefetch={false}>{farm || name}</Link>{farm ? ` (${name})` : ''}</> : <><Link href={`/farm/${id}`} prefetch={false}>{name}</Link> ({t('not registered')})</>
}
/** Beside the name of a stud farm that admin has checked. */
export const FarmTick = async () => <span className="farmtick"><Icon name="check" size={13} /><span className="sr"> {(await getT())('Verified stud farm')}</span></span>
/** The first letters of a farm without a photo, in a colour of its own, so that farms can be told apart. */
export const Letters = ({ name }: { name: string }) => <span className={'letters l' + shade(name, 6)} aria-hidden="true">{letters(name)}</span>
/** The round picture of a member or farm: its photo, else the head of a horse there (coat), else its letters. */
export const Face = ({ p }: { p: { photo: string | null; name: string; farm?: string | null; coat?: string | null } }) => !p.photo && p.coat ? <span className="face"><Pic h={{ name: '', photo: null, colour: p.coat }} head /></span> : <span className="face">{p.photo ?
  // eslint-disable-next-line @next/next/no-img-element
  <img src={`/file/${p.photo}?small`} alt="" decoding="async" /> : <Letters name={p.farm || p.name} />}</span>
export { publicId }
