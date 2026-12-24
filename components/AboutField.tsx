'use client'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { later } from '@/domain/language'
import { useT } from './Language'
import { Speak } from './Speak'

/** Beginnings of a sentence. An empty box is hard to fill, and these are the subjects that make people trust a stranger. */
const STARTS = [[later('Our story'), later('Our family has kept Marwari horses since')], [later('Our bloodlines'), later('We are known for the bloodline of')], [later('Visits'), later('You are welcome to visit us. Please call before coming, best between')]]
export function AboutField({ start }: { start: string }) {
  const t = useT(), [v, setV] = useState(start), box = useRef<HTMLTextAreaElement>(null)
  // Written at once, so that the next key typed lands behind it.
  const add = (s: string) => { flushSync(() => setV(x => (x.trim() ? x.trimEnd() + '\n' : '') + s)); const b = box.current; b?.focus(); b?.setSelectionRange(b.value.length, b.value.length) }
  return <div className="fields"><div className="speakable long"><label>{t('About you and your horses')}<textarea ref={box} name="about" maxLength={800} rows={5} value={v} onChange={e => setV(e.target.value)} /></label><Speak /></div>
    <div className="row"><span className="hint">{t('Start with:')}</span>{STARTS.map(([name, s]) => <button key={name} type="button" className="chip" disabled={v.includes(t(s).trim())} onClick={() => add(t(s) + ' ')}>{t(name)}</button>)}</div></div>
}
