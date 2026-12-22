import type { Metadata } from 'next'
import { Form } from '@/components/Form'
import { GoogleButton } from '@/components/GoogleButton'
import { MemberFields } from '@/components/MemberFields'
import { register } from '@/server/actions/accounts'

export const metadata: Metadata = { title: 'Register' }
export default function Register() {
  return <div className="w page"><h1>Register</h1><GoogleButton>Continue with Google</GoogleButton><Form action={register} className="fields"><MemberFields /><label>Email, if any<input name="email" type="email" autoComplete="email" maxLength={120} /></label><p className="hint">You can then log in with your mobile number or this email.</p><label>Password, at least 8 characters<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label><div><button>Register</button></div></Form></div>
}
