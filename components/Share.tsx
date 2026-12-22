'use client'
import { useState } from 'react'
import { Icon } from './Icon'
export function Share({ title, text, url }: { title: string; text: string; url: string }) {
  const [done, setDone] = useState('')
  return <button type="button" className="ghost" onClick={async () => {
    try { if (navigator.share) await navigator.share({ title, text, url }); else { await navigator.clipboard.writeText(url); setDone('Link copied') } } catch (e) { if ((e as Error).name !== 'AbortError') setDone(url) }
  }}><Icon name="share" />{done || 'Share'}</button>
}
