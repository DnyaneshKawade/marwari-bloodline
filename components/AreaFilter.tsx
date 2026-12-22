'use client'
import { useRouter } from 'next/navigation'
import { useT } from './Language'

/** State, then district. path is the page, query is what else the page was asked for. */
export function AreaFilter({ path, query = {}, state, district, states, districts, all = true }: { path: string; query?: Record<string, string>; state: string; district: string; states: string[]; districts: string[]; all?: boolean }) {
  const router = useRouter(), t = useT(), go = (q: Record<string, string>) => router.push(path + '?' + new URLSearchParams({ ...query, ...q }), { scroll: false })
  return <div className="two2 narrow"><label>{t('State')}<select name="state" value={state} onChange={e => go(e.target.value ? { state: e.target.value } : {})}><option value="">{t(all ? 'All states' : 'Choose')}</option>{states.map(s => <option key={s}>{s}</option>)}</select></label>
    {state ? <label>{t('District')}<select name="district" value={district} onChange={e => go(e.target.value ? { state, district: e.target.value } : { state })}><option value="">{t(all ? 'All districts' : 'Choose')}</option>{districts.map(d => <option key={d}>{d}</option>)}</select></label> : null}</div>
}
