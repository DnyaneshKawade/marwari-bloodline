'use client'
import { useRef, type ReactNode } from 'react'
import type { State } from '@/server/form'
import { Form } from './Form'
import { useT } from './Language'

/** A button that asks before it removes something. children: the hidden fields of the form. */
export function Confirm({ action, ask, label, text, yes, forGood, className = 'quiet', children }: { action: (s: State, f: FormData) => Promise<State>; ask: string; label?: string; text?: string; yes?: string; forGood?: boolean; className?: string; children: ReactNode }) {
  const t = useT(), box = useRef<HTMLDialogElement>(null), close = () => box.current?.close()
  return <><button type="button" className={className} aria-label={label} onClick={() => box.current?.showModal()}>{text ?? t('Remove')}</button>
    <dialog ref={box} className="confirm" aria-label={ask} onClick={e => { if (e.target === box.current) close() }}><Form action={action}>{children}<h2>{ask}</h2>{forGood ? <p>{t('It cannot be brought back.')}</p> : null}<div className="row"><button type="button" className="quiet" onClick={close}>{t('Cancel')}</button><button>{yes ?? t('Yes, remove')}</button></div></Form></dialog></>
}
