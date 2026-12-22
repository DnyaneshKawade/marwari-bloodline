import type { Metadata } from 'next'
import Link from 'next/link'
import { AboutField } from '@/components/AboutField'
import { Form } from '@/components/Form'
import { GoogleButton, GoogleProblem } from '@/components/GoogleButton'
import { LocationField } from '@/components/LocationField'
import { PhotoField } from '@/components/PhotoField'
import { farmSteps } from '@/domain/farm'
import { placeName } from '@/domain/places'
import { saveProfile } from '@/server/actions/accounts'
import { removeFarmPhoto, setFarmPhoto } from '@/server/actions/farm'
import { googleOff, googleReady } from '@/server/google'
import { needMember } from '@/server/page'
import { ownDetails } from '@/server/queries/people'
import { getPlace } from '@/server/queries/places'

export const metadata: Metadata = { title: 'My details' }
export default async function Profile({ searchParams }: { searchParams: Promise<{ google?: string | string[] }> }) {
  const { google } = await searchParams, me = await needMember(), p = await ownDetails(me.id), at = p.place_id ? await getPlace(p.place_id) : null
  const typed = !!at && p.place !== placeName(at), steps = farmSteps(p), done = steps.filter(s => s.done).length
  return <div className="w page"><h1>My details</h1>
    <section className="panel narrow"><b>{done === steps.length ? 'Your farm page is complete' : `${done} of ${steps.length} parts of your farm page are ready`}</b><div className="meter" aria-hidden="true">{steps.map((s, i) => <i key={s.name} className={i < done ? 'on' : ''} />)}</div>
      {done < steps.length ? <p className="hint">Still to add: {steps.filter(s => !s.done).map(s => s.name).join(', ')}.</p> : null}<p><Link href={`/farm/${me.id}`}>See my page as others see it</Link></p></section>
    {me.status === 'active' ? <section className="fields"><h2>Photo of the farm</h2>{p.photo ? <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="farmpic" src={`/file/${p.photo}?small`} alt="Your farm" /><Form action={removeFarmPhoto}><button className="quiet">Remove photo</button></Form></> : null}
      <Form action={setFarmPhoto} className="fields"><PhotoField name="file" label={p.photo ? 'Choose another photo' : 'You with a horse, or the farm itself'} required /><div><button>Save photo</button></div></Form></section> : null}
    <Form action={saveProfile} className="fields"><h2>About the farm</h2><label>Stud farm name, if any<input name="farm" autoComplete="organization" maxLength={60} defaultValue={p.farm} /></label>
      <label>Year it began, if you know<input name="founded" inputMode="numeric" maxLength={4} defaultValue={p.founded ?? ''} /></label><AboutField start={p.about} />
      <LocationField start={at && { state: at.state, district: at.district, taluka: at.taluka, name: typed ? p.place.split(',')[0] : at.name, other: typed }} />
      <label>Google Maps link, if you want visitors to find the farm<input name="map_url" inputMode="url" maxLength={900} defaultValue={p.map_url} placeholder="https://maps.app.goo.gl/..." /></label><p className="hint">In Google Maps, open your farm, press Share and copy the link. Everyone will see the exact place. Leave it empty, and only your village is shown.</p>
      <h2>Contact</h2><label className="tick"><input type="checkbox" name="show" value="yes" defaultChecked={!!p.contact} />Show a contact number on my page and my horses</label>
      <label>Contact number<input name="contact" type="tel" inputMode="tel" maxLength={16} defaultValue={p.contact ?? p.phone} /></label><label>Email, if any<input name="email" type="email" autoComplete="email" maxLength={120} defaultValue={p.email ?? ''} /></label><p className="hint">{p.password ? `You log in with ${p.phone}${p.email ? ' or your email' : ''}. ` : ''}Nobody else sees your email.</p><div><button>Save</button></div></Form>
    {googleOff && me.role === 'admin' ? <p className="note"><b>Google login is off.</b> {googleOff} Change it in Vercel under Settings, Environment Variables, then redeploy. Only admin sees this.</p> : null}
    {googleReady || p.google ? <section className="fields"><h2>Google login</h2><GoogleProblem code={google} />{p.google ? <p className="ok">Connected. You can log in with Google.</p> : <><p>Connect your Google account, and you can log in without a password.</p><div><GoogleButton>Connect Google</GoogleButton></div></>}</section> : null}</div>
}
