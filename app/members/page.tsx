import type { Metadata } from 'next'
import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { STATUS, type MemberSearch } from '@/domain/members'
import { HELPS } from '@/domain/rights'
import { needAdmin } from '@/server/page'
import { MEMBERS_PAGE, findMembers, memberDistricts } from '@/server/queries/members'

// Only admin sees this page, so it is in English.
export const metadata: Metadata = { title: 'Members' }
export default async function Members({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await needAdmin()
  const s = await searchParams, one = (k: string) => typeof s[k] === 'string' ? s[k].trim().slice(0, 80) : ''
  const f: MemberSearch = { q: one('q'), status: Object.hasOwn(STATUS, one('status')) ? one('status') : '', district: one('district'), page: /^[1-9]\d{0,4}$/.test(one('page')) ? +one('page') : 1 }
  const [rows, districts] = await Promise.all([findMembers(f), memberDistricts()]), of = rows[0]?.of ?? 0
  const page = (n: number) => '/members?' + new URLSearchParams({ q: f.q, status: f.status, district: f.district, page: String(n) })
  return <div className="w page"><h1>Members</h1>
    <form className="fields panel" action="/members"><label>Name, farm, phone or place<input name="q" type="search" defaultValue={f.q} maxLength={80} autoComplete="off" /></label>
      <div className="two"><label>Status<select name="status" defaultValue={f.status}><option value="">All</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>District<select name="district" defaultValue={f.district}><option value="">All</option>{districts.map(d => <option key={d.district}>{d.district}</option>)}</select></label></div><div><button><Icon name="search" />Search</button></div></form>
    {rows.length ? <><p className="hint">{of === 1 ? '1 member' : `${of.toLocaleString('en-IN')} members`}{of > MEMBERS_PAGE ? `, page ${f.page} of ${Math.ceil(of / MEMBERS_PAGE)}` : ''}</p>
      <ul className="rows members">{rows.map(p => <li key={p.id}><Link href={`/members/${p.id}`} prefetch={false}><span><b>{p.name}</b><small>{[p.farm, p.place, p.phone].filter(Boolean).join(', ')}</small></span>{p.role === 'admin' ? <span className="state">Admin</span> : p.helps ? <span className="state">{HELPS[p.helps].name}</span> : p.status === 'active' ? null : <span className="state">{STATUS[p.status]}</span>}<Icon name="next" size={18} /></Link></li>)}</ul></> : <p className="note">No member was found. Try fewer letters, or choose All.</p>}
    <p className="row">{f.page > 1 ? <Link className="btn quiet" href={page(f.page - 1)}>Previous</Link> : null}{of > f.page * MEMBERS_PAGE ? <Link className="btn quiet" href={page(f.page + 1)}>Next</Link> : null}</p></div>
}
