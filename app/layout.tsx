import type { Metadata, Viewport } from 'next'
import { Baloo_2, Mukta } from 'next/font/google'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Nav } from '@/components/Nav'
import { getMe } from '@/lib/auth'
import { waitingFor } from '@/lib/data'
import { logout } from '@/lib/actions'
import './globals.css'

const head = Baloo_2({ subsets: ['latin', 'devanagari'], weight: ['600', '700'], variable: '--head' })
const body = Mukta({ subsets: ['latin', 'devanagari'], weight: ['400', '500', '700'], variable: '--body' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000'),
  title: { default: 'Marwari Bloodline', template: '%s · Marwari Bloodline' },
  description: 'Bloodlines, owners and foals of Marwari horses.',
}
export const viewport: Viewport = { themeColor: '#2743b8' }

export default async function Layout({ children }: { children: ReactNode }) {
  const me = await getMe(), n = me?.status === 'active' ? (await waitingFor(me)).count : 0
  return <html lang="en" className={`${head.variable} ${body.variable}`}><body>
    <header><div className="w"><div className="bar"><Link href="/">Marwari Bloodline</Link>
      <div className="me">{me ? <><Link href={`/farm/${me.id}`}>{me.name}</Link><form action={logout}><button>Log out</button></form></> : <><Link href="/login">Log in</Link><Link href="/register">Register</Link></>}</div></div>
      <Nav waiting={n} member={!!me} admin={me?.role === 'admin'} /></div></header>
    <main className="w">{me?.status === 'new' ? <p className="note">Your account is waiting for admin. You can look around now, and add horses once it is approved.</p> : null}{children}</main>
    <footer><div className="w"><p>Records are added by members. Look for the verified marks, and check papers before you buy.</p></div></footer>
  </body></html>
}
