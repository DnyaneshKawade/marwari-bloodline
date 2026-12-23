import { getT } from '@/server/language'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Form } from '@/components/Form'
import { Agree } from '@/components/Agree'
import { MemberFields } from '@/components/MemberFields'
import { registerGoogle } from '@/server/actions/accounts'
import { getSignup } from '@/server/google-login'

export const metadata: Metadata = { title: 'Finish registering' }
export default async function FinishGoogle() {
  const s = await getSignup(), t = await getT()
  if (!s) redirect('/login')
  return <div className="w page"><h1>{t('One last step')}</h1><p>{s.email ? t('Google has confirmed you as {email}.', { email: s.email }) + ' ' : ''}{t('Tell us how to reach you.')}</p><Form action={registerGoogle} className="fields"><MemberFields name={s.name} /><Agree /><div><button>{t('Register')}</button></div></Form></div>
}
