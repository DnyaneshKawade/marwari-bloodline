'use client'
import { useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'

/** Photos to swipe through, with their number. The swipe itself is plain scrolling, so it also works before the script has loaded. */
export function Gallery({ children }: { children: ReactNode[] }) {
  const box = useRef<HTMLDivElement>(null), [at, setAt] = useState(0), t = useT(), all = children.length
  const go = (by: number) => box.current?.scrollBy({ left: by * box.current.clientWidth, behavior: 'smooth' })
  return <><div className="gallery" ref={box} tabIndex={all > 1 ? 0 : undefined} role="group" aria-label={t('Photos')} onScroll={e => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>{children}</div>
    {all > 1 ? <><span className="nth">{at + 1} / {all}</span>
      <button type="button" className="turn" disabled={at === 0} aria-label={t('Previous photo')} onClick={() => go(-1)}><Icon name="next" /></button>
      <button type="button" className="turn" disabled={at === all - 1} aria-label={t('Next photo')} onClick={() => go(1)}><Icon name="next" /></button></> : null}</>
}
