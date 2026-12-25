import { getT } from '@/server/language'
import Link from 'next/link'
import { Confirm } from '@/components/Confirm'
import { Form } from '@/components/Form'
import { PhotoField } from '@/components/PhotoField'
import { BreederFields } from '@/components/BreederFields'
import { Colours } from '@/components/Colours'
import { HeightFields } from '@/components/HeightFields'
import { Icon } from '@/components/Icon'
import { LocationField } from '@/components/LocationField'
import { LongText } from '@/components/LongText'
import { OwnerMark } from '@/components/ui'
import { isOwner, mayChangeParent } from '@/domain/access'
import { MIN_MARE_DAYS, MIN_STALLION_DAYS, TYPES, ageOn, called, kind, today } from '@/domain/breeding'
import { MAX_PHOTOS, SIDES, emptySides } from '@/domain/photos'
import { horseSteps } from '@/domain/steps'
import { Outline } from '@/components/Outline'
import { SideChoice } from '@/components/SideChoice'
import { VideoFields } from '@/components/VideoFields'
import { videosOf } from '@/server/queries/videos'
import { SaleFields } from '@/components/SaleFields'
import { StudFields } from '@/components/StudFields'
import { addFile, makeCover, removePhoto, setSide, showReport } from '@/server/actions/files'
import { breederOfHorse, filesOf, parentsOf, pregnancyOf } from '@/server/queries/horses'
import { editHorse, removeHorse } from '@/server/actions/horses'
import { db } from '@/server/db'
import { needHorse } from '@/server/page'

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { me, h } = await needHorse((await params).id), admin = me.role === 'admin', stands = admin || isOwner(me, h), age = ageOn(h, today())
  const [t, photos, bred, reports, parents, foal, [busy], videos] = await Promise.all([getT(), filesOf(h.id, 'photo'), breederOfHorse(h.id), filesOf(h.id, 'dna'), parentsOf([h.id]), h.sex === 'female' ? pregnancyOf(h.id) : null,
    db()`select 1 from transfers where horse_id = ${h.id} union all select 1 from claims where horse_id = ${h.id} union all select 1 from sales where horse_id = ${h.id} and to_id = ${h.owner_id}`, videosOf({ horse: h.id })])
  const has = (r: string) => parents.some(p => p.role === r && p.status !== 'rejected'), steps = horseSteps(h, { photo: !!photos.length, sire: has('sire'), dam: has('dam') }), left = steps.filter(x => !x.done)
  const breeds = !h.gelding && (age === null || age >= (h.sex === 'male' ? MIN_STALLION_DAYS : MIN_MARE_DAYS)), path = `/horse/${h.id}`, empty = emptySides(photos), id = <input type="hidden" name="horse" value={h.id} />
  return <div className="w page"><h1>{t('Edit {name}', { name: h.name })}</h1>
    <nav className="edittools tools" aria-label={t('More')}><a className="ghost" href="#parents"><Icon name="pair" />{t('Sire and dam')}</a>{busy ? null : <Link className="ghost" href={`${path}/transfer`}><Icon name="move" />{t('Change owner')}</Link>}{breeds ? <Link className="ghost" href={`${path}/coverings`}><Icon name="list" />{t('Covering register')}</Link> : null}
      {h.sex === 'female' && breeds && !foal && !h.late ? <Link className="ghost" href={`${path}/foal`}><Icon name="plus" />{t('Add in foal')}</Link> : null}<Link className="ghost" href={`${path}#shows`}><Icon name="award" />{t('Show records')}</Link>{admin ? <Link className="ghost" href={`/duplicates?a=${h.id}`}><Icon name="pair" />Join a duplicate</Link> : null}</nav>
    {left.length ? <div className="panel strength"><div><h3>{t('{n} of {all} details added', { n: steps.length - left.length, all: steps.length })}</h3><p>{t('A complete record is easier to trust.')}</p></div><div className="meter" aria-hidden="true">{steps.map(x => <i key={x.name} className={x.done ? 'on' : ''} />)}</div>
      <div className="row">{left.map(x => { const body = <><Icon name="plus" size={16} />{t(x.name)}</>; return x.to[0] === '#' ? <a key={x.name} className="chip" href={x.to}>{body}</a> : <Link key={x.name} className="chip" href={x.to}>{body}</Link> })}</div></div> : null}
    <section id="photos"><h2>{t('Photos')} <small className="hint">{photos.length} / {MAX_PHOTOS}</small></h2>{empty.length ? <p>{t('Stand the horse as in the drawing. Photos from all four sides show clearly which horse it is.')}</p> : null}<div className="shots">{photos.map((p, i) => <figure key={p.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/file/${p.id}?small`} alt={`${h.name}, ${i + 1}`} loading="lazy" decoding="async" />{p.cover ? <b className="iscover"><Icon name="check" size={18} />{t('Cover photo')}</b> : <Form action={makeCover}>{id}<input type="hidden" name="file" value={p.id} /><button className="ghost">{t('Make cover')}</button></Form>}
      <SideChoice key={p.side} now={p.side} action={setSide}>{id}<input type="hidden" name="file" value={p.id} /></SideChoice>
      <Confirm action={removePhoto} forGood ask={t('Remove this photo?')}>{id}<input type="hidden" name="file" value={p.id} /></Confirm></figure>)}
      {empty.map(s => <Form key={s + photos.length} action={addFile} className="fields slot">{id}<input type="hidden" name="kind" value="photo" /><input type="hidden" name="side" value={s} /><PhotoField name="file" label={t(SIDES[s])} required now><Outline side={s} /></PhotoField></Form>)}
      {photos.length < MAX_PHOTOS ? <Form key={photos.length} action={addFile} className="fields addany">{id}<input type="hidden" name="kind" value="photo" /><PhotoField name="file" label={t('Add a photo')} required /><button>{t('Add photo')}</button></Form> : null}</div></section>
    <VideoFields videos={videos} horse={h.id} />
    <section id="parents"><h2>{t('Sire and dam')}</h2><ul className="parentrows">{(['sire', 'dam'] as const).map(role => { const l = parents.find(p => p.role === role), name = h[`${role}_name`], to = `${path}/parent/${role}`, stands = l && name && l.status !== 'rejected'
      return <li key={role}><div><span>{t(role === 'sire' ? 'Sire' : 'Dam')}</span><b>{stands ? called({ name, late: h[`${role}_late`] }, t) : t('Not recorded')}</b>{stands ? <OwnerMark role={role} status={l.status} /> : null}</div>
        {!stands ? <Link className="btn quiet" href={to}>{t(role === 'sire' ? 'Add sire' : 'Add dam')}</Link> : mayChangeParent(me, l) ? <Link className="btn quiet" href={to}>{t('Change')}<span className="sr"> {t(role === 'sire' ? 'Sire' : 'Dam')}</span></Link> : <p className="hint">{t('This parent was verified by its owner, so only admin can change or remove it.')}</p>}</li> })}</ul></section>
    <h2 id="details">{t('Details')}</h2><Form action={editHorse} className="fields editing"><input type="hidden" name="horse" value={h.id} />
    <label>{t('Name')}<input name="name" required maxLength={40} defaultValue={h.name} /></label>
    <fieldset className="seg"><legend>{t('Which is it?')}</legend>{Object.entries(TYPES).map(([k, n]) => <label key={k}><input type="radio" name="type" value={k} defaultChecked={n === kind(h)} />{t(n)}</label>)}</fieldset><Colours value={h.colour} typed={h.colour_name} />
    <div className="two"><label>{t('Date of birth')}<input name="born" type="date" max={today()} defaultValue={h.born_year_only ? '' : h.born ?? ''} /></label><label>{t('Or only the birth year')}<input name="year" inputMode="numeric" maxLength={4} defaultValue={h.born_year_only ? h.born?.slice(0, 4) : ''} /></label></div>
    <label className="tick"><input type="checkbox" name="late" value="yes" defaultChecked={h.late} />{t('Late (this horse has died)')}</label>
    {stands ? <div className="forstud" id="stud"><StudFields on={h.at_stud} fee={h.stud_fee} note={h.stud_note} />{me.id === h.owner_id && !h.owner_contact ? <p className="hint">{t('Your number is hidden, so mare owners cannot call you.')} <Link href="/profile">{t('Show a contact number')}</Link></p> : null}</div> : null}
    {stands && !h.late ? <div className="fields" id="sale"><SaleFields on={h.for_sale} price={h.sale_price} note={h.sale_note} />{me.id === h.owner_id && !h.owner_contact ? <p className="hint">{t('Your number is hidden, so buyers cannot call you.')} <Link href="/profile">{t('Show a contact number')}</Link></p> : null}</div> : null}
    <BreederFields start={!bred ? 'unknown' : bred.id === h.owner_id ? 'same' : 'other'} name={bred && bred.id !== h.owner_id ? bred.name : ''} />
    <LongText name="about" label={t('Description, if you like')} max={2000} start={h.about} placeholder={t('Nature, height, training, achievements, anything a buyer or breeder would ask')} />
    <LocationField optional legend={t('Where the horse is')} start={{ state: h.at_state, district: h.at_district, taluka: h.at_taluka }} address={h.at_address} /><p className="hint">{t("Leave the location empty if the horse is at its owner's place.")}</p>
    <HeightFields height={h.height} on={h.measured_on} />
    <label>{t('Markings')}<input name="markings" maxLength={200} defaultValue={h.markings} /></label>
    <label>{t('Microchip, if any')}<input name="chip" maxLength={30} defaultValue={h.microchip ?? ''} /></label><div><button>{t('Save')}</button></div></Form>
    <section id="dna"><h2>{t('DNA report')}</h2><p className="hint">{t('Everyone can open the report. Cover phone numbers and addresses on it before you attach it.')}</p>{reports.map((r, i) => <div key={r.id}><p><a href={`/file/${r.id}`}>{t('Open report')}{reports.length > 1 ? ' ' + (reports.length - i) : ''}</a></p>{r.open ? <p className="hint">{t('Everyone can open the report now.')}</p> : <><p className="hint">{t('Only you and admin can open this file.')}</p><Form action={showReport}>{id}<input type="hidden" name="file" value={r.id} /><button className="quiet">{t('Show it to everyone')}</button></Form></>}</div>)}
        {h.dna !== 'verified' ? <Form action={addFile} className="fields">{id}<input type="hidden" name="kind" value="dna" /><label>{t('Attach a photo or PDF')}<input name="file" type="file" accept="image/*,application/pdf" required /></label><div><button className="quiet">{t('Send report')}</button></div></Form> : null}</section>
    <details className="report"><summary className="btn quiet">{t('Remove this horse')}</summary><Form action={removeHorse} className="fields panel"><input type="hidden" name="horse" value={h.id} /><p>{t('The horse, its photos and reports are deleted for good.')}</p>
      <label className="tick"><input type="checkbox" name="sure" value="yes" required />{t('Yes, remove {name}', { name: h.name })}</label><div><button>{t('Remove')}</button></div></Form></details></div>
}
