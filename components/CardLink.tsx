'use client'
import Link, { useLinkStatus } from 'next/link'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Portrait } from './Portrait'

/** What a card already knows of the page it leads to. */
export type Top = { name: string; what: string; pic: { name: string; photo: string | null; colour: string } }

/** The top of the horse's page, drawn by the phone itself while the page is on its way. It stands where the page will have it, so nothing moves when that comes. */
function Coming({ name, what, pic }: Top) {
  const main = document.getElementById('main')
  return createPortal(<div className="coming" style={{ top: main?.offsetTop }} aria-hidden="true"><div className="w page horse">
    <div className="protop stage"><div className="stagepic"><span className={pic.photo ? 'face' : 'face painted'}><Portrait h={pic} eager /></span><div className="proname"><div><p className="as-h1">{name}</p><p className="what">{what}</p></div></div></div><ul>{[0, 1, 2].map(i => <li key={i}><i /></li>)}</ul></div>
    <i /><i /><i className="tall" />
  </div></div>, document.body)
}
const Wait = ({ top }: { top?: Top }) => { const { pending } = useLinkStatus(); return pending && top ? <Coming {...top} /> : <span className={'loading' + (pending ? ' on' : '')} aria-hidden="true" /> }

/** Never loads the page before the tap: a finger touches many cards while scrolling, and each would count as a horse that was opened. */
export const CardLink = ({ href, children, className = 'card', top }: { href: string; children: ReactNode; className?: string; top?: Top }) =>
  <Link href={href} className={className} prefetch={false}>{children}<Wait top={top} /></Link>
