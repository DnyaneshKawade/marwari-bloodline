import { getT } from '@/server/language'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { isOwner } from '@/domain/access'
import { canStand } from '@/domain/stud'
import { saveStud } from '@/server/actions/stud'
import { needHorse } from '@/server/page'

export const metadata: Metadata = { title: 'Covering charge' }
export default async function Stud({ params }: { params: Promise<{ id: string }> }) {
  const { me, h } = await needHorse((await params).id), t = await getT()
  if (!canStand(h) || (!isOwner(me, h) && me.role !== 'admin')) notFound()
  return <div className="w page"><h1>{t('{name} at stud', { name: h.name })}</h1><Form action={saveStud} className="fields"><input type="hidden" name="horse" value={h.id} />
    <fieldset className="seg"><legend>{t('Available for covering?')}</legend>{[['yes', t('Yes')], ['no', t('No')]].map(([v, n]) => <label key={v}><input type="radio" name="at_stud" value={v} defaultChecked={v === 'yes'} />{n}</label>)}</fieldset>
    <label>{t('Charge for one covering, in rupees')}<input name="fee" inputMode="numeric" maxLength={14} defaultValue={h.stud_fee?.toLocaleString('en-IN') ?? ''} placeholder="25,000" /></label><p className="hint">{t('Leave it empty to show “Ask the owner”.')}</p>
    <label>{t('Terms, if any')}<input name="note" maxLength={160} defaultValue={h.stud_note} placeholder={t('Repeat covering free in the same season')} /></label>
    {me.id === h.owner_id && !h.owner_contact ? <p className="note">{t('Your number is hidden, so mare owners cannot call you.')} <Link href="/profile">{t('Show a contact number')}</Link></p> : null}<div><button>{t('Save')}</button></div></Form></div>
}
