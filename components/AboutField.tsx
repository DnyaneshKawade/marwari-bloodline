'use client'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

/** Beginnings of a sentence. An empty box is hard to fill, and these are the subjects that make people trust a stranger. */
const STARTS = [['Our story', 'Our family has kept Marwari horses since '], ['Our bloodlines', 'We are known for the bloodline of '], ['Visits', 'You are welcome to visit us. Please call before coming, best between ']]
export function AboutField({ start }: { start: string }) {
  const [v, setV] = useState(start), box = useRef<HTMLTextAreaElement>(null)
  // Written at once, so that the next key typed lands behind it.
  const add = (s: string) => { flushSync(() => setV(x => (x.trim() ? x.trimEnd() + '\n' : '') + s)); const b = box.current; b?.focus(); b?.setSelectionRange(b.value.length, b.value.length) }
  return <div className="fields"><label>About you and your horses<textarea ref={box} name="about" maxLength={800} rows={5} value={v} onChange={e => setV(e.target.value)} /></label>
    <div className="row"><span className="hint">Start with:</span>{STARTS.map(([name, s]) => <button key={name} type="button" className="chip" disabled={v.includes(s.trim())} onClick={() => add(s)}>{name}</button>)}</div></div>
}
