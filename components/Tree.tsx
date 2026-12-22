import Link from 'next/link'
import type { ReactNode } from 'react'
import { publicId, treeOf, type Horse, type Status } from '@/lib/data'
import { yearOf } from './ui'

export async function Tree({ root, seeHeld }: { root: Horse; seeHeld: boolean }) {
  const { horses, links } = await treeOf(root), cells: ReactNode[] = []
  const walk = (h: Horse | undefined, col: number, row: number, span: number, role: 'sire' | 'dam' | null, status: Status) => {
    const key = `${col}-${row}`, style = { gridColumn: col, gridRow: `${row} / span ${span}` }, label = role === 'sire' ? 'Sire' : 'Dam'
    if (!h) { cells.push(<div key={key} className="no" style={style}>{label} not recorded</div>); return }
    if (status === 'rejected' || (h.hold && !seeHeld && col > 1)) { cells.push(<div key={key} className="no" style={style}>{h.name}<small>{status === 'rejected' ? 'Rejected' : 'Admin is checking'}</small></div>); return }
    cells.push(col === 1 ? <div key={key} className="me" style={style}>{h.name}<small>{publicId(h.id)}</small></div>
      : <Link key={key} href={`/horse/${h.id}`} prefetch={false} className={status === 'verified' ? undefined : 'nv'} style={style}>{h.name}<small>{label}, {status === 'verified' ? yearOf(h) : 'not verified'}</small></Link>)
    if (col === 4) return
    const s = links.get(h.id + 'sire'), d = links.get(h.id + 'dam')
    walk(s && horses.get(s.parent_id), col + 1, row, span / 2, 'sire', s?.status ?? 'pending')
    walk(d && horses.get(d.parent_id), col + 1, row + span / 2, span / 2, 'dam', d?.status ?? 'pending')
  }
  walk(root, 1, 1, 8, null, 'verified')
  return <div className="scroll" tabIndex={0} role="group" aria-label="Family tree, scrolls sideways"><div className="tree">{cells}</div></div>
}
