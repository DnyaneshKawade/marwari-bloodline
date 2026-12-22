'use client'
import { useState } from 'react'
import { useT } from './Language'

/** What someone wrote. A long text starts folded, so that it does not push the rest of the page away. */
export function Story({ text }: { text: string }) {
  const long = text.length > 320 || text.split('\n').length > 7, [open, setOpen] = useState(false), t = useT()
  return <div className="story"><p className={long && !open ? 'about folded' : 'about'}>{text}</p>{long ? <button type="button" className="link" aria-expanded={open} onClick={() => setOpen(!open)}>{t(open ? 'Show less' : 'Read more')}</button> : null}</div>
}
