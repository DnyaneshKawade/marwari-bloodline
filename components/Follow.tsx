'use client'
import { createContext, startTransition, use, useOptimistic, useState, useSyncExternalStore, type ReactNode } from 'react'
import { followHere, setFollow } from '@/server/actions/follow'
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
export const FollowerCount = () => <>{use(Context)!.count.toLocaleString('en-IN')}</>
export function FollowButton() {
  const { on, press } = use(Context)!, t = useT()
  return <button type="button" className={on ? 'ghost' : 'btn'} aria-pressed={on} onClick={press}>{on ? <Icon name="check" size={18} /> : null}{t(on ? 'Following' : 'Follow')}</button>
}
export function FollowProblem() {
  const { error } = use(Context)!, t = useT()
  return error ? <p className="err" role="alert">{error === 'offline' ? t('That did not work. Check your connection and try again.') : error}</p> : null
}

/** Farms followed from suggested posts since the page was opened. Two posts of one farm change together. */
let here: ReadonlySet<number> = new Set()
const NONE: ReadonlySet<number> = new Set(), listeners = new Set<() => void>()
const mark = (farm: number, on: boolean) => { const next = new Set(here); if (on) next.add(farm); else next.delete(farm); here = next; for (const l of listeners) l() }
const listen = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
/** The button on a suggested post. The post stays where it is. */
export function FollowHere({ farm, name }: { farm: number; name: string }) {
  const on = useSyncExternalStore(listen, () => here, () => NONE).has(farm), [failed, setFailed] = useState(false), t = useT()
  const press = () => { mark(farm, !on); setFailed(false); followHere(farm, !on).catch(() => { mark(farm, on); setFailed(true) }) }
  return <><button type="button" className={on ? 'ghost' : 'btn'} aria-pressed={on} onClick={press}>{on ? <Icon name="check" size={18} /> : null}{t(on ? 'Following' : 'Follow')}<span className="sr"> {name}</span></button>
    {failed ? <p className="err" role="alert">{t('That did not work. Check your connection and try again.')}</p> : null}</>
}
