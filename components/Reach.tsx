'use client'
import { useState, useTransition } from 'react'
import { numberOf } from '@/server/actions/contact'
import { Icon } from './Icon'
import { useT } from './Language'

const chat = (phone: string, text: string) => `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`
/** Message and Call for a number that its owner chose to show. The number is not in the page: it is asked for at the tap, so that nobody can collect them all. */
export function Reach({ farm, text, first = true }: { farm: number; text: string; /** Message is the main button here. */ first?: boolean }) {
  const t = useT(), [phone, setPhone] = useState(''), [error, setError] = useState(''), [busy, start] = useTransition(), main = first ? 'btn' : 'ghost'
  const ask = (by: 'chat' | 'call') => start(async () => {
    const r = await numberOf(farm).catch(() => ({ phone: '', error: t('That did not work. Check your connection and try again.') }))
    setPhone(r.phone); setError(r.error)
    if (r.phone) location.assign(by === 'chat' ? chat(r.phone, text) : `tel:+91${r.phone}`)
  })
  return <>{phone ? <><a className={main} href={chat(phone, text)} target="_blank" rel="noopener noreferrer"><Icon name="chat" />{t('Message')}</a><a className="ghost" href={`tel:+91${phone}`}><Icon name="phone" />{phone.slice(0, 5)} {phone.slice(5)}</a></>
    : <><button type="button" className={main} disabled={busy} onClick={() => ask('chat')}><Icon name="chat" />{t('Message')}</button><button type="button" className="ghost" disabled={busy} onClick={() => ask('call')}><Icon name="phone" />{t('Call')}</button></>}
    {error ? <p className="err" role="alert">{error}</p> : null}</>
}
