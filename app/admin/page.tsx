import type { Metadata } from 'next'
import Link from 'next/link'
import { Fragment } from 'react'
import { Form } from '@/components/Form'
import { Icon } from '@/components/Icon'
import { FREE_BYTES, WAITING_KINDS, WARN_AT, megabytes, percentUsed, waited, warnings } from '@/domain/admin'
import { FEATURES, isFeature } from '@/domain/features'
import { A_DAY, FRESH_DAYS } from '@/domain/limits'
import { saveContact } from '@/server/actions/contact'
import { setFeature } from '@/server/actions/features'
import { googleOff } from '@/server/google'
import { mailOff } from '@/server/mail'
import { busyReaders } from '@/server/limits'
import { needAdmin } from '@/server/page'
import { byWeek, databaseBytes, siteState, waitingByKind } from '@/server/queries/admin'
import { allFeatures } from '@/server/queries/features'
import { progress } from '@/server/queries/progress'
import { complaintsContact } from '@/server/queries/contact'
import { countSamePhotos } from '@/server/same-photos'
import { store } from '@/server/store'

// Only admin sees this page, so it is in English.
export const metadata: Metadata = { title: 'Admin' }
const day = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
const short = (s: string) => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** What needs attention, what was added and whether the site is well, on one page. */
export default async function Admin() {
  const me = await needAdmin(), [waiting, weeks, bytes, site, contact, twins, busy, on, features] = await Promise.all([waitingByKind(me), byWeek(), databaseBytes(), siteState(), complaintsContact(), countSamePhotos(), busyReaders(), progress(), allFeatures()])
  const now = new Date(), used = percentUsed(bytes), alarms = warnings({ bytes, backup: site.backup, daily: site.daily, contact: contact.email }, now), total = waiting.reduce((n, w) => n + w.n, 0)
  return <div className="w page admin"><h1>Admin</h1>
    {alarms.map(a => <p className="note alarm" role="alert" key={a}>{a}</p>)}
    <section><h2>{total ? `${total} waiting for you` : 'Nothing is waiting for you'}</h2>{total ? <ul className="rows">{Object.keys(WAITING_KINDS).flatMap(k => waiting.filter(w => w.kind === k)).map(w => <li key={w.kind}><Link href={`/approvals#${w.kind}`}><b className="howmany">{w.n}</b><span><b>{WAITING_KINDS[w.kind]}</b>{w.oldest ? <small>{waited(w.oldest, now)}</small> : null}</span><Icon name="next" size={18} /></Link></li>)}</ul> : null}</section>
    <section id="features"><h2>Feature toggles</h2><p className="hint">Turn a part of the site on or off for all members, at once.</p><ul className="switches">{Object.keys(FEATURES).filter(isFeature).map(k => <li key={k}><div><b>{FEATURES[k].name}: {features[k] ? 'On' : 'Off'}</b><small>{features[k] ? FEATURES[k].says : 'Nobody sees this now. Nothing is lost.'}</small></div>
      <Form action={setFeature}><input type="hidden" name="name" value={k} /><input type="hidden" name="on" value={features[k] ? '' : 'yes'} /><button className="quiet">{features[k] ? 'Turn off' : 'Turn on'}</button></Form></li>)}</ul></section>
    {twins ? <p className="note"><Link href="/duplicates#photos">{twins === 1 ? 'One photo is' : `${twins} photos are`} on two different horses</Link></p> : null}
    {busy.length ? <section id="busy"><h2>Opened very many horses</h2><p className="hint">Somebody who opens so much in one day may be copying the studbook. Open the member to look, ask, or block the account until it is clear. Each member can open {A_DAY.member.horse} horses and {A_DAY.member.list} lists a day, a new one {A_DAY.fresh.horse} and {A_DAY.fresh.list} for the first {FRESH_DAYS} days.</p>
      <ul className="rows">{busy.map(b => <li key={b.id + b.day}><Link href={`/members/${b.id}`} prefetch={false}><Icon name="flag" /><span><b>{b.name}</b><small>{short(b.day)}: {b.horses} horses, {b.lists} lists{b.trap ? '. Opened a hidden link, which programs do' : ''}</small></span><Icon name="next" size={18} /></Link></li>)}</ul></section> : null}
    <section><h2>In the studbook</h2><ul className="counts"><li><Link href="/members"><b>{site.members.toLocaleString('en-IN')}</b><span>Members</span></Link></li><li><Link href="/horses"><b>{site.horses.toLocaleString('en-IN')}</b><span>Horses</span></Link></li><li><span><b>{site.photos.toLocaleString('en-IN')}</b><span>Photos</span></span></li></ul></section>
    <section><h2>Added each week</h2><table className="weeks"><thead><tr><th scope="col">Week</th><th scope="col">Members</th><th scope="col">Horses</th><th scope="col">Photos</th></tr></thead>
      <tbody>{weeks.map(w => <tr key={w.from}><th scope="row"><Link href={`/log?who=all&from=${w.from}&to=${w.to}`} prefetch={false}>{short(w.from)} to {short(w.to)}</Link></th><td>{w.members}</td><td>{w.horses}</td><td>{w.photos}</td></tr>)}</tbody></table><p className="hint">Press a week to see everything that was done in it.</p></section>
    <section id="progress"><h2>How members are doing</h2><dl className="facts"><dt>Joined</dt><dd>{on.joined}<small>in the last 30 days</small></dd>
      {([['First horse', on.first_horse, on.week_old, 'added a horse within 7 days of joining'], ['Came back', on.back, on.month_old, 'opened the site 30 days or more after joining'], ['Shared', on.shared, on.members, 'have shared a horse, counted since 24 Dec 2026'], ['Notifications', on.told, on.members, 'have them turned on']] as const).map(([name, n, of, says]) => <Fragment key={name}><dt>{name}</dt><dd>{of ? `${n} of ${of}` : 'Too early to say'}<small>{of ? `${Math.round(n / of * 100)}% ${says}` : `Counts who ${says}`}</small></dd></Fragment>)}</dl><p className="hint">Members only, without admin. With fewer than about 50 members these numbers jump about, so do not read much into them yet.</p></section>
    <section><h2>Is the site well?</h2><dl className="facts"><dt>Storage</dt><dd>{used}% used<small>{megabytes(bytes)} of the free {megabytes(FREE_BYTES)} MB. {store() ? 'New photos are kept outside the database.' : `Photos and DNA reports take ${megabytes(site.photo_bytes)} MB.`} You are warned here at {WARN_AT}%.</small></dd>
      <dt>Last backup</dt><dd>{site.backup ? day(site.backup) : 'Not noted yet'}<small>{site.backup ? 'Runs every Monday and Thursday at 2 AM.' : 'The date appears here after the next one, Monday or Thursday at 2 AM.'}</small></dd>
      <dt>Reminders</dt><dd>{site.daily ? `Last sent out on ${day(site.daily)}` : 'Not run yet'}<small>Every morning.</small></dd>
      <dt>Google login</dt><dd>{googleOff ? 'Off' : 'On'}{googleOff ? <small>{googleOff}</small> : null}</dd>
      <dt>Login by email</dt><dd>{mailOff ? 'Off' : 'On'}{mailOff ? <small>{mailOff}</small> : null}</dd></dl></section>
    <section id="contact"><h2>Complaints contact</h2><p>Shown to everybody on the <Link href="/terms#complaints">Terms page</Link>. Indian law asks for a real name and an address that somebody reads.</p>
      <Form action={saveContact} className="fields"><label>Name<input name="name" defaultValue={contact.name} required maxLength={60} /></label><label>Email<input name="email" type="email" defaultValue={contact.email} required maxLength={120} /></label><div><button>Save</button></div></Form></section>
    <section><h2>Tools</h2><ul className="rows"><li><Link href="/members"><Icon name="user" /><span><b>Members</b></span><Icon name="next" size={18} /></Link></li><li><Link href="/duplicates"><Icon name="pair" /><span><b>Duplicate horses</b></span><Icon name="next" size={18} /></Link></li><li><Link href="/log"><Icon name="edit" /><span><b>Activity log</b></span><Icon name="next" size={18} /></Link></li><li><Link href="/notices"><Icon name="bell" /><span><b>Notices to members</b></span><Icon name="next" size={18} /></Link></li>{(['members', 'horses'] as const).map(x => <li key={x}><a href={`/admin/download/${x}`} download><Icon name="list" /><span><b>{x === 'members' ? 'Members' : 'Horses'} as an Excel file</b><small>{x === 'members' ? 'With mobile numbers, so keep it safe. No passwords.' : 'With sire, dam and owner. No DNA reports.'}</small></span></a></li>)}</ul></section></div>
}
