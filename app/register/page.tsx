import type { Metadata } from 'next'
import { Form } from '@/components/Form'
import { PlaceField } from '@/components/PlaceField'
import { register } from '@/server/actions/accounts'

export const metadata: Metadata = { title: 'Register' }
export default function Register() {
  return <div className="w page"><h1>Register</h1><Form action={register} className="fields"><label>Your name<input name="name" autoComplete="name" required maxLength={60} /></label><label>Stud farm name, if any<input name="farm" autoComplete="organization" maxLength={60} /></label><PlaceField required />
    <label>Mobile number<input name="phone" type="tel" autoComplete="username" required /></label><label className="tick"><input type="checkbox" name="show" value="yes" />Show this number on my page, so people can call me about my horses</label><p className="hint">If you leave this empty, only admin can see your number. You can change it later.</p><label>Password, at least 8 characters<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label><div><button>Register</button></div></Form></div>
}
