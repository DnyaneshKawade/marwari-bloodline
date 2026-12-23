import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ViewTransition, type ReactNode } from 'react'
import { Confirm } from '@/components/Confirm'
import { FollowButton, FollowProblem, FollowState } from '@/components/Follow'
import { Form } from '@/components/Form'
import { Icon } from '@/components/Icon'
import { Pedigree } from '@/components/Pedigree'
import { Photos } from '@/components/Photos'
import { Portrait } from '@/components/Portrait'
import { ProfileTop, type Count } from '@/components/Profile'
import { ShareHorse } from '@/components/ShareHorse'
import { Story } from '@/components/Story'
import { DNA, DnaMark, Face, Mark, OWNER_SAYS, Owner, OwnerMark, Tiles, showBorn, showDate } from '@/components/ui'
import { Tabs } from '@/components/Tabs'
import { canEdit, canSee, isOwner, publicId } from '@/domain/access'
import { MIN_MARE_DAYS, MIN_STALLION_DAYS, ageOn, ageShown, dueDate, kind, today, called, parentsLine } from '@/domain/breeding'
import { colourIn, later } from '@/domain/language'
import { cm } from '@/domain/height'
import { REPORT_REASONS } from '@/domain/reports'
import { KINDS, type Kind } from '@/domain/search'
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
import { breederOfHorse, ancestorsOf, filesOf, foalCounts, foalsOf, getHorse, ownersOf, parentsOf, pregnancyOf, showsOf, siblingHorses } from '@/server/queries/horses'
import { follows } from '@/server/queries/farm'
import { joinedInto } from '@/server/queries/joins'
import { getPerson } from '@/server/queries/people'
import { siteUrl } from '@/server/site'

