import 'server-only'
import { canEdit } from '../../domain/access'
import { ageOn, dueDate, kind, today } from '../../domain/breeding'
import type { Fact } from '../../domain/ask'
import { cap, day, farmLink, horseLink, plain, quote, together, type Answer } from '../../domain/answer'
import { colourName } from '../../domain/colours'
import { cm } from '../../domain/height'
import { rupees } from '../../domain/stud'
import type { Horse, Me } from '../../domain/types'
import { db } from '../db'
import { isAdmin } from './ask-more'
import { coveringsOf } from './coverings'
import { ancestorsOf, breederOfHorse, expecting, filesOf, foalsOf, ownersOf, pregnancyOf, showsOf } from './horses'
import { isAdminId } from './people'

/** The details of a horse that need a look into other tables. The rules of the horse's page hold here too: what it hides from this person stays hidden. */
export type Deep = Extract<Fact, 'owners' | 'shows' | 'infoal' | 'contact' | 'coverings' | 'chip' | 'markings' | 'about' | 'listed' | 'photo'>
const linkTo = (id: number | null, name: string | null, farm: string | null, member: boolean | null, whole = true) => id && (farm || name) ? farmLink({ id, name: name ?? '', farm, member }, whole) : ''
const ownerOf = (h: Horse, whole = true) => linkTo(h.owner_id, h.owner_name, h.owner_farm, h.owner_member, whole)
const phoneOf = async (h: Horse, me: Me | null) => isAdmin(me) && h.owner_id ? (await db()<{ phone: string | null }[]>`select phone from people where id = ${h.owner_id}`)[0]?.phone ?? h.owner_contact : h.owner_contact
const inFoalTo = (id: number) => db()<{ id: number; name: string; late: boolean; covered_on: string }[]>`select m.id, m.name, m.late, g.covered_on from pregnancies g join horses m on m.id = g.mare_id and m.hold is null where g.stallion_id = ${id} and g.status <> 'rejected' and ${expecting(db())} order by g.covered_on limit 50`
const hidden = (hi: boolean) => hi ? 'Ye sirf ghode ka owner aur admin dekh sakte hain.' : 'Only the owner of the horse and admin can see this.'

