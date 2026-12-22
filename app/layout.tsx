import type { Metadata, Viewport } from 'next'
import { Anek_Devanagari, Anek_Gujarati, Anek_Gurmukhi, Anek_Kannada, Anek_Latin, Anek_Malayalam, Anek_Tamil, Anek_Telugu, Rozha_One } from 'next/font/google'
import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import { Icon, Logo } from '@/components/Icon'
import { LanguagePicker, LanguageProvider } from '@/components/Language'
import { NavLink } from '@/components/NavLink'
import { SearchButton, SearchDialog } from '@/components/Search'
import './globals.css'
import type { Me } from '@/domain/types'
import { logout } from '@/server/actions/accounts'
import { translator } from '@/domain/language'
import { getMe } from '@/server/auth'
import { getWords } from '@/server/language'
import { waitingCount } from '@/server/queries/approvals'
import { siteUrl } from '@/server/site'

const latin = Anek_Latin({ subsets: ['latin'], axes: ['wdth'], variable: '--latin' })
// Only for the name of the site.
const title = Rozha_One({ subsets: ['latin'], weight: '400', variable: '--title' })
// The same family for each script. The browser loads one only when its letters are on the page.
const hindi = Anek_Devanagari({ subsets: ['devanagari'], axes: ['wdth'], variable: '--hindi', preload: false })
const punjabi = Anek_Gurmukhi({ subsets: ['gurmukhi'], axes: ['wdth'], variable: '--punjabi', preload: false })
const gujarati = Anek_Gujarati({ subsets: ['gujarati'], axes: ['wdth'], variable: '--gujarati', preload: false })
const tamil = Anek_Tamil({ subsets: ['tamil'], axes: ['wdth'], variable: '--tamil', preload: false })
const telugu = Anek_Telugu({ subsets: ['telugu'], axes: ['wdth'], variable: '--telugu', preload: false })
const kannada = Anek_Kannada({ subsets: ['kannada'], axes: ['wdth'], variable: '--kannada', preload: false })
const malayalam = Anek_Malayalam({ subsets: ['malayalam'], axes: ['wdth'], variable: '--malayalam', preload: false })
const fonts = [latin, title, hindi, punjabi, gujarati, tamil, telugu, kannada, malayalam].map(f => f.variable).join(' ')

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Marwari Studbook', template: '%s · Marwari Studbook' },
  description: 'Trace the bloodline, owners and foals of Marwari horses, and see what has been verified.',
  appleWebApp: { capable: true, title: 'Studbook', statusBarStyle: 'default' },
}
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#161110' }], viewportFit: 'cover' }

async function Badge({ me }: { me: Me }) { const n = await waitingCount(me); return n ? <span className="badge">{n > 99 ? '99+' : n}<span className="sr"> waiting</span></span> : null }

export default async function Layout({ children }: { children: ReactNode }) {
  const [me, { language, words }] = await Promise.all([getMe(), getWords()]), t = translator(words), badge = me?.status === 'active' ? <Suspense><Badge me={me} /></Suspense> : null
  return <html lang={language} className={fonts}><body><LanguageProvider words={words}>
    <a className="skip" href="#main">{t('Skip to content')}</a>
    <header className="top"><div className="w"><Link href="/" className="logo"><Logo />Marwari Studbook</Link>
      <nav className="wide" aria-label="Main"><NavLink href="/">{t('Horses')}</NavLink><NavLink href="/near">{t('Near me')}</NavLink><NavLink href="/farms">{t('Stud farms')}</NavLink>{me ? <><NavLink href="/approvals">{t('Approvals')}{badge}</NavLink><NavLink href="/add">{t('Add horse')}</NavLink></> : null}{me?.role === 'admin' ? <NavLink href="/members">{t('Members')}</NavLink> : null}</nav>
      <SearchButton className="iconbtn wide"><Icon name="search" /><span className="sr">{t('Search')}</span></SearchButton>
      {me ? <details className="account"><summary><Icon name="user" /><span>{me.name.split(' ')[0]}</span></summary><div><Link href={`/farm/${me.id}`}>{me.farm || t('My horses')}</Link><Link href="/profile">{t('My details')}</Link><Link href="/near">{t('Near me')}</Link><Link href="/match">{t('Check a pairing')}</Link><Link href="/farms">{t('Stud farms')}</Link>{me.role === 'admin' ? <Link href="/members">{t('Members')}</Link> : null}<form action={logout}><button className="quiet">{t('Log out')}</button></form></div></details>
        : <Link href="/login" className="login">{t('Log in')}</Link>}<LanguagePicker now={language} /></div></header>
    <main id="main">{me?.status === 'new' ? <div className="w"><p className="note">{t('Your account is waiting for admin. You can look around now, and add horses once it is approved.')}</p></div> : null}{children}</main>
    <footer><div className="w"><p>{t('Records are added by members. Check the verified marks, and see the papers before you buy.')}</p><p className="row"><Link href="/near">{t('Near me')}</Link><Link href="/match">{t('Check a pairing')}</Link><Link href="/farms">{t('Stud farms')}</Link><Link href="/privacy">{t('Privacy')}</Link></p></div></footer>
    <nav className="tabs" aria-label="Quick menu"><NavLink href="/"><Icon name="home" />{t('Horses')}</NavLink><SearchButton><Icon name="search" />{t('Search')}</SearchButton><NavLink href={me ? '/add' : '/register'} className="main"><Icon name="plus" size={26} />{t(me ? 'Add' : 'Join')}</NavLink>
      {me ? <NavLink href="/approvals"><Icon name="bell" />{t('Approvals')}{badge}</NavLink> : <NavLink href="/farms"><Icon name="farm" />{t('Farms')}</NavLink>}<NavLink href={me ? `/farm/${me.id}` : '/login'}><Icon name="user" />{t(me ? 'Mine' : 'Log in')}</NavLink></nav>
    <SearchDialog />
  </LanguageProvider></body></html>
}
