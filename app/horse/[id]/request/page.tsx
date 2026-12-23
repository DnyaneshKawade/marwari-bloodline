import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Form } from '@/components/Form'
import { Icon } from '@/components/Icon'
import { called, today } from '@/domain/breeding'
import { canBeCovered } from '@/domain/request'
import { rupees } from '@/domain/stud'
import { askCovering } from '@/server/actions/requests'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'
import { getHorse } from '@/server/queries/horses'
import { maresOf } from '@/server/queries/requests'

export const metadata: Metadata = { title: 'Request a covering' }

export default async function AskForCovering({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ mare?: string | string[] }> }) {
  const me = await needMember(), h = await getHorse(+(await params).id), t = await getT()
  if (!h || h.hold || !h.owner_member) notFound()
  if (!h.at_stud || h.owner_id === me.id || me.status !== 'active') redirect(`/horse/${h.id}`)
  const mares = (await maresOf(me.id)).filter(m => canBeCovered(m)), first = String((await searchParams).mare ?? '')
  return <div className="w page"><h1>{t('Request a covering')}</h1><p><Link className="ghost" href={`/horse/${h.id}`}><Icon name="back" />{called(h, t)}</Link></p>
    <div className="offer"><p><b>{h.owner_farm || h.owner_name}</b><strong>{h.stud_fee ? t('{fee} covering', { fee: rupees(h.stud_fee) }) : t('Ask the owner')}</strong></p>{h.stud_note ? <p>{h.stud_note}</p> : null}</div>
    {mares.length ? <Form action={askCovering} className="fields"><input type="hidden" name="stallion" value={h.id} />
      <label>{t('Your mare')}<select name="mare" required defaultValue={mares.some(m => String(m.id) === first) ? first : mares.length === 1 ? mares[0].id : ''}><option value="" disabled>{t('Choose')}</option>{mares.map(m => <option key={m.id} value={m.id}>{m.name}{m.born ? `, ${m.born.slice(0, 4)}` : ''}</option>)}</select></label>
      <label>{t('About when, if you know')}<input name="wanted" type="date" min={today()} /></label>
      <label>{t('Message to the owner, if you like')}<textarea name="note" rows={3} maxLength={300} /></label>
      <label className="tick"><input type="checkbox" name="phone" value="yes" />{t('Show my number to this owner')}</label>
      <p className="hint">{t('You see the answer on this site. The owner sees your name and the record of your mare.')}</p><div><button>{t('Send request')}</button></div></Form>
      : <div className="note"><p>{t('You need a mare of at least 30 months in your name to ask for a covering.')}</p><p><Link href="/add">{t('Add a horse')}</Link></p></div>}</div>
}
