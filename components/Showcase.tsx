import type { ReactNode } from 'react'
import { Icon } from './Icon'
import { Locked } from './Locked'
import { Pedigree } from './Pedigree'
import { Portrait } from './Portrait'
import { Story } from './Story'
import { Tabs } from './Tabs'
import { Blurred, Teaser } from './Teaser'
import { AdminTag, DnaMark, Face, FarmTick, Mark, ReportLink } from './ui'
import { publicId, withoutNumbers } from '@/domain/access'
import { called, kind } from '@/domain/breeding'
import { cm } from '@/domain/height'
import { coatIn, colourIn } from '@/domain/language'
import { SHOWN } from '@/domain/showcase'
import { rupees } from '@/domain/stud'
import type { Horse } from '@/domain/types'
import { getT } from '@/server/language'
import { ancestorsOf, filesOf, foalsOf, openReport, showsOf } from '@/server/queries/horses'
import { getPerson } from '@/server/queries/people'

/** A horse as its owner wants to show it to somebody without a login: for links and QR codes that a member shared. Whatever leads further asks for a login. Numbers, the typed address and the microchip are not sent. */
export async function Showcase({ h }: { h: Horse }) {
  const [t, tree, foals, shows, photos, owner, report] = await Promise.all([getT(), ancestorsOf(h.id, 3), foalsOf(h.id, SHOWN), showsOf(h.id), filesOf(h.id, 'photo'), h.owner_id && h.owner_member ? getPerson(h.owner_id) : null, openReport(h)])
  const here = `/horse/${h.id}`, login = `/login?next=${encodeURIComponent(here)}`, all = foals[0]?.of ?? 0
  // The numbers of other horses stay here, so the page does not say where to go on.
  const nodes = tree.map(n => ({ ...n, id: 0 })), home = h.at_state ? [h.at_district, h.at_state] : owner ? [owner.district, owner.state] : [], place = home.filter(Boolean).join(', ')
  const parent = (role: 'sire' | 'dam') => {
    const name = h[`${role}_name`], status = h[`${role}_status`]
    return name && status !== 'rejected' ? <Mark look={status === 'verified' ? 'yes' : 'wait'}>{t(role === 'sire' ? 'Sire' : 'Dam')} <b>{called({ name, late: h[`${role}_late`] }, t)}</b> <small>{t(status === 'verified' ? 'Verified' : 'Not verified')}</small></Mark> : null
  }
  const more = <p><a className="btn quiet" href={login} data-login>{t('Log in to see more')}</a></p>
  const offer = (title: string, price: number | null, note: string) => <div className="offer"><p><b>{title}</b><strong>{price ? rupees(price) : t('Ask the owner')}</strong></p>{note ? <p>{withoutNumbers(note)}</p> : null}</div>
  const bloodline = <section><h2>{t('Bloodline')}</h2><Pedigree id={h.id} name={h.name} nodes={nodes} edit={false} seeHeld={false} login={login} />{more}</section>
  const pictures = <section><div className="tiles">{photos.slice(1).map(p => <a key={p.id} className="tile" href={login} data-login aria-label={t('Log in to see more')}><Portrait h={{ ...h, photo: p.id }} /></a>)}</div></section>
  const results = <section><h2>{t(all === 1 ? 'Results: {n} foal' : 'Results: {n} foals', { n: all })}</h2><Teaser rows={foals.map(f => ({ id: f.id, name: f.name, late: f.late, photo: f.photo, colour: f.colour }))} login={login} />{all > SHOWN ? <><Blurred n={2} />{more}</> : null}</section>
  const records = <section><h2>{t('Show records')}</h2><ul className="wins">{shows.slice(0, SHOWN).map(s => <li key={s.id}><Icon name="award" size={30} /><div><b>{t(s.result)}</b><span>{t(s.class)}</span><span>{s.show}, {[s.place, s.year].filter(Boolean).join(', ')}</span><Mark look={s.status === 'verified' ? 'yes' : 'wait'}>{t(s.status === 'verified' ? 'Verified' : 'Not verified')}</Mark></div></li>)}</ul>{shows.length > SHOWN ? <><Blurred n={2} />{more}</> : null}</section>
  const details = <>{h.about ? <section><h2>{t('About {name}', { name: h.name })}</h2><Story text={withoutNumbers(h.about)} /></section> : null}
    <section><h2>{t('Details')}</h2><dl className="facts"><dt>{t('Type')}</dt><dd>{t(kind(h))}</dd><dt>{t('Colour')}</dt><dd>{colourIn(t, h.colour, h.colour_name)}</dd>{h.born ? <><dt>{t('Born')}</dt><dd>{h.born.slice(0, 4)}</dd></> : null}{h.height ? <><dt>{t('Height')}</dt><dd>{t('{n} inches ({cm} cm)', { n: h.height, cm: cm(h.height) })}</dd></> : null}{place ? <><dt>{t('Location')}</dt><dd>{place}</dd></> : null}<dt>DNA</dt><dd className="dna"><DnaMark h={h} /><ReportLink id={report} /></dd>{h.markings ? <><dt>{t('Markings')}</dt><dd>{withoutNumbers(h.markings)}</dd></> : null}</dl></section></>
  const tabs = ([[nodes.length, 'bloodline', 'Bloodline', bloodline], [photos.length > 1, 'photos', 'Photos', pictures], [all, 'results', 'Results', results], [shows.length, 'shows', 'Shows', records], [true, 'details', 'Details', details]] as [unknown, string, string, ReactNode][]).filter(x => x[0]).map(([, id, name, body]) => ({ id, name: t(name), body }))
  return <article className="w page horse short"><div className="clearpic"><Portrait h={h} eager /></div>
    <div className="proname"><div><h1>{called(h, t)}</h1><p className="what">{[t(kind(h)), coatIn(t, h)].filter(Boolean).join(' · ')} · <span className="whole">{publicId(h.id)}</span></p></div></div>
    {owner ? <a className="ownline" href={login} data-login><Face p={owner} /><span>{t('Owner')} <b>{owner.farm || owner.name}</b>{owner.farm_check ? <FarmTick /> : null}{owner.district ? <small> · {owner.district}</small> : null}</span></a> : null}
    <div className="marks">{parent('sire')}{parent('dam')}<AdminTag h={h} /></div>
    {h.at_stud ? offer(t('Available for stud service'), h.stud_fee, h.stud_note) : null}{h.for_sale ? offer(t('For sale'), h.sale_price, h.sale_note) : null}
    {owner?.contact ? <div className="proacts"><a className="btn" href={login} data-login><Icon name="chat" />{t('Message')}</a></div> : null}
    <Tabs tabs={tabs} label={called(h, t)} /><Locked next={here} sheet>{t('Log in to see the full bloodline, all foals and other horses.')}</Locked></article>
}
