'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { rough } from '@/domain/places'
import { Icon } from './Icon'
import { PlaceField } from './PlaceField'

const WHY = { 1: 'You did not allow your location. Type a village or city instead.', 2: 'Your phone could not find its location. Type a village or city instead.', 3: 'Finding your location took too long. Try again, or type a village or city.' } as Record<number, string>
/** Two ways to say where: the phone's own location, or a place chosen by name. */
export function NearForm({ query, start }: { query: Record<string, string>; start: string }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [problem, setProblem] = useState('')
  const go = (where: Record<string, string>) => router.push('/near?' + new URLSearchParams({ ...query, ...where }), { scroll: false })
  const locate = () => {
    if (!navigator.geolocation) return setProblem(WHY[2])
    setBusy(true); setProblem('')
    navigator.geolocation.getCurrentPosition(p => { setBusy(false); go({ at: `${rough(p.coords.latitude)},${rough(p.coords.longitude)}` }) }, e => { setBusy(false); setProblem(WHY[e.code] ?? WHY[2]) }, { maximumAge: 600_000, timeout: 12_000 })
  }
  return <form className="nearform" onSubmit={e => e.preventDefault()}><button type="button" onClick={locate} disabled={busy}><Icon name="pin" />{busy ? 'Finding you' : 'Near me'}</button>
    <PlaceField key={start} label="Or near a village or city" start={start} onPick={p => go({ place: String(p.id) })} />{problem ? <p className="err" role="alert">{problem}</p> : null}</form>
}
