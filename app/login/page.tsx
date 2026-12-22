import type { Metadata } from 'next'
import Link from 'next/link'
import { Form } from '@/components/Form'
import { GoogleButton, GoogleProblem } from '@/components/GoogleButton'
import { login } from '@/server/actions/accounts'

export const metadata: Metadata = { title: 'Log in' }
export default async function Login({ searchParams }: { searchParams: Promise<{ google?: string | string[] }> }) {
  const { google } = await searchParams
  return <div className="w page"><h1>Log in</h1><GoogleProblem code={google} /><GoogleButton>Continue with Google</GoogleButton><Form action={login} className="fields"><label>Mobile number or email<input name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={120} required /></label><label>Password<input name="password" type="password" autoComplete="current-password" required /></label><div><button>Log in</button></div></Form>
    <p>New here? <Link href="/register">Register</Link>. Forgot your password? Ask admin to set a new one.</p></div>
}
