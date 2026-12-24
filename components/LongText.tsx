'use client'
import { useState } from 'react'
import { Speak } from './Speak'

/** A box for several lines that shows how much room is left. */
export function LongText({ name, label, max, start = '', placeholder }: { name: string; label: string; max: number; start?: string; placeholder?: string }) {
  const [n, setN] = useState(start.length), at = (x: number) => x.toLocaleString('en-IN')
  return <div className="speakable long"><label>{label}<textarea name={name} rows={5} maxLength={max} defaultValue={start} placeholder={placeholder} onChange={e => setN(e.target.value.length)} /><small className="hint countdown">{at(n)} / {at(max)}</small></label><Speak /></div>
}
