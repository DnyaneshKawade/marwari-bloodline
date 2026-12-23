'use client'
import { useState } from 'react'
import { useT } from './Language'

/** Which show a result is from: one of the calendar, or any other by its name and year. */
export function WhichShow({ fairs }: { fairs: { id: number; name: string }[] }) {
  const t = useT(), [fair, setFair] = useState(''), typed = !fairs.length || fair === 'other'
  return <>{fairs.length ? <label>{t('Fair or show')}<select name="fair" required value={fair} onChange={e => setFair(e.target.value)}><option value="" disabled>{t('Choose')}</option>{fairs.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}<option value="other">{t('Another show')}</option></select></label> : null}
    {typed ? <><label>{t('Name of the show')}<input name="show" required maxLength={80} placeholder="Marwari Horse Show" /></label><label>{t('City')}<input name="place" maxLength={60} /></label><label>{t('Year')}<input name="year" required inputMode="numeric" maxLength={4} /></label></> : null}</>
}
