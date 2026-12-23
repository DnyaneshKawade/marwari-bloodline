'use client'
import { useState } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'
/** round: only the sign, where there is no room for the word. */
export function Share({ title, text, url, label, round }: { title: string; text: string; url: string; label?: string; round?: boolean }) {
  const [done, setDone] = useState(''), t = useT()
  return <button type="button" className={round ? 'ghost round' : 'ghost'} aria-label={round && !done ? label ?? t('Share') : undefined} onClick={async () => {
    try { if (navigator.share) await navigator.share({ title, text, url }); else { await navigator.clipboard.writeText(url); setDone(t('Link copied')) } } catch (e) { if ((e as Error).name !== 'AbortError') setDone(url) }
  }}><Icon name="share" />{done || (round ? null : label ?? t('Share'))}</button>
}
