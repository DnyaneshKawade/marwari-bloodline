import type { Metadata } from 'next'
import { Form } from '@/components/Form'
import { PlaceField } from '@/components/PlaceField'
import { saveProfile } from '@/server/actions/accounts'
import { needMember } from '@/server/page'
import { ownDetails } from '@/server/queries/people'

export const metadata: Metadata = { title: 'My details' }
export default async function Profile() {
  const me = await needMember(), p = await ownDetails(me.id)
  return <div className="w page"><h1>My details</h1><Form action={saveProfile} className="fields"><label>Stud farm name, if any<input name="farm" autoComplete="organization" maxLength={60} defaultValue={p.farm} /></label>
    <PlaceField required start={p.place} startId={p.place_id ?? 0} />{p.place_id ? null : <p className="hint">Choose your village or city from the list, so people near you can find your horses. The map shows only the village, never your farm.</p>}
    <label className="tick"><input type="checkbox" name="show" value="yes" defaultChecked={!!p.contact} />Show a contact number on my page and my horses</label>
    <label>Contact number<input name="contact" type="tel" inputMode="tel" maxLength={16} defaultValue={p.contact ?? p.phone} /></label><p className="hint">You still log in with {p.phone}.</p><div><button>Save</button></div></Form></div>
}
