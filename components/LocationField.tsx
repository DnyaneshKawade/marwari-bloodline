'use client'
import { useEffect, useState } from 'react'
import type { Area, Areas } from '@/domain/places'
import { PlaceField } from './PlaceField'

/** other = the village was typed, because our list does not have it. */
export type StartArea = Area & { name: string; other: boolean }
const NONE: Areas = { state: '', district: '', taluka: '', states: [], districts: [], talukas: [], villages: [] }
const LOST = 'The list did not load. Check your connection and try again.'
const ask = async (q: Area): Promise<Areas> => { const r = await fetch('/api/areas?' + new URLSearchParams(q)); if (!r.ok) throw new Error(); return r.json() }
const idOf = (a: Areas, name: string) => String(a.villages.find(v => v.name === name)?.id ?? '')

function Pick({ name, label, value, rows, onPick }: { name: string; label: string; value: string; rows: string[]; onPick: (v: string) => void }) {
  return <label>{label}<select name={name} value={value} required disabled={!rows.length} onChange={e => onPick(e.target.value)}><option value="">Choose</option>{rows.map(r => <option key={r}>{r}</option>)}</select></label>
}
/** Typing a village or PIN code fills everything in. The four lists show the answer, can correct it, and also work alone. */
export function LocationField({ start }: { start?: StartArea | null }) {
  const [at, setAt] = useState<Areas>(NONE), [village, setVillage] = useState(''), [says, setSays] = useState('')
  const load = async (q: Area, name = '') => {
    try {
      let a = await ask(q)
      // Nothing to choose from: take the only answer, as in a district with one taluka.
      if (a.district && !a.taluka && a.talukas.length === 1) a = await ask({ ...q, taluka: a.talukas[0] })
      setAt(a); setVillage(idOf(a, name)); setSays('')
    } catch { setSays(LOST) }
  }
  const { state = '', district = '', taluka = '', name = '', other = false } = start ?? {}
  useEffect(() => {
    let gone = false
    ask({ state, district, taluka }).then(a => { if (!gone) { setAt(a); setVillage(other ? 'other' : idOf(a, name)) } }).catch(() => { if (!gone) setSays(LOST) })
    return () => { gone = true }
  }, [state, district, taluka, name, other])
  return <fieldset className="fields where"><legend>Where you are</legend>
    <PlaceField name="quick" label="Village, city or PIN code" onPick={p => load(p, p.name)} /><p className="hint">Choose yours from the list and we fill in the rest. Or choose step by step:</p>
    <div className="two2"><Pick name="state" label="State" value={at.state} rows={at.states} onPick={v => load({ state: v, district: '', taluka: '' })} />
      <Pick name="district" label="District" value={at.district} rows={at.districts} onPick={v => load({ state: at.state, district: v, taluka: '' })} />
      <Pick name="taluka" label="Taluka or tehsil" value={at.taluka} rows={at.talukas} onPick={v => load({ state: at.state, district: at.district, taluka: v })} />
      <label>Village or city<select name="place_id" value={village} required disabled={!at.villages.length} onChange={e => setVillage(e.target.value)}><option value="">Choose</option>{at.villages.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}{at.villages.length ? <option value="other">Not in this list</option> : null}</select></label></div>
    {village === 'other' ? <label>Name of the village<input name="village" required maxLength={60} defaultValue={other ? name : ''} /></label> : null}
    {says ? <p className="err" role="alert">{says}</p> : null}</fieldset>
}
