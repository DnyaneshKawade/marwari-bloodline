'use client'
import Link from 'next/link'
import { createContext, startTransition, use, useOptimistic, useState, type ReactNode } from 'react'
import { setFollow } from '@/server/actions/follow'
import { Icon } from './Icon'
import { useT } from './Language'

type Following = { on: boolean; count: number; error: string; press: () => void }
const Context = createContext<Following | null>(null)

/** The button and the number of followers stand apart on the page and change together, before the server has answered. */
export function FollowState({ farm, on, count, children }: { farm: number; on: boolean; count: number; children: ReactNode }) {
  const [now, show] = useOptimistic({ on, count }), [error, setError] = useState('')
  const press = () => startTransition(async () => {
    const next = !now.on, f = new FormData()
    show({ on: next, count: now.count + (next ? 1 : -1) })
    f.set('farm', String(farm)); f.set('follow', next ? 'yes' : 'no')
    let problem = ''
    try { problem = (await setFollow({}, f)).error ?? '' } catch { problem = 'offline' }
    startTransition(() => setError(problem))
  })
  return <Context value={{ ...now, error, press }}>{children}</Context>
}
export const FollowerCount = () => <b>{use(Context)!.count.toLocaleString('en-IN')}</b>
/** Someone who is not logged in is sent to log in. */
export function FollowButton({ member }: { member: boolean }) {
  const { on, press } = use(Context)!, t = useT()
  if (!member) return <Link className="btn" href="/login">{t('Follow')}</Link>
  return <button type="button" className={on ? 'ghost' : 'btn'} aria-pressed={on} onClick={press}>{on ? <Icon name="check" size={18} /> : null}{t(on ? 'Following' : 'Follow')}</button>
}
export function FollowProblem() {
  const { error } = use(Context)!, t = useT()
  return error ? <p className="err" role="alert">{error === 'offline' ? t('That did not work. Check your connection and try again.') : error}</p> : null
}
