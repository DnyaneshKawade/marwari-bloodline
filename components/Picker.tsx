'use client'
import { useEffect, useId, useState } from 'react'
import { COLOURS } from '@/lib/colours'

type Hit = { id: number; name: string; code: string; year: string; owner: string }
/** Finds a listed horse by typing, or takes the details of one that is not listed. */
export function Picker({ name, label, sex }: { name: string; label: string; sex: 'male' | 'female' }) {
  const [q, setQ] = useState(''), [hits, setHits] = useState<Hit[] | null>(null), [got, setGot] = useState<Hit | null>(null), [fresh, setFresh] = useState(false)
  const id = useId()
  useEffect(() => {
    if (got || q.trim().length < 2) { setHits(null); return }
    const stop = new AbortController(), t = setTimeout(() =>
      fetch(`/api/horses?sex=${sex}&q=${encodeURIComponent(q)}`, { signal: stop.signal }).then(r => r.json()).then(setHits).catch(() => {}), 250)
    return () => { clearTimeout(t); stop.abort() }
  }, [q, got, sex])
  const list = hits && hits.length > 0 && <ul>{hits.map(h => <li key={h.id}><button type="button" onClick={() => { setGot(h); setFresh(false) }}>{h.name} <small>{h.code}, {h.year}, {h.owner}</small></button></li>)}</ul>
  if (got) return <fieldset className="pick"><legend>{label}</legend><input type="hidden" name={name} value={got.id} />
    <div className="got"><span><b>{got.name}</b> <small>{got.code}, {got.owner}</small></span><button type="button" className="q" onClick={() => { setGot(null); setQ('') }}>Change</button></div></fieldset>
  if (fresh) return <fieldset className="pick"><legend>{label}</legend><input type="hidden" name={name} value="new" /><div className="box two">
    <label>{sex === 'male' ? 'Stallion' : 'Mare'} name<input name={name + '_name'} maxLength={40} value={q} onChange={e => setQ(e.target.value)} /></label>
    <label>Birth year, if known<input name={name + '_year'} inputMode="numeric" maxLength={4} /></label>
    <label>Owner&apos;s name, if known<input name={name + '_owner'} maxLength={60} /></label>
    <label>Village or city<input name={name + '_place'} maxLength={60} /></label>
    <label>Colour<select name={name + '_colour'}>{COLOURS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    {list ? <div style={{ gridColumn: '1/-1' }}><p className="m">Already in the register. Is it one of these?</p>{list}</div> : null}
    <button type="button" className="q" onClick={() => setFresh(false)}>Search again</button></div></fieldset>
  return <fieldset className="pick"><legend><label htmlFor={id}>{label}</label></legend>
    <input id={id} type="search" autoComplete="off" placeholder="Type a name or ID" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} />
    {list}{hits && !hits.length ? <p className="m">No match for this name.</p> : null}
    <div><button type="button" className="q" onClick={() => setFresh(true)}>Not in the list, add now</button></div></fieldset>
}
