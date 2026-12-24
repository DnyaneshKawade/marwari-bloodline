'use client'
import { useRouter } from 'next/navigation'
import { useRef, useState, type ReactNode } from 'react'
import { COLOURS, coatUrl } from '@/domain/colours'
import { AGES, BETWEEN, HEIGHTS, KINDS, NO_FILTERS, districtKey, filterUrl, readFilters, toggle, type Filters as F } from '@/domain/search'
import { Icon } from './Icon'
import { useT } from './Language'

const Choices = ({ name, legend, options, chosen, onPick }: { name: string; legend: string; options: (readonly [string, string])[]; chosen: string[]; onPick?: (v: string) => void }) => <fieldset className="seg small"><legend>{legend}</legend>{options.map(([v, n]) =>
  <label key={v}><input type="checkbox" name={name} value={v} {...onPick ? { checked: chosen.includes(v), onChange: () => onPick(v) } : { defaultChecked: chosen.includes(v) }} />{n}</label>)}</fieldset>
const Tick = ({ name, on, children }: { name: string; on: boolean; children: ReactNode }) => <label className="tick"><input type="checkbox" name={name} value="1" defaultChecked={on} />{children}</label>

/** A sheet with every filter. Nothing changes until the button is pressed, so a slow phone loads one page and not six. */
export function Filters({ now, count, areas }: { now: F; count: number; areas: { state: string; district: string }[] }) {
  const ref = useRef<HTMLDialogElement>(null), form = useRef<HTMLFormElement>(null), router = useRouter(), t = useT(), [states, setStates] = useState(now.state), close = () => ref.current?.close()
  const go = (f: F) => { close(); router.push(filterUrl(f), { scroll: false }) }
  const send = () => { const d = new FormData(form.current!); go({ ...readFilters(k => d.getAll(k).map(String)), q: now.q }) }
  const all = [...new Set([...now.state, ...areas.map(a => a.state)])].sort()
  return <><button type="button" className="ghost" onClick={() => { form.current?.reset(); setStates(now.state); ref.current?.showModal() }}><Icon name="filter" size={20} />{t('Filters')}{count ? <b className="count">{count}</b> : null}</button>
    <dialog ref={ref} className="sheet" aria-label={t('Filters')} onClick={e => { if (e.target === ref.current) close() }}><form ref={form} className="fields" onSubmit={e => { e.preventDefault(); send() }}>
      <header><h2>{t('Filters')}</h2><button type="button" className="quiet" onClick={close}>{t('Close')}</button></header>
      <p className="hint">{t('You can choose more than one in each group.')}</p>
      <Choices name="type" legend={t('Type')} options={Object.entries(KINDS).map(([k, n]) => [k, t(n)])} chosen={now.type} />
      <Tick name="stud" on={now.stud}>{t('Available for stud service')}</Tick>
      <Tick name="sale" on={now.sale}>{t('For sale')}</Tick>
      <Choices name="age" legend={t('Age')} options={Object.entries(AGES).map(([k, a]) => [k, t(a[0])])} chosen={now.age} />
      <Choices name="height" legend={t('Height')} options={Object.entries(HEIGHTS).map(([k, a]) => [k, t(a[0])])} chosen={now.height} />
      {all.length ? <Choices name="state" legend={t('State')} options={all.map(s => [s, s])} chosen={states} onPick={s => setStates(x => toggle(x, s))} /> : null}
      {all.filter(s => states.includes(s) && areas.some(a => a.state === s && a.district)).map(s => <Choices key={s} name="district" legend={t('Districts in {state}', { state: s })} options={areas.filter(a => a.state === s && a.district).map(a => [districtKey(a), a.district])} chosen={now.district} />)}
      <fieldset className="coats"><legend>{t('Colour')}</legend>{COLOURS.map(c =>
        // eslint-disable-next-line @next/next/no-img-element
        <label key={c.id}><input type="checkbox" name="colour" value={c.id} defaultChecked={now.colour.includes(c.id)} /><img src={coatUrl(c.id, '-s')} alt="" width={320} height={314} loading="lazy" decoding="async" /><b>{t(c.name)}</b></label>)}</fieldset>
      {BETWEEN.map(k => now[k] ? <input key={k} type="hidden" name={k} value={now[k]} /> : null)}
      <Tick name="dna" on={now.dna}>{t('DNA verified')}</Tick>
      <footer><button type="button" className="quiet" onClick={() => go({ ...NO_FILTERS, q: now.q })}>{t('Clear all')}</button><button>{t('Show horses')}</button></footer></form></dialog></>
}