export async function deepFact(h: Horse, f: Deep, hi: boolean, me: Me | null, out: Pick<Answer, 'call' | 'more'>): Promise<string> {
  const n = horseLink(h), inside = me?.status === 'active' && canEdit(me, h), she = h.sex === 'female'
  if (f === 'contact') {
    const phone = await phoneOf(h, me), owner = ownerOf(h, false)
    if (phone) out.call = { farm: h.owner_id!, name: h.owner_farm || h.owner_name || h.name, ...(isAdmin(me) && { phone }) }
    if (phone && !isAdmin(me)) return hi ? `${n} ke owner ${owner} se baat karne ke liye neeche ka button dabaiye.` : `Press a button below to reach ${owner}, the owner of ${n}.`
    return phone ? hi ? `${n} ke owner ${owner} ka number ${phone} hai.` : `The number of ${owner}, owner of ${n}, is ${phone}.` : !owner ? hi ? `${n} ka owner record mein nahi hai.` : `The owner of ${n} is not recorded.` : hi ? `${n} ke owner ${owner} ne apna number nahi dikhaya hai.` : `${owner}, owner of ${n}, has not chosen to show a number.`
  }
  if (f === 'owners') {
    const l = await ownersOf(h.id), chain = l.map(o => (linkTo(o.person_id, o.name, o.farm, o.member) || (hi ? 'pata nahi' : 'not known')) + (o.from_date ? ` (${hi ? `${day(o.from_date)} se` : `from ${day(o.from_date)}`})` : ''))
    return l.length > 1 ? hi ? `${n} ke ab tak ${l.length} owner rahe hain: ${chain.join(', phir ')}.` : `${n} has had ${l.length} owners: ${chain.join(', then ')}.` : l.length ? hi ? `${n} ke ek hi owner record mein hain: ${chain[0]}.` : `Only one owner of ${n} is recorded: ${chain[0]}.` : hi ? `${n} ka owner record mein nahi hai.` : `The owner of ${n} is not recorded.`
  }
  if (f === 'shows') {
    const l = await showsOf(h.id), each = l.slice(0, 8).map(s => `${s.result}, ${s.class}, ${[s.show, s.place, s.year].filter(Boolean).join(' ')}${s.status === 'verified' ? '' : hi ? ' (verified nahi)' : ' (not verified)'}`)
    return l.length ? `${hi ? `${n} ${she ? 'ki' : 'ke'} ${l.length} show record hain` : `${n} has ${l.length} show record${l.length === 1 ? '' : 's'}`}: ${each.join('; ')}.` : hi ? `${n} ka koi show record nahi hai.` : `${n} has no show record.`
  }
  if (f === 'infoal') {
    if (!she) { const l = await inFoalTo(h.id); return l.length ? hi ? `${n} se ${l.length === 1 ? '1 ghodi gabhin hai' : `${l.length} ghodiyan gabhin hain`}: ${l.map(m => `${horseLink(m)} (${day(dueDate(m.covered_on))} ke aas paas)`).join(', ')}.` : `In foal to ${n}: ${l.map(m => `${horseLink(m)} (due about ${day(dueDate(m.covered_on))})`).join(', ')}.` : hi ? `${n} se gabhin koi ghodi record mein nahi hai.` : `No mare is recorded in foal to ${n}.` }
    const p = await pregnancyOf(h.id)
    const by = p && horseLink({ id: p.stallion_id, name: p.stallion, late: p.late })
    return p && p.status !== 'rejected' ? hi ? `${n} ${by} se gabhin hai${p.status === 'verified' ? '' : ' (verified nahi)'}. Bachcha ${day(dueDate(p.covered_on))} ke aas paas aayega.` : `${n} is in foal to ${by}${p.status === 'verified' ? '' : ' (not verified)'}. The foal is due about ${day(dueDate(p.covered_on))}.` : hi ? `${n} ke gabhin hone ka record nahi hai.` : `${n} is not recorded in foal.`
  }
  if (f === 'coverings') {
    if (!inside) return hidden(hi)
    const l = await coveringsOf(h.id), each = l.slice(0, 5).map(c => `${horseLink(she ? { id: c.stallion_id, name: c.stallion, late: c.stallion_late } : { id: c.mare_id, name: c.mare, late: c.mare_late })} ${day(c.covered_on)}${c.foal && c.foal_id ? ` (${hi ? 'bachcha' : 'foal'} ${horseLink({ id: c.foal_id, name: c.foal })})` : ''}`)
    return l.length ? hi ? `${n} ki ${l.length} covering record mein hain. Sabse nayi: ${each.join(', ')}.` : `${n} has ${l.length} recorded covering${l.length === 1 ? '' : 's'}. Newest: ${each.join(', ')}.` : hi ? `${n} ki koi covering record mein nahi hai.` : `No covering of ${n} is recorded.`
  }
  if (f === 'chip') return !inside ? hidden(hi) : h.microchip ? hi ? `${n} ka microchip number ${h.microchip} hai.` : `The microchip of ${n} is ${h.microchip}.` : hi ? `${n} ka microchip record mein nahi hai.` : `The microchip of ${n} is not recorded.`
  if (f === 'photo') { const k = (await filesOf(h.id, 'photo')).length; out.more = `/horse/${h.id}`; return k ? hi ? `${n} ki ${k} photo record mein ${k === 1 ? 'hai' : 'hain'}. Dekhne ke liye neeche dabaiye.` : `${n} has ${k} photo${k === 1 ? '' : 's'}. Press below to see ${k === 1 ? 'it' : 'them'}.` : hi ? `${n} ki photo abhi nahi hai.` : `${n} has no photo yet.` }
  if (f === 'markings') return h.markings ? hi ? `${n} ki markings: ${plain(h.markings)}.` : `Markings of ${n}: ${plain(h.markings)}.` : hi ? `${n} ki markings record mein nahi hain.` : `The markings of ${n} are not recorded.`
  if (f === 'listed') { if (await isAdminId(h.listed_by)) return hi ? `${n} ko admin ne record mein dala.` : `${n} was uploaded by admin.`; const [p] = await db()<{ id: number; name: string; farm: string; member: boolean }[]>`select id, name, farm, phone is not null as member from people where id = ${h.listed_by} and status <> 'blocked'`; return p ? hi ? `${n} ko ${farmLink(p, true)} ne record mein dala.` : `${n} was added by ${farmLink(p, true)}.` : hi ? `Pata nahi ki ${n} ko kisne dala.` : `It is not known who listed ${n}.` }
  return h.about ? hi ? `${n} ke baare mein likha hai: ${quote(h.about, 500)}` : `This is written about ${n}: ${quote(h.about, 500)}` : hi ? `${n} ka description nahi likha gaya hai.` : `No description of ${n} is written.`
}

