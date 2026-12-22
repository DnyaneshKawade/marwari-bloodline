import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Contact } from '@/components/Contact'
import { Cards } from '@/components/ui'
import { getMe } from '@/server/auth'
import type { Horse } from '@/domain/types'
import { db } from '@/server/db'
import { getPlace } from '@/server/queries/places'
import { getPerson } from '@/server/queries/people'

type P = { params: Promise<{ id: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await getPerson(+(await params).id); return { title: p ? p.farm || p.name : 'Not found' } }
export default async function Farm({ params }: P) {
  const [p, me] = await Promise.all([getPerson(+(await params).id), getMe()])
  if (!p) notFound()
  const at = p.place_id ? await getPlace(p.place_id) : null
  const now = await db()<Horse[]>`select * from horse_now where owner_id = ${p.id} and hold is null order by born desc nulls last`
  const past = await db()<Horse[]>`select * from horse_now h where hold is null and owner_id is distinct from ${p.id} and exists (select 1 from ownerships where horse_id = h.id and person_id = ${p.id}) order by born desc nulls last`
  return <div className="w page"><h1>{p.farm || p.name}</h1><p className="hint">{p.member ? [p.farm && p.name, p.place].filter(Boolean).join(', ') : `Not registered. Details were added by other members. ${p.place}`}</p>
    {p.contact ? <div className="row"><Contact phone={p.contact} text={`Hello, I saw ${p.farm || p.name} on Marwari Studbook.`} /></div> : null}{me?.id === p.id ? <p><Link href="/profile">{p.contact ? 'Change my details' : 'Add a contact number and my place'}</Link></p> : null}
    {at ? <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${at.lat},${at.lng}`)}`} target="_blank" rel="noopener noreferrer">See {at.name} on Google Maps</a> <span className="hint">Shows the village, not the farm.</span></p> : null}
    <h2>Horses here now</h2>{now.length ? <Cards rows={now} /> : <p>None yet.</p>}
    {past.length ? <><h2>Owned earlier</h2><Cards rows={past} /></> : null}</div>
}
