'use client'
import { useRef, useState } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'
import { Share } from './Share'
import { noteShare } from '@/server/actions/share'

/** On a phone an answer can get lost on the way without an error. Then waiting longer does not help, but asking again does. */
const PATIENCE = 12_000
async function askTwice(url: string) {
  const ask = async () => { const r = await fetch(url, { signal: AbortSignal.timeout(PATIENCE) }); if (!r.ok) throw new Error(String(r.status)); return r.blob() }
  try { return await ask() } catch { return ask() }
}

/** round: only the sign, where there is no room for the word.
 *  Opens the picture of a horse to send to WhatsApp, Instagram or any other app on the phone. */
export function ShareHorse({ card, file, title, text, url, round, look }: { look?: 'post' | 'head'; card: string; file: string; title: string; text: string; url: string; round?: boolean }) {
  const t = useT(), box = useRef<HTMLDialogElement>(null), [picture, setPicture] = useState<{ file: File; src: string } | null>(null), [failed, setFailed] = useState(false)
  const asking = useRef(false)
  // The picture is fetched before the button is pressed, because a phone opens its share sheet only straight after a press.
  const load = async () => {
    if (picture || asking.current) return
    asking.current = true
    setFailed(false)
    try {
      const b = await askTwice(card)
      setPicture({ file: new File([b], file, { type: 'image/jpeg' }), src: URL.createObjectURL(b) })
    } catch { setFailed(true) }
    asking.current = false
  }
  const open = () => { box.current?.showModal(); void load() }
  const send = picture && typeof navigator.canShare === 'function' && navigator.canShare({ files: [picture.file] })
  return <><button type="button" className={look === 'post' ? 'onpost' : look ? 'headbtn' : round ? 'ghost round' : 'soft'} aria-label={round || look ? t('Share') : undefined} onPointerDown={() => void load()} onClick={open}><Icon name="share" size={look === 'post' ? 26 : 24} />{round || look ? null : t('Share')}</button>
    <dialog ref={box} className="confirm sharing" aria-label={t('Share')} onClick={e => { if (e.target === box.current) box.current.close() }}><div>
      <div className="sharecard" aria-busy={!picture && !failed}>{picture ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={picture.src} alt={title} width={1080} height={1920} /> : failed ? <p role="alert">{t('The picture could not be made.')} <button type="button" className="link" onClick={() => void load()}>{t('Try again')}</button></p> : <p role="status">{t('Making the picture...')}</p>}</div>
      {send ? <button type="button" onClick={() => { navigator.share({ files: [picture.file], title, text: `${text}\n${url}` }).then(noteShare).catch(() => {}) }}><Icon name="share" />{t('Share picture')}</button> : null}
      {picture ? <a className={send ? 'ghost' : 'btn'} href={picture.src} download={file} onClick={() => void noteShare().catch(() => {})}>{t('Save picture')}</a> : null}
      <Share title={title} text={text} url={url} label={t('Share the link')} onDone={() => void noteShare().catch(() => {})} />
      <button type="button" className="quiet" onClick={() => box.current?.close()}>{t('Close')}</button></div></dialog></>
}
