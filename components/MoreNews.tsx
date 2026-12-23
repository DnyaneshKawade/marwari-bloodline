'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

/** Asks for more news before its end is in sight. It is a plain link too. How much is shown stands in the address, so the way back from a horse leads to the same place. */
export function MoreNews({ n, children }: { n: number; children: string }) {
  const link = useRef<HTMLAnchorElement>(null), router = useRouter(), to = `/?news=${n}`
  useEffect(() => {
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); router.replace(to, { scroll: false }) } }, { rootMargin: '700px' })
    near.observe(link.current!)
    return () => near.disconnect()
  }, [router, to])
  return <p className="pager"><Link ref={link} className="btn quiet" href={to} replace scroll={false} prefetch={false}>{children}</Link></p>
}
