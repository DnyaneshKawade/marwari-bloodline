import type { Metadata } from 'next'
import Link from 'next/link'
import { today } from '@/domain/breeding'
import { needAdmin } from '@/server/page'
import { LOG_PAGE, admins, readLog, type LogFilter } from '@/server/queries/log'

// Only admin sees this page, so it is in English.
export const metadata: Metadata = { title: 'Activity log' }
const when = (d: Date) => d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
const day = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s) ? s : ''

export default async function Log({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await needAdmin()
  const s = await searchParams, one = (k: string) => typeof s[k] === 'string' ? s[k].trim().slice(0, 80) : '', who = one('who')
  const f: LogFilter = { who: who === 'all' || /^\d{1,9}$/.test(who) ? who : 'admins', q: one('q'), from: day(one('from')), to: day(one('to')), before: /^\d{1,9}$/.test(one('before')) ? +one('before') : 0 }
  const [{ rows, more }, people] = await Promise.all([readLog(f), admins()]), older = new URLSearchParams({ who: f.who, q: f.q, from: f.from, to: f.to, before: String(rows.at(-1)?.id ?? 0) })
  return <div className="w page"><h1>Activity log</h1><p className="hint">Entries cannot be changed or removed by anyone.</p>
    <form className="fields panel" action="/log"><label>Who<select name="who" defaultValue={f.who}><option value="admins">Admins and helpers</option>{people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}<option value="all">Everyone, members too</option></select></label>
      <label>What, horse or member<input name="q" type="search" defaultValue={f.q} maxLength={80} /></label>
      <div className="two"><label>From<input name="from" type="date" max={today()} defaultValue={f.from} /></label><label>To<input name="to" type="date" max={today()} defaultValue={f.to} /></label></div><div><button>Show</button></div></form>
    {rows.length ? <ol className="people log">{rows.map(r => <li key={r.id}><b>{r.what}</b><small>{r.horse ? <><Link href={`/horse/${r.horse_id}`} prefetch={false}>{r.horse}</Link>, </> : null}{r.about ? <>{r.about_member ? <Link href={`/farm/${r.about_id}`} prefetch={false}>{r.about}</Link> : r.about}, </> : null}{r.who ?? 'The site'}, {when(r.at)}</small></li>)}</ol> : <p className="note">Nothing was recorded for this choice.</p>}
    {more ? <p><Link className="btn quiet" href={`/log?${older}`}>Show the next {LOG_PAGE}</Link></p> : null}</div>
}
