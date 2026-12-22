import { getT } from '@/server/language'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { StudFields } from '@/components/StudFields'
import { isOwner } from '@/domain/access'
import { canStand } from '@/domain/stud'
import { saveStud } from '@/server/actions/stud'
import { needHorse } from '@/server/page'

export const metadata: Metadata = { title: 'Stud service' }
export default async function Stud({ params }: { params: Promise<{ id: string }> }) {
  const { me, h } = await needHorse((await params).id), t = await getT()
  if (!canStand(h) || (!isOwner(me, h) && me.role !== 'admin')) notFound()
  return <div className="w page"><h1>{t('Stud service by {name}', { name: h.name })}</h1><Form action={saveStud} className="fields"><input type="hidden" name="horse" value={h.id} />
    <StudFields on fee={h.stud_fee} note={h.stud_note} />
    {me.id === h.owner_id && !h.owner_contact ? <p className="note">{t('Your number is hidden, so mare owners cannot call you.')} <Link href="/profile">{t('Show a contact number')}</Link></p> : null}<div><button>{t('Save')}</button></div></Form></div>
}
