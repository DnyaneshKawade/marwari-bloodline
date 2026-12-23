'use client'
import { useCallback, useEffect, useState } from 'react'
import { approveMany } from '@/server/actions/approvals'
import { Form } from './Form'
import { useT } from './Language'

const FORM = 'many', boxes = () => [...document.querySelectorAll<HTMLInputElement>(`input[form=${FORM}]`)]
/** The tick on one question. It belongs to the form at the end of the page. */
export function Tickbox({ value }: { value: string }) {
  return <label className="tick pickbox"><input type="checkbox" name="pick" value={value} form={FORM} />{useT()('Select')}</label>
}
/** Answers all ticked questions with yes. The bar stays in sight while something is ticked. It is always on the page, so that its result can be read when nothing is left to answer. */
export function Many({ of, most }: { of: number; most: number }) {
  const t = useT(), [n, setN] = useState(0), count = useCallback(() => setN(boxes().filter(b => b.checked).length), [])
  useEffect(() => { count(); document.addEventListener('change', count); return () => document.removeEventListener('change', count) }, [count, of])
  const all = (on: boolean) => { boxes().forEach((b, i) => { b.checked = on && i < most }); count() }
  return <div className={n ? 'many on' : 'many'}><Form id={FORM} action={approveMany}><div className="row">
    {n ? <><button>{t('Approve {n}', { n })}</button><button type="button" className="quiet" onClick={() => all(false)}>{t('Clear')}</button></> : of < 2 ? null : <button type="button" className="ghost" onClick={() => all(true)}>{t('Select {n}', { n: Math.min(of, most) })}</button>}</div></Form></div>
}
