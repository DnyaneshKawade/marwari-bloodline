import { getT } from '@/server/language'
import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { isOwner } from '@/domain/access'
import { sendTransfer } from '@/server/actions/ownership'
import { needHorse } from '@/server/page'

export default async function Transfer({ params }: { params: Promise<{ id: string }> }) {
  const { me, h } = await needHorse((await params).id), t = await getT()
  if (!isOwner(me, h)) notFound()
  return <div className="w page"><h1>{t('Transfer {name}', { name: h.name })}</h1><Form action={sendTransfer} className="fields"><input type="hidden" name="horse" value={h.id} /><label>{t('New owner\'s mobile number')}<input name="phone" type="tel" inputMode="tel" autoComplete="off" required /></label>
    <p className="hint">{t('The new owner must be a member. The horse moves only after they accept.')} {t(h.sex === 'male' ? 'You keep the right to approve foals from coverings before the transfer.' : 'Foals born after the transfer are approved by the new owner.')}</p><div><button>{t('Send transfer')}</button></div></Form></div>
}
