'use client'
import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'

export type Tab = { id: string; name: string; body: ReactNode }
/**
 * Tabs of one page. Every part is in the page from the start, so search engines and links find all of it.
 * The open tab is in the address (#results). A link to anything inside a tab opens that tab.
 */
export function Tabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const [asked, setAsked] = useState(tabs[0].id), now = tabs.some(x => x.id === asked) ? asked : tabs[0].id
  const bar = useRef<HTMLElement>(null), goal = useRef<string | null>(null), [turn, setTurn] = useState(0), seen = useRef(false), slide = useRef(false)
  const open = useCallback((id: string) => {
    const tab = document.getElementById(id)?.closest('.tabpart')?.id
    if (!tab) return
    goal.current = id
    setAsked(tab); setTurn(n => n + 1)
  }, [])
  useLayoutEffect(() => {
    const read = () => { if (location.hash) open(decodeURIComponent(location.hash.slice(1))) }
    read()
    // A plain link to a part would leave an entry in the history that the router does not know, and Back would get stuck there.
    const link = (e: globalThis.MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="#"]'), id = a?.getAttribute('href')!.slice(1)
      if (!id || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || !document.getElementById(id)?.closest('.tabpart')) return
      e.preventDefault()
      history.replaceState(null, '', '#' + id)
      open(id)
    }
    addEventListener('hashchange', read)
    document.addEventListener('click', link)
    return () => { removeEventListener('hashchange', read); document.removeEventListener('click', link) }
  }, [open])
  useLayoutEffect(() => {
    const nav = bar.current!, tab = nav.querySelector<HTMLElement>('[aria-current]')
    // Only the bar moves sideways. scrollIntoView would also move the page.
    if (tab) nav.scrollTo({ left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2, behavior: seen.current ? 'smooth' : 'instant' })
    seen.current = true
    if (goal.current) document.getElementById(goal.current)?.scrollIntoView({ behavior: slide.current && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' })
    goal.current = null; slide.current = false
  }, [now, turn])
  const press = (id: string) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    // Pressed after reading far down, the new tab starts at its top. With the bar low on the screen,
    // it slides up, so that the new part can be seen. Otherwise the page stays where it is.
    const at = bar.current!.getBoundingClientRect(), low = at.top > innerHeight / 2
    if (low || document.getElementById(now)!.getBoundingClientRect().top < at.bottom - 1) { goal.current = id; slide.current = low }
    setAsked(id); setTurn(n => n + 1)
    history.replaceState(null, '', '#' + id)
  }
  return <><nav className="jump shelves fit" ref={bar} aria-label={label}>{tabs.map(x => <a key={x.id} href={'#' + x.id} onClick={press(x.id)} aria-current={x.id === now ? 'true' : undefined}>{x.name}</a>)}</nav>
    <noscript><style>{'.tabpart[hidden]{display:block!important}'}</style></noscript>
    {tabs.map(x => <div key={x.id} id={x.id} className="tabpart" hidden={x.id !== now}>{x.body}</div>)}</>
}
