'use client'
import { useRouter } from 'next/navigation'

/** Narrows the list of farms. Only places that have farms are offered. */
export function AreaFilter({ state, district, states, districts }: { state: string; district: string; states: string[]; districts: string[] }) {
  const router = useRouter(), go = (q: Record<string, string>) => router.push('/farms?' + new URLSearchParams(q), { scroll: false })
  return <div className="two2 narrow"><label>State<select value={state} onChange={e => go(e.target.value ? { state: e.target.value } : {})}><option value="">All states</option>{states.map(s => <option key={s}>{s}</option>)}</select></label>
    {state ? <label>District<select value={district} onChange={e => go(e.target.value ? { state, district: e.target.value } : { state })}><option value="">All districts</option>{districts.map(d => <option key={d}>{d}</option>)}</select></label> : null}</div>
}
