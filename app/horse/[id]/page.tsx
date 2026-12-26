import { WhichShow } from '@/components/WhichShow'
import { begunFairs } from '@/server/queries/fairs'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { Confirm } from '@/components/Confirm'
import { Enough } from '@/components/Enough'
import { FollowButton, FollowProblem, FollowState } from '@/components/Follow'
import { FoalsReport } from '@/components/FoalsReport'
import { Form } from '@/components/Form'
import { Icon } from '@/components/Icon'
import { Pedigree } from '@/components/Pedigree'
import { Updates } from '@/components/Updates'
import { lookedAt } from '@/server/queries/attention'
import { postsOf } from '@/server/queries/posts'
import { Videos } from '@/components/Videos'
import { videosOf } from '@/server/queries/videos'
import { Photos } from '@/components/Photos'
import { Back } from '@/components/Back'
import { ground, Pic } from '@/components/Pic'
import { ProfileTop, type Count } from '@/components/Profile'
import { SaveButton, SavedLine } from '@/components/Save'
import { Reach } from '@/components/Reach'
import { ShareHorse } from '@/components/ShareHorse'
import { ShortHorse } from '@/components/ShortHorse'
import { Showcase } from '@/components/Showcase'
import { Story } from '@/components/Story'
import { AdminTag, DNA, fill, DnaMark, Face, FarmTick, Mark, OWNER_SAYS, Owner, OwnerMark, ReportLink, Tiles, showDate } from '@/components/ui'
import { Tabs } from '@/components/Tabs'
import { canEdit, canSee, isOwner, mayChangeParent, publicId, seesHorse } from '@/domain/access'
import { ageShown, dueDate, kind, today, called, titled, parentsLine } from '@/domain/breeding'
import { coatIn, colourIn } from '@/domain/language'
import { cm } from '@/domain/height'
import { momentsOf } from '@/domain/moments'
import { REPORT_REASONS } from '@/domain/reports'
import { KINDS, type Kind } from '@/domain/search'
import { SHOW_CLASSES, SHOW_RESULTS } from '@/domain/shows'
import { horseSteps } from '@/domain/steps'
import { rupees } from '@/domain/stud'
import { decide } from '@/server/actions/approvals'
import { clearInFoal } from '@/server/actions/breeding'
import { cancelTransfer, claimHorse, undoSale } from '@/server/actions/ownership'
import { reportHorse } from '@/server/actions/reports'
import { removeParent } from '@/server/actions/parentage'
import { addShow, removeShow } from '@/server/actions/shows'
import { getMe } from '@/server/auth'
import { cardUrl } from '@/server/card'
import { MAX_PHOTOS } from '@/domain/photos'
import { mayOpen } from '@/server/limits'
import { getT, getWords } from '@/server/language'
import { db } from '@/server/db'
import { GENERATIONS, ancestorName } from '@/domain/relation'
import { breederOfHorse, ancestorsOf, filesOf, foalCounts, foalReport, foalsOf, getHorse, openReport, ownersOf, parentsOf, pregnancyOf, showsOf, siblingHorses } from '@/server/queries/horses'
import { follows } from '@/server/queries/farm'
import { changesOf } from '@/server/queries/log'
import { isFirstHorse } from '@/server/queries/progress'
import { joinedInto } from '@/server/queries/joins'
import { savedBy } from '@/server/queries/feed'
import { getPerson, isAdminId } from '@/server/queries/people'
import { horsePath, isShared, shareCode } from '@/server/share'
import { siteUrl } from '@/server/site'

