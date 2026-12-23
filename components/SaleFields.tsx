import { getT } from '@/server/language'

/** Whether the horse is for sale, then its price and terms, which are both optional. */
export async function SaleFields({ on, price, note }: { on: boolean; price: number | null; note: string }) {
  const t = await getT()
  return <><fieldset className="seg"><legend>{t('For sale?')}</legend>{[['no', t('No')], ['yes', t('Yes')]].map(([v, n]) => <label key={v}><input type="radio" name="for_sale" value={v} defaultChecked={(v === 'yes') === on} />{n}</label>)}</fieldset>
    <div className="panel fields more"><label>{t('Price in rupees, if you want to show it')}<input name="price" inputMode="numeric" maxLength={14} defaultValue={price?.toLocaleString('en-IN') ?? ''} placeholder="2,50,000" /></label><p className="hint">{t('Leave it empty to show “Ask the owner”.')}</p>
      <label>{t('What the buyer should know, if anything')}<input name="sale_note" maxLength={160} defaultValue={note} /></label></div></>
}
