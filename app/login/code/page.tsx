import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Form } from '@/components/Form'
import { CODE } from '@/domain/code'
import { checkCode } from '@/server/actions/accounts'
import { getMailed } from '@/server/email-login'
import { getT } from '@/server/language'

export const metadata: Metadata = { title: 'Enter the code' }
export default async function Code() {
  const [m, t] = await Promise.all([getMailed(), getT()])
  if (!m) redirect('/login')
  const back = m.person_id !== null ? '/settings#login' : m.next === '/' ? '/login' : `/login?next=${encodeURIComponent(m.next)}`
  return <div className="w page"><h1>{t('Enter the code')}</h1><p>{t('We sent a code to {email}. It works for {n} minutes.', { email: m.email, n: CODE.minutes })}</p>
    <Form action={checkCode} className="fields"><label>{t('Code from the email')}<input name="code" className="codein" inputMode="numeric" autoComplete="one-time-code" maxLength={CODE.digits + 4} required /></label><div><button>{t('Continue')}</button></div></Form>
    <p>{t('No email? Look in the spam folder.')} <Link href={back}>{t('Send it again, or change the email')}</Link></p></div>
}
