'use client'
import Link from 'next/link'
import { type CSSProperties, useState } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'
import { Portrait } from './Portrait'
import { MOST, usePinchZoom } from './usePinchZoom'
import { ancestorName } from '@/domain/relation'
import type { Node } from '@/domain/types'

const STEP = 1.3
/** Four generations start smaller on a phone, so that they also fit the width. */
const fit = (gens: number) => gens === 4 && matchMedia('(max-width: 859px)').matches ? 0.75 : 1

export function Pedigree({ id, name, nodes, edit, seeHeld }: { id: number; name: string; nodes: Node[]; edit: boolean; seeHeld: boolean }) {
  const t = useT(), deep = nodes.some(n => n.path.length === 4), [gens, setGens] = useState(3)
  const [least, setLeast] = useState(1), { box, zoom, zoomTo } = usePinchZoom(least)
  const show = (g: number) => { setGens(g); setLeast(fit(g)); zoomTo(fit(g), fit(g)) }
  const by = new Map(nodes.map(n => [n.path, n]))
  // The last ancestor of each branch gets one row, and everyone before it spans the rows of its own
  // ancestors, so ancestors that are not recorded leave no empty space.
  const places: { path: string; row: number; span: number }[] = []
  let rows = 0
  const walk = (path: string) => {
    const place = { path, row: rows + 1, span: 1 }, n = by.get(path)
    places.push(place)
    const open = n && path.length < gens && n.status !== 'rejected' && (!n.held || seeHeld) && (by.has(path + 's') || by.has(path + 'd'))
    if (open) { walk(path + 's'); walk(path + 'd') } else rows++
    place.span = rows + 1 - place.row
  }
  walk('s'); walk('d')
  const cols = Math.max(...places.map(p => p.path.length))
  // On a phone two or more columns are narrow: a horse with room above and below shows its picture
  // on top, and the last ones show it beside the small text.
  const shape = (span: number) => cols < 2 ? '' : span > 1 ? 'tall' : 'tip'
  return <div className="ped">
    <div className="pedbar">{nodes.length ? <p className="hint taphint">{t('Tap a horse to open its profile.')}</p> : null}
      {deep ? <button type="button" className="chip" aria-pressed={gens === 4} onClick={() => show(gens === 4 ? 3 : 4)}>{t(gens === 4 ? 'Show 3 generations' : 'Show 4 generations')}</button> : null}
      {nodes.length ? <div className="zoom" role="group" aria-label={t('Zoom')}>
        <button type="button" aria-label={t('Zoom out')} disabled={zoom <= least} onClick={() => zoomTo(zoom / STEP)}><Icon name="minus" size={20} /></button>
        <button type="button" aria-label={t('Fit to screen')} onClick={() => zoomTo(least)}>{Math.round(zoom * 100)}%</button>
        <button type="button" aria-label={t('Zoom in')} disabled={zoom >= MOST} onClick={() => zoomTo(zoom * STEP)}><Icon name="plus" size={20} /></button></div> : null}</div>
    <div ref={box} className="scroll" tabIndex={0} role="group" aria-label={t('Bloodline of {name}. Scrolls sideways.', { name })}><ul className="tree" style={{ '--z': zoom, '--deep': gens / 3, '--cols': cols, gridTemplateColumns: cols < 3 ? `repeat(${cols}, minmax(0, 1fr))` : `repeat(${cols - 1}, minmax(0, 0.9fr)) minmax(0, 1.15fr)` } as CSSProperties}>{places.map(({ path: p, row, span }) => {
      const n = by.get(p), role = p.at(-1) === 's' ? 'Sire' : 'Dam', cls = `node ${p.at(-1)} ${p.length === 1 ? 'first' : ''}`, at = { gridColumn: p.length, gridRow: `${row} / span ${span}` }
      if (!n) return <li key={p} className={cls} style={at}>{edit && p.length === 1 ? <Link className="empty add" href={`/horse/${id}/parent/${role.toLowerCase()}`}><Icon name="plus" size={18} />{t(role === 'Sire' ? 'Add sire' : 'Add dam')}</Link> : <span className="empty">{t(role === 'Sire' ? 'Sire not recorded' : 'Dam not recorded')}</span>}</li>
      const sure = n.status === 'verified', shut = n.held && !seeHeld, look = `kin ${shape(span)}`
      const body = <><span className="kinpic"><Portrait h={n} thumb /></span><b>{n.name}</b><small className="rel"><span>{ancestorName(t, p)}</span>{n.year ? <span className="yr">{n.year}</span> : null}</small>
        <small className={sure ? 'sure' : 'unsure'}>{t(n.status === 'rejected' ? 'Rejected' : n.held ? 'Admin is checking' : sure ? 'Verified' : 'Not verified')}</small>{shut ? null : <span className="kingo"><Icon name="next" size={18} /></span>}</>
      return <li key={p} className={cls} style={at}>{shut ? <span className={look}>{body}</span> : <Link className={look} href={`/horse/${n.id}`} prefetch={false}>{body}</Link>}</li>
    })}</ul></div></div>
}
