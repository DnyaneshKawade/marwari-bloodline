'use client'
import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import { useT } from './Language'

/** Asks a visitor to log in, from the foot of the screen. It opens at a tap on something closed ([data-login]), and by itself once on each page, when they scroll to the blurred part. Never on arrival, and it can always be closed. */
export function LoginSheet({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), t = useT(), close = () => ref.current?.close()
  useEffect(() => {
    const open = () => { removeEventListener('scroll', scroll); if (!ref.current?.open) ref.current?.showModal() }
    const tap = (e: MouseEvent) => { if (e.target instanceof Element && e.target.closest('[data-login]')) { e.preventDefault(); open() } }
    const scroll = () => {
      // One in a tab that is not open has no place on the screen.
      if (scrollY > 80 && [...document.querySelectorAll('.blurred')].some(b => b.getClientRects().length && b.getBoundingClientRect().top < innerHeight * .75)) open()
    }
    document.addEventListener('click', tap); addEventListener('scroll', scroll, { passive: true })
    return () => { document.removeEventListener('click', tap); removeEventListener('scroll', scroll) }
  }, [])
  return <dialog ref={ref} className="sheet loginsheet" aria-label={t('Log in to see more')} onClick={e => { if (e.target === ref.current) close() }}><header><h2>{t('Log in to see more')}</h2><button type="button" className="quiet" aria-label={t('Close')} onClick={close}><Icon name="x" size={22} /></button></header>{children}</dialog>
}
