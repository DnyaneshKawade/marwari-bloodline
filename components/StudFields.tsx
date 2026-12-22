import { getT } from '@/server/language'

/** Whether the horse can be booked, then its charge and terms, which are both optional. */
export async function StudFields({ on, fee, note = '' }: { on: boolean; fee?: number | null; note?: string }) {
  const t = await getT()
  return <><fieldset className="seg"><legend>{t('Available for stud service?')}</legend>{[['no', t('No')], ['yes', t('Yes')]].map(([v, n]) => <label key={v}><input type="radio" name="at_stud" value={v} defaultChecked={(v === 'yes') === on} />{n}</label>)}</fieldset>
    <div className="panel fields more"><label>{t('Covering charge (stud fee) in rupees, if you want to show it')}<input name="fee" inputMode="numeric" maxLength={14} defaultValue={fee?.toLocaleString('en-IN') ?? ''} placeholder="25,000" /></label><p className="hint">{t('Leave it empty to show “Ask the owner”.')}</p>
      <label>{t('Terms, if any')}<input name="note" maxLength={160} defaultValue={note} placeholder={t('Repeat covering free in the same season')} /></label></div></>
}
