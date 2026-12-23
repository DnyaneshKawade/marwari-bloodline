import 'server-only'
import { publicId } from '../domain/access'
import { type Birth, type Owned, damApprover, nameKey, sireApprover, tooClose } from '../domain/breeding'
import type { Whereabouts } from '../domain/places'
import { canStand, rupees } from '../domain/stud'
import type { Horse, Me } from '../domain/types'
import type { Tx } from './db'
import { Say, num, parentColour, type stud, text, year } from './form'

/** about: the member an admin did something with. */
export const log = (t: Tx, me: Pick<Me, 'id'>, horse: number | null, what: string, about: number | null = null) => t`insert into history (person_id, horse_id, what, about_id) values (${me.id}, ${horse}, ${what}, ${about})`

export async function lockHorse(t: Tx, id: number) {
  await t`select 1 from horses where id = ${id} for update`
  const [h] = await t<Horse[]>`select * from horse_now where id = ${id}`
  if (!h) throw new Say('This horse is not in the register.')
  return h
}

export const owners = (t: Tx, id: number) => t<Owned[]>`select person_id, from_date from ownerships where horse_id = ${id} order by seq`

export type NewHorse = Birth & { name: string; sex: 'male' | 'female'; gelding?: boolean; late?: boolean; colour: string; colour_name?: string; markings?: string; about?: string; height?: number | null; measured_on?: string | null; microchip?: string | null; owner: number | null; from: string | null; hold: string | null; breeder?: number | null }

export async function insertHorse(t: Tx, me: Me, h: NewHorse) {
  const [r] = await t<{ id: number }[]>`insert into horses (name, name_key, sex, gelding, late, born, born_year_only, colour, colour_name, markings, about, height, measured_on, microchip, listed_by, hold, breeder_id)
    values (${h.name}, ${nameKey(h.name)}, ${h.sex}, ${!!h.gelding}, ${!!h.late}, ${h.born}, ${h.born_year_only}, ${h.colour}, ${h.colour_name ?? ''}, ${h.markings ?? ''}, ${h.about ?? ''}, ${h.height ?? null}, ${h.measured_on ?? null}, ${h.microchip || null}, ${me.id}, ${h.hold}, ${h.breeder ?? null}) returning id`
  await t`insert into ownerships (horse_id, person_id, from_date) values (${r.id}, ${h.owner}, ${h.from})`
  await log(t, me, r.id, 'Added ' + h.name)
  return r.id
}

/** The one place where a horse is put at stud or taken off, so the age rule always holds. */
export async function setStud(t: Tx, me: Me, h: Birth & { id: number; name: string; sex: string; gelding: boolean; late?: boolean }, s: ReturnType<typeof stud>) {
  if (s.at_stud && !canStand(h)) throw h.sex === 'male' && !h.gelding && !h.late ? new Say('{name} is too young for stud service. A colt can be offered from about two years.', { name: h.name }) : new Say('Only a stallion or colt can be offered for stud service.')
  await t`update horses set ${t(s)} where id = ${h.id}`
  await log(t, me, h.id, s.at_stud ? `At stud, covering charge ${s.stud_fee ? rupees(s.stud_fee) : 'on request'}` : 'Not at stud')
}

/** An owner who is not a member: reuse the same name and place, else add one. No name = not known. */
export async function outsider(t: Tx, name: string, at: { place: string } & Partial<Whereabouts>) {
  if (!name) return null
  const all = await t<{ id: number; name: string; place: string }[]>`select id, name, place from people where phone is null and lower(left(name, 1)) = lower(left(${name}, 1))`
  const found = all.find(p => nameKey(p.name) === nameKey(name) && nameKey(p.place) === nameKey(at.place))
  return found?.id ?? (await t<{ id: number }[]>`insert into people ${t({ ...at, name, status: 'active' })} returning id`)[0].id
}

/** The breeder chosen in a horse form. "now" is the one on record, kept when its name is sent back unchanged. */
export async function breederOf(t: Tx, f: FormData, owner: number | null, now?: { id: number; name: string } | null) {
  const choice = text(f, 'breeder')
  if (choice === 'same') return owner
  if (choice !== 'other') return null
  const name = text(f, 'breeder_name', 60), place = text(f, 'breeder_place', 80)
  if (!name) throw new Say("Enter the breeder's name.")
  return now && !place && name === now.name ? now.id : outsider(t, name, { place })
}

