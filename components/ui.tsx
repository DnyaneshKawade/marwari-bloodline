import Link from 'next/link'
import { ViewTransition, type ReactNode } from 'react'
import { CardLink } from './CardLink'
import { Icon } from './Icon'
import { Portrait } from './Portrait'
import { publicId } from '@/domain/access'
import { kind } from '@/domain/breeding'
import type { Horse, Status } from '@/domain/types'

export const showDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Not known'
export const showBorn = (h: { born: string | null; born_year_only: boolean }) => h.born && h.born_year_only ? h.born.slice(0, 4) + ' (year only)' : showDate(h.born)
export const yearOf = (h: { born: string | null }) => h.born?.slice(0, 4) ?? 'year not known'

type Look = 'yes' | 'wait' | 'no'
export const Mark = ({ look, children }: { look: Look; children: ReactNode }) => <span className={'mark ' + look}><Icon name={look === 'yes' ? 'check' : look === 'no' ? 'x' : 'dash'} size={14} />{children}</span>
export const DNA = { none: ['wait', 'DNA not verified'], sent: ['wait', 'DNA report sent, not checked yet'], verified: ['yes', 'DNA verified'], mismatch: ['no', 'DNA did not match'] } as const
export const DnaMark = ({ h }: { h: Horse }) => <Mark look={DNA[h.dna][0]}>{DNA[h.dna][1]}</Mark>
export function OwnerMark({ role, status }: { role: 'sire' | 'dam'; status: Status }) {
  const who = role === 'sire' ? 'Stallion owner' : 'Mare owner'
  return <Mark look={status === 'verified' ? 'yes' : status === 'rejected' ? 'no' : 'wait'}>{who} {status === 'verified' ? 'verified' : status === 'rejected' ? 'rejected this' : 'not verified'}</Mark>
}
export function Card({ h, mark, eager }: { h: Horse; mark?: ReactNode; eager?: boolean }) {
  const parents = [h.sire_name, h.dam_name].filter(Boolean).join(' × ')
  return <CardLink href={`/horse/${h.id}`}><ViewTransition name={`horse-${h.id}`} share="morph" default="none"><span className="pic"><Portrait h={h} eager={eager} /></span></ViewTransition>
    <span className="cardtext"><b>{h.name}</b><span>{kind(h)}, {yearOf(h)}</span>{parents ? <span className="by">{parents}</span> : null}{mark ?? <DnaMark h={h} />}</span></CardLink>
}
export const Cards = ({ rows, mark }: { rows: Horse[]; mark?: (h: Horse) => ReactNode }) => <div className="cards">{rows.map((h, i) => <Card key={h.id} h={h} mark={mark?.(h)} eager={i < 4} />)}</div>

export function Owner({ id, name, farm, member }: { id: number | null; name: string | null; farm: string | null; member: boolean | null }) {
  if (!id) return <>Not known</>
  return member ? <><Link href={`/farm/${id}`} prefetch={false}>{farm || name}</Link>{farm ? ` (${name})` : ''}</> : <><Link href={`/farm/${id}`} prefetch={false}>{name}</Link> (not registered)</>
}
export { publicId }
