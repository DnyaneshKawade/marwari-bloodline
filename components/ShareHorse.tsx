'use client'
import { useRef, useState } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'
import { Share } from './Share'

/** Opens the picture of a horse to send to WhatsApp, Instagram or any other app on the phone. */
export function ShareHorse({ card, file, title, text, url }: { card: string; file: string; title: string; text: string; url: string }) {
  const t = useT(), box = useRef<HTMLDialogElement>(null), [picture, setPicture] = useState<{ file: File; src: string } | null>(null), [failed, setFailed] = useState(false)
  // The picture is fetched before the button is pressed, because a phone opens its share sheet only straight after a press.
  const open = async () => {
    box.current?.showModal()
    if (picture) return
    setFailed(false)
    try {
      const r = await fetch(card)
      if (!r.ok) throw new Error(String(r.status))
      const b = await r.blob()
      setPicture({ file: new File([b], file, { type: 'image/jpeg' }), src: URL.createObjectURL(b) })
    } catch { setFailed(true) }
  }
  const send = picture && typeof navigator.canShare === 'function' && navigator.canShare({ files: [picture.file] })
  return <><button type="button" className="ghost" onClick={open}><Icon name="share" />{t('Share')}</button>
    <dialog ref={box} className="confirm sharing" aria-label={t('Share')} onClick={e => { if (e.target === box.current) box.current.close() }}><div>
      <div className="sharecard" aria-busy={!picture && !failed}>{picture ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={picture.src} alt={title} width={1080} height={1920} /> : failed ? <p role="alert">{t('The picture could not be made.')} <button type="button" className="link" onClick={open}>{t('Try again')}</button></p> : <p role="status">{t('Making the picture...')}</p>}</div>
      {send ? <button type="button" onClick={() => { navigator.share({ files: [picture.file], title, text: `${text}\n${url}` }).catch(() => {}) }}><Icon name="share" />{t('Share picture')}</button> : null}
      {picture ? <a className={send ? 'ghost' : 'btn'} href={picture.src} download={file}>{t('Save picture')}</a> : null}
      <Share title={title} text={text} url={url} label={t('Share the link')} />
      <button type="button" className="quiet" onClick={() => box.current?.close()}>{t('Close')}</button></div></dialog></>
}
