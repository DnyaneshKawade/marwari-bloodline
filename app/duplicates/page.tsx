import type { Metadata } from 'next'
import Link from 'next/link'
import { Confirm } from '@/components/Confirm'
import { Form } from '@/components/Form'
import { Picker } from '@/components/Picker'
import { Portrait } from '@/components/Portrait'
import { publicId } from '@/domain/access'
import { UNDO_DAYS, compare, doubts } from '@/domain/join'
import { joinHorses, notSame, photoIsFine, undoJoin } from '@/server/actions/joins'
import { db } from '@/server/db'
import { entry } from '@/server/joins'
import { findSamePhotos, samePhotos } from '@/server/same-photos'
import { needAdmin } from '@/server/page'
import { attached, likelyPairs, recentJoins } from '@/server/queries/joins'

// Only admin sees this page, so it is in English.
export const metadata: Metadata = { title: 'Duplicate horses' }
const url = (a: number, b: number) => `/duplicates?a=${a}&b=${b}`
const id = (v: unknown) => typeof v === 'string' && /^\d{1,9}$/.test(v) ? +v : 0

export default async function Duplicates({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await needAdmin()
  const s = await searchParams, a = id(s.a), b = id(s.b)
  if (a && b && a !== b) return <Compare a={a} b={b} />
  const first = a ? await entry(db(), a) : null
  if (first) return <div className="w page"><p><Link href="/duplicates">Duplicate horses</Link></p><h1>Which entry is the same horse as {first.name}?</h1>
    <form action="/duplicates" className="fields"><input type="hidden" name="a" value={a} /><Picker name="b" label={first.sex === 'male' ? 'The other stallion, colt or gelding' : 'The other mare or filly'} sex={first.sex} listedOnly /><div><button>Compare</button></div></form></div>
  const [pairs, joins, twins] = await Promise.all([likelyPairs(), recentJoins(), findSamePhotos().then(samePhotos)])
  return <div className="w page"><h1>Duplicate horses</h1><p>Entries that may be the same horse. Nothing changes until you compare a pair and join it. To compare any two horses, open one and press &quot;Join a duplicate&quot;.</p>
    {joins.length ? <><h2>Joined in the last {UNDO_DAYS} days</h2><ol className="people">{joins.map(j => <li key={j.id}><b>{j.gone_name} is now part of <Link href={`/horse/${j.kept_id}`}>{j.name}</Link></b><small>{publicId(j.gone_id)} leads to {publicId(j.kept_id)}. {j.who}, {j.at.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}</small>
      <div><Confirm action={undoJoin} ask={`Make ${j.gone_name} a separate horse again?`} text="Undo" yes="Yes, undo"><input type="hidden" name="join" value={j.id} /></Confirm></div></li>)}</ol></> : null}
    {twins.length ? <section id="photos"><h2>The same photo on two horses</h2><p>One of them may have the photo of another horse. Open both and compare. A mare with her foal in one photo is fine.</p><ul className="people">{twins.map(w => <li key={w.a + w.b}>
      <div className="twinrow">{([[w.a, w.a_horse, w.a_name, w.a_by], [w.b, w.b_horse, w.b_name, w.b_by]] as const).map(([file, horse, name, by]) => <div key={file} className="twinphoto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/file/${file}?small`} alt={`Photo of ${name}`} loading="lazy" /><Link href={`/horse/${horse}`}>{name}</Link><small>{publicId(horse)}. Added by {by}</small></div>)}</div>
      <div className="row"><Link className="btn quiet" href={url(w.a_horse, w.b_horse)}>Compare the horses</Link><Form action={photoIsFine}><input type="hidden" name="a" value={w.a} /><input type="hidden" name="b" value={w.b} /><button className="quiet">This is fine</button></Form></div></li>)}</ul></section> : null}
    <h2>To check</h2>
    {pairs.length ? <ol className="people">{pairs.map(p => <li key={p.a + '-' + p.b}><b>{p.a_name} and {p.b_name}</b><small>{publicId(p.a)} and {publicId(p.b)}. {p.why[0].toUpperCase() + p.why.slice(1)}.</small><div className="row"><Link className="btn" href={url(p.a, p.b)}>Compare</Link></div></li>)}</ol> : <p className="note">No likely duplicates were found.</p>}</div>
}

async function Compare({ a, b }: { a: number; b: number }) {
  const [x, y, more, less] = await Promise.all([entry(db(), a), entry(db(), b), attached(a), attached(b)])
  if (!x || !y) return <div className="w page"><h1>Duplicate horses</h1><p className="note">One of these horses is not in the register any more.</p><p><Link href="/duplicates">Back to the list</Link></p></div>
  // The entry that more foals point to keeps its ID, else the older one.
  const keep = less.foals > more.foals || (less.foals === more.foals && b < a) ? 'b' : 'a', rows = compare(x, y, keep), odd = doubts(x, y), sides = [['a', x, more], ['b', y, less]] as const
  const count = (n: number, one: string) => n ? `${n} ${one}${n === 1 ? '' : 's'}` : ''
  return <div className="w page"><p><Link href="/duplicates">Duplicate horses</Link></p><h1>Are these the same horse?</h1>
    {x.sex !== y.sex ? <p className="note">One is male and the other female, so they cannot be joined.</p> : <>
      {odd.length ? <div className="note"><b>Look closely, these may be two horses.</b><ul>{odd.map(o => <li key={o}>{o}</li>)}</ul></div> : null}
      <Form action={joinHorses} className="fields twins"><input type="hidden" name="a" value={a} /><input type="hidden" name="b" value={b} />
        <div className="twinrow">{sides.map(([k, h]) => <div key={k} className="twinface"><Portrait h={h} thumb /><Link href={`/horse/${h.id}`} target="_blank">{h.name}</Link></div>)}</div>
        <fieldset><legend>Public ID that stays. The other one will lead to it.</legend><div className="twinrow">{sides.map(([k, h]) => <label key={k}><input type="radio" name="keep" value={k} defaultChecked={k === keep} />{publicId(h.id)}</label>)}</div></fieldset>
        {rows.map(r => r.ask ? <fieldset key={r.key}><legend>{r.label}: choose one</legend><div className="twinrow">{(['a', 'b'] as const).map(k => <label key={k}><input type="radio" name={'pick_' + r.key} value={k} defaultChecked={k === r.pick} /><span>{r[k]}</span></label>)}</div></fieldset>
          : <div key={r.key} className="twinsame"><h2>{r.label}</h2><p>{r.a || r.b}</p></div>)}
        <div className="twinsame"><h2>Both sides are kept</h2><div className="twinrow">{sides.map(([k, , n]) => <p key={k}>{[count(n.foals, 'foal'), count(n.photos, 'photo'), count(n.reports, 'DNA report'), count(n.shows, 'show record'), count(n.coverings, 'covering')].filter(Boolean).join(', ') || 'Nothing else'}</p>)}</div></div>
        {more.open || less.open ? <p className="note">Still open: {[more.open && `${publicId(a)}: ${more.open}`, less.open && `${publicId(b)}: ${less.open}`].filter(Boolean).join('. ')}. Only the one of the owners you choose stays.</p> : null}
        <label className="tick"><input type="checkbox" name="sure" value="yes" required />I have checked that both are the same horse</label><p className="hint">You can undo this for {UNDO_DAYS} days.</p><div><button>Join into one horse</button></div></Form></>}
    <Form action={notSame}><input type="hidden" name="a" value={a} /><input type="hidden" name="b" value={b} /><button className="quiet">These are two different horses</button></Form></div>
}