/** So many foals, and brothers and sisters, come at once. The rest come when asked. */
const FEW = 12, KIN = 8
type P = { params: Promise<{ id: string }>; searchParams: Promise<{ foals?: string | string[]; added?: string | string[] }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const h = await getHorse(+(await params).id)
  if (!h || h.hold) return { title: 'Horse' }
  const by = parentsLine(h)
  const description = `${kind(h)}, ${showBorn(h)}.${by ? ` By ${by}.` : ''} Owner: ${h.owner_farm || h.owner_name || 'not known'}. ${DNA[h.dna][1]}.`
  return { title: called(h), description, openGraph: { title: `${called(h)} · ${publicId(h.id)}`, description, url: `/horse/${h.id}`, images: [{ url: cardUrl(h, 'wide', 'en'), width: 1200, height: 630, alt: called(h) }] }, twitter: { card: 'summary_large_image' } }
}
export default async function HorsePage({ params, searchParams }: P) {
  const asked = await searchParams
  const [h, me] = await Promise.all([getHorse(+(await params).id), getMe()])
  if (!h) { const into = await joinedInto(+(await params).id); if (into) redirect('/horse/' + into) }
  if (!h || !canSee(me, h)) notFound()
  const type = typeof asked.foals === 'string' && Object.hasOwn(KINDS, asked.foals) ? asked.foals as Kind : undefined, most = type || asked.foals === 'all' ? 500 : FEW
  const t = await getT(), active = me?.status === 'active', edit = active && canEdit(me, h), owner = active && isOwner(me, h), sql = db(), admin = active && me.role === 'admin'
  const [parents, nodes, foals, n, kin, history, foal, photos, reports, lister, [move], [claim], shows, keeper, followed, breeder, [sale]] = await Promise.all([parentsOf([h.id]), ancestorsOf(h.id, GENERATIONS), foalsOf(h.id, most, type), foalCounts(h.id), siblingHorses(h.id, KIN), ownersOf(h.id), h.sex === 'female' ? pregnancyOf(h.id) : null, filesOf(h.id, 'photo'), edit ? filesOf(h.id, 'dna') : [],
    h.listed_by !== h.owner_id ? getPerson(h.listed_by) : null, edit ? sql<{ name: string; from_id: number }[]>`select p.name, t.from_id from transfers t join people p on p.id = t.to_id where horse_id = ${h.id}` : [], sql`select 1 from claims where horse_id = ${h.id}`, showsOf(h.id), h.owner_id ? getPerson(h.owner_id) : null, me && h.owner_id ? follows(me.id, h.owner_id) : false, breederOfHorse(h.id), active ? sql<{ phone: string | null }[]>`select phone from sales where horse_id = ${h.id} and to_id = ${h.owner_id} and (by_id = ${me.id} or ${admin})` : []])
  const id = <input type="hidden" name="horse" value={h.id} />, path = `/horse/${h.id}`, url = siteUrl + path, age = ageOn(h, today()), years = ageShown(h, today()), wins = shows.filter(s => s.status === 'verified').length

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
  /** A parent in one short mark: the name, and whether its owner has confirmed it. */
  const parent = (role: 'sire' | 'dam') => {
    const l = parents.find(p => p.role === role), k = nodes.find(x => x.path === role[0]), word = t(role === 'sire' ? 'Sire' : 'Dam')
    if (!l || !k) return edit ? <Link className="mark wait" href={`${path}/parent/${role}`}><Icon name="plus" size={14} />{t(role === 'sire' ? 'Add sire' : 'Add dam')}</Link> : <span className="mark wait">{t(role === 'sire' ? 'Sire not recorded' : 'Dam not recorded')}</span>
    const look = l.status === 'verified' ? 'yes' : l.status === 'rejected' ? 'no' : 'wait', body = <><Icon name={look === 'yes' ? 'check' : look === 'no' ? 'x' : 'dash'} size={14} /><span>{word} <b>{called(k, t)}</b>{look === 'yes' ? <span className="sr"> {t('Verified')}</span> : <small> {t(look === 'no' ? 'Rejected' : 'Not verified')}</small>}</span></>
    return k.held && !admin ? <span className={'mark ' + look}>{body}</span> : <Link className={'mark ' + look} href={`/horse/${k.id}`} prefetch={false}>{body}</Link>
  }
  const hello = `${t(h.at_stud ? 'Hello, I saw {name} on Marwari Studbook and would like to ask about a covering.' : 'Hello, I saw {name} on Marwari Studbook.', { name: called(h, t) })} ${url}`
  const contact = owner ? null : h.owner_contact, unclaimed = !h.owner_member && !h.hold && !sale && !edit
  const share = { card: cardUrl(h, 'story', (await getWords()).language), file: `marwari-studbook-${h.id}.jpg`, title: called(h, t), text: `${called(h, t)}, ${publicId(h.id)}`, url }
  const counts: Count[] = [{ n: n.all.toLocaleString('en-IN'), name: t(n.all === 1 ? 'Foal' : 'Foals'), to: n.all ? '#results' : undefined }, { n: wins, name: t(wins === 1 ? 'Show win' : 'Show wins'), to: shows.length || edit ? '#shows' : undefined },
    ...years ? [{ n: years.n, name: t(years.unit === 'year' ? years.n === 1 ? 'Year old' : 'Years old' : years.n === 1 ? 'Month old' : 'Months old'), to: '#details' }] : h.born ? [{ n: h.born.slice(0, 4), name: t('Born'), to: '#details' }] : []]

  const pictures = <section>{photos.length ? <Photos photos={photos.map(p => p.id)} name={h.name} colour={h.colour} /> : null}{edit && photos.length < 2 ? <p className="addphoto"><Link className="ghost" href={`${path}/edit#photos`}><Icon name="camera" />{t('Add photo')}</Link></p> : null}</section>
  const bloodline = <><section><h2>{t('Bloodline')}</h2><Pedigree id={h.id} name={h.name} nodes={[...nodes]} edit={edit} seeHeld={admin} />{h.hold ? null : <p><Link className="ghost" href={`/ask?h=${h.id}`} prefetch={false}><Icon name="ask" />{t('Ask about a bloodline')}</Link></p>}</section>
    <section><h2>{t('What is verified')}</h2><ul className="proofs">{proof('sire')}{proof('dam')}<li className={DNA[h.dna][0] === 'wait' ? 'none' : DNA[h.dna][0]}><Icon name={h.dna === 'verified' ? 'check' : h.dna === 'mismatch' ? 'x' : 'dash'} /><div><b>{t(DNA[h.dna][1])}</b><span>{t(h.dna === 'verified' ? 'Admin has checked the report' : h.dna === 'sent' ? 'Admin will check it' : h.dna === 'mismatch' ? 'The report does not fit these parents' : 'No report has been checked')}</span>{edit && h.dna === 'none' ? <a href="#dna">{t('Attach the report')}</a> : null}</div></li></ul></section>
    {kin.length ? <section id="siblings"><h2>{t('Brothers and sisters')} <small>{kin[0].of.toLocaleString('en-IN')}</small></h2><Tiles later rows={kin} note={k => <small>{t(k.shared === 2 ? 'Same sire and dam' : k.by === 'sire' ? 'Same sire' : 'Same dam')}</small>} />
      {kin[0].of > kin.length ? <div className="row">{nodes.filter(k => k.path.length === 1 && k.status !== 'rejected' && !k.held).map(k => <Link key={k.path} className="btn quiet" href={`/horse/${k.id}?foals=all#results`} prefetch={false}>{t('All foals of {name}', { name: called(k, t) })}</Link>)}</div> : null}</section> : null}</>
  const other = (k: (typeof foals)[number]) => { const he = h.sex === 'male', name = he ? k.dam_name : k.sire_name; return name ? `${t(he ? 'Dam' : 'Sire')} ${called({ name, late: he ? k.dam_late : k.sire_late }, t)}` : '' }
  const results = <section><h2>{t(n.all === 1 ? 'Results: {n} foal' : 'Results: {n} foals', { n: n.all })}</h2><p className="hint">{t(h.sex === 'male' ? '{n} verified by the stallion owner' : '{n} verified by the mare owner', { n: n.sure })}</p>
    {n.all > FEW ? <nav className="row" aria-label={t('Type')}>{([undefined, ...Object.keys(KINDS) as Kind[]]).filter(k => !k || n[k]).map(k => <Link key={k ?? 'all'} className="chip" scroll={false} replace prefetch={false} aria-current={k === type ? 'true' : undefined} href={`${path}${k ? '?foals=' + k : ''}#results`}>{t(k ? KINDS[k] : 'All')} {n[k ?? 'all']}</Link>)}</nav> : null}
    <Tiles later rows={foals} note={k => <>{other(k) ? <small>{other(k)}</small> : null}<small className={k.link === 'verified' ? 'good' : 'open'}>{t(k.link === 'verified' ? 'Verified' : 'Not verified')}</small></>} />
    {!type && n.all > foals.length ? <p><Link className="btn quiet" href={`${path}?foals=all#results`} scroll={false} replace>{t('See all {n}', { n: n.all })}</Link></p> : null}</section>
  const records = <section><h2>{t('Show records')}</h2>{shows.length ? <ul className="wins">{shows.map(s => <li key={s.id}><Icon name="award" size={30} /><div><b>{t(s.result)}</b><span>{t(s.class)}</span><span>{[s.show, s.place, s.year].filter(Boolean).join(', ')}</span>
        <Mark look={s.status === 'verified' ? 'yes' : 'wait'}>{t(s.status === 'verified' ? 'Verified' : 'Not verified')}</Mark></div>{edit ? <Confirm action={removeShow} label={t('Remove {name}', { name: `${s.show} ${s.year}` })} ask={t('Remove {name}?', { name: `${s.show} ${s.year}` })}>{id}<input type="hidden" name="show" value={s.id} /></Confirm> : null}</li>)}</ul> : null}
        {edit ? <details><summary className="btn quiet"><Icon name="plus" />{t('Add a show record')}</summary><Form action={addShow} className="fields panel">{id}<label>{t('Name of the show')}<input name="show" required maxLength={80} placeholder="Marwari Horse Show" /></label><label>{t('City')}<input name="place" maxLength={60} /></label><label>{t('Year')}<input name="year" required inputMode="numeric" maxLength={4} /></label>
          <label>{t('Class')}<select name="class" required defaultValue=""><option value="" disabled>{t('Choose')}</option>{SHOW_CLASSES.map(c => <option key={c} value={c}>{t(c)}</option>)}</select></label><label>{t('Result')}<select name="result" required defaultValue=""><option value="" disabled>{t('Choose')}</option>{SHOW_RESULTS.map(c => <option key={c} value={c}>{t(c)}</option>)}</select></label><button>{t('Add show record')}</button></Form></details> : null}</section>
  const place = keeper ? [keeper.farm && keeper.name, keeper.member ? keeper.district || keeper.place : t('not registered')].filter(Boolean).join(', ') : ''
  const claimBox = active && !h.owner_member && !h.hold && !sale ? claim ? <p className="note">{t('An ownership claim is with admin.')}</p> : <div className="panel"><p>{h.owner_name ? t('The owner, {name}, has not joined yet.', { name: h.owner_name }) : t('The owner is not known.')} {t('Is it you?')}</p><Form action={claimHorse}>{id}<button className="quiet">{t('This is my horse')}</button></Form></div>
        : !me && !h.owner_member && !h.hold ? <p className="note">{t('Is this your horse? Join to claim it and confirm its foals.')} <Link href="/register">{t('Register')}</Link></p> : null
  const owners = <>{claimBox}<section><h2>{t('Owner now')}</h2>{keeper ? <FollowState key={keeper.id} farm={keeper.id} on={followed} count={0}><div className="keeper"><Face p={keeper} /><span><Link href={`/farm/${keeper.id}`}>{keeper.farm || keeper.name}</Link><small>{place}</small></span>{me?.id === keeper.id ? null : <FollowButton member={!!me} />}</div><FollowProblem /></FollowState> : <p>{t('Not known')}</p>}
      {lister ? <p className="own">{t('Listed by')}: <Owner {...lister} /></p> : null}</section>
    <section><h2>{t('Ownership history')}</h2><ol className="line">{history.map((o, i) => <li key={i}><b><Owner id={o.person_id} name={o.name} farm={o.farm} member={o.member} /></b><span>{t('{from} to {to}', { from: showDate(o.from_date, t), to: history[i + 1] ? showDate(history[i + 1].from_date, t) : t('now') })}</span></li>).reverse()}</ol></section>
    <section><h2>{t('Breeder')}</h2><p className="breeder">{breeder ? <Owner {...breeder} /> : t('Not known')}</p></section></>
  const details = <>{h.about ? <section id="about"><h2>{t('About {name}', { name: h.name })}</h2><Story text={h.about} /></section> : null}
    {foal ? <section id="infoal" className="panel infoal"><div><h2>{t('In foal to')} <Link href={`/horse/${foal.stallion_id}`}>{called({ name: foal.stallion, late: foal.late }, t)}</Link></h2><p>{t('Covered {date}', { date: showDate(foal.covered_on) })} <OwnerMark role="sire" status={foal.status} /></p></div><p className="due"><span>{t('Due about')}</span><b>{showDate(dueDate(foal.covered_on))}</b></p>{edit ? <div className="row"><Link className="btn quiet" href={`/horse/${h.id}/foal`}>{t('Update')}</Link><Form action={clearInFoal}>{id}<button className="quiet">{t('Remove')}</button></Form></div> : null}</section> : null}
    <section><h2>{t('Details')}</h2><dl className="facts"><dt>{t('Type')}</dt><dd>{t(kind(h))}</dd><dt>{t('Colour')}</dt><dd>{colourIn(t, h.colour, h.colour_name)}</dd>{h.height ? <><dt>{t('Height')}</dt><dd>{t('{n} inches ({cm} cm)', { n: h.height, cm: cm(h.height) })}{h.measured_on ? <small>{t('Measured on {date}', { date: showDate(h.measured_on) })}</small> : null}</dd></> : null}{h.at_place || h.owner_place ? <><dt>{t('Location')}</dt><dd>{h.at_place ? [h.at_address, h.at_place].filter(Boolean).join(', ') : h.owner_place}</dd></> : null}<dt>{t('Markings')}</dt><dd>{h.markings || t('Not recorded')}</dd>{h.microchip && edit ? <><dt>{t('Microchip')}</dt><dd>{h.microchip} <small>{t('Only you and admin see this')}</small></dd></> : null}</dl></section>
    {edit ? <section id="dna"><h2>{t('DNA report')}</h2><p className="hint">{t('Only you and admin can open this file.')}</p>{reports.map((r, i) => <p key={r.id}><a href={`/file/${r.id}`}>{t('Open report')}{reports.length > 1 ? ' ' + (reports.length - i) : ''}</a></p>)}
        {h.dna !== 'verified' ? <Form action={addFile} className="fields">{id}<input type="hidden" name="kind" value="dna" /><label>{t('Attach a photo or PDF')}<input name="file" type="file" accept="image/*,application/pdf" required /></label><div><button className="quiet">{t('Send report')}</button></div></Form> : null}</section> : null}
    {!h.hold && active ? <details className="report"><summary className="btn quiet"><Icon name="flag" />{t('Report a mistake')}</summary><Form action={reportHorse} className="fields panel">{id}<label>{t('What is wrong?')}<select name="reason" required defaultValue=""><option value="" disabled>{t('Choose')}</option>{REPORT_REASONS.map(r => <option key={r} value={r}>{t(r)}</option>)}</select></label><label>{t('Details')}<input name="note" maxLength={400} /></label><p className="hint">{t('Only admin sees this.')}</p><div><button>{t('Send to admin')}</button></div></Form></details> : null}</>
  const tabs = ([[photos.length || edit, 'photos', t('Photos'), pictures], [true, 'bloodline', t('Bloodline'), bloodline], [n.all, 'results', t('Results'), results], [shows.length || edit, 'shows', t('Shows'), records], [true, 'owner', t('Owner'), owners], [true, 'details', t('Details'), details]] as const).filter(x => x[0]).map(([, id, name, body]) => ({ id, name, body }))

  return <article className="w page horse">
    {asked.added !== undefined && edit ? <p className="ok added" role="status"><Icon name="check" />{t('{name} has been added.', { name: h.name })}</p> : null}
    {h.hold ? <p className="note"><b>{t('Not public yet.')}</b> {h.hold} {t('Admin will check it')}</p> : null}
    <ProfileTop counts={counts} picture={<ViewTransition name={`horse-${h.id}`} share="morph" default="none"><span className="face"><Portrait h={{ ...h, photo: photos[0]?.id ?? null }} eager /></span></ViewTransition>} />
    <div className="proname"><div><h1>{called(h, t)}</h1><p className="what">{[t(kind(h)), colourIn(t, h.colour, h.colour_name), publicId(h.id)].join(' · ')}</p></div>{edit || h.hold ? null : <ShareHorse key={h.id} {...share} round />}</div>
    {keeper ? <Link className="ownline" href={`/farm/${keeper.id}`}><Face p={keeper} /><span>{t('Owner')} <b>{keeper.farm || keeper.name}</b>{keeper.member ? null : ` (${t('not registered')})`}</span></Link> : <p className="own">{t('Owner')}: {t('Not known')}</p>}
    <div className="marks">{parent('sire')}{parent('dam')}<DnaMark h={h} /></div>
    {photos.length ? null : <p className="hint">{t('Painting. No photo yet')}</p>}
    {h.at_stud ? <div className="offer"><p><b>{t('Available for stud service')}</b><strong>{h.stud_fee ? rupees(h.stud_fee) : t('Ask the owner')}</strong></p>{h.stud_note ? <p>{h.stud_note}</p> : null}</div> : null}
    {foal ? <a className="offer" href="#infoal"><p><b>{t('In foal to {name}', { name: called({ name: foal.stallion, late: foal.late }, t) })}</b><strong>{t('Due {date}', { date: showDate(dueDate(foal.covered_on)) })}</strong></p></a> : null}
    {contact || edit || unclaimed ? <div className="proacts">{contact ? <><a className="btn" href={`https://wa.me/91${contact}?text=${encodeURIComponent(hello)}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" />{t('Message')}</a><a className="ghost" href={`tel:+91${contact}`}><Icon name="phone" />{t('Call')}</a></> : null}
      {edit ? <><Link className="ghost" href={`${path}/edit`}><Icon name="edit" />{t('Edit')}</Link>{h.hold ? null : <ShareHorse key={h.id} {...share} />}</> : null}
      {unclaimed ? <a className="ghost" href="#owner">{t('Is this your horse?')}</a> : null}</div> : null}
      {move ? <div className="panel"><p>{t('Waiting for {name} to accept this horse.', { name: move.name })}</p>{move.from_id === me!.id || admin ? <Form action={cancelTransfer}>{id}<button className="quiet">{t('Cancel transfer')}</button></Form> : null}</div> : null}
      {sale ? <div className="panel"><p>{t('{name} is the new owner and has not joined yet.', { name: h.owner_name! })}</p><div className="row">{sale.phone ? <a className="ghost" href={`https://wa.me/91${sale.phone}?text=${encodeURIComponent(t('{horse} is now in your name on Marwari Studbook. Register with this mobile number to receive it:', { horse: h.name }) + ` ${siteUrl}/register`)}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" />{t('Invite on WhatsApp')}</a> : null}
        <Confirm action={undoSale} ask={t('Undo the sale to {name}?', { name: h.owner_name! })} text={t('Undo the sale')} yes={t('Yes, undo')}>{id}</Confirm></div></div> : null}
    {edit ? <details className="panel manage"><summary><Icon name="settings" />{t('Manage this horse')}{done < todo.length ? <small>{t('{n} of {all} details added', { n: done, all: todo.length })}</small> : null}</summary>
      <div className="row"><Link className="ghost" href={`/horse/${h.id}/edit#photos`}><Icon name="camera" />{t('Photos')}</Link>{(owner || admin) && canStand(h) ? <Link className="ghost" href={`/horse/${h.id}/stud`}><Icon name="rupee" />{t(h.at_stud ? 'Change stud service' : 'Offer stud service')}</Link> : null}
        {!move && !sale && !claim ? <Link className="ghost" href={`/horse/${h.id}/transfer`}><Icon name="move" />{t('Change owner')}</Link> : null}{(h.sex === 'male' ? !h.gelding : true) && (age === null || age >= (h.sex === 'male' ? MIN_STALLION_DAYS : MIN_MARE_DAYS)) ? <Link className="ghost" href={`/horse/${h.id}/coverings`}><Icon name="list" />{t('Covering register')}</Link> : null}{admin ? <Link className="ghost" href={`/duplicates?a=${h.id}`}><Icon name="pair" />Join a duplicate</Link> : null}{!foal && !h.late && h.sex === 'female' && (age === null || age >= MIN_MARE_DAYS) ? <Link className="ghost" href={`/horse/${h.id}/foal`}><Icon name="plus" />{t('Add in foal')}</Link> : null}</div>
      {done < todo.length ? <div className="strength"><div><h3>{t('{n} of {all} details added', { n: done, all: todo.length })}</h3><p>{t('A complete record is easier to trust.')}</p></div><div className="meter" aria-hidden="true">{todo.map(x => <i key={x[1]} className={x[0] ? 'on' : ''} />)}</div><div className="row">{todo.filter(x => !x[0]).map(x => x[2][0] === '#' ? <a key={x[1]} className="chip" href={x[2]}><Icon name="plus" size={16} />{t(x[1])}</a> : <Link key={x[1]} className="chip" href={x[2]}><Icon name="plus" size={16} />{t(x[1])}</Link>)}</div></div> : null}</details> : null}
    <Tabs key={h.id} tabs={tabs} label={called(h, t)} /></article>
}
