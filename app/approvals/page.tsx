import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Form } from '@/components/Form'
import { showBorn, showDate } from '@/components/ui'
import { decide, setMember } from '@/lib/actions'
import { waitingFor } from '@/lib/data'
import { needMember } from '@/lib/page'

export const metadata: Metadata = { title: 'Approvals' }
const Ask = ({ what, id, more, yes = 'Approve', no = 'Reject', mid, children }: { what: string; id: number; more?: Record<string, string | number>; yes?: string; no?: string; mid?: ReactNode; children: ReactNode }) =>
  <div className="box">{children}<Form action={decide} className="in"><input type="hidden" name="what" value={what} /><input type="hidden" name="id" value={id} />{Object.entries(more ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    <div className="row"><button name="answer" value="yes">{yes}</button>{mid}<button className="q" name="answer" value="no">{no}</button></div></Form></div>
const H = ({ id, children }: { id: number; children: ReactNode }) => <Link href={`/horse/${id}`} prefetch={false}>{children}</Link>

export default async function Approvals() {
  const me = await needMember()
  if (me.status !== 'active') return <h1 style={{ margin: '22px 0' }}>Approvals</h1>
  const w = await waitingFor(me)
  return <><h1 style={{ margin: '22px 0 14px' }}>Approvals</h1>{w.count ? null : <p>Nothing is waiting for you.</p>}
    {w.transfers.map(t => <Ask key={'t' + t.horse_id} what="transfer" id={t.horse_id} yes="Accept horse" no="Decline"><h3>Accept <H id={t.horse_id}>{t.name}</H> into your stud?</h3><p>{t.from_name} wants to transfer this horse to you.</p></Ask>)}
    {w.parents.map(p => <Ask key={p.role + p.foal_id} what={p.role} id={p.foal_id} more={{ parent: p.parent_id }}><h3>Is <H id={p.parent_id}>{p.parent}</H> the {p.role} of <H id={p.foal_id}>{p.foal}</H>?</h3><p>Born {showBorn(p)}. Listed by {p.lister}.{p.covered_on ? ` Covering date ${showDate(p.covered_on)}.` : ''}</p>
      <p className="m">{p.approver_id === null ? 'The owner at that time is not known or not clear, so admin decides.' : p.role === 'sire' ? `You owned ${p.parent} at the time of covering.` : `You owned ${p.parent} at the time of birth.`}</p></Ask>)}
    {w.foals.map(p => <Ask key={'f' + p.mare_id} what="foal" id={p.mare_id} more={{ parent: p.stallion_id, covered: p.covered_on }}><h3>Is <H id={p.mare_id}>{p.mare}</H> in foal to <H id={p.stallion_id}>{p.stallion}</H>?</h3><p>Covered {showDate(p.covered_on)}.</p></Ask>)}
    {w.members.map(p => <div className="box" key={'m' + p.id}><h3>New member: {p.name}</h3><p>{[p.farm, p.place, p.phone].filter(Boolean).join(', ')}</p><Form action={setMember} className="in"><input type="hidden" name="id" value={p.id} /><div className="row"><button name="status" value="active">Approve</button><button className="q" name="status" value="blocked">Block</button></div></Form></div>)}
    {w.holds.map(h => <Ask key={'h' + h.id} what="hold" id={h.id} yes="Make public" no="Delete entry"><h3>Check new entry: <H id={h.id}>{h.name}</H></h3><p>{h.hold}</p><p className="m">Listed by {h.lister}</p></Ask>)}
    {w.claims.map(c => <Ask key={'c' + c.horse_id} what="claim" id={c.horse_id}><h3>Does <H id={c.horse_id}>{c.name}</H> belong to {c.who}?</h3><p>Now listed with owner {c.owner_name ?? 'not known'}. Call {c.who} on {c.phone} and check the papers first.</p></Ask>)}
    {w.dna.map(d => <Ask key={'d' + d.id} what="dna" id={d.id} more={{ file: d.file }} yes="DNA verified" no="Cannot accept report" mid={<button className="q" name="answer" value="mismatch">DNA does not match</button>}><h3>Does this DNA report prove the parents of <H id={d.id}>{d.name}</H>?</h3><p>Sire {d.sire ?? 'not recorded'}, dam {d.dam ?? 'not recorded'}.</p><p><a href={`/file/${d.file}`}>Open the report{d.mime === 'application/pdf' ? ' (PDF)' : ''}</a></p></Ask>)}</>
}
