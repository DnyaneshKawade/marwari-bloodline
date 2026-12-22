import { getT } from '@/server/language'
import { COLOURS, coatUrl } from '@/domain/colours'

/** Coat colours shown on the model horse, so they can be chosen by eye. */
export async function Colours({ value, typed = '' }: { value?: string; typed?: string }) {
  const t = await getT()
  return <><fieldset className="coats"><legend>{t('Colour')}</legend>{COLOURS.map(c =>
  // eslint-disable-next-line @next/next/no-img-element
  <label key={c.id}><input type="radio" name="colour" value={c.id} defaultChecked={c.id === value} required /><img src={coatUrl(c.id, '-s')} alt="" width={320} height={314} decoding="async" /><b>{t(c.name)}</b></label>)}</fieldset>
  <label className="typed">{t('Which colour?')}<input name="colour_name" maxLength={30} defaultValue={typed} autoComplete="off" /></label></>
}
