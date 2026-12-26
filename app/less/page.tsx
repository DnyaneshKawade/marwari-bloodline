import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { called } from '@/domain/breeding'
import { showAgain } from '@/server/actions/less'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'
import { lessOf } from '@/server/queries/less'

export const metadata: Metadata = { title: 'Seen less' }
/** Private, like the saved horses: not shown while admin looks as a member. */
export default async function Less() {
  const me = await needMember(), t = await getT()
  if (me.look) notFound()
  const rows = await lessOf(me.id)
  return <div className="w page"><h1>{t('Seen less')}</h1><p className="hint">{t('Only you can see this.')}</p>
    {rows.length ? <ul className="people">{rows.map(h => <li key={h.id}><b>{called(h, t)}</b><Form action={showAgain}><input type="hidden" name="horse" value={h.id} /><button className="quiet">{t('Show again')}<span className="sr"> {called(h, t)}</span></button></Form></li>)}</ul> : <p className="note">{t('Nothing here. On a post of the home page, press the three dots and choose “Show less like this”.')}</p>}</div>
}
