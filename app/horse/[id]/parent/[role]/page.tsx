import { getT } from '@/server/language'
import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { Picker } from '@/components/Picker'
import { today } from '@/domain/breeding'
import { addParent } from '@/server/actions/parentage'
import { needHorse } from '@/server/page'

export default async function Parent({ params }: { params: Promise<{ id: string; role: string }> }) {
  const { id, role } = await params, { h } = await needHorse(id), t = await getT()
  if (role !== 'sire' && role !== 'dam') notFound()
  return <div className="w page"><h1>{t(role === 'sire' ? 'Add the sire of {name}' : 'Add the dam of {name}', { name: h.name })}</h1><Form action={addParent} className="fields"><input type="hidden" name="horse" value={h.id} /><input type="hidden" name="role" value={role} />
    <Picker name="parent" label={t(role === 'sire' ? 'Sire (father)' : 'Dam (mother)')} sex={role === 'sire' ? 'male' : 'female'} />
    {role === 'sire' ? <label>{t('Covering date, if known')}<input name="covered" type="date" max={today()} /></label> : null}<div><button>{t('Save')}</button></div></Form></div>
}
