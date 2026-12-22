'use client'
import { createContext, useContext, useMemo, useTransition, type ReactNode } from 'react'
import { LANGUAGES, translator, type Language, type Words } from '@/domain/language'
import { setLanguage } from '@/server/actions/language'
import { Icon } from './Icon'

const Context = createContext<Words>({})
/** Gives the words of the page to the parts that run in the browser. */
export const LanguageProvider = ({ words, children }: { words: Words; children: ReactNode }) => <Context value={words}>{children}</Context>
export function useT() { const words = useContext(Context); return useMemo(() => translator(words), [words]) }

/** Each language is written in its own letters, so that it can be found by someone who reads no other. */
export function LanguagePicker({ now }: { now: Language }) {
  const [busy, start] = useTransition(), t = useT()
  return <label className="language"><Icon name="language" size={20} /><span className="sr">{t('Language')}</span>
    <select value={now} disabled={busy} onChange={e => { const to = e.target.value; start(() => setLanguage(to)) }}>{Object.entries(LANGUAGES).map(([k, n]) => <option key={k} value={k} lang={k}>{n}</option>)}</select></label>
}
/** The same choice as large buttons, for Settings. */
export function LanguageChoice({ now }: { now: Language }) {
  const [busy, start] = useTransition(), t = useT()
  return <fieldset className="seg langs" disabled={busy} aria-label={t('Language')}>{Object.entries(LANGUAGES).map(([k, n]) => <label key={k} lang={k}><input type="radio" name="language" value={k} checked={k === now} onChange={() => start(() => setLanguage(k))} />{n}</label>)}</fieldset>
}
