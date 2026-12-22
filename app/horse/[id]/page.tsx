import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ViewTransition, type ReactNode } from 'react'
import { Contact } from '@/components/Contact'
import { Form } from '@/components/Form'
import { Icon } from '@/components/Icon'
import { Pedigree } from '@/components/Pedigree'
import { PhotoField } from '@/components/PhotoField'
import { Portrait } from '@/components/Portrait'
import { Share } from '@/components/Share'
import { Cards, DNA, Mark, Owner, OwnerMark, showBorn, showDate } from '@/components/ui'
import { canEdit, canSee, isOwner, publicId } from '@/domain/access'
import { MIN_MARE_DAYS, ageOn, dueDate, kind, today } from '@/domain/breeding'
import { colourName } from '@/domain/colours'
import { inbreeding, inbreedingLevel, percent } from '@/domain/inbreeding'
import { REPORT_REASONS } from '@/domain/reports'
import { SHOW_CLASSES, SHOW_RESULTS } from '@/domain/shows'
import { canStand, rupees } from '@/domain/stud'
import { decide } from '@/server/actions/approvals'
import { clearInFoal } from '@/server/actions/breeding'
import { addFile, removePhoto } from '@/server/actions/files'
import { cancelTransfer, claimHorse } from '@/server/actions/ownership'
import { reportHorse } from '@/server/actions/reports'
import { addShow, removeShow } from '@/server/actions/shows'
import { getMe } from '@/server/auth'
import { db } from '@/server/db'
import { familyOf } from '@/server/queries/family'
import { ancestorsOf, filesOf, foalsOf, getHorse, ownersOf, parentsOf, pregnancyOf, showsOf } from '@/server/queries/horses'
import { getPerson } from '@/server/queries/people'
import { siteUrl } from '@/server/site'

