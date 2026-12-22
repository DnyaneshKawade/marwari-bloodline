import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Card } from '@/components/ui'
import { db } from '@/lib/db'
import { getPerson, type Horse } from '@/lib/data'

type P = { params: Promise<{ id: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await getPerson(+(await params).id); return { title: p ? p.farm || p.name : 'Not found' } }
export default async function Farm({ params }: P) {
  const p = await getPerson(+(await params).id)
  if (!p) notFound()
  const now = await db()<Horse[]>`select * from horse_now where owner_id = ${p.id} and hold is null order by born desc nulls last`
  const past = await db()<Horse[]>`select * from horse_now h where hold is null and owner_id is distinct from ${p.id} and exists (select 1 from ownerships where horse_id = h.id and person_id = ${p.id}) order by born desc nulls last`
  return <><h1 style={{ marginTop: 22 }}>{p.farm || p.name}</h1><p className="m">{p.member ? [p.farm && p.name, p.place].filter(Boolean).join(', ') : `Not registered. Details were added by other members. ${p.place}`}</p>
    <h2>Horses here now</h2>{now.length ? <div className="grid">{now.map(h => <Card key={h.id} h={h} />)}</div> : <p>None yet.</p>}
    {past.length ? <><h2>Owned earlier</h2><div className="grid">{past.map(h => <Card key={h.id} h={h} />)}</div></> : null}</>
}
