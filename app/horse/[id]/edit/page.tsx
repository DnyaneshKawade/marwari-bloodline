import { getT } from '@/server/language'
import { Form } from '@/components/Form'
import { Colours } from '@/components/Colours'
import { HeightFields } from '@/components/HeightFields'
import { LongText } from '@/components/LongText'
import { TYPES, kind, today } from '@/domain/breeding'
import { editHorse, removeHorse } from '@/server/actions/horses'
import { needHorse } from '@/server/page'

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { h } = await needHorse((await params).id), t = await getT()
  return <div className="w page"><h1>{t('Edit {name}', { name: h.name })}</h1><Form action={editHorse} className="fields"><input type="hidden" name="horse" value={h.id} />
    <label>{t('Name')}<input name="name" required maxLength={40} defaultValue={h.name} /></label>
    <fieldset className="seg"><legend>{t('Which is it?')}</legend>{Object.entries(TYPES).map(([k, n]) => <label key={k}><input type="radio" name="type" value={k} defaultChecked={n === kind(h)} />{t(n)}</label>)}</fieldset>{h.at_stud ? <p className="hint">{t('A gelding is no longer offered for stud service.')}</p> : null}<Colours value={h.colour} typed={h.colour_name} />
    <div className="two"><label>{t('Date of birth')}<input name="born" type="date" max={today()} defaultValue={h.born_year_only ? '' : h.born ?? ''} /></label><label>{t('Or only the birth year')}<input name="year" inputMode="numeric" maxLength={4} defaultValue={h.born_year_only ? h.born?.slice(0, 4) : ''} /></label></div>
    <LongText name="about" label={t('Description, if you like')} max={2000} start={h.about} placeholder={t('Nature, height, training, achievements, anything a buyer or breeder would ask')} />
    <HeightFields height={h.height} on={h.measured_on} />
    <label>{t('Markings')}<input name="markings" maxLength={200} defaultValue={h.markings} /></label>
    <label>{t('Microchip, if any')}<input name="chip" maxLength={30} defaultValue={h.microchip ?? ''} /></label><div><button>{t('Save')}</button></div></Form>
    <details className="report"><summary className="btn quiet">{t('Remove this horse')}</summary><Form action={removeHorse} className="fields panel"><input type="hidden" name="horse" value={h.id} /><p>{t('The horse, its photos and reports are deleted for good.')}</p>
      <label className="tick"><input type="checkbox" name="sure" value="yes" required />{t('Yes, remove {name}', { name: h.name })}</label><div><button>{t('Remove')}</button></div></Form></details></div>
}
