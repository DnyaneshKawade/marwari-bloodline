import { getT } from '@/server/language'
import { Form } from '@/components/Form'
import { today } from '@/domain/breeding'
import { changeOwner } from '@/server/actions/ownership'
import { needHorse } from '@/server/page'

export default async function ChangeOwner({ params }: { params: Promise<{ id: string }> }) {
  const { h } = await needHorse((await params).id), t = await getT()
  return <div className="w page"><h1>{t('Change the owner of {name}', { name: h.name })}</h1><Form action={changeOwner} className="fields"><input type="hidden" name="horse" value={h.id} />
    <label>{t("New owner's name")}<input name="name" maxLength={60} autoComplete="off" required /></label>
    <label>{t("New owner's mobile number")}<input name="phone" type="tel" inputMode="tel" autoComplete="off" /></label>
    <p className="hint">{t('A member gets a request to accept the horse. Anyone else gets it in their name now, and can take it over after joining with this number. The number is never shown in public.')}</p>
    <label>{t('Village or city')}<input name="place" maxLength={80} autoComplete="off" /></label>
    <label>{t('Date of sale')}<input name="sold" type="date" max={today()} required /></label>
    <p className="hint">{t(h.sex === 'male' ? 'Foals from coverings before this date are confirmed by the earlier owner.' : 'Foals born after this date are confirmed by the new owner.')}</p><div><button>{t('Save the new owner')}</button></div></Form></div>
}
