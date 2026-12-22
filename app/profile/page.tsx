import { getT } from '@/server/language'
import type { Metadata } from 'next'
import Link from 'next/link'
import { AboutField } from '@/components/AboutField'
import { Form } from '@/components/Form'
import { GoogleButton, GoogleProblem } from '@/components/GoogleButton'
import { LocationField } from '@/components/LocationField'
import { PhotoField } from '@/components/PhotoField'
import { farmSteps } from '@/domain/farm'
import { saveProfile } from '@/server/actions/accounts'
import { removeFarmPhoto, setFarmPhoto } from '@/server/actions/farm'
import { googleOff, googleReady } from '@/server/google'
import { needMember } from '@/server/page'
import { ownDetails } from '@/server/queries/people'

export const metadata: Metadata = { title: 'My details' }
export default async function Profile({ searchParams }: { searchParams: Promise<{ google?: string | string[] }> }) {
  const { google } = await searchParams, t = await getT(), me = await needMember(), p = await ownDetails(me.id)
  const steps = farmSteps(p), done = steps.filter(s => s.done).length
  return <div className="w page"><h1>{t('My details')}</h1>
    <section className="panel narrow"><b>{done === steps.length ? t('Your farm page is complete') : t('{n} of {all} parts of your farm page are ready', { n: done, all: steps.length })}</b><div className="meter" aria-hidden="true">{steps.map((s, i) => <i key={s.name} className={i < done ? 'on' : ''} />)}</div>
      {done < steps.length ? <p className="hint">{t('Still to add: {list}', { list: steps.filter(s => !s.done).map(s => t(s.name)).join(', ') })}</p> : null}<p><Link href={`/farm/${me.id}`}>{t('See my page as others see it')}</Link></p></section>
    {me.status === 'active' ? <section className="fields"><h2>{t('Photo of the farm')}</h2>{p.photo ? <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="farmpic" src={`/file/${p.photo}?small`} alt={t('Your farm')} /><Form action={removeFarmPhoto}><button className="quiet">{t('Remove photo')}</button></Form></> : null}
      <Form action={setFarmPhoto} className="fields"><PhotoField name="file" label={t(p.photo ? 'Choose another photo' : 'You with a horse, or the farm itself')} required /><div><button>{t('Save photo')}</button></div></Form></section> : null}
    <Form action={saveProfile} className="fields"><h2>{t('About the farm')}</h2><label>{t('Stud farm name, if any')}<input name="farm" autoComplete="organization" maxLength={60} defaultValue={p.farm} /></label>
      <label>{t('Year it began, if you know')}<input name="founded" inputMode="numeric" maxLength={4} defaultValue={p.founded ?? ''} /></label><AboutField start={p.about} />
      <LocationField start={p} address={p.address} />
      <label>{t('Google Maps link, if you want visitors to find the farm')}<input name="map_url" inputMode="url" maxLength={900} defaultValue={p.map_url} placeholder="https://maps.app.goo.gl/..." /></label><p className="hint">{t('In Google Maps, open your farm, press Share and copy the link. Everyone will see the exact place. Leave it empty, and only the address above is shown.')}</p>
      <h2>{t('Contact')}</h2><label className="tick"><input type="checkbox" name="show" value="yes" defaultChecked={!!p.contact} />{t('Show a contact number on my page and my horses')}</label>
      <label>{t('Contact number')}<input name="contact" type="tel" inputMode="tel" maxLength={16} defaultValue={p.contact ?? p.phone} /></label><label>{t('Email, if any')}<input name="email" type="email" autoComplete="email" maxLength={120} defaultValue={p.email ?? ''} /></label><p className="hint">{p.password ? t(p.email ? 'You log in with {phone} or your email.' : 'You log in with {phone}.', { phone: p.phone ?? '' }) + ' ' : ''}{t('Nobody else sees your email.')}</p><div><button>{t('Save')}</button></div></Form>
    {googleOff && me.role === 'admin' ? <p className="note"><b>Google login is off.</b> {googleOff} Change it in Vercel under Settings, Environment Variables, then redeploy. Only admin sees this.</p> : null}
    {googleReady || p.google ? <section className="fields"><h2>{t('Google login')}</h2><GoogleProblem code={google} />{p.google ? <p className="ok">{t('Connected. You can log in with Google.')}</p> : <><p>{t('Connect your Google account, and you can log in without a password.')}</p><div><GoogleButton>{t('Connect Google')}</GoogleButton></div></>}</section> : null}</div>
}
