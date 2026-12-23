'use client'
import { useState } from 'react'
import { CLOSED_COOKIE, addClosed } from '@/domain/notices'
import type { Language } from '@/domain/language'
import { closeNotice } from '@/server/actions/notices'
import { Icon } from './Icon'
import { useT } from './Language'

/** Admin's notices on top of every page. One that is closed goes at once and does not come back. */
export function Notices({ list, member }: { list: { id: number; lang: Language; text: string }[]; member: boolean }) {
  const t = useT(), [gone, setGone] = useState<number[]>([]), left = list.filter(n => !gone.includes(n.id))
  const close = (id: number) => {
    setGone(g => [...g, id])
    if (member) return void closeNotice(id).catch(() => setGone(g => g.filter(x => x !== id)))
    const now = document.cookie.split('; ').find(c => c.startsWith(CLOSED_COOKIE + '='))?.slice(CLOSED_COOKIE.length + 1)
    document.cookie = `${CLOSED_COOKIE}=${addClosed(now, id)}; path=/; max-age=31536000; samesite=lax`
  }
  return left.length ? <section className="notices" aria-label={t('Notice')}>{left.map(n => <div key={n.id}><div className="w"><Icon name="bell" size={20} /><p lang={n.lang}>{n.text}</p><button type="button" onClick={() => close(n.id)} aria-label={t('Close notice')}><Icon name="x" size={20} /></button></div></div>)}</section> : null
}
