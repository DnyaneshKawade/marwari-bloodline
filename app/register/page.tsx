import type { Metadata } from 'next'
import { Form } from '@/components/Form'
import { register } from '@/server/actions/accounts'

export const metadata: Metadata = { title: 'Register' }
export default function Register() {
  return <div className="w page"><h1>Register</h1><Form action={register} className="fields"><label>Your name<input name="name" autoComplete="name" required maxLength={60} /></label><label>Stud farm name, if any<input name="farm" autoComplete="organization" maxLength={60} /></label><label>Village or city<input name="place" required maxLength={60} /></label>
    <label>Mobile number<input name="phone" type="tel" autoComplete="username" required /></label><p className="hint">Only admin can see your number.</p><label>Password, at least 8 characters<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label><div><button>Register</button></div></Form></div>
}
