'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useT } from './Language'

/** The way in, at the top of every page for a visitor. After the login the same page opens. */
export function LoginLink() {
  const t = useT(), here = usePathname()
  return here === '/login' || here.startsWith('/register') ? null : <Link href={here === '/' ? '/login' : `/login?next=${encodeURIComponent(here)}`} className="login" prefetch={false}>{t('Log in')}</Link>
}
