import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { setBlock } from '@/server/actions/blocks'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'
import { blockedBy } from '@/server/queries/blocks'

export const metadata: Metadata = { title: 'Blocked members' }
/** Private, like the saved horses: not shown while admin looks as a member. */
export default async function Blocked() {
  const me = await needMember(), t = await getT()
  if (me.look) notFound()
  const rows = await blockedBy(me.id)
  return <div className="w page"><h1>{t('Blocked members')}</h1><p className="hint">{t('Only you can see this.')}</p>
    {rows.length ? <ul className="people">{rows.map(p => <li key={p.id}><b>{p.name}</b><Form action={setBlock}><input type="hidden" name="member" value={p.id} /><button className="quiet">{t('Unblock')}</button></Form></li>)}</ul> : <p className="note">{t('You have not blocked anybody. You can do it at the end of the page of a farm.')}</p>}</div>
}
