'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createContext, use, useState, type ReactNode } from 'react'
import { saveHorse } from '@/server/actions/saved'
import { Icon } from './Icon'
import { useT } from './Language'

type Saves = { has: (id: number) => boolean; press: (id: number) => void; error: string }
const Context = createContext<Saves | null>(null)

/** Knows on every page which horses are saved, so that one press changes the mark wherever the horse stands. reader: whether to save, to send to log in, or nothing while admin looks as a member. */
export function SaveState({ ids, reader, children }: { ids: number[]; reader: 'member' | 'visitor' | 'look'; children: ReactNode }) {
  const router = useRouter(), [now, setNow] = useState<Record<number, boolean>>({}), [error, setError] = useState('')
  const has = (id: number) => now[id] ?? ids.includes(id)
  const press = async (id: number) => {
    if (reader === 'visitor') return router.push('/login')
    const next = !has(id), f = new FormData(), set = (on: boolean) => setNow(n => ({ ...n, [id]: on }))
    f.set('horse', String(id)); f.set('save', next ? 'yes' : 'no'); set(next); setError('')
    let problem = ''
    try { problem = (await saveHorse({}, f)).error ?? '' } catch { problem = 'offline' }
    if (problem) { set(!next); setError(problem) }
  }
  return <Context value={reader === 'look' ? null : { has, press, error }}>{children}</Context>
}
/** The bookmark on a horse. round: beside the name on a profile, else over a photo. */
export function SaveButton({ id, name, round }: { id: number; name: string; round?: boolean }) {
  const s = use(Context), t = useT()
  if (!s) return null
  const on = s.has(id)
  return <button type="button" className={(round ? 'ghost round' : 'savemark') + (on ? ' saved' : '')} aria-pressed={on} aria-label={t('Save {name}', { name })} onClick={() => s.press(id)}><Icon name="bookmark" /></button>
}
/** On the profile of a saved horse: the way to the lists. */
export function SavedLine({ id }: { id: number }) {
  const s = use(Context), t = useT()
  return s?.has(id) ? <p className="savedline" role="status"><Icon name="bookmark" size={18} />{t('Saved')} <Link href={`/saved/${id}`} prefetch={false}>{t('Choose a list')}</Link></p> : null
}
export function SaveProblem() {
  const s = use(Context), t = useT()
  return s?.error ? <p className="saveproblem err" role="alert">{s.error === 'offline' ? t('That did not work. Check your connection and try again.') : s.error}</p> : null
}
