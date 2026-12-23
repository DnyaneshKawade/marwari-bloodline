import { getT } from '@/server/language'

/** Who bred the horse: its owner, someone else by name, or not known. A new horse has to be given an answer. */
export async function BreederFields({ start, name }: { start?: 'same' | 'other' | 'unknown'; name?: string }) {
  const t = await getT(), options = [['same', t('Same as the owner')], ['other', t('Someone else')], ['unknown', t('Not known')]]
  return <section className="party"><h2>{t('Breeder')}</h2>
    <fieldset className="seg"><legend>{t('Who bred this horse?')}</legend>{options.map(([k, label]) => <label key={k}><input type="radio" name="breeder" value={k} required defaultChecked={k === start} />{label}</label>)}</fieldset>
    <div className="fields more"><label>{t("Breeder's name")}<input name="breeder_name" maxLength={60} defaultValue={name} /></label><label>{t('Village or city')}<input name="breeder_place" maxLength={80} /></label></div>
    <p className="hint">{t('The breeder is the person or stud farm where the horse was born.')} {t('If you choose "Not known", the owner of the dam at that time is filled in when the dam is verified.')}</p></section>
}
