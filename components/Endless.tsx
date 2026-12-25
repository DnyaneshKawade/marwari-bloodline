'use client'
import Link from 'next/link'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { useT } from './Language'

/** One more part of a list. next: the address of the part after it, or null at the end. stopped: the daily limit is reached, so this is not the end. */
export type Part = { rows: ReactNode; next: string | null; stopped?: boolean }
type Seen = { parts: ReactNode[]; next: string | null; stopped?: boolean }

/** What was loaded in the lists seen last, so that the way back from a horse leads to the same place. */
const kept = new Map<string, Seen>(), KEEP = 5
let back = false
if (typeof window !== 'undefined') addEventListener('popstate', () => { back = true })

/** The rest of a list. It comes by itself before the end is in sight. The button is for a phone that lost its connection, and a plain link without scripts. */
export function Endless({ at, first, load, children }: { at: string; first: string; load: (next: string) => Promise<Part>; children: string }) {
  const t = useT(), [seen, setSeen] = useState<Seen>(() => (back && kept.get(at)) || { parts: [], next: first }), [state, setState] = useState<'' | 'busy' | 'failed'>('')
  const end = useRef<HTMLDivElement>(null), busy = useRef(false), { next } = seen
  useEffect(() => { back = false }, [])
  const more = useCallback(async () => {
    if (!next || busy.current) return
    busy.current = true; setState('busy')
    try {
      const part = await load(next), now = { parts: [...seen.parts, part.rows], next: part.next, stopped: part.stopped }
      kept.delete(at); kept.set(at, now)
      if (kept.size > KEEP) kept.delete(kept.keys().next().value!)
      setSeen(now); setState('')
    } catch { setState('failed') }
    busy.current = false
  }, [at, load, next, seen])
  useEffect(() => {
    if (!next || state) return
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) more() }, { rootMargin: '1200px' })
    near.observe(end.current!)
    return () => near.disconnect()
  }, [more, next, state])
  return <>{seen.parts.map((p, i) => <div key={i} className="part">{p}</div>)}
    <div ref={end} className="pager" aria-live="polite">{next ? <Link className="btn quiet" aria-busy={state === 'busy'} href={next} prefetch={false} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); more() }}>{state === 'busy' ? t('Please wait.') : children}</Link> : seen.stopped ? null : <p className="hint">{t('You have seen them all')}</p>}</div></>
}
