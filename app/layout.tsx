import type { Metadata, Viewport } from 'next'
import { Anek_Devanagari, Anek_Latin, Rozha_One } from 'next/font/google'
import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import { Icon, Logo } from '@/components/Icon'
import { NavLink } from '@/components/NavLink'
import { SearchButton, SearchDialog } from '@/components/Search'
import './globals.css'
import type { Me } from '@/domain/types'
import { logout } from '@/server/actions/accounts'
import { getMe } from '@/server/auth'
import { waitingCount } from '@/server/queries/approvals'
import { siteUrl } from '@/server/site'

const latin = Anek_Latin({ subsets: ['latin'], axes: ['wdth'], variable: '--latin' })
// Only for the name of the site.
const title = Rozha_One({ subsets: ['latin'], weight: '400', variable: '--title' })
// Loaded by the browser only when a name is written in Hindi or Marathi.
const hindi = Anek_Devanagari({ subsets: ['devanagari'], axes: ['wdth'], variable: '--hindi', preload: false })

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Marwari Studbook', template: '%s · Marwari Studbook' },
  description: 'Trace the bloodline, owners and foals of Marwari horses, and see what has been verified.',
  appleWebApp: { capable: true, title: 'Studbook', statusBarStyle: 'default' },
}
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#161110' }], viewportFit: 'cover' }

async function Badge({ me }: { me: Me }) { const n = await waitingCount(me); return n ? <span className="badge">{n > 99 ? '99+' : n}<span className="sr"> waiting</span></span> : null }

export default async function Layout({ children }: { children: ReactNode }) {
  const me = await getMe(), badge = me?.status === 'active' ? <Suspense><Badge me={me} /></Suspense> : null
  return <html lang="en" className={`${latin.variable} ${title.variable} ${hindi.variable}`}><body>
    <a className="skip" href="#main">Skip to content</a>
    <header className="top"><div className="w"><Link href="/" className="logo"><Logo />Marwari Studbook</Link>
      <nav className="wide" aria-label="Main"><NavLink href="/">Horses</NavLink><NavLink href="/near">Near me</NavLink><NavLink href="/farms">Stud farms</NavLink>{me ? <><NavLink href="/approvals">Approvals{badge}</NavLink><NavLink href="/add">Add horse</NavLink></> : null}{me?.role === 'admin' ? <NavLink href="/members">Members</NavLink> : null}</nav>
      <SearchButton className="iconbtn wide"><Icon name="search" /><span className="sr">Search</span></SearchButton>
      {me ? <details className="account"><summary><Icon name="user" /><span>{me.name.split(' ')[0]}</span></summary><div><Link href={`/farm/${me.id}`}>{me.farm || 'My horses'}</Link><Link href="/profile">My details</Link><Link href="/near">Near me</Link><Link href="/match">Check a pairing</Link><Link href="/farms">Stud farms</Link>{me.role === 'admin' ? <Link href="/members">Members</Link> : null}<form action={logout}><button className="quiet">Log out</button></form></div></details>
        : <Link href="/login" className="login">Log in</Link>}</div></header>
    <main id="main">{me?.status === 'new' ? <div className="w"><p className="note">Your account is waiting for admin. You can look around now, and add horses once it is approved.</p></div> : null}{children}</main>
    <footer><div className="w"><p>Records are added by members. Check the verified marks, and see the papers before you buy.</p><p className="row"><Link href="/near">Near me</Link><Link href="/match">Check a pairing</Link><Link href="/farms">Stud farms</Link><Link href="/privacy">Privacy</Link></p></div></footer>
    <nav className="tabs" aria-label="Quick menu"><NavLink href="/"><Icon name="home" />Horses</NavLink><SearchButton><Icon name="search" />Search</SearchButton><NavLink href={me ? '/add' : '/register'} className="main"><Icon name="plus" size={26} />{me ? 'Add' : 'Join'}</NavLink>
      {me ? <NavLink href="/approvals"><Icon name="bell" />Approvals{badge}</NavLink> : <NavLink href="/farms"><Icon name="farm" />Farms</NavLink>}<NavLink href={me ? `/farm/${me.id}` : '/login'}><Icon name="user" />{me ? 'Mine' : 'Log in'}</NavLink></nav>
    <SearchDialog />
  </body></html>
}
