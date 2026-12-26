'use client'
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { showLess } from '@/server/actions/less'
import { Icon } from './Icon'
import { useT } from './Language'

/** Horses turned down since the page was opened. All posts of one horse change together. */
let gone: ReadonlySet<number> = new Set()
const NONE: ReadonlySet<number> = new Set(), listeners = new Set<() => void>()
const mark = (horse: number, on: boolean) => { const next = new Set(gone); if (on) next.add(horse); else next.delete(horse); gone = next; for (const l of listeners) l() }
const listen = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

/** A post with a menu at the top. head: whose post it is. After "Show less" one line stays in its place, to take it back. */
export function PostWithMenu({ horse, kind, name, head, children }: { horse: number; kind: string; name: string; head: ReactNode; children: ReactNode }) {
  const less = useSyncExternalStore(listen, () => gone, () => NONE).has(horse), [open, setOpen] = useState(false), [failed, setFailed] = useState(false), t = useT(), box = useRef<HTMLDivElement>(null), undo = useRef<HTMLButtonElement>(null), pressed = useRef(false)
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus() } }
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key) }
  }, [open])
  // The pressed button is gone, so the keyboard goes on at "Undo".
  useEffect(() => { if (less && pressed.current) { undo.current?.focus({ preventScroll: true }); pressed.current = false } }, [less])
  const press = (on: boolean) => { pressed.current = on; setOpen(false); setFailed(false); mark(horse, on); showLess(horse, kind, on).catch(() => { mark(horse, !on); setFailed(true) }) }
  const problem = failed ? <p className="err" role="alert">{t('That did not work. Check your connection and try again.')}</p> : null
  if (less) return <div className="lessdone" role="status"><Icon name="check" size={22} /><span>{t('You will see less like this.')}</span><button type="button" className="ghost" ref={undo} onClick={() => press(false)}>{t('Undo')}<span className="sr"> {name}</span></button>{problem}</div>
  return <><div className="byrow">{head}<div className="postmenu" ref={box}><button type="button" className="dots" aria-expanded={open} aria-label={t('More about this post: {name}', { name })} onClick={() => setOpen(!open)}><Icon name="more" size={24} /></button>
    {open ? <div className="postchoice"><button type="button" onClick={() => press(true)}><Icon name="less" size={22} />{t('Show less like this')}</button></div> : null}</div>{problem}</div>{children}</>
}
