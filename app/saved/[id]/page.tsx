import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { called } from '@/domain/breeding'
import { LIST_NAME } from '@/domain/saved'
import { chooseLists } from '@/server/actions/saved'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'
import { getHorse } from '@/server/queries/horses'
import { listsOf } from '@/server/queries/saved'

export const metadata: Metadata = { title: 'Choose a list' }

export default async function ChooseList({ params }: { params: Promise<{ id: string }> }) {
  const me = await needMember(), h = await getHorse(+(await params).id)
  if (!h || h.hold || me.look) notFound()
  const t = await getT(), lists = await listsOf(me.id, h.id)
  return <div className="w page"><p><Link href={`/horse/${h.id}`}>{called(h, t)}</Link></p><h1>{t('Choose a list')}</h1><p className="hint">{t('Only you can see this.')}</p>
    <Form action={chooseLists} className="fields"><input type="hidden" name="horse" value={h.id} />
      {lists.map(l => <label key={l.id} className="tick"><input type="checkbox" name="list" value={l.id} defaultChecked={l.has} />{l.name}</label>)}
      <label>{t('New list')}<input name="name" maxLength={LIST_NAME} placeholder={t('Stallions for Rani')} /></label><div><button>{t('Save')}</button></div></Form></div>
}
