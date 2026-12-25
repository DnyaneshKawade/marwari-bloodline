'use client'
import { useState, useTransition } from 'react'
import { numberOf } from '@/server/actions/contact'
import { Icon } from './Icon'
import { useT } from './Language'

const chat = (phone: string, text: string) => `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`
/** Message and Call for a number that its owner chose to show. The number is not in the page: it is asked for at the tap, so that nobody can collect them all. */
export function Reach({ farm, text, first = true, only }: { farm: number; text: string; /** Message is the main button here. */ first?: boolean; /** Without Call: a wide button, or the bare sign in a post. */ only?: 'wide' | 'sign' }) {
  const t = useT(), [phone, setPhone] = useState(''), [error, setError] = useState(''), [busy, start] = useTransition(), main = only === 'sign' ? 'onpost' : first ? 'btn' : only ? 'soft' : 'ghost', word = <><Icon name="chat" size={only === 'sign' ? 26 : 20} />{only === 'sign' ? null : t('Message')}</>, name = only === 'sign' ? t('Message') : undefined
  const ask = (by: 'chat' | 'call') => start(async () => {
    const r = await numberOf(farm).catch(() => ({ phone: '', error: t('That did not work. Check your connection and try again.') }))
    setPhone(r.phone); setError(r.error)
    if (r.phone) location.assign(by === 'chat' ? chat(r.phone, text) : `tel:+91${r.phone}`)
  })
  return <>{phone ? <><a className={main} href={chat(phone, text)} target="_blank" rel="noopener noreferrer" aria-label={name}>{word}</a>{only === 'sign' ? null : <a className={only ? 'soft' : 'ghost'} href={`tel:+91${phone}`}><Icon name="phone" />{phone.slice(0, 5)} {phone.slice(5)}</a>}</>
    : <><button type="button" className={main} disabled={busy} aria-label={name} onClick={() => ask('chat')}>{word}</button>{only ? null : <button type="button" className="ghost" disabled={busy} onClick={() => ask('call')}><Icon name="phone" />{t('Call')}</button>}</>}
    {error ? <p className="err" role="alert">{error}</p> : null}</>
}
