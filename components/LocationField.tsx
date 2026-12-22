'use client'
import { useEffect, useState } from 'react'
import type { Area, Areas } from '@/domain/places'

const NONE: Areas = { state: '', district: '', taluka: '', states: [], districts: [], talukas: [] }
const ask = async (q: Area): Promise<Areas> => { const r = await fetch('/api/areas?' + new URLSearchParams(q)); if (!r.ok) throw new Error(); return r.json() }

/** Three short lists, then the address in the member's own words. */
export function LocationField({ start, address = '', optional, legend = 'Where you are' }: { start?: Area; address?: string; optional?: boolean; legend?: string }) {
  const [at, setAt] = useState<Areas>(NONE), [lost, setLost] = useState(false), { state = '', district = '', taluka = '' } = start ?? {}
  const load = (q: Area) => ask(q).then(a => { setAt(a); setLost(false) }).catch(() => setLost(true))
  useEffect(() => {
    let gone = false
    ask({ state, district, taluka }).then(a => { if (!gone) setAt(a) }).catch(() => { if (!gone) setLost(true) })
    return () => { gone = true }
  }, [state, district, taluka])
  const pick = (name: 'state' | 'district' | 'taluka', label: string, rows: string[], next: (v: string) => Area) =>
    <label>{label}<select name={name} value={at[name]} required={!optional || (name !== 'state' && !!at.state)} disabled={!rows.length} onChange={e => load(next(e.target.value))}><option value="">Choose</option>{rows.map(r => <option key={r}>{r}</option>)}</select></label>
  return <fieldset className="fields where"><legend>{legend}</legend>
    <div className="two2">{pick('state', 'State', at.states, v => ({ state: v, district: '', taluka: '' }))}{pick('district', 'District', at.districts, v => ({ state: at.state, district: v, taluka: '' }))}{pick('taluka', 'Taluka or tehsil', at.talukas, v => ({ state: at.state, district: at.district, taluka: v }))}</div>
    <label>Address<input name="address" maxLength={160} defaultValue={address} autoComplete="off" placeholder="Village or city, and a landmark" /></label><p className="hint">Everyone can see the address, so write only as much as you want to share.</p>
    {lost ? <p className="err" role="alert">The list did not load. Check your connection. <button type="button" className="quiet" onClick={() => load(at)}>Try again</button></p> : null}</fieldset>
}
