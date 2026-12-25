'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { saveHorse } from '@/server/actions/saved'
import { Icon } from './Icon'
import { useT } from './Language'

type Saves = { has: (id: number) => boolean; press: (id: number, name: string) => void; error: string; told: { id: number; on: boolean; text: string } | null }
const Context = createContext<Saves | null>(null)

/** Knows on every page which horses are saved, so that one press changes the mark wherever the horse stands. reader: whether to save, to send to log in, or nothing while admin looks as a member. */
export function SaveState({ ids, reader, children }: { ids: number[]; reader: 'member' | 'visitor' | 'look'; children: ReactNode }) {
  const router = useRouter(), [now, setNow] = useState<Record<number, boolean>>({}), [error, setError] = useState(''), [told, setTold] = useState<Saves['told']>(null), t = useT()
  useEffect(() => { if (!told) return; const x = setTimeout(() => setTold(null), 4000); return () => clearTimeout(x) }, [told])
  const has = (id: number) => now[id] ?? ids.includes(id)
  const press = async (id: number, name: string) => {
    if (reader === 'visitor') return router.push('/login')
    const next = !has(id), f = new FormData(), set = (on: boolean) => setNow(n => ({ ...n, [id]: on }))
    f.set('horse', String(id)); f.set('save', next ? 'yes' : 'no'); set(next); setError(''); setTold({ id, on: next, text: t(next ? '{name} is saved' : '{name} is no longer saved', { name }) })
    let problem = ''
    try { problem = (await saveHorse({}, f)).error ?? '' } catch { problem = 'offline' }
    if (problem) { setTold(null); set(!next); setError(problem) }
  }
  return <Context value={reader === 'look' ? null : { has, press, error, told }}>{children}</Context>
}
/** The bookmark on a horse: over a photo, in a post, or as a wide button on its profile. */
export function SaveButton({ id, name, look }: { id: number; name: string; look?: 'post' | 'wide' }) {
  const s = use(Context), t = useT()
  if (!s) return null
  const on = s.has(id)
  return <button type="button" className={(look === 'wide' ? 'soft' : look === 'post' ? 'onpost' : 'savemark') + (on ? ' saved' : '')} aria-pressed={on} aria-label={t('Save {name}', { name })} onClick={() => s.press(id, name)}><Icon name="bookmark" size={look === 'wide' ? 20 : look ? 26 : 22} />{look === 'wide' ? t(on ? 'Saved' : 'Save') : null}</button>
}
/** On the profile of a saved horse: the way to the lists. */
export function SavedLine({ id }: { id: number }) {
  const s = use(Context), t = useT()
  return s?.has(id) ? <p className="savedline" role="status"><Icon name="bookmark" size={18} />{t('Saved')} <Link href={`/saved/${id}`} prefetch={false}>{t('Choose a list')}</Link></p> : null
}
export function SaveProblem() {
  const s = use(Context), t = useT()
  if (s?.told && !s.error) return <p className="told-saved" role="status">{s.told.text}{s.told.on ? <> <Link href={`/saved/${s.told.id}`} prefetch={false}>{t('Choose a list')}</Link></> : null}</p>
  return s?.error ? <p className="saveproblem err" role="alert">{s.error === 'offline' ? t('That did not work. Check your connection and try again.') : s.error}</p> : null
}
