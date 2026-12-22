'use client'
import Link, { useLinkStatus } from 'next/link'
import { useState, type ReactNode } from 'react'

const Wait = () => { const { pending } = useLinkStatus(); return <span className={'loading' + (pending ? ' on' : '')} aria-hidden="true" /> }
/** Loads the next page as soon as a finger or pointer touches the card, so it opens at once. */
export function CardLink({ href, children, className = 'card' }: { href: string; children: ReactNode; className?: string }) {
  const [near, setNear] = useState(false), go = () => setNear(true)
  return <Link href={href} className={className} prefetch={near} onPointerEnter={go} onTouchStart={go} onFocus={go}>{children}<Wait /></Link>
}
