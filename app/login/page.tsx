import type { Metadata } from 'next'
import Link from 'next/link'
import { Form } from '@/components/Form'
import { GoogleButton, GoogleProblem } from '@/components/GoogleButton'
import { backTo } from '@/domain/access'
import { getT } from '@/server/language'
import { login } from '@/server/actions/accounts'

export const metadata: Metadata = { title: 'Log in' }
export default async function Login({ searchParams }: { searchParams: Promise<{ google?: string | string[]; next?: string | string[] }> }) {
  const { google, next } = await searchParams, to = backTo(next), t = await getT()
  return <div className="w page"><h1>{t('Log in')}</h1><GoogleProblem code={google} /><GoogleButton next={to}>{t('Continue with Google')}</GoogleButton><Form action={login} className="fields"><input type="hidden" name="next" value={to} /><label>{t('Mobile number or email')}<input name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={120} required /></label><label>{t('Password')}<input name="password" type="password" autoComplete="current-password" required /></label><div><button>{t('Log in')}</button></div></Form>
    <p>{t('New here?')} <Link href="/register">{t('Register')}</Link></p><p>{t('Forgot your password? Ask admin to set a new one.')}</p></div>
}
