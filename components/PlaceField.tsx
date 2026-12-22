'use client'
import { useEffect, useId, useState } from 'react'
import { placeName, type Place } from '@/domain/places'

/** A village or city, chosen from a list while typing so that it can be found on the map. Any other name is kept as typed. */
export function PlaceField({ name = 'place', label = 'Village or city', start = '', startId = 0, required, onPick }: { name?: string; label?: string; start?: string; startId?: number; required?: boolean; onPick?: (p: Place) => void }) {
  const [q, setQ] = useState(start), [id, setId] = useState(startId), [found, setFound] = useState<{ q: string; rows: Place[] } | null>(null), [used, setUsed] = useState(false), field = useId(), typing = used && !id && q.trim().length > 1
  useEffect(() => {
    if (!typing) return
    const stop = new AbortController(), t = setTimeout(() => fetch('/api/places?q=' + encodeURIComponent(q.trim()), { signal: stop.signal }).then(r => r.ok ? r.json() : Promise.reject()).then(rows => setFound({ q, rows })).catch(() => {}), 120)
    return () => { clearTimeout(t); stop.abort() }
  }, [q, typing])
  const rows = typing && found ? found.rows : []
  return <div className="pick place"><label htmlFor={field}>{label}</label><input id={field} name={name} value={q} maxLength={90} required={required} autoComplete="off" placeholder="Type a name or PIN code" onFocus={() => setUsed(true)} onChange={e => { setQ(e.target.value); setId(0) }} /><input type="hidden" name={name + '_id'} value={id || ''} />
    {rows.length ? <ul>{rows.map(p => <li key={p.id}><button type="button" onClick={() => { setQ(placeName(p)); setId(p.id); onPick?.(p) }}><span><b>{p.name}</b> <small>{[p.district === p.name ? '' : p.district, p.state, p.pin].filter(Boolean).join(', ')}</small></span></button></li>)}</ul>
      : typing && found?.q === q ? <p className="hint">Not in our list. Choose a bigger place close by to be found on the map.</p> : null}</div>
}
