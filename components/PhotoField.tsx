'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'
/** children: a picture in place of the camera. now: sends the form as soon as a photo is chosen. */
export function PhotoField({ name, label, required, now, children }: { name: string; label: string; required?: boolean; now?: boolean; children?: ReactNode }) {
  const t = useT(), [url, setUrl] = useState('')
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  return <label className="photofield">{url ? <span className="preview">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={url} alt={t('The photo you chose')} /></span> : children ?? <Icon name="camera" size={30} />}<span>{url ? t('Change photo') : label}</span>
    <input name={name} type="file" accept="image/*" required={required} onChange={e => { const f = e.target.files?.[0]; setUrl(f ? URL.createObjectURL(f) : ''); if (f && now) e.target.form?.requestSubmit() }} /></label>
}
