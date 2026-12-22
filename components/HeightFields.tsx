import { today } from '@/domain/breeding'
import { getT } from '@/server/language'

export async function HeightFields({ height, on }: { height?: number | null; on?: string | null }) {
  const t = await getT()
  return <div className="two2"><label>{t('Height in inches, if you know it')}<input name="height" inputMode="decimal" maxLength={10} defaultValue={height ?? ''} placeholder="62.5" /></label>
    <label>{t('Date it was measured')}<input name="measured" type="date" max={today()} defaultValue={on ?? ''} /></label></div>
}
