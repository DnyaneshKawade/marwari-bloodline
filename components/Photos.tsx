'use client'
import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { Gallery } from './Gallery'
import { Icon } from './Icon'
import { useT } from './Language'
import { Portrait } from './Portrait'

type Shown = { photos: string[]; name: string; colour: string }
/** The cover across the page with the other photos below it, two in a row. Each opens the full screen. Before the script has loaded, the links open the picture itself. */
export function Photos({ photos, name, colour }: Shown) {
  const t = useT(), [at, setAt] = useState<number | null>(null), box = useRef<HTMLDialogElement>(null)
  const open = (i: number) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); setAt(i) }
  useLayoutEffect(() => {
    if (at === null || !box.current) return
    if (!box.current.open) box.current.showModal()
    const row = box.current.querySelector('.gallery')!
    row.scrollTo({ left: at * row.clientWidth, behavior: 'instant' })
  }, [at])
  const label = (i: number) => t('Open photo {n} of {all}', { n: i + 1, all: photos.length })
  return <><a className="cover" href={`/file/${photos[0]}`} onClick={open(0)} aria-label={label(0)}><Portrait h={{ name, colour, photo: photos[0] }} big eager /></a>
    {photos.length > 1 ? <div className="tiles more" role="group" aria-label={t('Photos')}>{photos.slice(1).map((p, i) => <a key={p} className="tile" href={`/file/${p}`} onClick={open(i + 1)} aria-label={label(i + 1)}><Portrait h={{ name, colour, photo: p }} /></a>)}</div> : null}
    {/* On Android the back button closes a dialog, as people expect. */}
    <dialog ref={box} className="viewer" aria-label={t('Photos')} onClose={() => setAt(null)}>{at === null ? null : <><Gallery>{photos.map(p => <span key={p}><Portrait h={{ name, colour, photo: p }} big eager /></span>)}</Gallery>
      <button type="button" className="shut" aria-label={t('Close')} onClick={() => box.current?.close()}><Icon name="x" /></button></>}</dialog></>
}
