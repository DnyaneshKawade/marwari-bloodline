import type { Metadata } from 'next'
import { Form } from '@/components/Form'
import { PlaceField } from '@/components/PlaceField'
import { saveProfile } from '@/server/actions/accounts'
import { GoogleButton, GoogleProblem } from '@/components/GoogleButton'
import { googleOff, googleReady } from '@/server/google'
import { needMember } from '@/server/page'
import { ownDetails } from '@/server/queries/people'

export const metadata: Metadata = { title: 'My details' }
export default async function Profile({ searchParams }: { searchParams: Promise<{ google?: string | string[] }> }) {
  const { google } = await searchParams, me = await needMember(), p = await ownDetails(me.id)
  return <div className="w page"><h1>My details</h1><Form action={saveProfile} className="fields"><label>Stud farm name, if any<input name="farm" autoComplete="organization" maxLength={60} defaultValue={p.farm} /></label>
    <PlaceField required start={p.place} startId={p.place_id ?? 0} />{p.place_id ? null : <p className="hint">Choose your village or city from the list, so people near you can find your horses. The map shows only the village, never your farm.</p>}
    <label className="tick"><input type="checkbox" name="show" value="yes" defaultChecked={!!p.contact} />Show a contact number on my page and my horses</label>
    <label>Contact number<input name="contact" type="tel" inputMode="tel" maxLength={16} defaultValue={p.contact ?? p.phone} /></label><label>Email, if any<input name="email" type="email" autoComplete="email" maxLength={120} defaultValue={p.email ?? ''} /></label><p className="hint">{p.password ? `You log in with ${p.phone}${p.email ? ' or your email' : ''}. ` : ''}Nobody else sees your email.</p><div><button>Save</button></div></Form>
    {googleOff && me.role === 'admin' ? <p className="note"><b>Google login is off.</b> {googleOff} Change it in Vercel under Settings, Environment Variables, then redeploy. Only admin sees this.</p> : null}
    {googleReady || p.google ? <section className="fields"><h2>Google login</h2><GoogleProblem code={google} />{p.google ? <p className="ok">Connected. You can log in with Google.</p> : <><p>Connect your Google account, and you can log in without a password.</p><div><GoogleButton>Connect Google</GoogleButton></div></>}</section> : null}</div>
}
