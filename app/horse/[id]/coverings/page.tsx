import type { Metadata } from 'next'
import Link from 'next/link'
import { Confirm } from '@/components/Confirm'
import { Form } from '@/components/Form'
import { Icon } from '@/components/Icon'
import { Picker } from '@/components/Picker'
import { Mark, OWNER_SAYS, showDate } from '@/components/ui'
import { called, dueDate, today } from '@/domain/breeding'
import { canStand } from '@/domain/stud'
import { recordCovering, removeCovering } from '@/server/actions/coverings'
import { getT } from '@/server/language'
import { needHorse } from '@/server/page'
import { coveringsOf } from '@/server/queries/coverings'
import { askedOf } from '@/server/queries/requests'

export const metadata: Metadata = { title: 'Covering register' }

/** Only for those who may edit the horse: which mares a stallion covered is a matter between the owners. */
export default async function Coverings({ params }: { params: Promise<{ id: string }> }) {
  const { me, h } = await needHorse((await params).id), [t, rows, all] = await Promise.all([getT(), coveringsOf(h.id), h.sex === 'male' ? askedOf(me.id, 'accepted', h.id) : []]), agreed = all.filter(r => !r.covered_on), male = h.sex === 'male'
  return <div className="w page"><h1>{t('Covering register')}</h1><p><Link className="ghost" href={`/horse/${h.id}`}><Icon name="back" />{called(h, t)}</Link></p>
    {agreed.length && canStand(h) ? <section><h2>{t('Agreed, not covered yet')}</h2><ul className="covers">{agreed.map(r => <li key={r.id}><h3><Link href={`/horse/${r.mare_id}`}>{called({ name: r.mare, late: r.mare_late }, t)}</Link></h3><p>{r.who}.{r.wanted_on ? ` ${t('Wished for about {date}', { date: showDate(r.wanted_on) })}.` : ''}</p>
      <Form action={recordCovering} className="fields"><input type="hidden" name="horse" value={h.id} /><input type="hidden" name="mare" value={r.mare_id} /><label>{t('Covering date')}<input name="covered" type="date" required max={today()} /></label><div><button>{t('Save')}</button></div></Form></li>)}</ul></section> : null}
    {male && canStand(h) ? <Form action={recordCovering} className="fields panel"><input type="hidden" name="horse" value={h.id} /><h2>{t('Add a covering')}</h2><Picker name="mare" label={t('Mare covered')} sex="female" />
      <label>{t('Covering date')}<input name="covered" type="date" required max={today()} /></label><p className="hint">{t('The mare owner is asked to confirm. After that, the sire of the foal is verified without a new question.')}</p><div><button>{t('Save')}</button></div></Form> : null}
    {rows.length ? <ul className="covers">{rows.map(c => <li key={c.id}>
      <h3><Link href={`/horse/${male ? c.mare_id : c.stallion_id}`}>{male ? called({ name: c.mare, late: c.mare_late }, t) : called({ name: c.stallion, late: c.stallion_late }, t)}</Link></h3>
      <Mark look={c.status === 'verified' ? 'yes' : c.status === 'rejected' ? 'no' : 'wait'}>{t(c.status === 'verified' ? 'Both owners confirmed' : OWNER_SAYS.dam[c.status])}</Mark>
      <p>{t('Covered {date}', { date: showDate(c.covered_on) })}. {c.foal ? <>{t('Foal')}: <Link href={`/horse/${c.foal_id}`}>{c.foal}</Link></> : c.status === 'rejected' ? null : `${t('Due about')} ${showDate(dueDate(c.covered_on))}`}</p>
      {male && (c.status !== 'verified' || me.role === 'admin') ? <Confirm action={removeCovering} ask={t('Remove this covering?')}><input type="hidden" name="horse" value={h.id} /><input type="hidden" name="covering" value={c.id} /></Confirm> : null}</li>)}</ul>
      : <p className="note">{t(male ? 'No covering is written down yet.' : 'No covering is written down yet. The stallion owner can add it, or use "Add in foal" on her page.')}</p>}</div>
}
