import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Form } from '@/components/Form'
import { MemberFields } from '@/components/MemberFields'
import { registerGoogle } from '@/server/actions/accounts'
import { getSignup } from '@/server/google-login'

export const metadata: Metadata = { title: 'Finish registering' }
export default async function FinishGoogle() {
  const s = await getSignup()
  if (!s) redirect('/login')
  return <div className="w page"><h1>One last step</h1><p>Google has confirmed you{s.email ? ` as ${s.email}` : ''}. Tell us how to reach you.</p><Form action={registerGoogle} className="fields"><MemberFields name={s.name} /><div><button>Register</button></div></Form></div>
}
