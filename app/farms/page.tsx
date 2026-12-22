import type { Metadata } from 'next'
import Link from 'next/link'
import { db } from '@/lib/db'

export const metadata: Metadata = { title: 'Stud farms' }
export default async function Farms() {
  const rows = await db()<{ id: number; name: string; farm: string; place: string; n: number }[]>`select p.id, p.name, p.farm, p.place, count(h.id)::int as n from people p left join horse_now h on h.owner_id = p.id and h.hold is null
    where p.phone is not null and p.status = 'active' and p.role = 'member' group by p.id order by n desc, p.id limit 500`
  return <><h1 style={{ margin: '22px 0 14px' }}>Stud farms</h1>{rows.length ? <ol>{rows.map(p => <li key={p.id}><h3><Link href={`/farm/${p.id}`} prefetch={false}>{p.farm || p.name}</Link></h3><small>{p.farm ? p.name + ', ' : ''}{p.place} · {p.n} {p.n === 1 ? 'horse' : 'horses'}</small></li>)}</ol> : <p>No stud farms have joined yet.</p>}</>
}
