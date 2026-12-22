'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'
import { Portrait } from './Portrait'
import { commonAncestors } from '@/domain/pedigree'
import type { Node } from '@/domain/types'

export function Pedigree({ id, name, nodes, edit, seeHeld }: { id: number; name: string; nodes: Node[]; edit: boolean; seeHeld: boolean }) {
  const t = useT(), deep = nodes.some(n => n.path.length === 4), [gens, setGens] = useState(3), [lit, setLit] = useState(0)
  const by = new Map(nodes.map(n => [n.path, n])), common = commonAncestors(nodes), rows = 2 ** gens
  const paths: string[] = []
  const walk = (p: string) => { if (p.length > gens) return; const up = by.get(p.slice(0, -1)); if (p.length === 1 || (up && up.status !== 'rejected' && (!up.held || seeHeld))) { paths.push(p); walk(p + 's'); walk(p + 'd') } }
  walk('s'); walk('d')
  const place = (p: string) => { const span = rows / 2 ** p.length; let row = 0; for (const c of p) row = row * 2 + (c === 'd' ? 1 : 0); return { gridColumn: p.length, gridRow: `${row * span + 1} / span ${span}` } }
  return <div className="ped">
    <div className="pedbar">{common.length ? <div className="common"><b>{t('On both sides of {name}', { name })}</b>{common.map(c => <button key={c.id} type="button" className="chip" aria-pressed={lit === c.id} onClick={() => { setLit(lit === c.id ? 0 : c.id); if (Math.max(...c.sire, ...c.dam) > gens) setGens(4) }}>{c.name} <span>{c.sire.join(', ')} × {c.dam.join(', ')}</span></button>)}</div> : <span />}
      {deep ? <button type="button" className="chip" aria-pressed={gens === 4} onClick={() => setGens(gens === 4 ? 3 : 4)}>{t(gens === 4 ? 'Show 3 generations' : 'Show 4 generations')}</button> : null}</div>
    <div className="scroll" tabIndex={0} role="group" aria-label={t('Bloodline of {name}. Scrolls sideways.', { name })}><ul className="tree" style={{ gridTemplateRows: `repeat(${rows}, minmax(58px, auto))`, gridTemplateColumns: `repeat(${gens}, minmax(var(--node), 1fr))` }}>{paths.map(p => {
      const n = by.get(p), role = p.at(-1) === 's' ? 'Sire' : 'Dam', cls = `node ${p.at(-1)} ${p.length === 1 ? 'first' : ''}`
      if (!n) return <li key={p} className={cls} style={place(p)}>{edit && p.length === 1 ? <Link className="empty add" href={`/horse/${id}/parent/${role.toLowerCase()}`}><Icon name="plus" size={18} />{t(role === 'Sire' ? 'Add sire' : 'Add dam')}</Link> : <span className="empty">{t(role === 'Sire' ? 'Sire not recorded' : 'Dam not recorded')}</span>}</li>
      const sure = n.status === 'verified', body = <><span className="nodepic"><Portrait h={n} thumb /></span><b>{n.name}</b><small>{t(role)}{n.year ? ', ' + n.year : ''}</small><small className={sure ? 'sure' : 'unsure'}>{t(n.status === 'rejected' ? 'Rejected' : n.held ? 'Admin is checking' : sure ? 'Verified' : 'Not verified')}</small></>
      const c = `${sure ? '' : 'open'} ${lit === n.id ? 'lit' : ''}`
      return <li key={p} className={cls} style={place(p)}>{n.held && !seeHeld ? <span className={c}>{body}</span> : <Link className={c} href={`/horse/${n.id}`} prefetch={false}>{body}</Link>}</li>
    })}</ul></div></div>
}
