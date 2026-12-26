import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Form } from '@/components/Form'
import { GoogleButton, GoogleProblem } from '@/components/GoogleButton'
import { Icon, type IconName } from '@/components/Icon'
import { LanguageChoice } from '@/components/Language'
import { EmailForm } from '@/components/EmailForm'
import { Notifications } from '@/components/Notifications'
import { Letters, showDate } from '@/components/ui'
import { logout, savePassword } from '@/server/actions/accounts'
import { WARN_AT, percentUsed } from '@/domain/admin'
import { googleOff, googleReady } from '@/server/google'
import { getT, getWords } from '@/server/language'
import { pushKey } from '@/server/notify'
import { mailReady } from '@/server/mail'
import { onlyPasswords } from '@/server/ways'
import { needMember } from '@/server/page'
import { databaseBytes } from '@/server/queries/admin'
import { isOn } from '@/server/queries/features'
import { looksAt } from '@/server/queries/log'
import { notifyChoice } from '@/server/queries/notify'
import { ownDetails } from '@/server/queries/people'

export const metadata: Metadata = { title: 'Settings' }
const Row = ({ href, icon, name, children }: { href: string; icon: IconName; name: string; children?: ReactNode }) => <li><Link href={href}><Icon name={icon} /><span><b>{name}</b>{children ? <small>{children}</small> : null}</span><Icon name="next" size={18} /></Link></li>

/** Everything about the member in one place. Long forms have their own page; short ones open here. */
export default async function Settings({ searchParams }: { searchParams: Promise<{ google?: string | string[]; email?: string | string[] }> }) {
  const { google, email } = await searchParams, me = await needMember(), [t, { language }, p, looks, choice, { publicKey }, bytes, levels] = await Promise.all([getT(), getWords(), ownDetails(me.id), looksAt(me.id), notifyChoice(me), pushKey(), me.role === 'admin' ? databaseBytes() : null, isOn('levels')])
  return <div className="w page settings"><h1>{t('Settings')}</h1>
    <Link className="me" href={`/farm/${me.id}`}><span className="shot">{p.photo ?
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/file/${p.photo}?small`} alt="" /> : <Letters name={p.farm || p.name} />}</span><span><b>{p.farm || p.name}</b><small>{t('See my page as others see it')}</small></span><Icon name="next" size={18} /></Link>
    <section><h2>{t('My details')}</h2><ul className="rows">
      <Row href="/profile" icon="edit" name={t('Photo, farm name and location')}>{p.place}</Row>
      <Row href="/profile#contact" icon="phone" name={t('Contact number and email')}>{p.contact ? t('Members can see {number}', { number: p.contact }) : t('Your number is hidden')}</Row></ul></section>
    {me.status === 'active' ? <section id="notifications"><h2>{t('Notifications')}</h2><Notifications publicKey={publicKey} {...choice} /></section> : null}
    <section><h2>{t('Language')}</h2><LanguageChoice now={language} /></section>
    <section id="login"><h2>{t(!onlyPasswords ? 'Login' : 'Login and password')}</h2><GoogleProblem code={google} />
      {googleOff && me.role === 'admin' ? <p className="note"><b>Google login is off.</b> {googleOff} Change it in Vercel under Settings, Environment Variables, then redeploy. Only admin sees this.</p> : null}
      {p.google ? <p className="ok">{t('Connected. You can log in with Google.')}</p> : googleReady ? <><p>{t('Connect your Google account, and you can log in without a password.')}</p><div><GoogleButton>{t('Connect Google')}</GoogleButton></div></> : null}
      {!mailReady ? null : <>{email === 'taken' ? <p className="err">{t('Another member already uses this email address.')}</p> : null}{p.confirmed ? <p className="ok">{t(email === 'added' ? 'Your email was added. From now on you can log in with {email}.' : 'You can log in with a code sent to {email}.', { email: p.email! })}</p> : <p>{t('Add your email, and you can log in with a code instead of a password.')}</p>}
        <details key={p.email} open={!p.confirmed}><summary className="btn quiet">{t(p.confirmed ? 'Change email' : 'Add your email')}</summary><EmailForm add start={p.confirmed ? '' : p.email ?? ''} /></details><p className="hint">{t('Nobody else sees your email.')}</p></>}
      {!onlyPasswords && !p.password ? null : <details><summary className="btn quiet"><Icon name="lock" />{t(p.password ? 'Change password' : 'Set a password')}</summary><Form action={savePassword} className="fields panel">
        <input type="text" name="username" autoComplete="username" defaultValue={p.phone ?? ''} hidden readOnly />
        {p.password ? <label>{t('Your present password')}<input name="old" type="password" autoComplete="current-password" required maxLength={200} /></label> : null}
        <label>{t('New password, at least 8 characters')}<input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} /></label><div><button>{t('Save')}</button></div></Form></details>}</section>
    {looks.length ? <section><h2>{t('Help from admin')}</h2><p>{t('Admin opened your account to help you. They could look, but not change anything.')}</p><ul className="looks">{looks.map(x => <li key={x.id}><b>{showDate(new Date(+x.started_at + 198e5).toISOString().slice(0, 10))}</b> {x.reason}</li>)}</ul></section> : null}
    <section><h2>{t('More')}</h2><ul className="rows">{levels && me.status === 'active' && me.role !== 'admin' ? <Row href="/level" icon="award" name={t('My level and badges')} /> : null}{me.look ? null : <Row href="/saved" icon="bookmark" name={t('Saved horses')}>{t('Only you can see this.')}</Row>}{me.look ? null : <Row href="/blocked" icon="lock" name={t('Blocked members')} />}{me.look ? null : <Row href="/less" icon="less" name={t('Seen less')} />}{me.status === 'active' ? <Row href="/requests" icon="chat" name={t('Covering requests')} /> : null}<Row href="/following" icon="list" name={t('New at the farms you follow')} /><Row href="/farms" icon="farm" name={t('Stud farms')} /><Row href="/fairs" icon="calendar" name={t('Fairs and shows')} />{bytes === null ? null : <><Row href="/admin" icon="home" name="Admin">{percentUsed(bytes) >= WARN_AT ? `The free storage is ${percentUsed(bytes)}% full` : 'What is waiting, and is the site well'}</Row><Row href="/admin#features" icon="settings" name="Feature toggles" /></>}{me.role === 'admin' ? <Row href="/members" icon="user" name={t('Members')} /> : null}{me.role === 'admin' ? <Row href="/duplicates" icon="list" name="Duplicate horses" /> : null}{me.role === 'admin' ? <Row href="/log" icon="edit" name="Activity log" /> : null}<Row href="/terms" icon="lock" name={t('Terms and complaints')} /><Row href="/privacy" icon="lock" name={t('Privacy')} /></ul></section>
    {me.look || me.role === 'admin' ? null : <p><Link className="hint" href="/delete-account">{t('Delete my account')}</Link></p>}
    <form action={logout}><button className="quiet">{t('Log out')}</button></form></div>
}
