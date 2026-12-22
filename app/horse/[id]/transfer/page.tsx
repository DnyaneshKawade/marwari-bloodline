import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { sendTransfer } from '@/lib/actions'
import { isOwner } from '@/lib/data'
import { needHorse } from '@/lib/page'

export default async function Transfer({ params }: { params: Promise<{ id: string }> }) {
  const { me, h } = await needHorse((await params).id)
  if (!isOwner(me, h)) notFound()
  return <><h1 style={{ margin: '22px 0 14px' }}>Transfer {h.name}</h1><Form action={sendTransfer}><input type="hidden" name="horse" value={h.id} /><label>New owner&apos;s mobile number<input name="phone" type="tel" inputMode="tel" autoComplete="off" required /></label>
    <p className="m">The new owner must be a member. The horse moves only after they accept. {h.sex === 'male' ? 'You keep the right to approve foals from coverings before the transfer.' : 'Foals born after the transfer are approved by the new owner.'}</p><div><button>Send transfer</button></div></Form></>
}
