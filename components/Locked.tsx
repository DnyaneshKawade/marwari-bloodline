import Link from 'next/link'
import { getMe } from '@/server/auth'
import { getT } from '@/server/language'

/** Stands where the rest of a page is for approved members only. next: the page to come back to after the login. */
export async function Locked({ next, children }: { next: string; children: string }) {
  const [me, t] = await Promise.all([getMe(), getT()])
  return <div className="panel locked"><p>{me ? t('You will see the rest once admin has approved your account.') : children}</p>
    {me ? null : <div className="row"><Link className="btn" href={`/login?next=${encodeURIComponent(next)}`} prefetch={false}>{t('Log in')}</Link><Link className="ghost" href="/register">{t('Join')}</Link></div>}</div>
}
