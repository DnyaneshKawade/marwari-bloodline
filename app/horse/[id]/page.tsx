import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { Tree } from '@/components/Tree'
import { Card, DnaTag, Owner, OwnerTag, Portrait, showBorn, showDate } from '@/components/ui'
import { addFile, cancelTransfer, claimHorse, clearInFoal, decide, removePhoto } from '@/lib/actions'
import { getMe } from '@/lib/auth'
import { COLOURS } from '@/lib/colours'
import { canEdit, canSee, filesOf, foalsOf, getHorse, getPerson, isOwner, ownersOf, parentsOf, pregnancyOf, publicId } from '@/lib/data'
import { db } from '@/lib/db'
import { ageOn, dueDate, kind, MIN_MARE_DAYS, today } from '@/lib/rules'

type P = { params: Promise<{ id: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const h = await getHorse(+(await params).id)
  if (!h || h.hold) return { title: 'Horse' }
  const description = `${kind(h)}, ${showBorn(h)}. Owner: ${h.owner_farm || h.owner_name || 'not known'}. See the bloodline and foals.`
  return { title: h.name, description, openGraph: { title: `${h.name} · ${publicId(h.id)}`, description, images: h.photo ? [`/file/${h.photo}`] : [] } }
}
export default async function HorsePage({ params }: P) {
  const h = await getHorse(+(await params).id), me = await getMe()
  if (!h || !canSee(me, h)) notFound()
  const active = me?.status === 'active', edit = active && canEdit(me, h), owner = active && isOwner(me, h), sql = db()
  const [parents, foals, history, foal, photos, reports, lister, [move], [claim]] = await Promise.all([parentsOf([h.id]), foalsOf(h.id), ownersOf(h.id), h.sex === 'female' ? pregnancyOf(h.id) : null, filesOf(h.id, 'photo'), edit ? filesOf(h.id, 'dna') : [],
    h.listed_by !== h.owner_id ? getPerson(h.listed_by) : null, owner ? sql<{ name: string }[]>`select p.name from transfers t join people p on p.id = t.to_id where horse_id = ${h.id}` : [], sql`select 1 from claims where horse_id = ${h.id}`])
  const names = await Promise.all(parents.map(p => getHorse(p.parent_id)))
  const parent = (role: 'sire' | 'dam') => {
    const i = parents.findIndex(p => p.role === role), l = parents[i], x = names[i], add = <Link href={`/horse/${h.id}/parent/${role}`}>Add {role}</Link>
    if (!l || !x) return edit ? <>Not recorded. {add}</> : 'Not recorded'
    return <>{canSee(me, x) ? <Link href={`/horse/${x.id}`}>{x.name}</Link> : x.name}<br /><OwnerTag role={role} status={l.status} />
      {l.status === 'verified' ? <><br /><small>By {l.approver_name ?? 'admin'}{l.approver_name && l.approver_name !== 'admin' && l.approver_id !== x.owner_id ? ' (owner at that time)' : ''}</small></> : null}{l.status === 'pending' && me?.role === 'admin' && !l.approver_member ? <Form action={decide} className="in"><input type="hidden" name="what" value={role} /><input type="hidden" name="id" value={h.id} /><input type="hidden" name="parent" value={x.id} /><div className="row"><button name="answer" value="yes">Verify</button><button className="q" name="answer" value="no">Reject</button></div></Form> : null}
      {l.status === 'rejected' && edit ? <><br />{add}</> : null}</>
  }
  const age = ageOn(h, today()), id = <input type="hidden" name="horse" value={h.id} />, verified = foals.filter(k => k.link === 'verified').length
  return <>{h.hold ? <p className="note"><b>Not public yet.</b> {h.hold} Admin will check.</p> : null}
    <div className="hero"><div className="pic"><Portrait h={h} /></div><div><h1>{h.name}</h1><p className="m">{publicId(h.id)}</p><p><DnaTag h={h} /></p>
      <dl><dt>Type</dt><dd>{kind(h)}</dd><dt>Born</dt><dd>{showBorn(h)}</dd><dt>Colour</dt><dd>{COLOURS.find(c => c.id === h.colour)?.name}</dd>{h.markings ? <><dt>Markings</dt><dd>{h.markings}</dd></> : null}
        <dt>Owner</dt><dd><Owner id={h.owner_id} name={h.owner_name} farm={h.owner_farm} member={h.owner_member} /></dd>
        {lister ? <><dt>Listed by</dt><dd><Owner {...lister} /></dd></> : null}
        <dt>Sire</dt><dd>{parent('sire')}</dd><dt>Dam</dt><dd>{parent('dam')}</dd>{h.microchip && edit ? <><dt>Microchip</dt><dd>{h.microchip} <small>(only you and admin see this)</small></dd></> : null}</dl></div></div>
    {foal ? <div className="box"><h3>In foal to <Link href={`/horse/${foal.stallion_id}`}>{foal.stallion}</Link></h3><p>Due about <b>{showDate(dueDate(foal.covered_on))}</b>. Covered {showDate(foal.covered_on)}.</p>
      <OwnerTag role="sire" status={foal.status} />{edit ? <Form action={clearInFoal} className="in">{id}<button className="q" style={{ marginTop: 10 }}>Remove in foal</button></Form> : null}</div> : null}
    {edit ? <div className="row" style={{ marginTop: 14 }}>{owner && !move ? <Link className="btn" href={`/horse/${h.id}/transfer`}>Transfer ownership</Link> : null}
      {h.sex === 'female' && (age === null || age >= MIN_MARE_DAYS) ? <Link className="btn q" href={`/horse/${h.id}/foal`}>{foal ? 'Update' : 'Add'} in foal</Link> : null}<Link className="btn q" href={`/horse/${h.id}/edit`}>Edit details</Link></div> : null}
    {move ? <div className="box"><p>Waiting for {move.name} to accept this horse.</p><Form action={cancelTransfer} className="in">{id}<button className="q">Cancel transfer</button></Form></div> : null}
    {active && !h.owner_member && !h.hold ? <div style={{ marginTop: 14 }}>{claim ? <p className="note">An ownership claim is with admin.</p> : <Form action={claimHorse} className="in">{id}<button className="q">This is my horse</button></Form>}</div> : null}
    <h2>Bloodline</h2><Tree root={h} seeHeld={me?.role === 'admin'} />
    {foals.length ? <><h2>Results: {foals.length} {foals.length === 1 ? 'foal' : 'foals'}</h2><p className="m">{verified} verified by the {h.sex === 'male' ? 'stallion' : 'mare'} owner</p><div className="grid">{foals.map(k => <Card key={k.id} h={k} tag={<OwnerTag role={h.sex === 'male' ? 'sire' : 'dam'} status={k.link} />} />)}</div></> : null}
    {photos.length || edit ? <><h2>Photos</h2><div className="grid">{photos.map((p, i) => <div className="shot" key={p.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <a href={`/file/${p.id}`}><img src={`/file/${p.id}`} alt={`${h.name}, photo ${i + 1}`} loading="lazy" /></a>{edit ? <Form action={removePhoto}>{id}<input type="hidden" name="file" value={p.id} /><button className="q">Remove</button></Form> : null}</div>)}</div></> : null}
    {edit ? <><Form action={addFile} className="box">{id}<input type="hidden" name="kind" value="photo" /><label>Add a photo<input name="file" type="file" accept="image/*" required /></label><div><button>Add photo</button></div></Form>
      <div className="box"><h3>DNA report</h3><p className="m">Only you and admin can open this file.</p>{reports.map((r, i) => <p key={r.id}><a href={`/file/${r.id}`}>Open report {reports.length > 1 ? reports.length - i : ''}</a></p>)}
        {h.dna !== 'verified' ? <Form action={addFile}>{id}<input type="hidden" name="kind" value="dna" /><label>Attach a photo or PDF<input name="file" type="file" accept="image/*,application/pdf" required /></label><div><button className="q">Send report</button></div></Form> : null}</div></> : null}
    <h2>Ownership history</h2><ol>{history.map((o, i) => <li key={i}><Owner id={o.person_id} name={o.name} farm={o.farm} member={o.member} /><br /><small>{showDate(o.from_date)} to {history[i + 1] ? showDate(history[i + 1].from_date) : 'now'}</small></li>).reverse()}</ol></>
}
