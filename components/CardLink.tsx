'use client'
import Link, { useLinkStatus } from 'next/link'
import { useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { Icon } from './Icon'
import { ground, Pic } from './Pic'

/** What a card already knows of the page it leads to. */
export type Top = { name: string; what: string; pic: { name: string; photo: string | null; colour: string } }

/** The top of the horse's page, drawn by the phone itself while the page is on its way. It stands where the page will have it, so nothing moves when that comes. */
function Coming({ name, what, pic, early }: Top & { early: boolean }) {
  const main = document.getElementById('main')
  return createPortal(<div className="coming" style={{ top: main?.offsetTop }} aria-hidden="true"><div className="w page profile horse">
    <i className="wash" style={ground(pic.colour)} /><div className="phead"><span className="headbtn"><Icon name="back" size={26} /></span><p className="pname">{name}</p><span className="headbtn"><Icon name="share" size={24} /></span></div>
    <div className="protop"><Pic h={pic} head eager className={early ? 'moving' : ''} /><ul>{[0, 1, 2].map(i => <li key={i}><i /></li>)}</ul></div>
    <div className="bio"><p className="big">{what}</p></div>
    <i className="bar" /><i className="bar" /><i className="bar tall" />
  </div></div>, document.body)
}
const Wait = ({ top, early }: { top?: Top; early: boolean }) => { const { pending } = useLinkStatus(); return (pending || early) && top ? <Coming {...top} early={early} /> : <span className={'loading' + (pending ? ' on' : '')} aria-hidden="true" /> }

/** Never loads the page before the tap: a finger touches many cards while scrolling, and each would count as a horse that was opened.
 *  The picture that was tapped grows into the one on the horse's page, where the phone can do that. */
export function CardLink({ href, children, className = 'card', top, ground: style }: { href: string; children: ReactNode; className?: string; top?: Top; ground?: CSSProperties }) {
  const [early, setEarly] = useState(false), link = useRef<HTMLAnchorElement>(null)
  const grow = (e: MouseEvent) => {
    const from = link.current?.querySelector<HTMLElement>('.ph, .pic') ?? link.current
    if (!top || !from || e.metaKey || e.ctrlKey || e.shiftKey || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    from.style.viewTransitionName = 'horse'
    // Shown before the router answers. Two pictures cannot both be the one that moves, so the drawn one is only named here, after the card was seen.
    // It goes with this card, or after a while if the page never came.
    const move = document.startViewTransition(() => { from.style.viewTransitionName = ''; if (!document.querySelector('main .moving')) flushSync(() => setEarly(true)) })
    // The browser may skip the movement, for example when the next page is already there.
    move.ready.catch(() => {})
    move.finished.catch(() => {}).finally(() => setTimeout(() => setEarly(false), 400))
  }
  return <Link ref={link} href={href} className={className} style={style} prefetch={false} onClick={grow}>{children}<Wait top={top} early={early} /></Link>
}
