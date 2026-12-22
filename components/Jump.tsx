'use client'
import { useEffect, useRef, useState } from 'react'
import { useT } from './Language'

/** Links to the parts of a long page. They stay in view while scrolling, and the part being read is marked. */
export function Jump({ parts }: { parts: [id: string, name: string][] }) {
  const [now, setNow] = useState(''), bar = useRef<HTMLElement>(null), t = useT(), ids = parts.map(p => p[0]).join()
  useEffect(() => {
    const seen = new IntersectionObserver(all => { for (const x of all) if (x.isIntersecting) setNow(x.target.id) }, { rootMargin: '-130px 0px -65% 0px' })
    for (const id of ids.split(',')) { const part = document.getElementById(id); if (part) seen.observe(part) }
    return () => seen.disconnect()
  }, [ids])
  // Only the bar moves sideways. scrollIntoView would also stop the person's own scrolling.
  useEffect(() => { const a = bar.current?.querySelector<HTMLElement>('[aria-current]'); if (a) bar.current?.scrollTo({ left: a.offsetLeft - 18, behavior: 'smooth' }) }, [now])
  return <nav className="jump" ref={bar} aria-label={t('On this page')}>{parts.map(([id, name]) => <a key={id} href={'#' + id} aria-current={now === id ? 'true' : undefined}>{name}</a>)}</nav>
}
