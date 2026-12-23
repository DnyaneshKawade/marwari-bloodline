'use client'
import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { SIDES, type Side } from '@/domain/photos'
import { Gallery } from './Gallery'
import { Icon } from './Icon'
import { useT } from './Language'
import { Portrait } from './Portrait'

type Shown = { photos: { id: string; side: Side | null }[]; name: string; colour: string }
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
  const label = (i: number) => { const { side } = photos[i], open = t('Open photo {n} of {all}', { n: i + 1, all: photos.length }); return side ? `${open}, ${t(SIDES[side])}` : open }
  return <><a className="cover" href={`/file/${photos[0].id}`} onClick={open(0)} aria-label={label(0)}><Portrait h={{ name, colour, photo: photos[0].id }} big eager /></a>
    {photos.length > 1 ? <div className="tiles more" role="group" aria-label={t('Photos')}>{photos.slice(1).map(({ id, side }, i) => <a key={id} className="tile" href={`/file/${id}`} onClick={open(i + 1)} aria-label={label(i + 1)}><Portrait h={{ name, colour, photo: id }} />{side ? <span><b>{t(SIDES[side])}</b></span> : null}</a>)}</div> : null}
    {/* On Android the back button closes a dialog, as people expect. */}
    <dialog ref={box} className="viewer" aria-label={t('Photos')} onClose={() => setAt(null)}>{at === null ? null : <><Gallery>{photos.map(({ id }) => <span key={id}><Portrait h={{ name, colour, photo: id }} big eager /></span>)}</Gallery>
      <button type="button" className="shut" aria-label={t('Close')} onClick={() => box.current?.close()}><Icon name="x" /></button></>}</dialog></>
}
