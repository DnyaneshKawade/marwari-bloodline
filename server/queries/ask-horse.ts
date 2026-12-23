import 'server-only'
import { canEdit } from '../../domain/access'
import { ageOn, dueDate, kind, today } from '../../domain/breeding'
import type { Fact } from '../../domain/ask'
import { day, type Answer } from '../../domain/answer'
import { colourName } from '../../domain/colours'
import { cm } from '../../domain/height'
import { rupees } from '../../domain/stud'
import type { Horse, Me } from '../../domain/types'
import { db } from '../db'
import { isAdmin } from './ask-more'
import { coveringsOf } from './coverings'
import { breederOfHorse, expecting, filesOf, foalsOf, ownersOf, pregnancyOf, showsOf } from './horses'

/** The details of a horse that need a look into other tables. The rules of the horse's page hold here too: what it hides from this person stays hidden. */
export type Deep = Extract<Fact, 'owners' | 'shows' | 'infoal' | 'contact' | 'coverings' | 'chip' | 'markings' | 'about' | 'listed' | 'photo'>
const farmOr = (p: { farm: string | null; name: string | null }) => [p.farm, p.name].filter(Boolean).join(', ')
const phoneOf = async (h: Horse, me: Me | null) => isAdmin(me) && h.owner_id ? (await db()<{ phone: string | null }[]>`select phone from people where id = ${h.owner_id}`)[0]?.phone ?? h.owner_contact : h.owner_contact
const inFoalTo = (id: number) => db()<{ name: string; covered_on: string }[]>`select m.name, g.covered_on from pregnancies g join horses m on m.id = g.mare_id and m.hold is null where g.stallion_id = ${id} and g.status <> 'rejected' and ${expecting(db())} order by g.covered_on limit 50`
const hidden = (hi: boolean) => hi ? 'Ye sirf ghode ka owner aur admin dekh sakte hain.' : 'Only the owner of the horse and admin can see this.'

