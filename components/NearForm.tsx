'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { rough, type Areas } from '@/domain/places'
import { Icon } from './Icon'
import { AreaFilter } from './AreaFilter'

const WHY = { 1: 'You did not allow your location. Choose your state and district instead.', 2: 'Your phone could not find its location. Choose your state and district instead.', 3: 'Finding your location took too long. Try again, or choose your state and district.' } as Record<number, string>
/** Two ways to say where: the phone's own location, or a district. */
export function NearForm({ query, area }: { query: Record<string, string>; area: Areas }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [problem, setProblem] = useState('')
  const go = (where: Record<string, string>) => router.push('/near?' + new URLSearchParams({ ...query, ...where }), { scroll: false })
  const locate = () => {
    if (!navigator.geolocation) return setProblem(WHY[2])
    setBusy(true); setProblem('')
    navigator.geolocation.getCurrentPosition(p => { setBusy(false); go({ at: `${rough(p.coords.latitude)},${rough(p.coords.longitude)}` }) }, e => { setBusy(false); setProblem(WHY[e.code] ?? WHY[2]) }, { maximumAge: 600_000, timeout: 12_000 })
  }
  return <form className="nearform" onSubmit={e => e.preventDefault()}><button type="button" onClick={locate} disabled={busy}><Icon name="pin" />{busy ? 'Finding you' : 'Near me'}</button>
    <AreaFilter path="/near" query={query} all={false} state={area.state} district={area.district} states={area.states} districts={area.districts} />{problem ? <p className="err" role="alert">{problem}</p> : null}</form>
}