type P = { params: Promise<{ id: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const h = await getHorse(+(await params).id)
  if (!h || h.hold) return { title: 'Horse' }
  const by = [h.sire_name, h.dam_name].filter(Boolean).join(' × ')
  const description = `${kind(h)}, ${showBorn(h)}.${by ? ` By ${by}.` : ''} Owner: ${h.owner_farm || h.owner_name || 'not known'}. ${DNA[h.dna][1]}.`
  return { title: h.name, description, openGraph: { title: `${h.name} · ${publicId(h.id)}`, description, url: `/horse/${h.id}`, images: h.photo ? [`/file/${h.photo}`] : ['/icon-512.png'] } }
}
export default async function HorsePage({ params }: P) {
  const [h, me] = await Promise.all([getHorse(+(await params).id), getMe()])
  if (!h || !canSee(me, h)) notFound()
  const active = me?.status === 'active', edit = active && canEdit(me, h), owner = active && isOwner(me, h), sql = db(), admin = active && me.role === 'admin'
  const [parents, nodes, foals, history, foal, photos, reports, lister, [move], [claim], shows, family] = await Promise.all([parentsOf([h.id]), ancestorsOf(h.id), foalsOf(h.id), ownersOf(h.id), h.sex === 'female' ? pregnancyOf(h.id) : null, filesOf(h.id, 'photo'), edit ? filesOf(h.id, 'dna') : [],
    h.listed_by !== h.owner_id ? getPerson(h.listed_by) : null, owner ? sql<{ name: string }[]>`select p.name from transfers t join people p on p.id = t.to_id where horse_id = ${h.id}` : [], sql`select 1 from claims where horse_id = ${h.id}`, showsOf(h.id), familyOf([h.id])])
  const id = <input type="hidden" name="horse" value={h.id} />, url = `${siteUrl}/horse/${h.id}`, age = ageOn(h, today()), verified = foals.filter(k => k.link === 'verified').length

  const proof = (role: 'sire' | 'dam'): ReactNode => {
    const l = parents.find(p => p.role === role), n = nodes.find(x => x.path === role[0]), who = role === 'sire' ? 'Stallion owner' : 'Mare owner'
    if (!l || !n) return <li key={role} className="none"><Icon name="dash" /><div><b>{role === 'sire' ? 'Sire' : 'Dam'} not recorded</b>{edit ? <Link href={`/horse/${h.id}/parent/${role}`}>Add {role}</Link> : null}</div></li>
    const ask = `${h.name} is listed with ${n.name} as its ${role}. If you owned ${n.name} at that time, please check and verify it here: ${url}`
    return <li key={role} className={l.status === 'verified' ? 'yes' : l.status === 'rejected' ? 'no' : 'none'}><Icon name={l.status === 'verified' ? 'check' : l.status === 'rejected' ? 'x' : 'dash'} /><div><b>{who} {l.status === 'verified' ? 'verified' : l.status === 'rejected' ? 'rejected this' : 'not verified'}</b>
      <span>{role === 'sire' ? 'Sire' : 'Dam'}: {n.held && !admin ? n.name : <Link href={`/horse/${n.id}`} prefetch={false}>{n.name}</Link>}{l.status === 'verified' ? `. Confirmed by ${l.approver_name ?? 'admin'}` : ''}</span>
      {l.status === 'pending' && edit ? <a className="wa" href={'https://wa.me/?text=' + encodeURIComponent(ask)} target="_blank" rel="noopener noreferrer"><Icon name="share" size={18} />Ask the owner on WhatsApp</a> : null}
      {l.status === 'pending' && admin && !l.approver_member ? <Form action={decide}><input type="hidden" name="what" value={role} /><input type="hidden" name="id" value={h.id} /><input type="hidden" name="parent" value={n.id} /><div className="row"><button name="answer" value="yes">Verify</button><button className="quiet" name="answer" value="no">Reject</button></div></Form> : null}
      {l.status === 'rejected' && edit ? <Link href={`/horse/${h.id}/parent/${role}`}>Choose another {role}</Link> : null}</div></li>
  }
  const has = (r: string) => parents.find(p => p.role === r && p.status !== 'rejected')
  const todo: [boolean, string, string][] = [[true, 'Name and colour', ''], [!!h.born, 'Birth date', `/horse/${h.id}/edit`], [!!photos.length, 'Photo', '#photos'], [!!has('sire'), 'Sire', `/horse/${h.id}/parent/sire`], [!!has('dam'), 'Dam', `/horse/${h.id}/parent/dam`], [h.dna !== 'none', 'DNA report', '#dna']]
  const done = todo.filter(t => t[0]).length
  const sire = has('sire')?.parent_id, dam = has('dam')?.parent_id
  return <article className="horse">
    {h.hold ? <div className="w"><p className="note"><b>Not public yet.</b> {h.hold} Admin will check.</p></div> : null}
    <section className="lead"><ViewTransition name={`horse-${h.id}`} share="morph" default="none"><div className="pic"><Portrait h={h} big eager />{h.photo ? null : <span className="nophoto">Painting. No photo yet</span>}</div></ViewTransition>
      <div className="leadtext"><p className="code">{publicId(h.id)}</p><h1>{h.name}</h1><p className="what">{kind(h)}, {colourName(h.colour, h.colour_name)}, born {h.born ? showBorn(h) : 'date not known'}</p>
        <p className="own">Owner <Owner id={h.owner_id} name={h.owner_name} farm={h.owner_farm} member={h.owner_member} /></p>{lister ? <p className="own">Listed by <Owner {...lister} /></p> : null}
        {h.at_stud ? <div className="stud"><span>Covering charge</span><b>{h.stud_fee ? rupees(h.stud_fee) : 'Ask the owner'}</b>{h.stud_note ? <span>{h.stud_note}</span> : null}</div> : null}
        {h.owner_contact && !owner ? <div className="row"><Contact phone={h.owner_contact} text={h.at_stud ? `Hello, I would like to ask about a covering by ${h.name}: ${url}` : `Hello, I am asking about ${h.name}: ${url}`} /></div> : null}
        <div className="row">{(owner || admin) && canStand(h) ? <Link className="ghost" href={`/horse/${h.id}/stud`}><Icon name="rupee" />{h.at_stud ? 'Change charge' : 'Put at stud'}</Link> : null}{!h.hold ? <Share title={h.name} text={`${h.name}, ${publicId(h.id)}`} url={url} /> : null}{owner && !move ? <Link className="ghost" href={`/horse/${h.id}/transfer`}><Icon name="move" />Transfer</Link> : null}{edit ? <Link className="ghost" href={`/horse/${h.id}/edit`}><Icon name="edit" />Edit</Link> : null}</div></div></section>
    <section className="proofs" aria-label="What is verified"><ul className="w">{proof('sire')}{proof('dam')}<li className={DNA[h.dna][0] === 'wait' ? 'none' : DNA[h.dna][0]}><Icon name={h.dna === 'verified' ? 'check' : h.dna === 'mismatch' ? 'x' : 'dash'} /><div><b>{DNA[h.dna][1]}</b><span>{h.dna === 'verified' ? 'Admin has checked the report' : h.dna === 'sent' ? 'Admin will check it' : h.dna === 'mismatch' ? 'The report does not fit these parents' : 'No report has been checked'}</span>{edit && h.dna === 'none' ? <a href="#dna">Attach the report</a> : null}</div></li></ul></section>
    <div className="w">
      {edit && done < todo.length ? <section className="panel strength"><div><h2>{done} of {todo.length} details added</h2><p>A complete record is easier to trust.</p></div><div className="meter" role="img" aria-label={`${done} of ${todo.length} done`}>{todo.map(t => <i key={t[1]} className={t[0] ? 'on' : ''} />)}</div><div className="row">{todo.filter(t => !t[0]).map(t => t[2][0] === '#' ? <a key={t[1]} className="chip" href={t[2]}><Icon name="plus" size={16} />{t[1]}</a> : <Link key={t[1]} className="chip" href={t[2]}><Icon name="plus" size={16} />{t[1]}</Link>)}</div></section> : null}
      {move ? <div className="panel"><p>Waiting for {move.name} to accept this horse.</p><Form action={cancelTransfer}>{id}<button className="quiet">Cancel transfer</button></Form></div> : null}
      {foal ? <section className="panel infoal"><div><h2>In foal to <Link href={`/horse/${foal.stallion_id}`}>{foal.stallion}</Link></h2><p>Covered {showDate(foal.covered_on)}. <OwnerMark role="sire" status={foal.status} /></p></div><p className="due"><span>Due about</span><b>{showDate(dueDate(foal.covered_on))}</b></p>{edit ? <div className="row"><Link className="btn quiet" href={`/horse/${h.id}/foal`}>Update</Link><Form action={clearInFoal}>{id}<button className="quiet">Remove</button></Form></div> : null}</section>
        : edit && h.sex === 'female' && (age === null || age >= MIN_MARE_DAYS) ? <p><Link className="btn quiet" href={`/horse/${h.id}/foal`}><Icon name="plus" />Add in foal</Link></p> : null}
      {active && !h.owner_member && !h.hold ? claim ? <p className="note">An ownership claim is with admin.</p> : <div className="panel"><p>{h.owner_name ? `The owner, ${h.owner_name}, has not joined yet.` : 'The owner is not known.'} Is it you?</p><Form action={claimHorse}>{id}<button className="quiet">This is my horse</button></Form></div>
        : !me && !h.owner_member && !h.hold ? <p className="note">Is this your horse? <Link href="/register">Register</Link> to claim it and confirm its foals.</p> : null}
      <section id="bloodline"><h2>Bloodline</h2>{sire && dam ? <p>Inbreeding <b>{percent(inbreeding(family, sire, dam))}</b> <span className="hint">from the recorded parents. {inbreedingLevel(inbreeding(family, sire, dam))}</span></p> : null}<Pedigree id={h.id} name={h.name} nodes={[...nodes]} edit={edit} seeHeld={admin} /><p><Link className="btn quiet" href={`/match?${h.sex === 'male' ? 'sire' : 'dam'}=${h.id}`}><Icon name="pair" />Check a pairing with {h.name}</Link></p></section>
      {foals.length ? <section id="results"><h2>Results: {foals.length} {foals.length === 1 ? 'foal' : 'foals'}</h2><p className="hint">{verified} verified by the {h.sex === 'male' ? 'stallion' : 'mare'} owner</p><Cards rows={foals} mark={k => <OwnerMark role={h.sex === 'male' ? 'sire' : 'dam'} status={(k as (typeof foals)[number]).link} />} /></section> : null}
      {shows.length || edit ? <section id="shows"><h2>Show records</h2>{shows.length ? <ul className="wins">{shows.map(s => <li key={s.id}><Icon name="award" size={30} /><div><b>{s.result}</b><span>{s.class}</span><span>{[s.show, s.place, s.year].filter(Boolean).join(', ')}</span>
        <Mark look={s.status === 'verified' ? 'yes' : 'wait'}>{s.status === 'verified' ? 'Verified' : 'Not verified'}</Mark></div>{edit ? <Form action={removeShow}>{id}<input type="hidden" name="show" value={s.id} /><button className="quiet" aria-label={`Remove ${s.show} ${s.year}`}>Remove</button></Form> : null}</li>)}</ul> : null}
        {edit ? <details><summary className="btn quiet"><Icon name="plus" />Add a show record</summary><Form action={addShow} className="fields panel">{id}<label>Name of the show<input name="show" required maxLength={80} placeholder="Marwari Horse Show" /></label><label>City<input name="place" maxLength={60} /></label><label>Year<input name="year" required inputMode="numeric" maxLength={4} /></label>
          <label>Class<select name="class" required defaultValue=""><option value="" disabled>Choose</option>{SHOW_CLASSES.map(c => <option key={c}>{c}</option>)}</select></label><label>Result<select name="result" required defaultValue=""><option value="" disabled>Choose</option>{SHOW_RESULTS.map(c => <option key={c}>{c}</option>)}</select></label><button>Add show record</button></Form></details> : null}</section> : null}
      {photos.length > 1 || edit ? <section id="photos"><h2>Photos</h2><div className="shots">{photos.map((p, i) => <figure key={p.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <a href={`/file/${p.id}`}><img src={`/file/${p.id}?small`} alt={`${h.name}, photo ${i + 1}`} loading="lazy" decoding="async" /></a>{edit ? <Form action={removePhoto}>{id}<input type="hidden" name="file" value={p.id} /><button className="quiet">Remove</button></Form> : null}</figure>)}
        {edit && photos.length < 12 ? <Form action={addFile} className="fields">{id}<input type="hidden" name="kind" value="photo" /><PhotoField name="file" label="Add a photo" required /><button>Add photo</button></Form> : null}</div></section> : null}
      {edit ? <section id="dna"><h2>DNA report</h2><p className="hint">Only you and admin can open this file.</p>{reports.map((r, i) => <p key={r.id}><a href={`/file/${r.id}`}>Open report{reports.length > 1 ? ' ' + (reports.length - i) : ''}</a></p>)}
        {h.dna !== 'verified' ? <Form action={addFile} className="fields">{id}<input type="hidden" name="kind" value="dna" /><label>Attach a photo or PDF<input name="file" type="file" accept="image/*,application/pdf" required /></label><div><button className="quiet">Send report</button></div></Form> : null}</section> : null}
      <section className="two"><div><h2>Ownership history</h2><ol className="line">{history.map((o, i) => <li key={i}><b><Owner id={o.person_id} name={o.name} farm={o.farm} member={o.member} /></b><span>{showDate(o.from_date)} to {history[i + 1] ? showDate(history[i + 1].from_date) : 'now'}</span></li>).reverse()}</ol></div>
        <div><h2>Details</h2><dl className="facts"><dt>Sex</dt><dd>{h.sex === 'male' ? 'Male' : 'Female'}</dd><dt>Colour</dt><dd>{colourName(h.colour, h.colour_name)}</dd><dt>Markings</dt><dd>{h.markings || 'Not recorded'}</dd>{h.microchip && edit ? <><dt>Microchip</dt><dd>{h.microchip} <small>Only you and admin see this</small></dd></> : null}</dl></div></section>
      {!h.hold && active ? <details className="report"><summary className="btn quiet"><Icon name="flag" />Report a mistake</summary><Form action={reportHorse} className="fields panel">{id}<label>What is wrong?<select name="reason" required defaultValue=""><option value="" disabled>Choose</option>{REPORT_REASONS.map(r => <option key={r}>{r}</option>)}</select></label><label>Details<input name="note" maxLength={400} /></label><p className="hint">Only admin sees this.</p><div><button>Send to admin</button></div></Form></details> : null}
    </div></article>
}
