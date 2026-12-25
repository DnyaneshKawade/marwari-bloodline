import { notFound } from 'next/navigation'
import { Confirm } from '@/components/Confirm'
import { Form } from '@/components/Form'
import { Picker } from '@/components/Picker'
import { called } from '@/domain/breeding'
import { ancestorName, isGap } from '@/domain/relation'
import { removeBehind, setBehind } from '@/server/actions/parentage'
import { getT } from '@/server/language'
import { needHorse } from '@/server/page'
import { gapsOf } from '@/server/queries/horses'

/** Names an ancestor although the horse before is not known. */
export default async function Behind({ params }: { params: Promise<{ id: string; path: string }> }) {
  const { id, path } = await params, { h } = await needHorse(id), t = await getT()
  if (!isGap(path)) notFound()
  const now = (await gapsOf(h.id)).find(g => g.path === path), old = path[0] === 's' ? h.sire_status !== 'rejected' && h.sire_name : h.dam_status !== 'rejected' && h.dam_name, relation = ancestorName(t, path)
  const what = <><input type="hidden" name="horse" value={h.id} /><input type="hidden" name="path" value={path} /></>
  return <div className="w page"><h1>{called(h, t)}: {relation}</h1>
    {now ? <p>{t('Recorded now: {name}', { name: called(now, t) })}</p> : null}
    <p className="hint">{t('The horse between stays "Not known" in the bloodline. When its name is found, add it there and this one moves behind it.')}</p>
    {old ? <p className="note">{t('{name} is recorded as the parent now and will be taken out of this place.', { name: old })}</p> : null}
    <Form action={setBehind} className="fields">{what}<Picker name="parent" label={relation} sex={path.at(-1) === 's' ? 'male' : 'female'} /><div><button>{t('Save')}</button></div></Form>
    {now ? <Confirm action={removeBehind} label={t('Remove {name}', { name: now.name })} ask={t('Remove {name}?', { name: now.name })}>{what}</Confirm> : null}</div>
}