const yearsOf = (h: Horse) => { const days = h.late ? null : ageOn(h, today()); return days === null ? null : Math.floor(days / 365.25) }

/** Everything the page of a horse tells, as one would tell it to a friend. */
export async function storyOf(h: Horse, hi: boolean, me: Me | null): Promise<Pick<Answer, 'say' | 'call'>> {
  const she = h.sex === 'female', inside = me?.status === 'active' && canEdit(me, h), years = yearsOf(h), sure = (s: string) => s === 'verified' ? '' : hi ? ' (abhi verified nahi)' : ' (not verified yet)'
  const [nodes, breeder, owners, shows, foals, foal, phone, mares] = await Promise.all([ancestorsOf(h.id), breederOfHorse(h.id), ownersOf(h.id), showsOf(h.id), foalsOf(h.id, 3), she ? pregnancyOf(h.id) : null, phoneOf(h, me), she ? [] : inFoalTo(h.id)])
  const at = (path: string) => { const n = nodes.find(x => x.path === path); return n && n.status !== 'rejected' ? (n.held ? plain(n.name) : horseLink(n)) + (path.length === 1 ? sure(n.status) : '') : '' }
  const colour = h.colour === 'unknown' ? '' : plain(colourName(h.colour, h.colour_name)), type = kind(h).toLowerCase(), about = h.born_year_only ? hi ? 'karib ' : 'about ' : '', born = h.born && (h.born_year_only ? h.born.slice(0, 4) : day(h.born))
  const [sire, dam, dada, dadi, nana, nani] = ['s', 'd', 'ss', 'sd', 'ds', 'dd'].map(at), owner = ownerOf(h), earlier = owners.slice(0, -1).flatMap(o => linkTo(o.person_id, o.name, o.farm, o.member, false) || []), some = foals.map(horseLink), n = foals[0]?.of ?? 0
  const won = shows.slice(0, 3).map(s => plain(`${s.result}, ${[s.show, s.year].filter(Boolean).join(' ')}${sure(s.status)}`)), carries = foal && foal.status !== 'rejected' ? foal : null, by = carries && horseLink({ id: carries.stallion_id, name: carries.stallion, late: carries.late })
  const missing = [!h.born && (hi ? 'janm tareekh' : 'birth date'), !h.height && 'height', !colour && (hi ? 'rang' : 'colour')].flatMap(x => x || [])
  const say = hi ? [
    [`${horseLink(h)} ${years === null ? 'ek' : years ? `${about}${years} saal ${she ? 'ki' : 'ka'}` : `ek saal se kam umar ${she ? 'ki' : 'ka'}`} ${colour ? colour + ' ' : ''}${type} ${h.late ? she ? 'thi' : 'tha' : 'hai'}.`],
    [born && `Janm ${born} ${h.born_year_only ? 'mein' : 'ko'} hua.`, h.height && `Height ${h.height} inch (${cm(h.height)} cm) hai.`, h.markings && `Markings: ${plain(h.markings)}.`,
      sire && dam ? `Baap ${sire} aur maa ${dam} hai.` : sire ? `Baap ${sire} hai, maa record mein nahi hai.` : dam ? `Maa ${dam} hai, baap record mein nahi hai.` : 'Maa baap record mein nahi hain.', dada || dadi ? `${cap(together([dada && `dada ${dada}`, dadi && `dadi ${dadi}`].filter(Boolean), true))} ${dada && dadi ? 'hain' : 'hai'}.` : '', nana || nani ? `${cap(together([nana && `nana ${nana}`, nani && `nani ${nani}`].filter(Boolean), true))} ${nana && nani ? 'hain' : 'hai'}.` : ''],
    [owner ? `Owner ${owner} hain${h.owner_place ? `, ${plain(h.owner_place)} mein` : ''}.` : 'Owner record mein nahi hai.', h.at_place && `Ghoda abhi ${plain(h.at_place)} mein hai.`, earlier.length && `Pehle ${together(earlier, true)} ke paas ${she ? 'thi' : 'tha'}.`, breeder && (breeder.id === h.owner_id ? 'Breeder bhi wahi hain.' : `Breeder ${farmLink(breeder, true)} hain.`), phone && isAdmin(me) && `Owner ka number ${phone} hai.`],
    [n ? `${n === 1 ? '1 bachcha' : `${n} bachche`} record mein ${n === 1 ? 'hai' : 'hain'}, ${foals[0].sure === n ? n === 1 ? 'verified' : 'sab verified' : `${foals[0].sure} verified`}: ${together(some, true)}${n > some.length ? ' wagairah' : ''}.` : '', h.at_stud && `Stud service ke liye available hai, ${h.stud_fee ? `covering charge ${rupees(h.stud_fee)}` : 'charge owner se poochhiye'}.${h.stud_note ? ` Shart: ${quote(h.stud_note)}.` : ''}`, by && `Abhi ${by} se gabhin hai${sure(carries!.status)}, bachcha ${day(dueDate(carries!.covered_on))} ke aas paas aayega.`, mares.length && `Isse ${mares.length === 1 ? '1 ghodi gabhin hai' : `${mares.length} ghodiyan gabhin hain`}: ${together(mares.slice(0, 3).map(horseLink), true)}${mares.length > 3 ? ' wagairah' : ''}.`],
    [won.length && `Shows mein ${shows.length} result ${shows.length === 1 ? 'hai' : 'hain'}: ${won.join('; ')}.`, h.dna === 'verified' ? 'DNA verified hai.' : 'DNA abhi verified nahi hai.', inside && h.microchip && `Microchip ${h.microchip} hai.`, h.about && `Description mein likha hai: ${quote(h.about)}`, missing.length && `${cap(together(missing, true))} record mein nahi ${missing.length > 1 ? 'hain' : 'hai'}.`],
  ] : [
    [`${horseLink(h)} ${h.late ? 'was' : 'is'} ${years === null ? 'a' : years ? `${about ? 'about ' : ''}${years} year${years === 1 ? '' : 's'} old, a` : 'under a year old, a'} ${colour ? colour + ' ' : ''}${type}.`],
    [born && `${she ? 'She' : 'He'} was born ${h.born_year_only ? 'in' : 'on'} ${born}.`, h.height && `The height is ${h.height} inches (${cm(h.height)} cm).`, h.markings && `Markings: ${plain(h.markings)}.`,
      sire && dam ? `The sire is ${sire} and the dam is ${dam}.` : sire ? `The sire is ${sire}; the dam is not recorded.` : dam ? `The dam is ${dam}; the sire is not recorded.` : 'The parents are not recorded.', dada || dadi ? `On the sire's side: ${together([dada && `grandsire ${dada}`, dadi && `granddam ${dadi}`].filter(Boolean), false)}.` : '', nana || nani ? `On the dam's side: ${together([nana && `grandsire ${nana}`, nani && `granddam ${nani}`].filter(Boolean), false)}.` : ''],
    [owner ? `The owner is ${owner}${h.owner_place ? `, in ${plain(h.owner_place)}` : ''}.` : 'The owner is not recorded.', h.at_place && `The horse is now in ${plain(h.at_place)}.`, earlier.length && `Earlier owners: ${together(earlier, false)}.`, breeder && (breeder.id === h.owner_id ? 'The owner is also the breeder.' : `The breeder is ${farmLink(breeder, true)}.`), phone && isAdmin(me) && `The number of the owner is ${phone}.`],
    [n ? `${n} foal${n === 1 ? ' is' : 's are'} recorded, ${foals[0].sure === n ? n === 1 ? 'verified' : 'all verified' : `${foals[0].sure} verified`}: ${together(some, false)}${n > some.length ? ' among others' : ''}.` : '', h.at_stud && `Available for stud service${h.stud_fee ? ` at ${rupees(h.stud_fee)}` : '; ask the owner for the charge'}.${h.stud_note ? ` Terms: ${quote(h.stud_note)}.` : ''}`, by && `She is in foal to ${by}${sure(carries!.status)}, due about ${day(dueDate(carries!.covered_on))}.`, mares.length && `${mares.length} mare${mares.length === 1 ? ' is' : 's are'} in foal to him: ${together(mares.slice(0, 3).map(horseLink), false)}${mares.length > 3 ? ' among others' : ''}.`],
    [won.length && `${shows.length} show result${shows.length === 1 ? '' : 's'}: ${won.join('; ')}.`, h.dna === 'verified' ? 'DNA verified.' : 'Not DNA verified yet.', inside && h.microchip && `The microchip is ${h.microchip}.`, h.about && `The description says: ${quote(h.about)}`, missing.length && `Not recorded: ${missing.join(', ')}.`],
  ]
  return { say: say.map(l => l.filter(Boolean).join(' ')).filter(Boolean), ...(phone && { call: { farm: h.owner_id!, name: h.owner_farm || h.owner_name || h.name, ...(isAdmin(me) && { phone }) } }) }
}

