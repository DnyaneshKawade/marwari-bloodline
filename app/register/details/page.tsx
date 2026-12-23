import { getT } from '@/server/language'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Form } from '@/components/Form'
import { Agree } from '@/components/Agree'
import { MemberFields } from '@/components/MemberFields'
import { finishRegister } from '@/server/actions/accounts'
import { getSignup } from '@/server/email-login'

export const metadata: Metadata = { title: 'Finish registering' }
export default async function FinishRegister() {
  const s = await getSignup(), t = await getT()
  if (!s) redirect('/login')
  return <div className="w page"><h1>{t('One last step')}</h1><p>{s.email ? t(s.google_sub ? 'Google has confirmed you as {email}.' : 'Your email {email} is confirmed.', { email: s.email }) + ' ' : ''}{t('Tell us how to reach you.')}</p>{s.older ? <p className="note">{t('An older account has this email. If it is yours, log in to it with your password and add this email in Settings.')} <Link href="/login">{t('Log in')}</Link></p> : null}<Form action={finishRegister} className="fields"><MemberFields name={s.name} /><Agree /><div><button>{t('Register')}</button></div></Form></div>
}
