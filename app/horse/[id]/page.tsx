import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ViewTransition, type ReactNode } from 'react'
import { Confirm } from '@/components/Confirm'
import { Contact } from '@/components/Contact'
import { Form } from '@/components/Form'
import { Icon } from '@/components/Icon'
import { Jump } from '@/components/Jump'
import { Pedigree } from '@/components/Pedigree'
import { Photos } from '@/components/Photos'
import { Portrait } from '@/components/Portrait'
import { ShareHorse } from '@/components/ShareHorse'
import { Story } from '@/components/Story'
import { Cards, DNA, Face, Mark, OWNER_SAYS, Owner, OwnerMark, showBorn, showDate } from '@/components/ui'
import { canEdit, canSee, isOwner, publicId } from '@/domain/access'
import { MIN_MARE_DAYS, MIN_STALLION_DAYS, ageOn, dueDate, kind, today, called, parentsLine } from '@/domain/breeding'
import { colourIn, later } from '@/domain/language'
import { cm } from '@/domain/height'
import { REPORT_REASONS } from '@/domain/reports'
import { SHOW_CLASSES, SHOW_RESULTS } from '@/domain/shows'
import { canStand, rupees } from '@/domain/stud'
import { decide } from '@/server/actions/approvals'
import { clearInFoal } from '@/server/actions/breeding'
import { addFile } from '@/server/actions/files'
import { cancelTransfer, claimHorse, undoSale } from '@/server/actions/ownership'
import { reportHorse } from '@/server/actions/reports'
import { removeParent } from '@/server/actions/parentage'
import { addShow, removeShow } from '@/server/actions/shows'
import { getMe } from '@/server/auth'
import { cardUrl } from '@/server/card'
import { getT, getWords } from '@/server/language'
import { db } from '@/server/db'
import { GENERATIONS } from '@/domain/relation'
import { breederOfHorse, ancestorsOf, filesOf, foalsOf, getHorse, ownersOf, parentsOf, pregnancyOf, showsOf } from '@/server/queries/horses'
import { joinedInto } from '@/server/queries/joins'
import { getPerson } from '@/server/queries/people'
import { siteUrl } from '@/server/site'

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ foals?: string | string[]; added?: string | string[] }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const h = await getHorse(+(await params).id)
  if (!h || h.hold) return { title: 'Horse' }
  const by = parentsLine(h)
  const description = `${kind(h)}, ${showBorn(h)}.${by ? ` By ${by}.` : ''} Owner: ${h.owner_farm || h.owner_name || 'not known'}. ${DNA[h.dna][1]}.`
  return { title: called(h), description, openGraph: { title: `${called(h)} · ${publicId(h.id)}`, description, url: `/horse/${h.id}`, images: [{ url: cardUrl(h, 'wide', 'en'), width: 1200, height: 630, alt: called(h) }] }, twitter: { card: 'summary_large_image' } }
}
export default async function HorsePage({ params, searchParams }: P) {
  const asked = await searchParams, foalsShown = asked.foals === 'all' ? 500 : 12
  const [h, me] = await Promise.all([getHorse(+(await params).id), getMe()])
  if (!h) { const into = await joinedInto(+(await params).id); if (into) redirect('/horse/' + into) }
  if (!h || !canSee(me, h)) notFound()
  const t = await getT(), active = me?.status === 'active', edit = active && canEdit(me, h), owner = active && isOwner(me, h), sql = db(), admin = active && me.role === 'admin'
  const [parents, nodes, foals, history, foal, photos, reports, lister, [move], [claim], shows, keeper, breeder, [sale]] = await Promise.all([parentsOf([h.id]), ancestorsOf(h.id, GENERATIONS), foalsOf(h.id, foalsShown), ownersOf(h.id), h.sex === 'female' ? pregnancyOf(h.id) : null, filesOf(h.id, 'photo'), edit ? filesOf(h.id, 'dna') : [],
    h.listed_by !== h.owner_id ? getPerson(h.listed_by) : null, edit ? sql<{ name: string; from_id: number }[]>`select p.name, t.from_id from transfers t join people p on p.id = t.to_id where horse_id = ${h.id}` : [], sql`select 1 from claims where horse_id = ${h.id}`, showsOf(h.id), h.owner_id ? getPerson(h.owner_id) : null, breederOfHorse(h.id), active ? sql<{ phone: string | null }[]>`select phone from sales where horse_id = ${h.id} and to_id = ${h.owner_id} and (by_id = ${me.id} or ${admin})` : []])
  const id = <input type="hidden" name="horse" value={h.id} />, url = `${siteUrl}/horse/${h.id}`, age = ageOn(h, today()), verified = foals[0]?.sure ?? 0, allFoals = foals[0]?.of ?? 0

  const proof = (role: 'sire' | 'dam'): ReactNode => {
    const l = parents.find(p => p.role === role), n = nodes.find(x => x.path === role[0])
    if (!l || !n) return <li key={role} className="none"><Icon name="dash" /><div><b>{t(role === 'sire' ? 'Sire not recorded' : 'Dam not recorded')}</b>{edit ? <Link href={`/horse/${h.id}/parent/${role}`}>{t(role === 'sire' ? 'Add sire' : 'Add dam')}</Link> : null}</div></li>
    const ask = `${t(role === 'sire' ? '{horse} is listed with {parent} as its sire. If you owned {parent} at that time, please check and verify it here:' : '{horse} is listed with {parent} as its dam. If you owned {parent} at that time, please check and verify it here:', { horse: h.name, parent: n.name })} ${url}`
    return <li key={role} className={l.status === 'verified' ? 'yes' : l.status === 'rejected' ? 'no' : 'none'}><Icon name={l.status === 'verified' ? 'check' : l.status === 'rejected' ? 'x' : 'dash'} /><div><b>{t(OWNER_SAYS[role][l.status])}</b>
      <span>{t(role === 'sire' ? 'Sire' : 'Dam')}: {n.held && !admin ? called(n, t) : <Link href={`/horse/${n.id}`} prefetch={false}>{called(n, t)}</Link>}{l.status === 'verified' ? '. ' + t('Confirmed by {name}', { name: l.approver_name ?? 'admin' }) : ''}</span>
      {l.status === 'pending' && edit ? <a className="wa" href={'https://wa.me/?text=' + encodeURIComponent(ask)} target="_blank" rel="noopener noreferrer"><Icon name="share" size={18} />{t('Ask the owner on WhatsApp')}</a> : null}
      {l.status === 'pending' && admin && !l.approver_member ? <Form action={decide}><input type="hidden" name="what" value={role} /><input type="hidden" name="id" value={h.id} /><input type="hidden" name="parent" value={n.id} /><div className="row"><button name="answer" value="yes">Verify</button><button className="quiet" name="answer" value="no">Reject</button></div></Form> : null}
      {edit && (l.status === 'pending' || admin || l.approver_id === me.id) && l.status !== 'rejected' ? <Confirm action={removeParent} className="link" label={t('Remove {name}', { name: n.name })} ask={t('Remove {name}?', { name: n.name })}>{id}<input type="hidden" name="role" value={role} /></Confirm> : null}
      {l.status === 'rejected' && edit ? <Link href={`/horse/${h.id}/parent/${role}`}>{t(role === 'sire' ? 'Choose another sire' : 'Choose another dam')}</Link> : null}</div></li>
  }
  const has = (r: string) => parents.find(p => p.role === r && p.status !== 'rejected')
  const todo: [boolean, string, string][] = [[true, later('Name and colour'), ''], [!!h.born, later('Birth date'), `/horse/${h.id}/edit`], [!!photos.length, later('Photo'), `/horse/${h.id}/edit#photos`], [!!has('sire'), later('Sire'), `/horse/${h.id}/parent/sire`], [!!has('dam'), later('Dam'), `/horse/${h.id}/parent/dam`], [h.dna !== 'none', later('DNA report'), '#dna']]
  const done = todo.filter(x => x[0]).length
  const contact = h.owner_contact && !owner ? <Contact phone={h.owner_contact} text={`${t(h.at_stud ? 'Hello, I would like to ask about a covering by {name}:' : 'Hello, I am asking about {name}:', { name: h.name })} ${url}`} /> : null
  const parts = ([[h.about, 'about', t('About')], [true, 'bloodline', t('Bloodline')], [foals.length, 'results', t('Results')], [shows.length || edit, 'shows', t('Show records')], [edit, 'dna', t('DNA report')], [true, 'details', t('Details')]] as const).filter(p => p[0]).map(p => [p[1], p[2]] as [string, string])
  return <article className="horse">
    {asked.added !== undefined && edit ? <div className="w"><p className="ok added" role="status"><Icon name="check" />{t('{name} has been added.', { name: h.name })}</p></div> : null}
    {h.hold ? <div className="w"><p className="note"><b>{t('Not public yet.')}</b> {h.hold} {t('Admin will check it')}</p></div> : null}
    <section className="lead"><ViewTransition name={`horse-${h.id}`} share="morph" default="none"><div className={photos.length ? 'pic photos' : 'pic'}>{photos.length ? <Photos photos={photos.map(p => p.id)} name={h.name} colour={h.colour} /> : <><Portrait h={h} big eager /><span className="nophoto">{t('Painting. No photo yet')}</span></>}</div></ViewTransition>
      <div className="leadtext"><p className="code">{publicId(h.id)}</p><h1>{called(h, t)}</h1><p className="what">{t(kind(h))}, {colourIn(t, h.colour, h.colour_name)}, {h.born ? t('born {date}', { date: showBorn(h, t) }) : t('birth date not known')}{h.height ? `, ${t('{n} inches', { n: h.height })}` : ''}</p>
        {keeper ? <Link className="keeper" href={`/farm/${keeper.id}`}><Face p={keeper} /><span><small>{t('Owner')}</small><b>{keeper.farm || keeper.name}</b><small>{[keeper.farm && keeper.name, keeper.member ? keeper.district || keeper.place : t('not registered')].filter(Boolean).join(', ')}</small></span><Icon name="next" size={18} /></Link> : <p className="own">{t('Owner')}: {t('Not known')}</p>}
        {lister ? <p className="own">{t('Listed by')}: <Owner {...lister} /></p> : null}
        {h.at_stud ? <div className="stud"><Mark look="yes">{t('Available for stud service')}</Mark><span>{t('Covering charge')}</span><b>{h.stud_fee ? rupees(h.stud_fee) : t('Ask the owner')}</b>{h.stud_note ? <span>{h.stud_note}</span> : null}</div> : null}
        {contact ? <div className="row wideonly">{contact}</div> : null}
        {!h.hold ? <div className="row"><ShareHorse key={h.id} card={cardUrl(h, 'story', (await getWords()).language)} file={`marwari-studbook-${h.id}.jpg`} title={called(h, t)} text={`${called(h, t)}, ${publicId(h.id)}`} url={url} /></div> : null}</div></section>
    {edit ? <section className="w"><div className="panel manage"><h2>{t('Manage this horse')}</h2>
      <div className="row"><Link className="ghost" href={`/horse/${h.id}/edit`}><Icon name="edit" />{t('Edit')}</Link><Link className="ghost" href={`/horse/${h.id}/edit#photos`}><Icon name="camera" />{t('Photos')}</Link>{(owner || admin) && canStand(h) ? <Link className="ghost" href={`/horse/${h.id}/stud`}><Icon name="rupee" />{t(h.at_stud ? 'Change stud service' : 'Offer stud service')}</Link> : null}
        {!move && !sale && !claim ? <Link className="ghost" href={`/horse/${h.id}/transfer`}><Icon name="move" />{t('Change owner')}</Link> : null}{(h.sex === 'male' ? !h.gelding : true) && (age === null || age >= (h.sex === 'male' ? MIN_STALLION_DAYS : MIN_MARE_DAYS)) ? <Link className="ghost" href={`/horse/${h.id}/coverings`}><Icon name="list" />{t('Covering register')}</Link> : null}{admin ? <Link className="ghost" href={`/duplicates?a=${h.id}`}><Icon name="pair" />Join a duplicate</Link> : null}{!foal && !h.late && h.sex === 'female' && (age === null || age >= MIN_MARE_DAYS) ? <Link className="ghost" href={`/horse/${h.id}/foal`}><Icon name="plus" />{t('Add in foal')}</Link> : null}</div>
      {done < todo.length ? <div className="strength"><div><h3>{t('{n} of {all} details added', { n: done, all: todo.length })}</h3><p>{t('A complete record is easier to trust.')}</p></div><div className="meter" aria-hidden="true">{todo.map(x => <i key={x[1]} className={x[0] ? 'on' : ''} />)}</div><div className="row">{todo.filter(x => !x[0]).map(x => x[2][0] === '#' ? <a key={x[1]} className="chip" href={x[2]}><Icon name="plus" size={16} />{t(x[1])}</a> : <Link key={x[1]} className="chip" href={x[2]}><Icon name="plus" size={16} />{t(x[1])}</Link>)}</div></div> : null}</div></section> : null}
    <section className="proofs" aria-label={t('What is verified')}><ul className="w">{proof('sire')}{proof('dam')}<li className={DNA[h.dna][0] === 'wait' ? 'none' : DNA[h.dna][0]}><Icon name={h.dna === 'verified' ? 'check' : h.dna === 'mismatch' ? 'x' : 'dash'} /><div><b>{t(DNA[h.dna][1])}</b><span>{t(h.dna === 'verified' ? 'Admin has checked the report' : h.dna === 'sent' ? 'Admin will check it' : h.dna === 'mismatch' ? 'The report does not fit these parents' : 'No report has been checked')}</span>{edit && h.dna === 'none' ? <a href="#dna">{t('Attach the report')}</a> : null}</div></li></ul></section>
    <Jump parts={parts} />
    <div className="w">
      {move ? <div className="panel"><p>{t('Waiting for {name} to accept this horse.', { name: move.name })}</p>{move.from_id === me!.id || admin ? <Form action={cancelTransfer}>{id}<button className="quiet">{t('Cancel transfer')}</button></Form> : null}</div> : null}
      {sale ? <div className="panel"><p>{t('{name} is the new owner and has not joined yet.', { name: h.owner_name! })}</p><div className="row">{sale.phone ? <a className="ghost" href={`https://wa.me/91${sale.phone}?text=${encodeURIComponent(t('{horse} is now in your name on Marwari Studbook. Register with this mobile number to receive it:', { horse: h.name }) + ` ${siteUrl}/register`)}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" />{t('Invite on WhatsApp')}</a> : null}
        <Confirm action={undoSale} ask={t('Undo the sale to {name}?', { name: h.owner_name! })} text={t('Undo the sale')} yes={t('Yes, undo')}>{id}</Confirm></div></div> : null}
      {foal ? <section className="panel infoal"><div><h2>{t('In foal to')} <Link href={`/horse/${foal.stallion_id}`}>{called({ name: foal.stallion, late: foal.late }, t)}</Link></h2><p>{t('Covered {date}', { date: showDate(foal.covered_on) })} <OwnerMark role="sire" status={foal.status} /></p></div><p className="due"><span>{t('Due about')}</span><b>{showDate(dueDate(foal.covered_on))}</b></p>{edit ? <div className="row"><Link className="btn quiet" href={`/horse/${h.id}/foal`}>{t('Update')}</Link><Form action={clearInFoal}>{id}<button className="quiet">{t('Remove')}</button></Form></div> : null}</section> : null}
      {active && !h.owner_member && !h.hold && !sale ? claim ? <p className="note">{t('An ownership claim is with admin.')}</p> : <div className="panel"><p>{h.owner_name ? t('The owner, {name}, has not joined yet.', { name: h.owner_name }) : t('The owner is not known.')} {t('Is it you?')}</p><Form action={claimHorse}>{id}<button className="quiet">{t('This is my horse')}</button></Form></div>
        : !me && !h.owner_member && !h.hold ? <p className="note">{t('Is this your horse? Join to claim it and confirm its foals.')} <Link href="/register">{t('Register')}</Link></p> : null}
      {h.about ? <section id="about"><h2>{t('About {name}', { name: h.name })}</h2><Story text={h.about} /></section> : null}
      <section id="bloodline"><h2>{t('Bloodline')}</h2><Pedigree id={h.id} name={h.name} nodes={[...nodes]} edit={edit} seeHeld={admin} />{h.hold ? null : <p><Link className="ghost" href={`/ask?h=${h.id}`} prefetch={false}><Icon name="ask" />{t('Ask about a bloodline')}</Link></p>}</section>
      {foals.length ? <section id="results"><h2>{t(allFoals === 1 ? 'Results: {n} foal' : 'Results: {n} foals', { n: allFoals })}</h2><p className="hint">{t(h.sex === 'male' ? '{n} verified by the stallion owner' : '{n} verified by the mare owner', { n: verified })}</p><Cards rows={foals} mark={k => <OwnerMark role={h.sex === 'male' ? 'sire' : 'dam'} status={(k as (typeof foals)[number]).link} />} />{allFoals > foals.length ? <p><Link className="btn quiet" href={`/horse/${h.id}?foals=all#results`} scroll={false}>{t('See all {n}', { n: allFoals })}</Link></p> : null}</section> : null}
      {shows.length || edit ? <section id="shows"><h2>{t('Show records')}</h2>{shows.length ? <ul className="wins">{shows.map(s => <li key={s.id}><Icon name="award" size={30} /><div><b>{t(s.result)}</b><span>{t(s.class)}</span><span>{[s.show, s.place, s.year].filter(Boolean).join(', ')}</span>
        <Mark look={s.status === 'verified' ? 'yes' : 'wait'}>{t(s.status === 'verified' ? 'Verified' : 'Not verified')}</Mark></div>{edit ? <Confirm action={removeShow} label={t('Remove {name}', { name: `${s.show} ${s.year}` })} ask={t('Remove {name}?', { name: `${s.show} ${s.year}` })}>{id}<input type="hidden" name="show" value={s.id} /></Confirm> : null}</li>)}</ul> : null}
        {edit ? <details><summary className="btn quiet"><Icon name="plus" />{t('Add a show record')}</summary><Form action={addShow} className="fields panel">{id}<label>{t('Name of the show')}<input name="show" required maxLength={80} placeholder="Marwari Horse Show" /></label><label>{t('City')}<input name="place" maxLength={60} /></label><label>{t('Year')}<input name="year" required inputMode="numeric" maxLength={4} /></label>
          <label>{t('Class')}<select name="class" required defaultValue=""><option value="" disabled>{t('Choose')}</option>{SHOW_CLASSES.map(c => <option key={c} value={c}>{t(c)}</option>)}</select></label><label>{t('Result')}<select name="result" required defaultValue=""><option value="" disabled>{t('Choose')}</option>{SHOW_RESULTS.map(c => <option key={c} value={c}>{t(c)}</option>)}</select></label><button>{t('Add show record')}</button></Form></details> : null}</section> : null}
      {edit ? <section id="dna"><h2>{t('DNA report')}</h2><p className="hint">{t('Only you and admin can open this file.')}</p>{reports.map((r, i) => <p key={r.id}><a href={`/file/${r.id}`}>{t('Open report')}{reports.length > 1 ? ' ' + (reports.length - i) : ''}</a></p>)}
        {h.dna !== 'verified' ? <Form action={addFile} className="fields">{id}<input type="hidden" name="kind" value="dna" /><label>{t('Attach a photo or PDF')}<input name="file" type="file" accept="image/*,application/pdf" required /></label><div><button className="quiet">{t('Send report')}</button></div></Form> : null}</section> : null}
      <section className="two" id="details"><div><h2>{t('Ownership history')}</h2><ol className="line">{history.map((o, i) => <li key={i}><b><Owner id={o.person_id} name={o.name} farm={o.farm} member={o.member} /></b><span>{t('{from} to {to}', { from: showDate(o.from_date, t), to: history[i + 1] ? showDate(history[i + 1].from_date, t) : t('now') })}</span></li>).reverse()}</ol></div>
        <div><h2>{t('Details')}</h2><dl className="facts"><dt>{t('Type')}</dt><dd>{t(kind(h))}</dd><dt>{t('Colour')}</dt><dd>{colourIn(t, h.colour, h.colour_name)}</dd>{h.height ? <><dt>{t('Height')}</dt><dd>{t('{n} inches ({cm} cm)', { n: h.height, cm: cm(h.height) })}{h.measured_on ? <small>{t('Measured on {date}', { date: showDate(h.measured_on) })}</small> : null}</dd></> : null}{h.at_place || h.owner_place ? <><dt>{t('Location')}</dt><dd>{h.at_place ? [h.at_address, h.at_place].filter(Boolean).join(', ') : h.owner_place}</dd></> : null}<dt>{t('Breeder')}</dt><dd>{breeder ? <Owner {...breeder} /> : t('Not known')}</dd><dt>{t('Markings')}</dt><dd>{h.markings || t('Not recorded')}</dd>{h.microchip && edit ? <><dt>{t('Microchip')}</dt><dd>{h.microchip} <small>{t('Only you and admin see this')}</small></dd></> : null}</dl></div></section>
      {!h.hold && active ? <details className="report"><summary className="btn quiet"><Icon name="flag" />{t('Report a mistake')}</summary><Form action={reportHorse} className="fields panel">{id}<label>{t('What is wrong?')}<select name="reason" required defaultValue=""><option value="" disabled>{t('Choose')}</option>{REPORT_REASONS.map(r => <option key={r} value={r}>{t(r)}</option>)}</select></label><label>{t('Details')}<input name="note" maxLength={400} /></label><p className="hint">{t('Only admin sees this.')}</p><div><button>{t('Send to admin')}</button></div></Form></details> : null}
    </div>
    {contact ? <div className="reach">{contact}</div> : null}</article>
}
