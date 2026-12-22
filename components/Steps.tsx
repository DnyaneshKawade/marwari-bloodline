'use client'
import { Children, useRef, useState, type ReactNode } from 'react'
import { useT } from './Language'

/** Splits a long form into short steps. All fields stay in the page, so nothing typed is lost when going back. */
export function Steps({ names, children, done }: { names: string[]; children: ReactNode; done: string }) {
  const t = useT(), [at, setAt] = useState(0), box = useRef<HTMLDivElement>(null), parts = Children.toArray(children), last = at === names.length - 1
  const go = (to: number) => {
    const fields = box.current!.querySelectorAll<HTMLInputElement>(`[data-step="${at}"] :is(input,select)`)
    if (to > at) for (const f of fields) if (f.offsetParent && !f.reportValidity()) return
    setAt(to); box.current!.scrollIntoView({ block: 'start' })
  }
  return <div ref={box} className="steps"><ol className="progress">{names.map((n, i) => <li key={n} aria-current={i === at ? 'step' : undefined} className={i <= at ? 'on' : ''}><button type="button" disabled={i > at} onClick={() => go(i)}>{n}</button></li>)}</ol>
    {parts.map((p, i) => <div key={i} data-step={i} hidden={i !== at}>{p}</div>)}
    <div className="stepbar">{at ? <button type="button" className="quiet" onClick={() => go(at - 1)}>{t('Back')}</button> : <span />}{last ? <button key="send">{done}</button> : <button key="next" type="button" onClick={() => go(at + 1)}>{t('Next: {name}', { name: names[at + 1] })}</button>}</div></div>
}
