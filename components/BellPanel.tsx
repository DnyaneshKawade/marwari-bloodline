'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from 'react'
import { openNotes } from '@/server/actions/notes'
import { Icon } from './Icon'
import { useT } from './Language'

/** The home page as it was when the panel was last opened. A page drawn before that, such as one the way back leads to, has an old number. */
let seen = 0
/** So far to the right, in pixels, a finger has to go to close the panel. */
const SWIPE = 70

/** The bell, and the panel that comes in from the right. The way back, a swipe to the right, a press beside it and the cross all close it. Without scripts the bell is a link to the page. */
export function BellPanel({ n, at }: { n: number; at?: number }) {
  const t = useT(), router = useRouter(), panel = useRef<HTMLDialogElement>(null), from = useRef<{ x: number; y: number } | null>(null), [body, setBody] = useState<ReactNode>(null), [failed, setFailed] = useState(false), [count, setCount] = useState(at && at <= seen ? 0 : n)
  const [drawn, setDrawn] = useState(at)
  if (drawn !== at) { setDrawn(at); setCount(n) }
  useEffect(() => {
    const back = () => panel.current?.close()
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])
  const load = () => { setFailed(false); openNotes().then(b => { seen = Math.max(seen, at ?? 0); setBody(b); setCount(0) }).catch(() => setFailed(true)) }
  const open = () => { history.pushState({ ...history.state, panel: true }, ''); panel.current!.showModal(); load() }
  // The way back takes the entry away that opening has added, and closes the panel.
  const close = () => { if (history.state?.panel) history.back(); else panel.current?.close() }
  const lift = (e: TouchEvent) => { const a = from.current, b = e.changedTouches[0]; from.current = null; if (a && b.clientX - a.x > SWIPE && b.clientX - a.x > 2 * Math.abs(b.clientY - a.y)) close() }
  return <><Link href="/notifications" prefetch={false} className="bell" aria-label={count ? `${t('Notifications')}, ${count} ${t('New')}` : t('Notifications')} aria-haspopup="dialog" onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open() }}><Icon name="bell" size={25} />{count ? <span className="badge">{count > 99 ? '99+' : count}</span> : null}</Link>
    <dialog ref={panel} className="notepanel" aria-label={t('Notifications')} onCancel={e => { e.preventDefault(); close() }} onTouchStart={e => { from.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }} onTouchEnd={lift} onClick={e => {
      if (e.target === panel.current) { close(); return }
      const to = (e.target as HTMLElement).closest('a')?.getAttribute('href')
      if (!to || e.metaKey || e.ctrlKey || e.shiftKey) return
      // The page that is opened takes the place of the entry the panel added, so that the way back leads home.
      e.preventDefault(); panel.current?.close(); router.replace(to)
    }}>
      <div className="notein"><div className="notehead"><h2>{t('Notifications')}</h2><button type="button" className="headbtn" onClick={close} aria-label={t('Close')}><Icon name="x" size={24} /></button></div>
        {failed ? <><p className="err" role="alert">{t('That did not work. Check your connection and try again.')}</p><button type="button" onClick={load}>{t('Try again')}</button></> : body ?? <p className="waiting" role="status"><i aria-hidden="true" />{t('Please wait.')}</p>}</div></dialog></>
}
