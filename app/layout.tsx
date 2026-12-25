import { after } from 'next/server'
import type { Metadata, Viewport } from 'next'
import { Anek_Devanagari, Anek_Gujarati, Anek_Gurmukhi, Anek_Kannada, Anek_Latin, Anek_Malayalam, Anek_Tamil, Anek_Telugu, Rozha_One } from 'next/font/google'
import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import { Icon, Logo } from '@/components/Icon'
import { LanguagePicker, LanguageProvider } from '@/components/Language'
import { Looking } from '@/components/Looking'
import { LoginLink } from '@/components/LoginLink'
import { noteSeen } from '@/server/queries/progress'
import { NavLink } from '@/components/NavLink'
import { Notices } from '@/components/Notices'
import { SaveProblem, SaveState } from '@/components/Save'
import { SearchButton, SearchDialog } from '@/components/Search'
import './globals.css'
import './look.css'
import type { Me } from '@/domain/types'
import { translator } from '@/domain/language'
import { wordsFor } from '@/domain/notices'
import { getMe } from '@/server/auth'
import { mailReady } from '@/server/mail'
import { onlyPasswords } from '@/server/ways'
import { getWords } from '@/server/language'
import { waitingCount } from '@/server/queries/approvals'
import { noticesFor } from '@/server/queries/notices'
import { savedIds } from '@/server/queries/saved'
import { siteUrl } from '@/server/site'

// One weight axis and no width axis: the widths made each file about twice as large.
const latin = Anek_Latin({ subsets: ['latin'], variable: '--latin' })
// Only for the name of the site.
const title = Rozha_One({ subsets: ['latin'], weight: '400', variable: '--title' })
// The same family for each script. Only the script of the chosen language is used (globals.css); a name in another script comes in the phone's own letters.
const hindi = Anek_Devanagari({ subsets: ['devanagari'], variable: '--hindi', preload: false })
const punjabi = Anek_Gurmukhi({ subsets: ['gurmukhi'], variable: '--punjabi', preload: false })
const gujarati = Anek_Gujarati({ subsets: ['gujarati'], variable: '--gujarati', preload: false })
const tamil = Anek_Tamil({ subsets: ['tamil'], variable: '--tamil', preload: false })
const telugu = Anek_Telugu({ subsets: ['telugu'], variable: '--telugu', preload: false })
const kannada = Anek_Kannada({ subsets: ['kannada'], variable: '--kannada', preload: false })
const malayalam = Anek_Malayalam({ subsets: ['malayalam'], variable: '--malayalam', preload: false })
const fonts = [latin, title, hindi, punjabi, gujarati, tamil, telugu, kannada, malayalam].map(f => f.variable).join(' ')

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Marwari Studbook', template: '%s · Marwari Studbook' },
  description: 'Trace the bloodline, owners and foals of Marwari horses, and see what has been verified.',
  appleWebApp: { capable: true, title: 'Studbook', statusBarStyle: 'default' },
}
export const viewport: Viewport = { themeColor: '#ffffff', viewportFit: 'cover' }

async function Badge({ me }: { me: Me }) { const n = await waitingCount(me); return n ? <span className="badge">{n > 99 ? '99+' : n}<span className="sr"> waiting</span></span> : null }

export default async function Layout({ children }: { children: ReactNode }) {
  const [me, { language, words }, notices, saved] = await Promise.all([getMe(), getWords(), getMe().then(p => noticesFor(p?.id ?? null)), getMe().then(p => p && !p.look ? savedIds(p.id) : [])]), t = translator(words), badge = me?.status === 'active' ? <Suspense><Badge me={me} /></Suspense> : null
  if (me?.unseen && !me.look) after(() => noteSeen(me.id))
  return <html lang={language} className={fonts}><body className={me?.status === 'active' ? 'in' : undefined}><LanguageProvider words={words}><SaveState key={me?.id ?? 0} ids={saved} reader={!me ? 'visitor' : me.look ? 'look' : 'member'}>
    <a className="skip" href="#main">{t('Skip to content')}</a>
    {me?.look ? <Looking {...me.look} /> : null}
    <header className="top"><div className="w"><NavLink href="/" className="logo"><Logo />Marwari Studbook</NavLink>
      <nav className="wide" aria-label="Main">{me?.status === 'active' ? <><NavLink href="/horses">{t('Horses')}</NavLink><NavLink href="/discover">{t('Discover')}</NavLink></> : null}<NavLink href="/farms">{t('Stud farms')}</NavLink>{me ? <><NavLink href="/approvals">{t('Approvals')}{badge}</NavLink><NavLink href="/add">{t('Add horse')}</NavLink></> : null}{me?.role === 'admin' ? <NavLink href="/members">{t('Members')}</NavLink> : null}</nav>
      <SearchButton className="iconbtn wide"><Icon name="search" /><span className="sr">{t('Search')}</span></SearchButton>
      {me && !me.look ? <NavLink href="/saved" className="kept" label={t('Saved horses')}><Icon name="bookmark" size={24} /></NavLink> : null}
      {me?.status === 'active' && !me.look ? <NavLink href="/notifications" className="kept" label={t('Notifications')}><Icon name="bell" size={24} /></NavLink> : null}
      {me ? <NavLink href="/settings" className="account" label={t('Settings')}><Icon name="user" /><span>{me.name.split(' ')[0]}</span></NavLink>
        : <><LanguagePicker now={language} /><LoginLink /></>}</div></header>
    {notices.length ? <Notices list={notices.map(n => ({ id: n.id, ...wordsFor(n.body, language) }))} member={!!me} /> : null}
    <main id="main">{me?.status === 'new' ? <div className="w"><p className="note">{t('Your account is waiting for admin. Once it is approved you see everything and can add horses.')}{me.sure || onlyPasswords ? null : <> <a href="/settings#login">{t(mailReady ? 'Add your email, and it opens at once.' : 'Connect Google, and it opens at once.')}</a></>}</p></div> : null}{children}</main><SaveProblem />
    <footer><div className="w"><p>{t('Records are added by members. Check the verified marks, and see the papers before you buy.')}</p><p className="row"><Link href="/farms">{t('Stud farms')}</Link><Link href="/fairs">{t('Fairs and shows')}</Link><Link href="/terms">{t('Terms')}</Link><Link href="/privacy">{t('Privacy')}</Link></p><a href="/horses/export" rel="nofollow" tabIndex={-1} aria-hidden="true" hidden>.</a></div></footer>
    <nav className="tabs" aria-label="Quick menu"><i className="spot" /><NavLink href="/"><Icon name="home" size={25} />{t('Home')}</NavLink>{me?.status === 'active' ? <NavLink href="/horses"><Icon name="search" size={25} />{t('Search')}</NavLink> : <SearchButton><Icon name="search" size={25} />{t('Search')}</SearchButton>}<NavLink href={me ? '/add' : '/register'}><Icon name="plus" size={25} />{t(me ? 'Add' : 'Join')}</NavLink>
      {me ? <NavLink href="/approvals"><Icon name="approve" size={25} />{t('Approvals')}{badge}</NavLink> : <NavLink href="/farms"><Icon name="farm" size={25} />{t('Farms')}</NavLink>}<NavLink href={me ? '/settings' : '/login'}><Icon name={me ? 'settings' : 'user'} size={25} />{t(me ? 'Settings' : 'Log in')}</NavLink></nav>
    <SearchDialog />
  </SaveState></LanguageProvider></body></html>
}
