import { getT } from '@/server/language'
import { Form } from '@/components/Form'
import { Colours } from '@/components/Colours'
import { LongText } from '@/components/LongText'
import { today } from '@/domain/breeding'
import { editHorse } from '@/server/actions/horses'
import { needHorse } from '@/server/page'

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { h } = await needHorse((await params).id), t = await getT()
  return <div className="w page"><h1>{t('Edit {name}', { name: h.name })}</h1><Form action={editHorse} className="fields"><input type="hidden" name="horse" value={h.id} />
    <label>{t('Name')}<input name="name" required maxLength={40} defaultValue={h.name} /></label><Colours value={h.colour} typed={h.colour_name} />
    <div className="two"><label>{t('Date of birth')}<input name="born" type="date" max={today()} defaultValue={h.born_year_only ? '' : h.born ?? ''} /></label><label>{t('Or only the birth year')}<input name="year" inputMode="numeric" maxLength={4} defaultValue={h.born_year_only ? h.born?.slice(0, 4) : ''} /></label></div>
    <LongText name="about" label={t('Description, if you like')} max={2000} start={h.about} placeholder={t('Nature, height, training, achievements, anything a buyer or breeder would ask')} />
    <label>{t('Markings')}<input name="markings" maxLength={200} defaultValue={h.markings} /></label>{h.sex === 'male' ? <><label className="tick"><input type="checkbox" name="gelding" value="yes" defaultChecked={h.gelding} />{t('This horse is a gelding (castrated)')}</label>{h.at_stud ? <p className="hint">{t('A gelding is no longer offered for stud service.')}</p> : null}</> : null}
    <label>{t('Microchip, if any')}<input name="chip" maxLength={30} defaultValue={h.microchip ?? ''} /></label><div><button>{t('Save')}</button></div></Form></div>
}
