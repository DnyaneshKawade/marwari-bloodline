'use client'
import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

/** A line at the top of the screen while the next page is on its way, so that a press is never without an answer. */
const Going = () => { const { pending } = useLinkStatus(); return <span className={'going' + (pending ? ' on' : '')} aria-hidden="true" /> }
export function NavLink({ href, children, className, label }: { href: string; children: ReactNode; className?: string; label?: string }) {
  const here = usePathname() === href
  return <Link href={href} className={className} prefetch={false} aria-label={label} aria-current={here ? 'page' : undefined} onClick={() => { if (here) scrollTo({ top: 0 }) }}>{children}<Going /></Link>
}