/** With a verified dam and no breeder on record, the breeder is the owner of the dam on the day of birth. A breeder somebody entered is never changed. */
export async function breederFromDam(t: Tx, me: Me, foal: number) {
  const [f] = await t<(Birth & { dam: number })[]>`select h.born, h.born_year_only, g.parent_id as dam from horses h join parentage g on g.foal_id = h.id and g.role = 'dam' and g.status = 'verified' where h.id = ${foal} and h.breeder_id is null`
  const breeder = f && damApprover(await owners(t, f.dam), f)
  if (!breeder) return
  await t`update horses set breeder_id = ${breeder} where id = ${foal}`
  await log(t, me, foal, 'Breeder taken from the owner of the dam at birth')
}

export async function duplicateOf(t: Tx, name: string, sex: string, born: string | null) {
  const [d] = await t<{ id: number; name: string }[]>`select id, name from horses where (name_key = ${nameKey(name)} or sound = sound_key(${name})) and sex = ${sex}
    ${born ? t`and (born is null or extract(year from born) = ${+born.slice(0, 4)})` : t``} order by id limit 1`
  return d ? `Possible duplicate of ${d.name} (${publicId(d.id)}).` : null
}

export type Parent = Birth & { id: number; name: string; add?: () => Promise<number> }

/** Reads a sire or dam field: a listed horse, a new one to add, or nothing. */
export async function readParent(t: Tx, me: Me, f: FormData, k: string, sex: 'male' | 'female'): Promise<Parent | null> {
  const v = text(f, k)
  if (!v) return null
  if (v !== 'new') {
    const [h] = await t<Horse[]>`select * from horse_now where id = ${num(f, k)} and sex = ${sex}`
    if (!h || (h.hold && h.listed_by !== me.id && me.role !== 'admin')) throw new Say('Choose the horse from the list again.')
    return h
  }
  const name = text(f, k + '_name', 40)
  if (!nameKey(name)) throw new Say(sex === 'male' ? 'Enter the name of the stallion.' : 'Enter the name of the mare.')
  const born = year(text(f, k + '_year')), owner = text(f, k + '_owner'), place = text(f, k + '_place', 160)
  return { id: 0, name, born, born_year_only: !!born, add: async () => insertHorse(t, me, {
    name, sex, born, born_year_only: !!born, colour: parentColour(text(f, k + '_colour')), owner: await outsider(t, owner, { place, address: place }), from: null, hold: await duplicateOf(t, name, sex, born) }) }
}

export async function link(t: Tx, me: Me, foal: Birth & { id: number }, role: 'sire' | 'dam', p: Parent, covered: string | null, toAdmin = false) {
  const parent = p.add ? await p.add() : p.id
  if (parent === foal.id) throw new Say('A horse cannot be its own parent.')
  // A horse whose birth is not known could otherwise close a loop in the tree.
  const [loop] = await t`with recursive up(id) as (select ${parent}::int union select g.parent_id from parentage g join up on g.foal_id = up.id) select 1 from up where id = ${foal.id}`
  if (loop) throw new Say('{name} is already a descendant of this horse, so it cannot be its parent.', { name: p.name })
  const own = await owners(t, parent)
  let by = toAdmin ? null : role === 'sire' ? sireApprover(own, foal, covered) : damApprover(own, foal)
  // Admin records old bloodlines whose owners are not members, so nobody else could confirm them.
  if (me.role === 'admin' && !toAdmin && !(by && (await t`select 1 from people where id = ${by} and phone is not null`).length)) by = me.id
  const ok = by === me.id
  await t`insert into parentage (foal_id, role, parent_id, status, approver_id, covered_on, decided_at) values (${foal.id}, ${role}, ${parent}, ${ok ? 'verified' : 'pending'}, ${by}, ${covered}, ${ok ? new Date() : null})
    on conflict (foal_id, role) do update set parent_id = excluded.parent_id, status = excluded.status, approver_id = excluded.approver_id, covered_on = excluded.covered_on, decided_at = excluded.decided_at`
  if (ok && role === 'dam') await breederFromDam(t, me, foal.id)
  await log(t, me, foal.id, `Named ${p.name} (${publicId(parent)}) as ${role}`)
  return { parent, ok }
}

export async function crowded(t: Tx, dam: Parent, foal: Birth, foalId = 0) {
  if (!dam.id) return null
  const others = await t<(Birth & { name: string })[]>`select h.name, h.born, h.born_year_only from parentage g join horses h on h.id = g.foal_id where g.parent_id = ${dam.id} and g.status <> 'rejected' and h.id <> ${foalId}`
  const o = others.find(x => tooClose(x, foal))
  return o ? `${dam.name} already has a foal, ${o.name}, born less than 11 months apart.` : null
}
