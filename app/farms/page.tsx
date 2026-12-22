import type { Metadata } from 'next'
import Link from 'next/link'
import { Icon } from '@/components/Icon'
import { db } from '@/server/db'

export const metadata: Metadata = { title: 'Stud farms' }
export default async function Farms() {
  const rows = await db()<{ id: number; name: string; farm: string; place: string; n: number }[]>`select p.id, p.name, p.farm, p.place, count(h.id)::int as n from people p left join horse_now h on h.owner_id = p.id and h.hold is null
    where p.phone is not null and p.status = 'active' and p.role = 'member' group by p.id order by n desc, p.id limit 500`
  return <div className="w page"><h1>Stud farms</h1><p><Link className="btn quiet" href="/near?show=farms"><Icon name="pin" />Find farms near me</Link></p>{rows.length ? <ol className="people">{rows.map(p => <li key={p.id}><b><Link href={`/farm/${p.id}`} prefetch={false}>{p.farm || p.name}</Link></b><small>{p.farm ? p.name + ', ' : ''}{p.place} · {p.n} {p.n === 1 ? 'horse' : 'horses'}</small></li>)}</ol> : <p>No stud farms have joined yet.</p>}</div>
}