/** So many foals, and brothers and sisters, come at once. The rest come when asked. */
const FEW = 12, KIN = 8, NEWEST = 5
type P = { params: Promise<{ id: string }>; searchParams: Promise<{ foals?: string | string[]; added?: string | string[]; shared?: string | string[]; s?: string | string[] }> }
export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const h = await getHorse(+(await params).id), { s } = await searchParams, code = h && typeof s === 'string' && await isShared(h.id, s) ? s : ''
  if (!h || h.hold || !code && !await mayOpen('horse', String(h.id))) return { title: 'Horse' }
  // Apps that preview a link are visitors too, so this says no more than the short page.
  const by = parentsLine(h), description = `${[kind(h), coatIn(s => s, h)].filter(Boolean).join(', ')}.${by ? ` By ${by}.` : ''}`
  return { title: called(h), description, openGraph: { title: `${called(h)} · ${publicId(h.id)}`, description, url: horsePath(h.id, code), images: [{ url: cardUrl(h, 'wide', 'en'), width: 1200, height: 630, alt: called(h) }] }, twitter: { card: 'summary_large_image' } }
}
export default async function HorsePage({ params, searchParams }: P) {
  const asked = await searchParams
  const [h, me] = await Promise.all([getHorse(+(await params).id), getMe()])
  if (!h) { const into = await joinedInto(+(await params).id); if (into) redirect('/horse/' + into) }
  if (!h || !canSee(me, h)) notFound()
  // A shared link opens this one horse only, so it does not count towards the limit. Many phones in India share one address.
  if (!h.hold && (!me || !seesHorse(me, h)) && await isShared(h.id, asked.s)) return <Showcase h={h} />
  if (!(me && isOwner(me, h)) && !await mayOpen('horse', String(h.id))) return <Enough next={`/horse/${h.id}`} />
  if (!me || !seesHorse(me, h)) return <ShortHorse h={h} />
  const type = typeof asked.foals === 'string' && Object.hasOwn(KINDS, asked.foals) ? asked.foals as Kind : undefined, most = type || asked.foals === 'all' ? 500 : FEW
  const t = await getT(), active = me.status === 'active', edit = active && canEdit(me, h), owner = active && isOwner(me, h), sql = db(), admin = active && me.role === 'admin'
  const [parents, nodes, foals, n, report, kin, history, foal, photos, lister, [move], [claim], shows, keeper, followed, breeder, [sale], changes, fairs, videos, posts, looks, dnaReport, saves] = await Promise.all([parentsOf([h.id]), ancestorsOf(h.id, GENERATIONS), foalsOf(h.id, most, type), foalCounts(h.id), foalReport(h.id), siblingHorses(h.id, KIN), ownersOf(h.id), h.sex === 'female' ? pregnancyOf(h.id) : null, filesOf(h.id, 'photo'),
    h.listed_by !== h.owner_id ? getPerson(h.listed_by) : null, edit ? sql<{ name: string; from_id: number }[]>`select p.name, t.from_id from transfers t join people p on p.id = t.to_id where horse_id = ${h.id}` : [], sql`select 1 from claims where horse_id = ${h.id}`, showsOf(h.id), h.owner_id ? getPerson(h.owner_id) : null, h.owner_id ? follows(me.id, h.owner_id) : false, breederOfHorse(h.id), active ? sql<{ phone: string | null }[]>`select phone from sales where horse_id = ${h.id} and to_id = ${h.owner_id} and (by_id = ${me.id} or ${admin})` : [], changesOf(h.id), edit ? begunFairs(today()) : [], videosOf({ horse: h.id }), postsOf(h.id, me.id), owner && !h.hold ? lookedAt(h.id, me.id) : 0, openReport(h), savedBy(h.id)])
  const id = <input type="hidden" name="horse" value={h.id} />, path = `/horse/${h.id}`, code = await shareCode(h.id), url = siteUrl + horsePath(h.id, code), years = ageShown(h, today()), wins = shows.filter(s => s.status === 'verified').length

  const proof = (role: 'sire' | 'dam'): ReactNode => {
    const l = parents.find(p => p.role === role), n = nodes.find(x => x.path === role[0])
    // Nobody knows this parent, but somebody named those behind it.
    const behind = l ? [] : nodes.filter(x => x.path[0] === role[0] && x.path.length < 5 && !nodes.some(y => y !== x && x.path.startsWith(y.path)))
    if (!l || !n) return <li key={role} className="none"><Icon name="dash" /><div><b>{t(role === 'sire' ? 'Sire not recorded' : 'Dam not recorded')}</b>{behind.map(x => <span key={x.path}>{ancestorName(t, x.path)}: {x.held && !admin ? called(x, t) : <Link href={`/horse/${x.id}`} prefetch={false}>{called(x, t)}</Link>}{edit ? <> <Link href={`${path}/behind/${x.path}`}>{t('Change')}<span className="sr"> {ancestorName(t, x.path)}</span></Link></> : null}</span>)}{edit ? <Link href={`/horse/${h.id}/parent/${role}`}>{t(role === 'sire' ? 'Add sire' : 'Add dam')}</Link> : null}</div></li>
    const ask = `${t(role === 'sire' ? '{horse} is listed with {parent} as its sire. If you owned {parent} at that time, please check and verify it here:' : '{horse} is listed with {parent} as its dam. If you owned {parent} at that time, please check and verify it here:', { horse: h.name, parent: n.name })} ${url}`
    return <li key={role} className={l.status === 'verified' ? 'yes' : l.status === 'rejected' ? 'no' : 'none'}><Icon name={l.status === 'verified' ? 'check' : l.status === 'rejected' ? 'x' : 'dash'} /><div><b>{t(OWNER_SAYS[role][l.status])}</b>
      <span>{t(role === 'sire' ? 'Sire' : 'Dam')}: {n.held && !admin ? called(n, t) : <Link href={`/horse/${n.id}`} prefetch={false}>{called(n, t)}</Link>}{l.status === 'verified' ? '. ' + t('Confirmed by {name}', { name: l.approver_name ?? 'admin' }) : ''}</span>
      {l.status === 'pending' && edit ? <a className="wa" href={'https://wa.me/?text=' + encodeURIComponent(ask)} target="_blank" rel="noopener noreferrer"><Icon name="share" size={18} />{t('Ask the owner on WhatsApp')}</a> : null}
      {l.status === 'pending' && admin && !l.approver_member ? <Form action={decide}><input type="hidden" name="what" value={role} /><input type="hidden" name="id" value={h.id} /><input type="hidden" name="parent" value={n.id} /><div className="row"><button name="answer" value="yes">Verify</button><button className="quiet" name="answer" value="no">Reject</button></div></Form> : null}
      {edit && mayChangeParent(me, l) && l.status !== 'rejected' ? <><Link href={`${path}/parent/${role}`}>{t('Change')}<span className="sr"> {t(role === 'sire' ? 'Sire' : 'Dam')}</span></Link><Confirm action={removeParent} className="link" label={t('Remove {name}', { name: n.name })} ask={t('Remove {name}?', { name: n.name })}>{id}<input type="hidden" name="role" value={role} /></Confirm></> : null}
      {l.status === 'rejected' && edit ? <Link href={`/horse/${h.id}/parent/${role}`}>{t(role === 'sire' ? 'Choose another sire' : 'Choose another dam')}</Link> : null}</div></li>
  }
  const has = (r: string) => parents.some(p => p.role === r && p.status !== 'rejected'), steps = horseSteps(h, { photo: !!photos.length, sire: has('sire'), dam: has('dam') }), done = steps.filter(x => x.done).length
  /** A parent inside the sentence: the name, and whether its owner has confirmed it. */
  const parent = (role: 'sire' | 'dam') => {
    const l = parents.find(p => p.role === role), k = nodes.find(x => x.path === role[0])
    if (!l || !k) return null
    return <>{k.held && !admin ? <b>{called(k, t)}</b> : <Link href={`/horse/${k.id}`} prefetch={false}>{called(k, t)}</Link>}{l.status === 'verified' ? <span className="farmtick"><Icon name="check" size={12} /><span className="sr"> {t('Verified')}</span></span> : <small> ({t(l.status === 'rejected' ? 'Rejected' : 'Not verified')})</small>}</>
  }
  const hello = `${t(h.for_sale && !h.at_stud ? 'Hello, I saw {name} on Marwari Studbook and would like to ask about buying this horse.' : h.at_stud ? 'Hello, I saw {name} on Marwari Studbook and would like to ask about a covering.' : 'Hello, I saw {name} on Marwari Studbook.', { name: called(h, t) })} ${siteUrl}${path}`
  const reach = active && !owner && h.owner_id && h.owner_contact ? h.owner_id : null, unclaimed = !h.owner_member && !h.hold && !sale && !edit
  const added = asked.added !== undefined && edit, first = added && !h.hold && me.role !== 'admin' && await isFirstHorse(me.id), sire = added && !h.hold ? nodes.find(x => x.path === 's' && x.status !== 'rejected' && !x.held) : undefined, his = sire ? (await foalCounts(sire.id)).all : 0
  const { language } = await getWords(), news = edit && !h.hold ? momentsOf(h, shows, today()) : []
  const share = { card: cardUrl(h, 'story', language, code), file: `marwari-studbook-${h.id}.jpg`, title: called(h, t), text: `${called(h, t)}, ${publicId(h.id)}`, url }
  const counts: Count[] = [{ n: n.all.toLocaleString('en-IN'), name: t(n.all === 1 ? 'Foal' : 'Foals'), to: n.all ? '#results' : undefined }, { n: wins, name: t(wins === 1 ? 'Show win' : 'Show wins'), to: shows.length || edit ? '#shows' : undefined }, { n: saves.toLocaleString('en-IN'), name: t('Saved') }]

  const pictures = <section>{photos.length ? <Photos photos={photos.map(p => ({ id: p.id, side: p.side }))} name={h.name} colour={h.colour} /> : <><Pic h={h} big className="onlypic" /><p className="hint">{t('Painting. No photo yet')}</p></>}{edit && photos.length < 2 ? <p className="addphoto"><Link className="ghost" href={`${path}/edit#photos`}><Icon name="camera" />{t('Add photo')}</Link></p> : null}<Videos urls={videos.map(v => v.url)} /></section>
  const bloodline = <><section><h2>{t('Bloodline')}</h2><Pedigree id={h.id} name={h.name} nodes={[...nodes]} edit={edit} seeHeld={admin} />{h.hold ? null : <p><Link className="ghost" href={`/ask?h=${h.id}`} prefetch={false}><Icon name="ask" />{t('Ask about a bloodline')}</Link></p>}</section>
    <section><h2>{t('What is verified')}</h2><ul className="proofs">{proof('sire')}{proof('dam')}<li className={DNA[h.dna][0] === 'wait' ? 'none' : DNA[h.dna][0]}><Icon name={h.dna === 'verified' ? 'check' : h.dna === 'mismatch' ? 'x' : 'dash'} /><div><b>{t(DNA[h.dna][1])}</b><span>{t(h.dna === 'verified' ? 'Admin has checked the report' : h.dna === 'sent' ? 'Admin will check it' : h.dna === 'mismatch' ? 'The report does not fit these parents' : 'No report has been checked')}</span>{edit && h.dna === 'none' ? <Link href={`${path}/edit#dna`}>{t('Attach the report')}</Link> : null}{dnaReport ? <a href={`/file/${dnaReport}`} target="_blank" rel="noopener noreferrer">{t('Open report')}</a> : null}</div></li></ul></section>
    {kin.length ? <section id="siblings"><h2>{t('Brothers and sisters')} <small>{kin[0].of.toLocaleString('en-IN')}</small></h2><Tiles later rows={kin} note={k => <small>{t(k.shared === 2 ? 'Same sire and dam' : k.by === 'sire' ? 'Same sire' : 'Same dam')}</small>} />
      {kin[0].of > kin.length ? <div className="row">{nodes.filter(k => k.path.length === 1 && k.status !== 'rejected' && !k.held).map(k => <Link key={k.path} className="btn quiet" href={`/horse/${k.id}?foals=all#results`} prefetch={false}>{t('All foals of {name}', { name: called(k, t) })}</Link>)}</div> : null}</section> : null}</>
  const other = (k: (typeof foals)[number]) => { const he = h.sex === 'male', name = he ? k.dam_name : k.sire_name; return name ? `${t(he ? 'Dam' : 'Sire')} ${called({ name, late: he ? k.dam_late : k.sire_late }, t)}` : '' }
  const results = !n.all ? <p className="hint">{t('No foals recorded yet.')}</p> : <section><h2>{t(n.all === 1 ? 'Results: {n} foal' : 'Results: {n} foals', { n: n.all })}</h2><p className="hint">{t(h.sex === 'male' ? '{n} verified by the stallion owner' : '{n} verified by the mare owner', { n: n.sure })}</p>
    {n.all > FEW ? <nav className="row" aria-label={t('Type')}>{([undefined, ...Object.keys(KINDS) as Kind[]]).filter(k => !k || n[k]).map(k => <Link key={k ?? 'all'} className="chip" scroll={false} replace prefetch={false} aria-current={k === type ? 'true' : undefined} href={`${path}${k ? '?foals=' + k : ''}#results`}>{t(k ? KINDS[k] : 'All')} {n[k ?? 'all']}</Link>)}</nav> : null}
    <Tiles later rows={foals} note={k => <>{other(k) ? <small>{other(k)}</small> : null}<small className={k.link === 'verified' ? 'good' : 'open'}>{t(k.link === 'verified' ? 'Verified' : 'Not verified')}</small></>} />
    {!type && n.all > foals.length ? <p><Link className="btn quiet" href={`${path}?foals=all#results`} scroll={false} replace>{t('See all {n}', { n: n.all })}</Link></p> : null}
    {n.all > 2 || report.won ? <FoalsReport r={report} all={n.all} /> : null}</section>
  const records = <section id="shows"><h2>{t('Show records')}</h2>{shows.length ? <ul className="wins">{shows.map(s => <li key={s.id}><Icon name="award" size={30} /><div><b>{t(s.result)}</b><span>{t(s.class)}</span><span>{s.fair_id ? <Link href={`/fairs/${s.fair_id}`} prefetch={false}>{s.show}</Link> : s.show}, {[s.place, s.year].filter(Boolean).join(', ')}</span>
        <Mark look={s.status === 'verified' ? 'yes' : 'wait'}>{t(s.status === 'verified' ? 'Verified' : 'Not verified')}</Mark></div>{edit ? <Confirm action={removeShow} label={t('Remove {name}', { name: `${s.show} ${s.year}` })} ask={t('Remove {name}?', { name: `${s.show} ${s.year}` })}>{id}<input type="hidden" name="show" value={s.id} /></Confirm> : null}</li>)}</ul> : null}
        {edit ? <details><summary className="btn quiet"><Icon name="plus" />{t('Add a show record')}</summary><Form action={addShow} className="fields panel">{id}<WhichShow fairs={fairs.map(x => ({ id: x.id, name: `${x.name}, ${x.from_day.slice(0, 4)}` }))} /><label>{t('Class')}<select name="class" required defaultValue=""><option value="" disabled>{t('Choose')}</option>{SHOW_CLASSES.map(c => <option key={c} value={c}>{t(c)}</option>)}</select></label><label>{t('Result')}<select name="result" required defaultValue=""><option value="" disabled>{t('Choose')}</option>{SHOW_RESULTS.map(c => <option key={c} value={c}>{t(c)}</option>)}</select></label><button>{t('Add show record')}</button></Form></details> : null}</section>
  const byAdmin = lister ? await isAdminId(lister.id) : false
  const place = keeper ? [keeper.farm && keeper.name, keeper.member ? keeper.district || keeper.place : t('not registered')].filter(Boolean).join(', ') : ''
  const claimBox = active && !h.owner_member && !h.hold && !sale ? claim ? <p className="note">{t('An ownership claim is with admin.')}</p> : <div className="panel"><p>{h.owner_name ? `${t('The owner, {name}, has not joined yet.', { name: h.owner_name })} ${t('Is it you?')}` : t('Is this your horse?')}</p><Form action={claimHorse}>{id}<button className="quiet">{t('This is my horse')}</button></Form></div> : null
  const now = !keeper ? null : !keeper.member ? <p className="own"><Owner {...keeper} /></p>
    : <FollowState key={keeper.id} farm={keeper.id} on={followed} count={0}><div className="keeper"><Face p={keeper} /><span><Link href={`/farm/${keeper.id}`}>{keeper.farm || keeper.name}</Link>{keeper.farm_check ? <FarmTick /> : null}<small>{place}</small></span>{me.id === keeper.id ? null : <FollowButton />}</div><FollowProblem />{reach ? <div className="row callrow"><Reach farm={reach} text={hello} first={false} /></div> : null}</FollowState>
  // An owner who is not known leaves no line behind. The time until the next owner stays right without it.
  const held = history.map((o, i) => ({ ...o, until: history[i + 1] })).filter(o => o.person_id)
  const addedBy = !lister ? null : byAdmin ? t('Uploaded by admin') : fill(t('Added by {name}'), { name: lister.member ? <Link href={`/farm/${lister.id}`} prefetch={false}>{lister.farm || lister.name}</Link> : lister.name })
  const owners = <>{claimBox}{now ? <section><h2>{t('Owner now')}</h2>{now}</section> : null}{addedBy ? <p className="own">{addedBy}</p> : null}
    {held.length ? <section><h2>{t('Ownership history')}</h2><ol className="line">{held.map((o, i) => <li key={i}><b><Owner id={o.person_id} name={o.name} farm={o.farm} member={o.member} /></b>{o.from_date || o.until ? <span>{t('{from} to {to}', { from: showDate(o.from_date, t), to: o.until ? showDate(o.until.from_date, t) : t('now') })}</span> : null}</li>).reverse()}</ol></section> : null}
    <section><h2>{t('Breeder')}</h2><p className="breeder">{breeder ? <Owner {...breeder} /> : t('Not known')}</p></section></>
  const change = (c: (typeof changes)[number]) => <li key={c.id}><b>{t(c.text, c.name ? { name: c.name } : undefined)}</b><span>{showDate(new Date(+c.at + 198e5).toISOString().slice(0, 10))}{c.byAdmin ? ', ' + t('Admin') : c.who ? <>, {c.who.member ? <Link href={`/farm/${c.who.id}`} prefetch={false}>{c.who.name}</Link> : c.who.name}</> : null}</span></li>
  const details = <>{h.about ? <section id="about"><h2>{t('About {name}', { name: h.name })}</h2><Story text={h.about} /></section> : null}
    {foal ? <section id="infoal" className="panel infoal"><div><h2>{t('In foal to')} <Link href={`/horse/${foal.stallion_id}`}>{called({ name: foal.stallion, late: foal.late }, t)}</Link></h2><p>{t('Covered {date}', { date: showDate(foal.covered_on) })} <OwnerMark role="sire" status={foal.status} /></p></div><p className="due"><span>{t('Due about')}</span><b>{showDate(dueDate(foal.covered_on))}</b></p>{edit ? <div className="row"><Link className="btn quiet" href={`/horse/${h.id}/foal`}>{t('Update')}</Link><Form action={clearInFoal}>{id}<button className="quiet">{t('Remove')}</button></Form></div> : null}</section> : null}
    {h.hold ? null : <SavedLine id={h.id} />}<section><h2>{t('Details')}</h2><dl className="facts"><dt>ID</dt><dd>{publicId(h.id)}</dd><dt>{t('Type')}</dt><dd>{years ? t(years.unit === 'year' ? years.n === 1 ? '{kind}, 1 year' : '{kind}, {n} years' : years.n === 1 ? '{kind}, 1 month' : '{kind}, {n} months', { kind: t(kind(h)), n: years.n }) : t(kind(h))}</dd><dt>{t('Colour')}</dt><dd>{colourIn(t, h.colour, h.colour_name)}</dd>{h.height ? <><dt>{t('Height')}</dt><dd>{t('{n} inches ({cm} cm)', { n: h.height, cm: cm(h.height) })}{h.measured_on ? <small>{t('Measured on {date}', { date: showDate(h.measured_on) })}</small> : null}</dd></> : null}{h.at_place || h.owner_place ? <><dt>{t('Location')}</dt><dd>{h.at_place ? [h.at_address, h.at_place].filter(Boolean).join(', ') : h.owner_place}</dd></> : null}<dt>{t('Markings')}</dt><dd>{h.markings || t('Not recorded')}</dd>{h.microchip && edit ? <><dt>{t('Microchip')}</dt><dd>{h.microchip} <small>{t('Only you and admin see this')}</small></dd></> : null}</dl></section>
    {changes.length ? <section id="changes"><h2>{t('Changes')}</h2><p className="hint">{t('Changes of parents, owner and marks, the newest first.')}</p><ol className="line">{changes.slice(0, NEWEST).map(change)}</ol>
      {changes.length > NEWEST ? <details><summary className="btn quiet">{t('Show older changes')}</summary><ol className="line">{changes.slice(NEWEST).map(change)}</ol></details> : null}</section> : null}
    {!h.hold && active ? <details className="report"><summary className="btn quiet"><Icon name="flag" />{t('Report a mistake')}</summary><Form action={reportHorse} className="fields panel">{id}<label>{t('What is wrong?')}<select name="reason" required defaultValue=""><option value="" disabled>{t('Choose')}</option>{REPORT_REASONS.map(r => <option key={r} value={r}>{t(r)}</option>)}</select></label><label>{t('Details')}<input name="note" maxLength={400} /></label><p className="hint">{t('Only admin sees this.')}</p><div><button>{t('Send to admin')}</button></div></Form></details> : null}</>
  const updates = <Updates horse={h.id} name={h.name} posts={posts} noted={changes.slice(0, 20).map(c => ({ at: new Date(c.at), key: 'c' + c.id, body: change(c) }))} edit={edit} room={photos.length < MAX_PHOTOS} />
  const tabs = [['photos', t('Photos'), <>{pictures}{posts.length || edit ? <div id="updates">{updates}</div> : null}</>], ['bloodline', t('Bloodline'), bloodline], ['results', t('Foals'), results], ['owner', t('Owner'), owners], ['details', t('Details'), <>{details}{shows.length || edit ? records : null}</>]] as const
  const { sire: dad, dam: mum } = { sire: parent('sire'), dam: parent('dam') }

  return <article className="w page profile horse">
    {asked.shared !== undefined && edit ? <div className="ok added" role="status"><Icon name="check" /><div>{t('Shared with everyone who follows your farm.')}</div></div> : null}
    {added ? <div className="ok added" role="status"><Icon name="check" /><div>{t('{name} has been added.', { name: h.name })}{first ? <p>{t('Thank you! This is your first horse in the studbook.')}</p> : null}{sire && his > 1 ? <p>{t('{name} now has {n} foals in the studbook.', { name: called(sire, t), n: his })}</p> : null}</div></div> : null}
    {h.hold ? <p className="note"><b>{t('Not public yet.')}</b> {h.hold} {t('Admin will check it')}</p> : null}
    <i className="wash" style={ground(h.colour)} />
    <header className="phead"><Back /><h1 className="pname">{called(h, t)}</h1>{h.hold ? <span className="headbtn" /> : <ShareHorse key={h.id} {...share} look="head" />}</header>
    <ProfileTop counts={counts} picture={<Pic h={{ ...h, photo: photos[0]?.id ?? null }} head eager className="moving" />} />
    <div className="bio"><p className="big what">{titled(h, t)}</p>
      <div className="marks">{dad || mum ? <span>{fill(t(dad && mum ? 'By {sire} out of {dam}.' : dad ? 'By {sire}.' : 'Out of {dam}.'), { sire: dad, dam: mum })}</span> : null}{edit && !(dad && mum) ? <span>{dad ? null : <Link href={`${path}/parent/sire`}>{t('Add sire')}</Link>} {mum ? null : <Link href={`${path}/parent/dam`}>{t('Add dam')}</Link>}</span> : null}<DnaMark h={h} /><ReportLink id={dnaReport} /><AdminTag h={h} /></div>
      {keeper ? <p className="ownline">{keeper.member ? <Link href={`/farm/${keeper.id}`}>{keeper.farm || keeper.name}{keeper.farm_check ? <FarmTick /> : null}</Link> : `${t('Owner')}: ${keeper.name}`}{place ? `, ${keeper.farm ? place.replace(`${keeper.name}, `, '') : place}` : ''}</p> : null}
      {addedBy && !byAdmin ? <p className="ownline addedby">{addedBy}</p> : null}</div>
    {h.hold ? null : <><div className="proacts" id={edit && !news.length ? 'share' : undefined}>{reach ? <Reach farm={reach} text={hello} only="wide" /> : edit ? <Link className="btn" href={`${path}/edit`}><Icon name="edit" size={20} />{t('Edit')}</Link> : null}{edit ? <ShareHorse key={h.id} {...share} /> : null}<SaveButton id={h.id} name={h.name} look="wide" /></div></>}
    {looks ? <p className="hint">{looks === 1 ? t('One member looked at this horse in 7 days. Only you see this.') : t('{n} members looked at this horse in 7 days. Only you see this.', { n: looks })}</p> : null}
    {h.at_stud ? <div className="offer"><p><b>{t('Available for stud service')}</b><strong>{h.stud_fee ? rupees(h.stud_fee) : t('Ask the owner')}</strong></p>{h.stud_note ? <p>{h.stud_note}</p> : null}{!owner && h.owner_member && !h.hold && active ? <Link className="btn" href={`${path}/request`} prefetch={false}>{t('Request a covering')}</Link> : null}</div> : null}
    {h.for_sale ? <div className="offer" id="sale"><p><b>{t('For sale')}</b><strong>{h.sale_price ? rupees(h.sale_price) : t('Ask the owner')}</strong></p>{h.sale_note ? <p>{h.sale_note}</p> : null}<p>{t('Agree on the sale with the owner directly. Marwari Studbook takes no money.')}</p></div> : null}
    {foal ? <a className="offer" href="#infoal"><p><b>{t('In foal to {name}', { name: called({ name: foal.stallion, late: foal.late }, t) })}</b><strong>{t('Due {date}', { date: showDate(dueDate(foal.covered_on)) })}</strong></p></a> : null}
    {h.hold && edit ? <div className="proacts"><Link className="btn" href={`${path}/edit`}><Icon name="edit" size={20} />{t('Edit')}</Link></div> : null}{unclaimed ? <p><a href="#owner">{t('Is this your horse?')}</a></p> : null}
    {news.length ? <section className="panel goodnews" id="share"><h2>{t('Good news to share')}</h2><p className="hint">{t('Each makes a picture for WhatsApp or Instagram.')}</p><ul>{news.map(m => <li key={m.key}><Icon name={m.show ? 'award' : 'check'} size={26} /><span><b>{t(m.title)}</b>{m.show ? <small>{m.class ? t(m.class) + ', ' : ''}{m.show}</small> : null}</span>
      <ShareHorse {...share} card={cardUrl(h, 'story', language, code, m)} file={`marwari-studbook-${h.id}-${m.key}.jpg`} text={`${t(m.title)}${m.show ? ', ' + m.show : ''}: ${share.text}`} /></li>)}</ul></section> : null}
    {edit && done < steps.length ? <p className="hint"><Link href={`${path}/edit`}>{t('{n} of {all} details added', { n: done, all: steps.length })}</Link>. {t('A complete record is easier to trust.')}</p> : null}
      {move ? <div className="panel"><p>{t('Waiting for {name} to accept this horse.', { name: move.name })}</p>{move.from_id === me.id || admin ? <Form action={cancelTransfer}>{id}<button className="quiet">{t('Cancel transfer')}</button></Form> : null}</div> : null}
      {sale ? <div className="panel"><p>{t('{name} is the new owner and has not joined yet.', { name: h.owner_name! })}</p><div className="row">{sale.phone ? <a className="ghost" href={`https://wa.me/91${sale.phone}?text=${encodeURIComponent(t('{horse} is now in your name on Marwari Studbook. Register with this mobile number to receive it:', { horse: h.name }) + ` ${siteUrl}/register`)}`} target="_blank" rel="noopener noreferrer"><Icon name="chat" />{t('Invite on WhatsApp')}</a> : null}
        <Confirm action={undoSale} ask={t('Undo the sale to {name}?', { name: h.owner_name! })} text={t('Undo the sale')} yes={t('Yes, undo')}>{id}</Confirm></div></div> : null}
    <Tabs key={h.id} tabs={tabs.map(([id, name, body]) => ({ id, name, body }))} label={called(h, t)} /></article>
}
