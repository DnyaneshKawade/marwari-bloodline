import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Confirm } from '@/components/Confirm'
import { Form } from '@/components/Form'
import { Icon } from '@/components/Icon'
import { today } from '@/domain/breeding'
import { STATUS } from '@/domain/members'
import { resetPassword, setMember } from '@/server/actions/accounts'
import { addNote, closeMember, markFarm, removeNote, setHelps } from '@/server/actions/members'
import { startView } from '@/server/actions/support'
import { HELPS } from '@/domain/rights'
import { needAdmin } from '@/server/page'
import { conductOf, fullMember, notesOn, reportsAbout } from '@/server/queries/members'

// Only admin sees this page, so it is in English.
export const metadata: Metadata = { title: 'Member' }
const day = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await needAdmin(), p = await fullMember(+(await params).id)
  if (!p) notFound()
  const [notes, reports, conduct] = await Promise.all([notesOn(p.id), reportsAbout(p.id), conductOf(p.id)]), id = <input type="hidden" name="id" value={p.id} />, other = p.id !== me.id
  const ways = [p.password && 'Password', p.google && 'Google', p.confirmed && 'Code by email'].filter(Boolean).join(' and ')
  return <div className="w page admin"><p><Link href="/members">Members</Link></p><h1>{p.name}</h1><p>{[p.farm, p.place].filter(Boolean).join(', ')}</p>
    {p.status === 'blocked' ? <p className="note alarm">Blocked. {p.block_reason ? `The member reads this reason: ${p.block_reason}.` : 'No reason was written.'}</p> : p.status === 'new' ? <p className="note">Waiting for your approval.</p> : null}
    <div className="row"><a className="btn" href={`tel:+91${p.phone}`}><Icon name="phone" />Call {p.phone}</a>{p.status !== 'blocked' && p.role === 'member' ? <Link className="btn quiet" href={`/farm/${p.id}`}>Public page</Link> : null}</div>
    <section><ul className="counts">{([[p.owned, 'Horses owned'], [p.listed, 'Horses listed'], [p.photos, 'Photos added'], [p.asked, 'Approvals waiting']] as const).map(([n, what]) => <li key={what}><span><b>{n.toLocaleString('en-IN')}</b><span>{what}</span></span></li>)}</ul></section>
    <section><h2>Account</h2><dl className="facts"><dt>Status</dt><dd>{p.role === 'admin' ? 'Admin' : p.helps ? HELPS[p.helps].name : STATUS[p.status]}</dd><dt>Joined</dt><dd>{day(p.created_at)}</dd><dt>Last login</dt><dd>{p.last_login ? day(p.last_login) : 'Not known'}<small>A login lasts up to 90 days, so the member may have been here since.</small></dd><dt>Logs in with</dt><dd>{ways}</dd><dt>Mobile number</dt><dd>{p.phone_checked ? 'Checked by admin' : 'Not checked'}{p.phone_checked ? null : <small>The account opened by itself. Call the number to be sure, and give the verified farm mark if all is right.</small>}</dd>{p.email ? <><dt>Email</dt><dd>{p.email}</dd></> : null}</dl>
      <p><Link href={`/log?who=${p.id}`}>Everything this member did</Link></p></section>
    {conduct.length ? <section><h2>Reports about this member</h2><ul className="people">{conduct.map(r => <li key={r.id}><b>{r.reason}</b><small>{r.note ? `${r.note} ` : ''}{r.open ? 'Open' : 'Closed'}. Sent by {r.who}, {day(r.at)}</small></li>)}</ul></section> : null}
    <section><h2>Reports about their horses</h2>{reports.length ? <ul className="people">{reports.map(r => <li key={r.id}><b>{r.reason}</b><small><Link href={`/horse/${r.horse_id}`} prefetch={false}>{r.horse}</Link>, {r.open ? 'open' : 'closed'}. Sent by {r.who}, {day(r.at)}</small></li>)}</ul> : <p>Nobody reported a mistake.</p>}</section>
    <section><h2>Private notes</h2><p className="hint">Only admin can read these. The member never sees them.</p>{notes.length ? <ul className="people">{notes.map(n => <li key={n.id}><span className="noted">{n.note}</span><small>{n.who}, {day(n.at)}</small><div><Confirm action={removeNote} ask="Remove this note?" text="Remove" yes="Yes, remove"><input type="hidden" name="id" value={n.id} /></Confirm></div></li>)}</ul> : null}
      <Form key={notes[0]?.id ?? 0} action={addNote} className="fields">{id}<label>New note<textarea name="note" rows={3} maxLength={1000} required /></label><div><button>Save note</button></div></Form></section>
    {other ? <section id="manage"><h2>Manage</h2>
      {p.status === 'active' ? null : <Form action={setMember}>{id}<button name="status" value="active">{p.status === 'blocked' ? 'Unblock' : 'Approve'}</button></Form>}
      {p.status === 'blocked' ? null : <details><summary className="btn quiet"><Icon name="lock" />Block</summary><Form action={setMember} className="fields panel">{id}<label>Why? The member reads this when logging in.<input name="reason" autoComplete="off" minLength={5} maxLength={200} required /></label><p className="hint">They are logged out on every phone at once. Their horses stay in the studbook, and you get their approvals.</p><div><button name="status" value="blocked">Block {p.name}</button></div></Form></details>}
      {p.role === 'member' && p.status === 'active' ? <details><summary className="btn quiet">{p.helps ? 'Change what they help with' : 'Let them help you'}</summary><Form key={p.helps} action={setHelps} className="fields panel">{id}
        <fieldset><legend>What may {p.name} do?</legend>{[['', 'No extra rights', 'An ordinary member'], ...Object.entries(HELPS).map(([k, h]) => [k, h.name, h.does])].map(([k, name, does]) => <label className="tick helps" key={k}><input type="radio" name="helps" value={k} defaultChecked={(p.helps ?? '') === k} /><span><b>{name}</b><small>{does}</small></span></label>)}</fieldset>
        <p className="hint">They never decide about their own horses. Claims, blocking, passwords and these rights stay with you. You can take the rights away at any time, and it works at once.</p><div><button>Save</button></div></Form></details> : null}
      {p.role === 'member' && p.status === 'active' ? p.farm_check ? <div className="panel"><p><b>Verified stud farm.</b> By a {p.farm_check} on {day(new Date(p.farm_checked_on!))}.</p><Confirm action={markFarm} ask={`Take the verified mark from ${p.farm}?`} text="Take the mark away" yes="Yes, take it away">{id}</Confirm></div>
        : p.farm ? <details><summary className="btn quiet"><Icon name="check" />Verify this stud farm</summary><Form action={markFarm} className="fields panel">{id}<p>Do this only after you spoke to the owner yourself. Check that the farm name, the place and the mobile number are real.</p>
          <fieldset><legend>How did you check?</legend><label className="tick"><input type="radio" name="how" value="call" required />I called them</label><label className="tick"><input type="radio" name="how" value="visit" />I visited the farm</label></fieldset>
          <label>On which day?<input type="date" name="day" max={today()} defaultValue={today()} required /></label><p className="hint">Everyone sees the mark, with how and when. It goes away by itself if they change the farm name or the place.</p><div><button>Give the mark</button></div></Form></details> : <p className="hint">This member has no farm name yet, so the farm cannot be verified.</p> : null}
      <details><summary className="btn quiet">Set a new password</summary><Form action={resetPassword} className="fields panel">{id}<p className="hint">For somebody who cannot open their email any more. They log in with the mobile number under &quot;I have a password&quot;. Call them first.</p><label>New password<input name="password" autoComplete="off" minLength={8} required /></label><div><button>Set password</button></div></Form></details>
      {p.role === 'member' && p.status !== 'blocked' ? <details><summary className="btn quiet">See the site as this member</summary><Form action={startView} className="fields panel">{id}<label>What do you want to check?<input name="reason" autoComplete="off" minLength={5} maxLength={200} required /></label><p className="hint">You can look for 15 minutes and change nothing. The member sees the date and this reason under Settings.</p><div><button>See as {p.name}</button></div></Form></details> : null}
      {p.role === 'member' ? <details id="close"><summary className="btn quiet"><Icon name="x" />Close this account</summary><Form action={closeMember} className="fields panel">{id}<p><b>This cannot be undone.</b> The login, mobile number, email, address, farm photo, saved horses and your notes about {p.name} are deleted.</p>
        <p>The {p.owned === 1 ? '1 horse' : `${p.owned} horses`} they own and all bloodlines stay, with the name {p.name} as owner. {p.asked ? `You get their ${p.asked === 1 ? 'open approval' : `${p.asked} open approvals`}. ` : ''}Backups still hold the old details for up to 22 days.</p>
        <label className="tick"><input type="checkbox" name="asked" value="yes" required />{p.name} asked for this</label><label className="tick"><input type="checkbox" name="sure" value="yes" required />I know that it cannot be undone</label><div><button>Close the account for good</button></div></Form></details> : null}</section> : null}</div>
}
