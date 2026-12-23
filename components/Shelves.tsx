'use client'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

/** Tabs that stay in view while scrolling. A new tab opens at its first horse, also when the last one was read far down. */
export function Shelves({ now, tabs, label, grid }: { now: string; tabs: { id: string; name: string; n: number; to: string }[]; label: string; grid: string }) {
  const bar = useRef<HTMLElement>(null), last = useRef(now)
  useEffect(() => {
    const nav = bar.current, tab = nav?.querySelector<HTMLElement>('[aria-current]')
    // Only the bar moves sideways. scrollIntoView would also move the page.
    if (nav && tab) nav.scrollTo({ left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2, behavior: last.current === now ? 'instant' : 'smooth' })
    const first = document.getElementById(grid)
    if (last.current !== now && nav && first && first.getBoundingClientRect().top < nav.getBoundingClientRect().bottom - 1) first.scrollIntoView({ behavior: 'instant' })
    last.current = now
  }, [now, grid])
  return <nav className="jump shelves" ref={bar} aria-label={label}>{tabs.map(x => <Link key={x.id} href={x.to} scroll={false} replace prefetch={false} aria-current={x.id === now ? 'page' : undefined}>{x.name}<small>{x.n.toLocaleString('en-IN')}</small></Link>)}</nav>
}
