import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Confirm } from '@/components/Confirm'
import { Form } from '@/components/Form'
import { Shelves } from '@/components/Shelves'
import { Tiles } from '@/components/ui'
import { LIST_NAME } from '@/domain/saved'
import { removeList, renameList } from '@/server/actions/saved'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'
import { listsOf, savedHorses } from '@/server/queries/saved'

export const metadata: Metadata = { title: 'Saved horses' }

/** Private: not even admin sees it while looking as a member. */
export default async function Saved({ searchParams }: { searchParams: Promise<{ list?: string | string[] }> }) {
  const me = await needMember(), t = await getT(), { list: asked } = await searchParams
  if (me.look) notFound()
  const lists = await listsOf(me.id), list = lists.find(l => String(l.id) === asked)
  if (asked !== undefined && !list) notFound()
  const all = await savedHorses(me.id, null), rows = list ? await savedHorses(me.id, list.id) : all
  return <div className="w page farmpage"><h1>{t('Saved horses')}</h1><p className="hint saved-note">{t('Only you can see this.')}</p>
    {lists.length ? <Shelves now={list ? String(list.id) : 'all'} label={t('Lists')} grid="horses" tabs={[{ id: 'all', name: t('All'), n: all.length, to: '/saved' }, ...lists.map(l => ({ id: String(l.id), name: l.name, n: l.n, to: '/saved?list=' + l.id }))]} /> : null}
    <section id="horses">{rows.length ? <Tiles rows={rows} /> : <p className="note">{list ? t('None yet.') : t('No saved horses yet. Press the bookmark on a horse to keep it here.')}</p>}</section>
    {list ? <div className="row"><details key={list.id}><summary className="btn quiet">{t('Change the name')}</summary><Form action={renameList} className="fields panel"><input type="hidden" name="list" value={list.id} /><label>{t('Name of the list')}<input name="name" required maxLength={LIST_NAME} defaultValue={list.name} /></label><div><button>{t('Save')}</button></div></Form></details>
      <Confirm action={removeList} text={t('Delete list')} ask={t('Delete the list {name}? The horses stay saved.', { name: list.name })}><input type="hidden" name="list" value={list.id} /></Confirm></div> : null}</div>
}
