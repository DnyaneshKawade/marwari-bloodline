import { getT } from '@/server/language'
import type { Metadata } from 'next'
import Link from 'next/link'
import { BreederFields } from '@/components/BreederFields'
import { Colours } from '@/components/Colours'
import { Form } from '@/components/Form'
import { Icon } from '@/components/Icon'
import { HeightFields } from '@/components/HeightFields'
import { LocationField } from '@/components/LocationField'
import { PhotoField } from '@/components/PhotoField'
import { LongText } from '@/components/LongText'
import { Picker } from '@/components/Picker'
import { Steps } from '@/components/Steps'
import { StudFields } from '@/components/StudFields'
import { TYPES, today } from '@/domain/breeding'
import { addHorse } from '@/server/actions/horses'
import { needMember } from '@/server/page'
import { ownNames } from '@/server/queries/feed'

export const metadata: Metadata = { title: 'Add a horse' }
/** Large buttons to choose one of. The first is chosen in advance, unless the member has to `ask` themselves. */
const Pick = ({ name, legend, options, ask = false }: { name: string; legend: string; options: [string, string][]; ask?: boolean }) => <fieldset className="seg"><legend>{legend}</legend>{options.map(([v, n], i) => <label key={v}><input type="radio" name={name} value={v} defaultChecked={!ask && !i} required={ask} />{n}</label>)}</fieldset>
export default async function Add() {
  const me = await needMember(), t = await getT(), admin = me.role === 'admin'
  if (me.status !== 'active') return <div className="w page"><h1>{t('Add a horse')}</h1></div>
  const whose: [string, string][] = [['mine', t('My own')], ['other', t('Someone else\'s')]]
  return <div className="w page"><h1>{t('Add a horse')}</h1>
    {(await ownNames(me.id)).size ? <Link className="compose" href="/post" prefetch={false}><Icon name="camera" size={24} /><span>{t('Add a photo or update')}<small>{t('For a horse you already have')}</small></span><Icon name="next" size={20} /></Link> : null}
    <Form action={addHorse} className="fields"><Steps names={[t('Horse'), t('Parents'), t('Photo and proof')]} done={t('Add horse')}>
    <div className="step"><section className="party"><h2>{t('Owner')}</h2><Pick name="whose" legend={t('Whose horse is it?')} options={admin ? [whose[1], whose[0]] : whose} />
      <div className="panel fields more"><label>{t('Owner\'s name, if you know')}<input name="owner" maxLength={60} /></label><LocationField optional legend={t('Where the owner is, if you know')} /><p className="hint">{t('The profile will show this owner, and “Added by {name}”.', { name: me.role === 'admin' ? t('Admin') : me.farm || me.name })} {t('Leave the name empty if you do not know it. The profile then shows no owner.')}</p></div></section>
      <BreederFields />
      <label>{t('Name')}<input name="name" required maxLength={40} autoComplete="off" /></label>
      <Pick ask name="type" legend={t('Which is it?')} options={Object.entries(TYPES).map(([k, n]) => [k, t(n)])} /><p className="hint">{t('Colt and filly are under four years old. At four they are shown as stallion and mare.')}</p><Colours />
      <label>{t('Date of birth')}<input name="born" type="date" max={today()} /></label><label>{t('Or only the birth year')}<input name="year" inputMode="numeric" maxLength={4} placeholder="2015" /></label><label className="tick"><input type="checkbox" name="late" value="yes" />{t('Late (this horse has died)')}</label></div>
    <div className="step"><p className="hint">{t('You can skip this and add the parents later.')}</p><Picker name="sire" label={t('Sire (father)')} sex="male" /><label>{t('Covering date, if known')}<input name="covered" type="date" max={today()} /></label><Picker name="dam" label={t('Dam (mother)')} sex="female" /></div>
    <div className="step"><PhotoField name="photo" label={t('Add a photo of the horse')} /><LongText name="about" label={t('Description, if you like')} max={2000} placeholder={t('Nature, height, training, achievements, anything a buyer or breeder would ask')} /><HeightFields /><div className="forstud"><StudFields on={false} /></div><label>{t('Markings, such as a blaze or white socks')}<input name="markings" maxLength={200} /></label><label>{t('Microchip, if any')}<input name="chip" maxLength={30} inputMode="numeric" /></label>
      <Pick name="dna" legend={t('DNA verified?')} options={[['', t('No')], ['yes', t('Yes, I have the report')]]} /><div className="panel fields more"><label>{t('DNA report, photo or PDF')}<input name="report" type="file" accept="image/*,application/pdf" /></label><p className="hint">{t('It shows as DNA verified after admin checks the report.')} {t('Everyone can open the report. Cover phone numbers and addresses on it before you attach it.')}</p></div></div>
  </Steps></Form></div>
}
