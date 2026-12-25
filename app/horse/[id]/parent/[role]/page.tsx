import { getT } from '@/server/language'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Form } from '@/components/Form'
import { Picker } from '@/components/Picker'
import { called, today } from '@/domain/breeding'
import { setParent } from '@/server/actions/parentage'
import { needHorse } from '@/server/page'

export default async function Parent({ params }: { params: Promise<{ id: string; role: string }> }) {
  const { id, role } = await params, { me, h } = await needHorse(id), t = await getT()
  if (role !== 'sire' && role !== 'dam') notFound()
  const old = h[`${role}_status`] === 'rejected' ? null : h[`${role}_name`]
  return <div className="w page"><h1>{t(old ? role === 'sire' ? 'Change the sire of {name}' : 'Change the dam of {name}' : role === 'sire' ? 'Add the sire of {name}' : 'Add the dam of {name}', { name: h.name })}</h1>
    {old ? <p>{t('Recorded now: {name}', { name: called({ name: old, late: h[`${role}_late`] }, t) })}</p> : null}{me.role === 'admin' ? null : <p className="hint">{t('A new parent shows as not verified until its owner confirms it.')}</p>}
    <Form action={setParent} className="fields"><input type="hidden" name="horse" value={h.id} /><input type="hidden" name="role" value={role} />
    <Picker name="parent" label={t(role === 'sire' ? 'Sire (father)' : 'Dam (mother)')} sex={role === 'sire' ? 'male' : 'female'} />
    {role === 'sire' ? <label>{t('Covering date, if known')}<input name="covered" type="date" max={today()} /></label> : null}<div><button>{t('Save')}</button></div></Form>
    <section className="panel"><h2>{t(role === 'sire' ? 'Sire not known?' : 'Dam not known?')}</h2><p>{t('You can still name the horses behind. The place between stays "Not known".')}</p>
      <div className="row">{(['s', 'd'] as const).map(e => <Link key={e} className="btn quiet" href={`/horse/${h.id}/behind/${role[0]}${e}`}>{t(e === 's' ? 'Name the grandsire' : 'Name the granddam')}</Link>)}</div></section></div>
}
