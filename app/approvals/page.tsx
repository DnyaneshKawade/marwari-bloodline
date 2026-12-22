import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Form } from '@/components/Form'
import { Logo } from '@/components/Icon'
import { Portrait } from '@/components/Portrait'
import { showBorn, showDate } from '@/components/ui'
import { setMember } from '@/server/actions/accounts'
import { decide } from '@/server/actions/approvals'
import { needMember } from '@/server/page'
import { waitingFor } from '@/server/queries/approvals'

export const metadata: Metadata = { title: 'Approvals' }
const Ask = ({ what, id, more, yes = 'Approve', no = 'Reject', mid, children }: { what: string; id: number; more?: Record<string, string | number>; yes?: string; no?: string; mid?: ReactNode; children: ReactNode }) =>
  <li className="ask">{children}<Form action={decide}><input type="hidden" name="what" value={what} /><input type="hidden" name="id" value={id} />{Object.entries(more ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    <div className="row"><button name="answer" value="yes">{yes}</button>{mid}<button className="quiet" name="answer" value="no">{no}</button></div></Form></li>
const H = ({ id, children }: { id: number; children: ReactNode }) => <Link href={`/horse/${id}`} prefetch={false}>{children}</Link>

export default async function Approvals() {
  const me = await needMember()
  if (me.status !== 'active') return <div className="w page"><h1>Approvals</h1></div>
  const w = await waitingFor(me)
  return <div className="w page"><h1>Approvals</h1>{w.count ? null : <div className="blank"><Logo size={120} /><h2>Nothing is waiting for you</h2><p>When someone names your horse as a sire or dam, you can confirm it here.</p></div>}<ul className="asks">
    {w.transfers.map(t => <Ask key={'t' + t.horse_id} what="transfer" id={t.horse_id} yes="Accept horse" no="Decline"><h2>Accept <H id={t.horse_id}>{t.name}</H> into your stud?</h2><p>{t.from_name} wants to transfer this horse to you.</p></Ask>)}
    {w.parents.map(p => <Ask key={p.role + p.foal_id} what={p.role} id={p.foal_id} more={{ parent: p.parent_id }}><div className="pair" aria-hidden="true"><span><Portrait h={{ name: p.parent, photo: p.parent_photo, colour: p.parent_colour }} /></span><span><Portrait h={{ name: p.foal, photo: p.foal_photo, colour: p.foal_colour }} /></span></div>
      <h2>Is <H id={p.parent_id}>{p.parent}</H> the {p.role} of <H id={p.foal_id}>{p.foal}</H>?</h2><p>Born {showBorn(p)}. Listed by {p.lister}.{p.covered_on ? ` Covering date ${showDate(p.covered_on)}.` : ''}</p>
      <p className="hint">{p.approver_id === null ? 'The owner at that time is not known or not clear, so admin decides.' : p.role === 'sire' ? `You owned ${p.parent} at the time of covering.` : `You owned ${p.parent} at the time of birth.`}</p></Ask>)}
    {w.foals.map(p => <Ask key={'f' + p.mare_id} what="foal" id={p.mare_id} more={{ parent: p.stallion_id, covered: p.covered_on }}><h2>Is <H id={p.mare_id}>{p.mare}</H> in foal to <H id={p.stallion_id}>{p.stallion}</H>?</h2><p>Covered {showDate(p.covered_on)}.</p></Ask>)}
    {w.members.map(p => <li className="ask" key={'m' + p.id}><h2>New member: {p.name}</h2><p>{[p.farm, p.place, p.phone].filter(Boolean).join(', ')}</p><Form action={setMember}><input type="hidden" name="id" value={p.id} /><div className="row"><button name="status" value="active">Approve</button><button className="quiet" name="status" value="blocked">Block</button></div></Form></li>)}
    {w.holds.map(h => <Ask key={'h' + h.id} what="hold" id={h.id} yes="Make public" no="Delete entry"><h2>Check new entry: <H id={h.id}>{h.name}</H></h2><p>{h.hold}</p><p className="hint">Listed by {h.lister}</p></Ask>)}
    {w.claims.map(c => <Ask key={'c' + c.horse_id} what="claim" id={c.horse_id}><h2>Does <H id={c.horse_id}>{c.name}</H> belong to {c.who}?</h2><p>Now listed with owner {c.owner_name ?? 'not known'}. Call {c.who} on {c.phone} and check the papers first.</p></Ask>)}
    {w.shows.map(s => <Ask key={'s' + s.id} what="show" id={s.id} yes="Verify"><h2>Did <H id={s.horse_id}>{s.name}</H> win this?</h2><p>{s.result}, {s.class}. {[s.show, s.place, s.year].filter(Boolean).join(', ')}.</p><p className="hint">Added by {s.who}. Check the certificate or the show&apos;s result list first.</p></Ask>)}
    {w.reports.map(r => <Ask key={'r' + r.id} what="report" id={r.id} yes="Dealt with" no="Dismiss"><h2>Report on <H id={r.horse_id}>{r.name}</H>: {r.reason}</h2>{r.note ? <p>{r.note}</p> : null}<p className="hint">Sent by {r.who}. Correct the record first, then mark it as dealt with.</p></Ask>)}
    {w.dna.map(d => <Ask key={'d' + d.id} what="dna" id={d.id} more={{ file: d.file }} yes="DNA verified" no="Cannot accept report" mid={<button className="quiet" name="answer" value="mismatch">DNA does not match</button>}><h2>Does this DNA report prove the parents of <H id={d.id}>{d.name}</H>?</h2><p>Sire {d.sire ?? 'not recorded'}, dam {d.dam ?? 'not recorded'}.</p><p><a href={`/file/${d.file}`}>Open the report{d.mime === 'application/pdf' ? ' (PDF)' : ''}</a></p></Ask>)}</ul></div>
}
