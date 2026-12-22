import { getT } from '@/server/language'
import { Form } from '@/components/Form'
import { Picker } from '@/components/Picker'
import { PREGNANCY, today } from '@/domain/breeding'
import { setInFoal } from '@/server/actions/breeding'
import { needHorse } from '@/server/page'

export default async function InFoal({ params }: { params: Promise<{ id: string }> }) {
  const { h } = await needHorse((await params).id), t = await getT()
  return <div className="w page"><h1>{t('{name} is in foal', { name: h.name })}</h1><Form action={setInFoal} className="fields"><input type="hidden" name="horse" value={h.id} /><Picker name="stallion" label={t('In foal to')} sex="male" />
    <label>{t('Covering date')}<input name="covered" type="date" required max={today()} /></label><p className="hint">{t('The due date is worked out as {n} days after covering.', { n: PREGNANCY.usual })}</p><div><button>{t('Send to stallion owner')}</button></div></Form></div>
}
