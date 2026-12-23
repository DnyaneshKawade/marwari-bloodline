'use client'
import { useState } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'
export function Share({ title, text, url, label }: { title: string; text: string; url: string; label?: string }) {
  const [done, setDone] = useState(''), t = useT()
  return <button type="button" className="ghost" onClick={async () => {
    try { if (navigator.share) await navigator.share({ title, text, url }); else { await navigator.clipboard.writeText(url); setDone(t('Link copied')) } } catch (e) { if ((e as Error).name !== 'AbortError') setDone(url) }
  }}><Icon name="share" />{done || (label ?? t('Share'))}</button>
}
