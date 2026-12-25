import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Form } from '@/components/Form'
import { LongText } from '@/components/LongText'
import { PhotoField } from '@/components/PhotoField'
import { Pic } from '@/components/Pic'
import { called } from '@/domain/breeding'
import { share } from '@/server/actions/posts'
import { getT } from '@/server/language'
import { needMember } from '@/server/page'
import { ownToShare } from '@/server/queries/feed'

export const metadata: Metadata = { title: 'Add a photo or update' }

/** A photo or a few words about one of the member's horses, for those who follow the farm. */
export default async function Share() {
  const me = await needMember()
  if (me.status !== 'active') redirect('/')
  const [t, horses] = await Promise.all([getT(), ownToShare(me.id)])
  return <div className="w page"><h1>{t('Add a photo or update')}</h1>
    {horses.length ? <Form action={share} className="fields"><fieldset><legend>{t('Which horse?')}</legend><div className="whose">{horses.map((h, i) => <label key={h.id}><input type="radio" name="horse" value={h.id} required defaultChecked={!i} /><Pic h={h} head />{called(h, t)}</label>)}</div></fieldset>
      <PhotoField name="photo" label={t('Add a photo')} /><LongText name="text" label={t('What is new?')} max={300} placeholder={t('Training, a new height, a visit to a fair')} /><p className="hint">{t('Everyone who follows your farm sees it on their home page.')}</p><div><button>{t('Share')}</button></div></Form>
      : <><p>{t('Add your first horse, then you can share news about it.')}</p><div className="row"><Link className="btn" href="/add">{t('Add a horse')}</Link></div></>}</div>
}