/** Two horses: how they differ in a sentence, and the rest side by side. */
export async function compared(list: Horse[], hi: boolean): Promise<Pick<Answer, 'say' | 'facts' | 'heads'>> {
  const cols = await Promise.all(list.map(async h => {
    const [nodes, shows, foals] = await Promise.all([ancestorsOf(h.id), showsOf(h.id), foalsOf(h.id, 1)]), years = yearsOf(h)
    const parent = (path: string) => { const n = nodes.find(x => x.path === path); return n && n.status !== 'rejected' ? (n.held ? plain(n.name) : horseLink(n)) + (n.status === 'verified' ? '' : hi ? ' (verified nahi)' : ' (not verified)') : '' }
    const all: [string, string, string | number | null | undefined | false][] = [
      ['Type', 'Type', kind(h)], ['Rang', 'Colour', h.colour !== 'unknown' && plain(colourName(h.colour, h.colour_name))], ['Umar', 'Age', years !== null && `${h.born_year_only ? hi ? 'karib ' : 'about ' : ''}${years} ${hi ? 'saal' : years === 1 ? 'year' : 'years'}`], ['Janm', 'Born', h.born && (h.born_year_only ? h.born.slice(0, 4) : day(h.born))], ['Height', 'Height', h.height && `${h.height} inch`],
      ['Baap', 'Sire', parent('s')], ['Maa', 'Dam', parent('d')], ['Owner', 'Owner', ownerOf(h, false)], ['Jagah', 'Place', plain(h.at_place || h.owner_place || '')], ['Bachche', 'Foals', foals[0] && `${foals[0].of}, ${foals[0].sure} verified`], ['Show', 'Shows', shows.length && `${shows.length}, ${shows.filter(s => s.status === 'verified').length} verified`],
      ['Stud service', 'Stud service', h.at_stud && (h.stud_fee ? rupees(h.stud_fee) : hi ? 'Charge owner se poochhiye' : 'Ask the owner')], ['DNA', 'DNA', h.dna === 'verified' ? 'Verified' : hi ? 'Verified nahi' : 'Not verified'],
    ]
    return { foals: foals[0]?.of ?? 0, rows: all.map(([a, b, v]) => ({ label: hi ? a : b, value: v ? String(v) : '' })) }
  }))
  const [a, b] = list, say: string[] = [], older = a.born && b.born ? +b.born.slice(0, 4) - +a.born.slice(0, 4) : 0, [old, young] = older > 0 ? [a, b] : [b, a], taller = a.height && b.height ? Math.round((+a.height - +b.height) * 10) / 10 : 0, [tall, small] = taller > 0 ? [a, b] : [b, a], more = cols[0].foals - cols[1].foals, [many, few] = more > 0 ? [a, b] : [b, a]
  const big = (h: Horse, m: string, f: string) => h.sex === 'female' ? f : m, d = Math.abs(older)
  if (older) say.push(hi ? `${horseLink(old)}, ${horseLink(young)} se karib ${d} saal ${big(old, 'bada', 'badi')} hai.` : `${horseLink(old)} is about ${d} year${d === 1 ? '' : 's'} older than ${horseLink(young)}.`)
  if (taller) say.push(hi ? `${horseLink(tall)} ${Math.abs(taller)} inch zyada ${big(tall, 'lamba', 'lambi')} hai.` : `${horseLink(tall)} is ${Math.abs(taller)} inch${Math.abs(taller) === 1 ? '' : 'es'} taller than ${horseLink(small)}.`)
  if (more) say.push(hi ? `${horseLink(many)} ${Math.abs(more) === 1 ? 'ka 1 bachcha zyada record mein hai' : `ke ${Math.abs(more)} bachche zyada record mein hain`}.` : `${horseLink(many)} has ${Math.abs(more)} more recorded foal${Math.abs(more) === 1 ? '' : 's'} than ${horseLink(few)}.`)
  return { say: [say.join(' ') || (hi ? `${horseLink(a)} aur ${horseLink(b)} saath mein:` : `${horseLink(a)} and ${horseLink(b)} side by side:`)], facts: cols[0].rows.map((x, i) => ({ label: x.label, values: cols.map(c => c.rows[i].value) })).filter(r => r.values.some(Boolean)).map(r => ({ ...r, values: r.values.map(v => v || '-') })), heads: list.map(horseLink) }
}
