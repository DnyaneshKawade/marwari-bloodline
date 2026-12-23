import type { Metadata } from 'next'
import { EmailForm } from '@/components/EmailForm'
import { Form } from '@/components/Form'
import { GoogleButton } from '@/components/GoogleButton'
import { Agree } from '@/components/Agree'
import { MemberFields } from '@/components/MemberFields'
import { getT } from '@/server/language'
import { mailReady } from '@/server/mail'
import { register } from '@/server/actions/accounts'

export const metadata: Metadata = { title: 'Register' }
export default async function Register() {
  const t = await getT()
  return <div className="w page"><h1>{t('Register')}</h1><GoogleButton>{t('Continue with Google')}</GoogleButton>
    {mailReady ? <><EmailForm /><p className="hint">{t('We send a code to your email. No password is needed.')}</p><Agree /></>
      // Until the site can send emails, whoever has no Google account registers with a password and waits for admin.
      : <Form action={register} className="fields"><MemberFields /><label>{t('Email, if any')}<input name="email" type="email" autoComplete="email" maxLength={120} /></label><p className="hint">{t('You can then log in with your mobile number or this email.')}</p><label>{t('Password, at least 8 characters')}<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label><Agree /><div><button>{t('Register')}</button></div></Form>}</div>
}