export async function deepFact(h: Horse, f: Deep, hi: boolean, me: Me | null, out: Pick<Answer, 'call' | 'more'>): Promise<string> {
  const n = h.name, inside = me?.status === 'active' && canEdit(me, h), she = h.sex === 'female'
  if (f === 'contact') {
    const phone = await phoneOf(h, me), owner = h.owner_farm || h.owner_name
    if (phone) out.call = { phone, name: owner ?? n }
    return phone ? hi ? `${n} ke owner ${owner} ka number ${phone} hai.` : `The number of ${owner}, owner of ${n}, is ${phone}.` : !owner ? hi ? `${n} ka owner record mein nahi hai.` : `The owner of ${n} is not recorded.` : hi ? `${n} ke owner ${owner} ne apna number nahi dikhaya hai.` : `${owner}, owner of ${n}, has not chosen to show a number.`
  }
  if (f === 'owners') {
    const l = await ownersOf(h.id), chain = l.map(o => (o.name ? farmOr(o) : hi ? 'pata nahi' : 'not known') + (o.from_date ? ` (${hi ? `${day(o.from_date)} se` : `from ${day(o.from_date)}`})` : ''))
    return l.length > 1 ? hi ? `${n} ke ab tak ${l.length} owner rahe hain: ${chain.join(', phir ')}.` : `${n} has had ${l.length} owners: ${chain.join(', then ')}.` : l.length ? hi ? `${n} ke ek hi owner record mein hain: ${chain[0]}.` : `Only one owner of ${n} is recorded: ${chain[0]}.` : hi ? `${n} ka owner record mein nahi hai.` : `The owner of ${n} is not recorded.`
  }
  if (f === 'shows') {
    const l = await showsOf(h.id), each = l.slice(0, 8).map(s => `${s.result}, ${s.class}, ${[s.show, s.place, s.year].filter(Boolean).join(' ')}${s.status === 'verified' ? '' : hi ? ' (verified nahi)' : ' (not verified)'}`)
    return l.length ? `${hi ? `${n} ${she ? 'ki' : 'ke'} ${l.length} show record hain` : `${n} has ${l.length} show record${l.length === 1 ? '' : 's'}`}: ${each.join('; ')}.` : hi ? `${n} ka koi show record nahi hai.` : `${n} has no show record.`
  }
  if (f === 'infoal') {
    if (!she) { const l = await inFoalTo(h.id); return l.length ? hi ? `${n} se ${l.length === 1 ? '1 ghodi gabhin hai' : `${l.length} ghodiyan gabhin hain`}: ${l.map(m => `${m.name} (${day(dueDate(m.covered_on))} ke aas paas)`).join(', ')}.` : `In foal to ${n}: ${l.map(m => `${m.name} (due about ${day(dueDate(m.covered_on))})`).join(', ')}.` : hi ? `${n} se gabhin koi ghodi record mein nahi hai.` : `No mare is recorded in foal to ${n}.` }
    const p = await pregnancyOf(h.id)
    return p && p.status !== 'rejected' ? hi ? `${n} ${p.stallion} se gabhin hai${p.status === 'verified' ? '' : ' (verified nahi)'}. Bachcha ${day(dueDate(p.covered_on))} ke aas paas aayega.` : `${n} is in foal to ${p.stallion}${p.status === 'verified' ? '' : ' (not verified)'}. The foal is due about ${day(dueDate(p.covered_on))}.` : hi ? `${n} ke gabhin hone ka record nahi hai.` : `${n} is not recorded in foal.`
  }
  if (f === 'coverings') {
    if (!inside) return hidden(hi)
    const l = await coveringsOf(h.id), each = l.slice(0, 5).map(c => `${she ? c.stallion : c.mare} ${day(c.covered_on)}${c.foal ? ` (${c.foal})` : ''}`)
    return l.length ? hi ? `${n} ki ${l.length} covering record mein hain. Sabse nayi: ${each.join(', ')}.` : `${n} has ${l.length} recorded covering${l.length === 1 ? '' : 's'}. Newest: ${each.join(', ')}.` : hi ? `${n} ki koi covering record mein nahi hai.` : `No covering of ${n} is recorded.`
  }
  if (f === 'chip') return !inside ? hidden(hi) : h.microchip ? hi ? `${n} ka microchip number ${h.microchip} hai.` : `The microchip of ${n} is ${h.microchip}.` : hi ? `${n} ka microchip record mein nahi hai.` : `The microchip of ${n} is not recorded.`
  if (f === 'photo') { const k = (await filesOf(h.id, 'photo')).length; out.more = `/horse/${h.id}`; return k ? hi ? `${n} ki ${k} photo record mein ${k === 1 ? 'hai' : 'hain'}. Dekhne ke liye neeche dabaiye.` : `${n} has ${k} photo${k === 1 ? '' : 's'}. Press below to see ${k === 1 ? 'it' : 'them'}.` : hi ? `${n} ki photo abhi nahi hai.` : `${n} has no photo yet.` }
  if (f === 'markings') return h.markings ? hi ? `${n} ki markings: ${h.markings}.` : `Markings of ${n}: ${h.markings}.` : hi ? `${n} ki markings record mein nahi hain.` : `The markings of ${n} are not recorded.`
  if (f === 'listed') { const [p] = await db()<{ name: string; farm: string }[]>`select name, farm from people where id = ${h.listed_by} and status <> 'blocked'`; return p ? hi ? `${n} ko ${farmOr(p)} ne record mein dala.` : `${n} was listed by ${farmOr(p)}.` : hi ? `Pata nahi ki ${n} ko kisne dala.` : `It is not known who listed ${n}.` }
  return h.about ? `${n}: ${h.about.length > 500 ? h.about.slice(0, 500) + '...' : h.about}` : hi ? `${n} ka description nahi likha gaya hai.` : `No description of ${n} is written.`
}

