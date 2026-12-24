import Link from 'next/link'
import { GoogleButton } from './GoogleButton'
import { LoginSheet } from './LoginSheet'
import { getMe } from '@/server/auth'
import { googleReady } from '@/server/google'
import { getT } from '@/server/language'

/** The ways in. next: the page to come back to after the login. */
async function Ways({ next }: { next: string }) {
  const t = await getT()
  return <><div className="row"><GoogleButton next={next}>{t('Continue with Google')}</GoogleButton><Link className={googleReady ? 'link' : 'btn'} href={`/login?next=${encodeURIComponent(next)}`} prefetch={false}>{t('Log in')}</Link>{googleReady ? null : <Link className="ghost" href="/register">{t('Join')}</Link>}</div>
    {googleReady ? <p className="hint">{t('New here? The same way opens your account.')}</p> : null}</>
}
/** Stands where the rest of a page is for approved members only. sheet: also ask from the foot of the screen, on pages that show a little. */
export async function Locked({ next, sheet, children }: { next: string; sheet?: boolean; children: string }) {
  const [me, t] = await Promise.all([getMe(), getT()])
  return <><div className="panel locked"><p>{me ? t('You will see the rest once admin has approved your account.') : children}</p>{me ? null : <Ways next={next} />}</div>
    {sheet && !me ? <LoginSheet><p>{children}</p><Ways next={next} /></LoginSheet> : null}</>
}
