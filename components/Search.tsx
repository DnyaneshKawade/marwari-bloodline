'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'
import { Portrait } from './Portrait'
import { Speak } from './Speak'
import { NO_FILTERS, filterUrl, type Filters } from '@/domain/search'
import { called } from '@/domain/breeding'
import type { Hit } from '@/domain/types'

export type Found = { horses: Hit[]; farms: { id: number; name: string; place: string; checked: boolean }[]; similar: boolean }
/** Results while typing. Old answers never replace newer ones. */
export function useFound(q: string, sex?: string) {
  const [found, setFound] = useState<{ q: string; r: Found } | null>(null)
  useEffect(() => {
    if (q.trim().length < 2) { setFound(null); return }
    const stop = new AbortController(), t = setTimeout(() => fetch(`/api/search?q=${encodeURIComponent(q.trim())}${sex ? '&sex=' + sex : ''}`, { signal: stop.signal })
      .then(r => r.ok ? r.json() : Promise.reject()).then(r => setFound({ q, r })).catch(() => {}), 120)
    return () => { clearTimeout(t); stop.abort() }
  }, [q, sex])
  return found
}
export const HitRow = ({ h }: { h: Hit }) => { const t = useT(); return <><span className="thumb"><Portrait h={h} thumb /></span><span><b>{called(h, t)}</b><small>{[h.code, h.year, h.owner].filter(Boolean).join(', ')}</small>{h.parents ? <small className="by">{h.parents}</small> : null}</span></> }

/** filters: the ones in use, which a new search keeps. */
export function SearchBox({ start = '', auto, onGo, filters = NO_FILTERS }: { start?: string; auto?: boolean; onGo?: () => void; filters?: Filters }) {
  const [q, setQ] = useState(start), [at, setAt] = useState(-1), [open, setOpen] = useState(!!auto), found = useFound(q), id = useId(), t = useT(), router = useRouter(), input = useRef<HTMLInputElement>(null)
  const items = found ? [...found.r.horses.map(h => ({ key: 'h' + h.id, to: '/horse/' + h.id, body: <HitRow h={h} /> })), ...found.r.farms.map(f => ({ key: 'f' + f.id, to: '/farm/' + f.id, body: <><span className="thumb"><Icon name="farm" /></span><span><b>{f.name}{f.checked ? <span className="farmtick"><Icon name="check" size={13} /><span className="sr"> {t('Verified stud farm')}</span></span> : null}</b><small>{t('Stud farm')}{f.place ? `, ${f.place}` : ''}</small></span></> }))] : []
  // Read from the box itself: on a slow phone words can be typed before the page listens.
  const all = () => filterUrl({ ...filters, q: (input.current?.value ?? q).trim() }), go = (to: string) => { setOpen(false); input.current?.blur(); onGo?.(); router.push(to) }
  const show = open && !!found && q.trim().length > 1
  return <form className="search" role="search" action="/horses" onSubmit={e => { e.preventDefault(); go(at >= 0 && items[at] ? items[at].to : all()) }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
    <div className="searchbar speakable"><Icon name="search" /><input ref={input} name="q" type="search" autoComplete="off" autoFocus={auto} placeholder={t('Horse, owner or ID')} aria-label={t('Search horses, owners and stud farms')} role="combobox" aria-expanded={show} aria-controls={id} aria-activedescendant={at >= 0 ? id + at : undefined}
      value={q} onChange={e => { setQ(e.target.value); setAt(-1); setOpen(true) }} onFocus={() => setOpen(true)} onKeyDown={e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt(a => { const n = items.length; return n ? (a + (e.key === 'ArrowDown' ? 1 : a < 0 ? 0 : -1) + n) % n : -1 }) }
        if (e.key === 'Escape' && show && !auto) { e.preventDefault(); setOpen(false) } }} /><Speak names /><button>{t('Search')}</button></div>
    {show ? <div className="hits" id={id} role="listbox" aria-label={t('Results')}>{found!.r.similar ? <p role="presentation">{t('No exact match. Similar names:')}</p> : null}{items.map((x, i) => <Link key={x.key} id={id + i} role="option" aria-selected={i === at} href={x.to} prefetch={false} onClick={() => { setOpen(false); onGo?.() }}>{x.body}</Link>)}
      {items.length ? null : <p>{q.trim().split(/\s+/).length > 2 ? t('Press Search to look for this.') : t('No horse or owner matches “{q}”. Try a shorter name.', { q: found!.q })}</p>}</div> : null}
    {open && !q ? <p className="hint">{t('You can also write a sentence, such as: black stallion in Rajasthan under 25,000')}</p> : null}
  </form>
}
/** Search from any page: the search button, or the / key. */
export function SearchDialog() {
  const ref = useRef<HTMLDialogElement>(null), [on, setOn] = useState(false), t = useT()
  useEffect(() => {
    const open = () => { setOn(true); ref.current?.showModal() }
    const key = (e: KeyboardEvent) => { if ((e.key === '/' && !(e.target as HTMLElement).closest('input,textarea,select')) || (e.key === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); open() } }
    addEventListener('open-search', open); addEventListener('keydown', key)
    return () => { removeEventListener('open-search', open); removeEventListener('keydown', key) }
  }, [])
  const close = () => ref.current?.close()
  return <dialog ref={ref} className="finder" aria-label={t('Search')} onClose={() => setOn(false)} onClick={e => { if (e.target === ref.current) close() }}>{on ? <><SearchBox auto onGo={close} /><button className="quiet" type="button" onClick={close}>{t('Close')}</button></> : null}</dialog>
}
export const SearchButton = ({ children, className }: { children: React.ReactNode; className?: string }) => <button type="button" className={className} onClick={() => dispatchEvent(new Event('open-search'))}>{children}</button>
