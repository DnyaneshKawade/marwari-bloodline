'use client'
import { useId, useState } from 'react'
import { Icon } from './Icon'
import { HitRow, useFound } from './Search'
import { COLOURS, UNKNOWN } from '@/domain/colours'
import { colourIn } from '@/domain/language'
import type { Hit } from '@/domain/types'
import { useT } from './Language'

/** Finds a listed horse by typing, or takes the details of one that is not listed. */
export function Picker({ name, label, sex, start = null, listedOnly }: { name: string; label: string; sex: 'male' | 'female'; start?: Hit | null; listedOnly?: boolean }) {
  const t = useT(), [q, setQ] = useState(''), [got, setGot] = useState<Hit | null>(start), [fresh, setFresh] = useState(false), found = useFound(got ? '' : q, sex), id = useId()
  const hits = found?.r.horses ?? [], list = hits.length ? <ul>{hits.map(h => <li key={h.id}><button type="button" onClick={() => { setGot(h); setFresh(false) }}><HitRow h={h} /></button></li>)}</ul> : null
  if (got) return <fieldset className="pick"><legend>{label}</legend><input type="hidden" name={name} value={got.id} />
    <div className="got"><HitRow h={got} /><button type="button" className="quiet" onClick={() => { setGot(null); setQ('') }}>{t('Change')}</button></div></fieldset>
  if (fresh) return <fieldset className="pick"><legend>{label}</legend><input type="hidden" name={name} value="new" /><div className="panel fields">
    <label>{t(sex === 'male' ? 'Name of the stallion' : 'Name of the mare')}<input name={name + '_name'} maxLength={40} value={q} onChange={e => setQ(e.target.value)} /></label>
    {list ? <div><p className="hint">{t('Already in the register. Is it one of these?')}</p>{list}</div> : null}
    <p className="hint">{t('Fill in only what you know.')}</p>
    <label>{t('Owner\'s name')}<input name={name + '_owner'} maxLength={60} /></label><label>{t('Village or city')}<input name={name + '_place'} maxLength={60} /></label>
    <label>{t('Birth year')}<input name={name + '_year'} inputMode="numeric" maxLength={4} /></label>
    <label>{t('Colour')}<select name={name + '_colour'}><option value={UNKNOWN}>{t('Not known')}</option>{COLOURS.filter(c => c.id !== 'other').map(c => <option key={c.id} value={c.id}>{colourIn(t, c.id, '')}</option>)}</select></label>
    <div><button type="button" className="quiet" onClick={() => setFresh(false)}>{t('Search again')}</button></div></div></fieldset>
  return <fieldset className="pick"><legend><label htmlFor={id}>{label}</label></legend>
    <div className="searchbar"><Icon name="search" /><input id={id} type="search" autoComplete="off" placeholder={t('Type a name or ID')} value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault() }} /></div>
    {found?.r.similar ? <p className="hint">{t('No exact match. Similar names:')}</p> : null}{list}{found && !hits.length ? <p className="hint">{t('No match for this name.')}</p> : null}
    {listedOnly ? null : <div><button type="button" className="quiet" onClick={() => setFresh(true)}>{t('Not in the list, add now')}</button></div>}</fieldset>
}
