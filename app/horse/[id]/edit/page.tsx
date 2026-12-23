import { getT } from '@/server/language'
import { Confirm } from '@/components/Confirm'
import { Form } from '@/components/Form'
import { PhotoField } from '@/components/PhotoField'
import { BreederFields } from '@/components/BreederFields'
import { Colours } from '@/components/Colours'
import { HeightFields } from '@/components/HeightFields'
import { Icon } from '@/components/Icon'
import { LocationField } from '@/components/LocationField'
import { LongText } from '@/components/LongText'
import { TYPES, kind, today } from '@/domain/breeding'
import { MAX_PHOTOS } from '@/domain/photos'
import { addFile, makeCover, removePhoto } from '@/server/actions/files'
import { breederOfHorse, filesOf } from '@/server/queries/horses'
import { editHorse, removeHorse } from '@/server/actions/horses'
import { needHorse } from '@/server/page'

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { h } = await needHorse((await params).id), [t, photos, bred] = await Promise.all([getT(), filesOf(h.id, 'photo'), breederOfHorse(h.id)]), id = <input type="hidden" name="horse" value={h.id} />
  return <div className="w page"><h1>{t('Edit {name}', { name: h.name })}</h1>
    <section id="photos"><h2>{t('Photos')} <small className="hint">{photos.length} / {MAX_PHOTOS}</small></h2><div className="shots">{photos.map((p, i) => <figure key={p.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/file/${p.id}?small`} alt={`${h.name}, ${i + 1}`} loading="lazy" decoding="async" />{p.cover ? <b className="iscover"><Icon name="check" size={18} />{t('Cover photo')}</b> : <Form action={makeCover}>{id}<input type="hidden" name="file" value={p.id} /><button className="ghost">{t('Make cover')}</button></Form>}
      <Confirm action={removePhoto} forGood ask={t('Remove this photo?')}>{id}<input type="hidden" name="file" value={p.id} /></Confirm></figure>)}
      {photos.length < MAX_PHOTOS ? <Form key={photos.length} action={addFile} className="fields">{id}<input type="hidden" name="kind" value="photo" /><PhotoField name="file" label={t('Add a photo')} required /><button>{t('Add photo')}</button></Form> : null}</div></section>
    <h2>{t('Details')}</h2><Form action={editHorse} className="fields"><input type="hidden" name="horse" value={h.id} />
    <label>{t('Name')}<input name="name" required maxLength={40} defaultValue={h.name} /></label>
    <fieldset className="seg"><legend>{t('Which is it?')}</legend>{Object.entries(TYPES).map(([k, n]) => <label key={k}><input type="radio" name="type" value={k} defaultChecked={n === kind(h)} />{t(n)}</label>)}</fieldset>{h.at_stud ? <p className="hint">{t('A gelding is no longer offered for stud service.')}</p> : null}<Colours value={h.colour} typed={h.colour_name} />
    <div className="two"><label>{t('Date of birth')}<input name="born" type="date" max={today()} defaultValue={h.born_year_only ? '' : h.born ?? ''} /></label><label>{t('Or only the birth year')}<input name="year" inputMode="numeric" maxLength={4} defaultValue={h.born_year_only ? h.born?.slice(0, 4) : ''} /></label></div>
    <label className="tick"><input type="checkbox" name="late" value="yes" defaultChecked={h.late} />{t('Late (this horse has died)')}</label>
    <BreederFields start={!bred ? 'unknown' : bred.id === h.owner_id ? 'same' : 'other'} name={bred && bred.id !== h.owner_id ? bred.name : ''} />
    <LongText name="about" label={t('Description, if you like')} max={2000} start={h.about} placeholder={t('Nature, height, training, achievements, anything a buyer or breeder would ask')} />
    <LocationField optional legend={t('Where the horse is')} start={{ state: h.at_state, district: h.at_district, taluka: h.at_taluka }} address={h.at_address} /><p className="hint">{t("Leave the location empty if the horse is at its owner's place.")}</p>
    <HeightFields height={h.height} on={h.measured_on} />
    <label>{t('Markings')}<input name="markings" maxLength={200} defaultValue={h.markings} /></label>
    <label>{t('Microchip, if any')}<input name="chip" maxLength={30} defaultValue={h.microchip ?? ''} /></label><div><button>{t('Save')}</button></div></Form>
    <details className="report"><summary className="btn quiet">{t('Remove this horse')}</summary><Form action={removeHorse} className="fields panel"><input type="hidden" name="horse" value={h.id} /><p>{t('The horse, its photos and reports are deleted for good.')}</p>
      <label className="tick"><input type="checkbox" name="sure" value="yes" required />{t('Yes, remove {name}', { name: h.name })}</label><div><button>{t('Remove')}</button></div></Form></details></div>
}
