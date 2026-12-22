'use client'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { COLOURS, coatUrl } from '@/domain/colours'
import { AGES, NO_FILTERS, filterUrl, readFilters, type Filters as F } from '@/domain/search'
import { Icon } from './Icon'

/** A sheet with every filter. Nothing changes until the button is pressed, so a slow phone loads one page and not six. */
export function Filters({ now, count, areas }: { now: F; count: number; areas: { state: string; district: string }[] }) {
  const ref = useRef<HTMLDialogElement>(null), form = useRef<HTMLFormElement>(null), router = useRouter(), [state, setState] = useState(now.state), close = () => ref.current?.close()
  const go = (f: F) => { close(); router.push(filterUrl(f), { scroll: false }) }
  const send = () => { const d = new FormData(form.current!); go({ ...readFilters(k => String(d.get(k) ?? '')), q: now.q, type: now.type }) }
  return <><button type="button" className="ghost" onClick={() => { form.current?.reset(); setState(now.state); ref.current?.showModal() }}><Icon name="filter" size={20} />Filters{count ? <b className="count">{count}</b> : null}</button>
    <dialog ref={ref} className="sheet" aria-label="Filters" onClick={e => { if (e.target === ref.current) close() }}><form ref={form} className="fields" onSubmit={e => { e.preventDefault(); send() }}>
      <header><h2>Filters</h2><button type="button" className="quiet" onClick={close}>Close</button></header>
      <div className="two2"><label>State<select name="state" value={state} onChange={e => setState(e.target.value)}><option value="">All states</option>{[...new Set(areas.map(a => a.state))].map(s => <option key={s}>{s}</option>)}</select></label>
        <label>District<select name="district" key={state} defaultValue={state === now.state ? now.district : ''} disabled={!state}><option value="">All districts</option>{areas.filter(a => a.state === state).map(a => <option key={a.district}>{a.district}</option>)}</select></label></div>
      <fieldset className="seg small"><legend>Age</legend>{[['', 'Any age'] as const, ...Object.entries(AGES).map(([k, a]) => [k, a[0]] as const)].map(([k, n]) => <label key={k}><input type="radio" name="age" value={k} defaultChecked={k === now.age} />{n}</label>)}</fieldset>
      <label className="tick"><input type="checkbox" name="stud" value="1" defaultChecked={now.stud} />At stud, open for covering</label><label className="tick"><input type="checkbox" name="dna" value="1" defaultChecked={now.dna} />DNA verified</label>
      <fieldset className="coats"><legend>Colour</legend><label className="any"><input type="radio" name="colour" value="" defaultChecked={!now.colour} /><b>Any colour</b></label>{COLOURS.map(c =>
        // eslint-disable-next-line @next/next/no-img-element
        <label key={c.id}><input type="radio" name="colour" value={c.id} defaultChecked={c.id === now.colour} /><img src={coatUrl(c.id, '-s')} alt="" width={320} height={314} loading="lazy" decoding="async" /><b>{c.name}</b></label>)}</fieldset>
      <footer><button type="button" className="quiet" onClick={() => go({ ...NO_FILTERS, q: now.q, type: now.type })}>Clear all</button><button>Show horses</button></footer></form></dialog></>
}
