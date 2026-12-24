import type { Metadata } from 'next'
import Link from 'next/link'
import { Form } from '@/components/Form'
import { isDummy } from '@/domain/terms'
import { closeMine } from '@/server/actions/close'
import { getMe } from '@/server/auth'
import { getT } from '@/server/language'
import { complaintsContact } from '@/server/queries/contact'

export const metadata: Metadata = { title: 'Delete your account' }
/** Opens without a login, because the app stores link to it. */
export default async function DeleteAccount({ searchParams }: { searchParams: Promise<{ done?: string | string[] }> }) {
  const [{ done }, me, t, contact] = await Promise.all([searchParams, getMe(), getT(), complaintsContact()])
  if (done !== undefined && !me) return <div className="w page"><h1>{t('Your account was deleted')}</h1><p>{t('You are logged out on every phone.')}</p><p><Link href="/">{t('Home')}</Link></p></div>
  return <div className="w page prose"><h1>{t('Delete your account')}</h1><p>{t('Here you delete your account with Marwari Studbook, for the website and the app together.')}</p>
    <h2>{t('What is deleted')}</h2><p>{t('Your login, mobile number, email, address, farm photo and description, your updates and video links, saved horses, lists, and whom you follow or blocked.')}</p>
    <h2>{t('What stays')}</h2><p>{t('The horses, their photos and bloodlines, with your name, farm name and district as owner. The bloodline of other horses depends on them.')}</p>
    <p>{t('Backups keep the old details for up to {n} days, then they are gone too.', { n: 22 })}</p>
    {!me ? <><p>{t('Log in first, so that nobody else can delete your account.')}</p><p><Link className="btn" href="/login?next=/delete-account">{t('Log in')}</Link></p>{isDummy(contact.email) ? null : <p className="hint">{t('Cannot log in? Write to {email}.', { email: contact.email })}</p>}</>
      : me.role === 'admin' ? <p className="note">{t('The account of admin cannot be deleted here.')}</p>
      : <Form action={closeMine} className="fields panel"><p><b>{t('This cannot be undone.')}</b></p><label className="tick"><input type="checkbox" name="sure" value="yes" required />{t('Yes, delete my account for good')}</label><div><button>{t('Delete my account')}</button></div></Form>}</div>
}
