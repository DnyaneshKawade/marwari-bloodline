import type { Metadata } from 'next'
import Link from 'next/link'
import { Form } from '@/components/Form'
import { login } from '@/lib/actions'

export const metadata: Metadata = { title: 'Log in' }
export default function Login() {
  return <><h1 style={{ margin: '22px 0 14px' }}>Log in</h1><Form action={login}><label>Mobile number<input name="phone" type="tel" autoComplete="username" required /></label><label>Password<input name="password" type="password" autoComplete="current-password" required /></label><div><button>Log in</button></div></Form>
    <p>New here? <Link href="/register">Register</Link>. Forgot your password? Ask admin to set a new one.</p></>
}