/** Everything the page of a horse tells, one line each. Two horses stand side by side, with the same lines. */
export async function summaryOf(list: Horse[], hi: boolean, me: Me | null): Promise<Pick<Answer, 'facts' | 'heads' | 'call'>> {
  const out: Pick<Answer, 'call'> = {}
  const cols = await Promise.all(list.map(async h => {
    const [breeder, owners, shows, foals, foal, phone, mares] = await Promise.all([breederOfHorse(h.id), ownersOf(h.id), showsOf(h.id), foalsOf(h.id, 1), h.sex === 'female' ? pregnancyOf(h.id) : null, phoneOf(h, me), h.sex === 'male' ? inFoalTo(h.id) : []])
    if (phone && list.length === 1) out.call = { phone, name: h.owner_farm || h.owner_name || h.name }
    const days = h.late ? null : ageOn(h, today()), years = days === null ? null : Math.floor(days / 365.25), won = shows.filter(s => s.status === 'verified').length, inside = me?.status === 'active' && canEdit(me, h)
    const parent = (name: string | null, status: string | null) => name && status !== 'rejected' ? name + (status === 'verified' ? '' : hi ? ' (verified nahi)' : ' (not verified)') : ''
    const all: [string, string, string | number | null | undefined | false][] = [
      ['Type', 'Type', kind(h)], ['Rang', 'Colour', h.colour !== 'unknown' && colourName(h.colour, h.colour_name)], ['Umar', 'Age', years === null ? '' : `${h.born_year_only ? hi ? 'karib ' : 'about ' : ''}${years} ${hi ? 'saal' : years === 1 ? 'year' : 'years'}`], ['Janm', 'Born', h.born && (h.born_year_only ? h.born.slice(0, 4) : day(h.born))], ['Height', 'Height', h.height && `${h.height} inch (${cm(h.height)} cm)`],
      ['Baap (sire)', 'Sire', parent(h.sire_name, h.sire_status)], ['Maa (dam)', 'Dam', parent(h.dam_name, h.dam_status)], ['Owner', 'Owner', farmOr({ farm: h.owner_farm, name: h.owner_name })], ['Owner ka number', 'Number of the owner', phone], ['Pehle ke owner', 'Earlier owners', owners.slice(0, -1).map(o => o.farm || o.name).filter(Boolean).join(', ')], ['Breeder', 'Breeder', breeder && farmOr(breeder)], ['Jagah', 'Place', h.at_place || h.owner_place],
      ['Bachche', 'Foals', foals[0] && `${foals[0].of}, ${foals[0].sure} verified`], ['Show records', 'Show records', shows.length && `${shows.length}, ${won} verified. ${shows.slice(0, 3).map(s => `${s.result}, ${s.show} ${s.year}`).join('; ')}`], ['Stud service', 'Stud service', h.at_stud && (h.stud_fee ? rupees(h.stud_fee) : hi ? 'Available, charge owner se poochhiye' : 'Available, ask the owner for the charge') + (h.stud_note ? `. ${h.stud_note}` : '')], ['Gabhin', 'In foal', foal && foal.status !== 'rejected' && `${foal.stallion}, ${day(dueDate(foal.covered_on))}`], ['Isse gabhin ghodiyan', 'Mares in foal to him', mares.length && mares.slice(0, 5).map(m => m.name).join(', ')],
      ['DNA', 'DNA', h.dna === 'verified' ? 'Verified' : hi ? 'Verified nahi' : 'Not verified'], ['Markings', 'Markings', h.markings], ['Microchip', 'Microchip', inside && h.microchip], ['Description', 'Description', list.length === 1 && h.about && (h.about.length > 300 ? h.about.slice(0, 300) + '...' : h.about)],
    ]
    return all.map(([a, b, v]) => ({ label: hi ? a : b, value: v ? String(v) : '' }))
  }))
  return { ...out, facts: cols[0].map((x, i) => ({ label: x.label, values: cols.map(c => c[i].value) })).filter(r => r.values.some(Boolean)).map(r => ({ ...r, values: r.values.map(v => v || '-') })), ...(list.length > 1 && { heads: list.map(h => (h.late ? 'Late ' : '') + h.name) }) }
}
