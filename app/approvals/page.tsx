import { getT } from '@/server/language'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'
import { Form } from '@/components/Form'
import { Many, Tickbox } from '@/components/Many'
import { MANY, pickOf } from '@/domain/picks'
import { Logo } from '@/components/Icon'
import { RequestCard } from '@/components/CoveringRequest'
import { Portrait } from '@/components/Portrait'
import { showBorn, showDate } from '@/components/ui'
import { setMember } from '@/server/actions/accounts'
import { decide } from '@/server/actions/approvals'
import { answerRequest } from '@/server/actions/requests'
import { HELPS } from '@/domain/rights'
import { needMember } from '@/server/page'
import { waitingFor } from '@/server/queries/approvals'
import { notifyChoice } from '@/server/queries/notify'

// Questions that only admin and helpers get are in English.
export const metadata: Metadata = { title: 'Approvals' }
const Ask = ({ what, id, more, yes = 'Approve', no = 'Reject', mid, at, pick, children }: { at?: string; pick?: string; what: string; id: number; more?: Record<string, string | number>; yes?: string; no?: string; mid?: ReactNode; children: ReactNode }) =>
  <li className="ask" id={at}>{pick ? <Tickbox value={pick} /> : null}{children}<Form action={decide}><input type="hidden" name="what" value={what} /><input type="hidden" name="id" value={id} />{Object.entries(more ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    <div className="row"><button name="answer" value="yes">{yes}</button>{mid}<button className="quiet" name="answer" value="no">{no}</button></div></Form></li>
/** The admin page leads to the first question of a kind. */
const first = (later: number | boolean, kind: string) => later ? undefined : kind
/** The horse that a held entry may be a copy of. */
const twin = (hold: string) => +(/duplicate of .*\(MBR-0*(\d+)\)/.exec(hold)?.[1] ?? 0)
/** A sentence with links in its blanks. */
const fill = (s: string, parts: Record<string, ReactNode>) => s.split(/\{(\w+)\}/).map((x, i) => <Fragment key={i}>{i % 2 ? parts[x] : x}</Fragment>)
const H = ({ id, children }: { id: number; children: ReactNode }) => <Link href={`/horse/${id}`} prefetch={false}>{children}</Link>

export default async function Approvals() {
  const me = await needMember(), t = await getT(), admin = me.role === 'admin'
  if (me.status !== 'active') return <div className="w page"><h1>{t('Approvals')}</h1></div>
  const [w, { here }] = await Promise.all([waitingFor(me), notifyChoice(me)])
  // A possible copy of another horse is always looked at by itself.
  const pickable = w.parents.length + w.members.length + w.holds.filter(h => !twin(h.hold)).length + w.shows.length, several = pickable > 1
  return <div className="w page"><h1>{t('Approvals')}</h1>{me.helps ? <p className="note"><b>{HELPS[me.helps].name}.</b> Admin has given you this work: {HELPS[me.helps].does.replace(/^./, c => c.toLowerCase())}. What you decide is saved with your name.</p> : null}{here ? null : <p><Link href="/settings#notifications">{t('Get a notification when something is waiting')}</Link></p>}{w.count ? null : <div className="blank"><Logo size={120} /><h2>{t('Nothing is waiting for you')}</h2><p>{t('When someone names your horse as a sire or dam, you can confirm it here.')}</p></div>}<ul className="asks">
    {[...w.transfers.map(m => ({ ...m, what: 'transfer' })), ...w.sales.map(m => ({ ...m, what: 'sale' }))].map((m, i, all) => <Ask at={first(all.findIndex(x => x.what === m.what) !== i, m.what)} key={m.what + m.horse_id} what={m.what} id={m.horse_id} yes={t('Accept horse')} no={t('Decline')}><h2>{fill(t('Accept {horse} into your stud?'), { horse: <H id={m.horse_id}>{m.name}</H> })}</h2><p>{t('{name} recorded that this horse was sold to you on {date}.', { name: m.from_name, date: showDate(m.sold_on) })}</p></Ask>)}
    {w.parents.map((p, i) => <Ask at={first(i, 'parent')} key={p.role + p.foal_id} pick={several ? pickOf(p.role, p.foal_id, p.parent_id) : undefined} what={p.role} id={p.foal_id} more={{ parent: p.parent_id }} yes={t('Approve')} no={t('Reject')}><div className="pair" aria-hidden="true"><span><Portrait h={{ name: p.parent, photo: p.parent_photo, colour: p.parent_colour }} /></span><span><Portrait h={{ name: p.foal, photo: p.foal_photo, colour: p.foal_colour }} /></span></div>
      <h2>{fill(t(p.role === 'sire' ? 'Is {parent} the sire of {foal}?' : 'Is {parent} the dam of {foal}?'), { parent: <H id={p.parent_id}>{p.parent}</H>, foal: <H id={p.foal_id}>{p.foal}</H> })}</h2><p>{p.born ? t('born {date}', { date: showBorn(p, t) }) : t('birth date not known')}. {t('Listed by')}: {p.lister}. {p.covered_on ? t('Covered {date}', { date: showDate(p.covered_on) }) : ''}</p>
      <p className="hint">{p.approver_id === null ? t('The owner at that time is not known or not clear, so admin decides.') : p.role === 'sire' ? t('You owned {name} at the time of covering.', { name: p.parent }) : t('You owned {name} at the time of birth.', { name: p.parent })}</p></Ask>)}
    {w.coverings.map((p, i) => <Ask at={first(i, 'covering')} key={'c' + p.id} what="covering" id={p.id} yes={t('Yes, it is right')} no={t('Reject')}><h2>{fill(t('Was {mare} covered by {stallion}?'), { mare: <H id={p.mare_id}>{p.mare}</H>, stallion: <H id={p.stallion_id}>{p.stallion}</H> })}</h2><p>{t('Covered {date}', { date: showDate(p.covered_on) })}. {t('Your yes also confirms the sire of the foal.')}</p></Ask>)}
    {w.requests.map((r, i) => <RequestCard key={'r' + r.id} id={first(i, 'request')} r={r} mine={false} t={t}><p>{t('Do you agree to this covering?')}</p><Form action={answerRequest} className="fields"><input type="hidden" name="id" value={r.id} />
      <label>{t('Your answer in words, if you like')}<textarea name="reply" rows={2} maxLength={300} /></label><label className="tick"><input type="checkbox" name="phone" value="yes" />{t('If I accept, show my number to this owner')}</label>
      <div className="row"><button name="answer" value="yes">{t('Accept')}</button><button className="quiet" name="answer" value="no">{t('Decline')}</button></div></Form></RequestCard>)}
    {w.foals.map((p, i) => <Ask at={first(i, 'foal')} key={'f' + p.mare_id} what="foal" id={p.mare_id} more={{ parent: p.stallion_id, covered: p.covered_on }} yes={t('Approve')} no={t('Reject')}><h2>{fill(t('Is {mare} in foal to {stallion}?'), { mare: <H id={p.mare_id}>{p.mare}</H>, stallion: <H id={p.stallion_id}>{p.stallion}</H> })}</h2><p>{t('Covered {date}', { date: showDate(p.covered_on) })}</p></Ask>)}
    {w.members.map((p, i) => <li id={first(i, 'member')} className="ask" key={'m' + p.id}>{several ? <Tickbox value={pickOf('member', p.id)} /> : null}<h2>New member: {admin ? <Link href={`/members/${p.id}`} prefetch={false}>{p.name}</Link> : p.name}</h2><p>{[p.farm, p.place, p.phone].filter(Boolean).join(', ')}</p><Form action={setMember}><input type="hidden" name="id" value={p.id} /><div className="row"><button name="status" value="active">Approve</button>{admin ? <Link className="btn quiet" href={`/members/${p.id}#manage`}>Block</Link> : null}</div></Form></li>)}
    {w.holds.map((h, i) => <Ask at={first(i, 'hold')} key={'h' + h.id} pick={several && !twin(h.hold) ? pickOf('hold', h.id) : undefined} what="hold" id={h.id} yes="Make public" no="Delete entry"><h2>Check new entry: <H id={h.id}>{h.name}</H></h2><p>{h.hold}</p>{admin && twin(h.hold) ? <p><Link href={`/duplicates?a=${twin(h.hold)}&b=${h.id}`}>Compare them side by side, and join them if they are the same horse</Link></p> : null}<p className="hint">Listed by {h.lister}</p></Ask>)}
    {w.claims.map((c, i) => <Ask at={first(i, 'claim')} key={'c' + c.horse_id} what="claim" id={c.horse_id}><h2>Does <H id={c.horse_id}>{c.name}</H> belong to {c.who}?</h2><p>Now listed with owner {c.owner_name ?? 'not known'}. Call {c.who} on {c.phone} and check the papers first.</p></Ask>)}
    {w.shows.map((s, i) => <Ask at={first(i, 'show')} key={'s' + s.id} pick={several ? pickOf('show', s.id) : undefined} what="show" id={s.id} yes="Verify"><h2>Did <H id={s.horse_id}>{s.name}</H> win this?</h2><p>{s.result}, {s.class}. {[s.show, s.place, s.year].filter(Boolean).join(', ')}.</p><p className="hint">Added by {s.who}. Check the certificate or the show&apos;s result list first.</p></Ask>)}
    {w.reports.map((r, i) => <Ask at={first(i, 'report')} key={'r' + r.id} what="report" id={r.id} yes="Dealt with" no="Dismiss"><h2>Report on <H id={r.horse_id}>{r.name}</H>: {r.reason}</h2>{r.note ? <p>{r.note}</p> : null}<p className="hint">Sent by {r.who}. {admin ? 'Correct the record first, then mark it as dealt with.' : 'Mark it as dealt with once the owner has corrected the record. Leave it open if admin has to correct it.'}</p></Ask>)}
    {w.conduct.map((r, i) => <Ask at={first(i, 'conduct')} key={'b' + r.id} what="conduct" id={r.id} yes="Dealt with" no="Dismiss"><h2>Report about the member <Link href={`/members/${r.about_id}`} prefetch={false}>{r.name}</Link>: {r.reason}</h2>{r.note ? <p>{r.note}</p> : null}<p className="hint">Sent by {r.who}. You can block the member on their page.</p></Ask>)}
    {w.dna.map((d, i) => <Ask at={first(i, 'dna')} key={'d' + d.id} what="dna" id={d.id} more={{ file: d.file }} yes="DNA verified" no="Cannot accept report" mid={<button className="quiet" name="answer" value="mismatch">DNA does not match</button>}><h2>Does this DNA report prove the parents of <H id={d.id}>{d.name}</H>?</h2><p>Sire {d.sire ?? 'not recorded'}, dam {d.dam ?? 'not recorded'}.</p><p><a href={`/file/${d.file}`}>Open the report{d.mime === 'application/pdf' ? ' (PDF)' : ''}</a></p></Ask>)}</ul><Many of={pickable} most={MANY} /></div>
}
