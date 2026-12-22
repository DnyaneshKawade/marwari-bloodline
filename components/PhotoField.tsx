'use client'
import { useEffect, useState } from 'react'
import { Icon } from './Icon'
export function PhotoField({ name, label, required }: { name: string; label: string; required?: boolean }) {
  const [url, setUrl] = useState('')
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  return <label className="photofield">{url ? <span className="preview">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={url} alt="The photo you chose" /></span> : <Icon name="camera" size={30} />}<span>{url ? 'Change photo' : label}</span>
    <input name={name} type="file" accept="image/*" required={required} onChange={e => { const f = e.target.files?.[0]; setUrl(f ? URL.createObjectURL(f) : '') }} /></label>
}
