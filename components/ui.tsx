import Link from 'next/link'
import type { ReactNode } from 'react'
import { COLOURS } from '@/lib/colours'
import { publicId, type Horse, type Status } from '@/lib/data'
import { kind } from '@/lib/rules'

export const showDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'Not known'
export const showBorn = (h: { born: string | null; born_year_only: boolean }) => h.born && h.born_year_only ? h.born.slice(0, 4) + ' (year only)' : showDate(h.born)
export const yearOf = (h: { born: string | null }) => h.born?.slice(0, 4) ?? 'year not known'

export function Portrait({ h }: { h: Horse }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (h.photo) return <img src={`/file/${h.photo}`} alt={`Photo of ${h.name}`} loading="lazy" />
  const [a, b, m, g] = (COLOURS.find(c => c.id === h.colour) ?? COLOURS[0]).c
  return <svg viewBox="0 0 200 160" role="img" aria-label={`Drawing, no photo of ${h.name} yet`}><path fill={g} d="M0 0h200v160H0z"/><path fill={b} d="M133 40C150 34 155 16 137 7c4 11 0 21-9 30z"/><path fill={a} d="M200 160V78C184 52 162 38 138 35c-16-1-28 7-38 22-13 20-32 33-49 46-11 8-12 20-4 26 7 5 16 3 24-1 14-6 26-7 38-13 8 10 9 26 3 45z"/><path fill={b} d="M200 160v-46c-22 4-46-2-62-22 2 16-6 24-29 23 8 10 9 26 3 45z"/><path fill={a} d="M118 44C104 30 110 12 128 6c-3 11 3 20 6 32z"/><path fill={b} d="M121 38c-6-10-2-19 4-25-1 9 2 16 4 23z"/><path fill="#fff" d="M106 50c-10 21-30 38-50 52l5 4c22-13 41-31 50-51z"/><path fill={m} d="M134 34c24-3 50 14 66 38v44c-6-26-22-46-42-58 2 10 0 16-4 22-2-16-10-24-22-28-3 6-8 10-14 11 4-8 6-18 16-29z"/><ellipse cx="110" cy="72" rx="6" ry="5" fill="#150d0c"/><circle cx="108" cy="70" r="1.6" fill="#fff"/><path d="M52 113c4-4 8-3 9 1" stroke="#150d0c" strokeWidth="3.5" fill="none" strokeLinecap="round"/><path d="M48 126c8 0 15-2 22-7" stroke="#150d0c" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".6"/></svg>
}
const DNA = { none: ['DNA not verified', ''], sent: ['DNA report sent, not checked yet', ''], verified: ['DNA verified', 'v'], mismatch: ['DNA did not match', 'x'] } as const
export const DnaTag = ({ h }: { h: Horse }) => <span className={'tag ' + DNA[h.dna][1]}>{DNA[h.dna][0]}</span>
export function OwnerTag({ role, status }: { role: 'sire' | 'dam'; status: Status }) {
  const who = role === 'sire' ? 'Stallion owner' : 'Mare owner'
  return <span className={'tag ' + (status === 'verified' ? 'v' : status === 'rejected' ? 'x' : '')}>{who} {status === 'verified' ? 'verified' : status === 'rejected' ? 'rejected this' : 'not verified'}</span>
}
export const Card = ({ h, tag }: { h: Horse; tag?: ReactNode }) => <Link className="card" href={`/horse/${h.id}`} prefetch={false}><Portrait h={h} /><b>{h.name}</b><small>{kind(h)}, {yearOf(h)} · {publicId(h.id)}</small><br />{tag ?? <DnaTag h={h} />}</Link>

export function Owner({ id, name, farm, member }: { id: number | null; name: string | null; farm: string | null; member: boolean | null }) {
  if (!id) return <>Not known</>
  return member ? <><Link href={`/farm/${id}`}>{farm || name}</Link>{farm ? ` (${name})` : ''}</> : <><Link href={`/farm/${id}`}>{name}</Link> (not registered)</>
}
export const Colours = ({ value }: { value?: string }) => <select name="colour" defaultValue={value}>{COLOURS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
