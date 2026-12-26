'use server'
import { canEdit, isOwner, publicId } from '../../domain/access'
import { TYPES, sexOf, type HorseType, damApprover, nameKey, parentProblem, sireApprover, typeProblem } from '../../domain/breeding'
import { canStand, rupees } from '../../domain/stud'
import type { Horse } from '../../domain/types'
import { tooMany } from '../auth'
import { settleSire } from '../coverings'
import { db } from '../db'
import { Say, type State, birth, chip, colour, date, height, member, lines, location, num, run, sale, stud, text } from '../form'
import { breederOf, crowded, duplicateOf, insertHorse, link, lockHorse, log, outsider, owners, readParent, setStud } from '../records'
import { forgetFiles, readFile, saveFile } from '../uploads'

export async function addHorse(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), name = text(f, 'name', 40), type = text(f, 'type') as HorseType, sex = sexOf(type), gelding = type === 'gelding', other = f.get('whose') === 'other'
    if (!nameKey(name)) throw new Say('Enter the name of the horse.')
    if (!Object.hasOwn(TYPES, type)) throw new Say('Choose which it is: stallion, colt, mare, filly or gelding.')
    const coat = colour(f), b = birth(f), tall = height(f, b.born_year_only ? null : b.born), covered = date(f, 'covered'), microchip = chip(f), ownerName = text(f, 'owner'), at = location(f)
    if (!other && !b.born) throw new Say('Enter the date of birth or the birth year.')
    const unfit = typeProblem(type, b)
    if (unfit) throw new Say(unfit)
    const terms = !other && (type === 'stallion' || type === 'colt') ? stud(f) : null
    const hasReport = f.get('dna') === 'yes', report = hasReport ? await readFile(f, 'report', true) : null, photo = await readFile(f, 'photo', false)
    if (hasReport && !report) throw new Say('Attach the DNA report, or choose No.')
    if (me.role !== 'admin' && await tooMany('add:' + me.id, 40)) throw new Say('Too many tries. Please wait 15 minutes.')
    const id = await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)` // one add at a time, so two people cannot add the same horse together
      const sire = await readParent(t, me, f, 'sire', 'male'), dam = await readParent(t, me, f, 'dam', 'female')
      const bad = parentProblem(b, sire, dam, covered)
      if (bad) throw new Say(...bad)
      const [twin] = sire?.id && dam?.id && b.born && !b.born_year_only ? await t<{ id: number; name: string }[]>`select h.id, h.name from horses h join parentage s on s.foal_id = h.id and s.parent_id = ${sire.id} join parentage d on d.foal_id = h.id and d.parent_id = ${dam.id} where h.born = ${b.born}` : []
      const hold = twin ? `Possible duplicate of ${twin.name} (${publicId(twin.id)}).` : await duplicateOf(t, name, sex, b.born) ?? (dam && await crowded(t, dam, b))
      const owner = other ? await outsider(t, ownerName, at) : me.id
      const id = await insertHorse(t, me, { ...b, name, sex, gelding, late: f.get('late') === 'yes', ...coat, markings: text(f, 'markings', 200), about: lines(f, 'about', 2000), ...tall, microchip, hold,
        owner, breeder: await breederOf(t, f, owner), from: other || b.born_year_only ? null : b.born })
      if (terms?.at_stud && f.get('late') !== 'yes') await setStud(t, me, { id, name, sex, gelding, ...b }, terms)
      // Without an owner there is nobody to keep the place for, so it stays with the horse.
      if (other && !owner && at.state) await t`update horses set at_state = ${at.state}, at_district = ${at.district}, at_taluka = ${at.taluka}, at_address = ${at.address}, at_place = ${at.place} where id = ${id}`
      const foal = { id, ...b }
      const s = sire && await link(t, me, foal, 'sire', sire, covered), d = dam && await link(t, me, foal, 'dam', dam, null)
      if (s && d) await settleSire(t, id)
      // The foal is here, so its mare is no longer waiting for it.
      if (d && b.born && !b.born_year_only) await t`delete from pregnancies where mare_id = ${d.parent} and covered_on < ${b.born}`
      if (photo) await saveFile(t, me, { horse: id }, 'photo', photo)
      if (report) { await saveFile(t, me, { horse: id }, 'dna', report); await t`update horses set dna = 'sent' where id = ${id}` }
      return id
    })
    return { to: `/horse/${id}?added` }
  })
}

export async function editHorse(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), name = text(f, 'name', 40), type = text(f, 'type') as HorseType
    if (!nameKey(name)) throw new Say('Enter the name of the horse.')
    if (!Object.hasOwn(TYPES, type)) throw new Say('Choose which it is: stallion, colt, mare, filly or gelding.')
    const coat = colour(f), b = birth(f), tall = height(f, b.born_year_only ? null : b.born), microchip = chip(f), unfit = typeProblem(type, b), sex = sexOf(type), gelding = type === 'gelding'
    if (unfit) throw new Say(unfit)
    const at = location(f), late = f.get('late') === 'yes'
    if (at.address && !at.state) throw new Say('Choose the state.')
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      const changed = name !== h.name || sex !== h.sex || b.born !== h.born || b.born_year_only !== h.born_year_only
      if (changed && me.role !== 'admin') {
        const [v] = await t`select 1 from parentage where status = 'verified' and approver_id is distinct from ${me.id} and (foal_id = ${id} or parent_id = ${id})`
        if (v || h.dna === 'verified') throw new Say('This horse has verified records, so only admin can change its name or birth.')
      }
      if (sex !== h.sex && (await t`select 1 from parentage where parent_id = ${id} and status <> 'rejected' union all select 1 from gaps where ancestor_id = ${id} union all select 1 from pregnancies where mare_id = ${id} or stallion_id = ${id} union all select 1 from coverings where status <> 'rejected' and (mare_id = ${id} or stallion_id = ${id})`).length) throw new Say('This horse already has foals or coverings, so a stallion or colt cannot become a mare or filly, or the other way round.')
      const parents = await t<(Horse & { role: string; covered_on: string | null })[]>`select h.*, g.role, g.covered_on from parentage g join horse_now h on h.id = g.parent_id where g.foal_id = ${id} and g.status <> 'rejected'`
      const s = parents.find(p => p.role === 'sire') ?? null, d = parents.find(p => p.role === 'dam') ?? null
      const bad = parentProblem(b, s, d, s?.covered_on ?? null)
      if (bad) throw new Say(...bad)
      for (const k of await t<(Horse & { role: string })[]>`select h.*, g.role from parentage g join horse_now h on h.id = g.foal_id where g.parent_id = ${id} and g.status <> 'rejected'`) {
        const no = parentProblem(k, k.role === 'sire' ? { name, ...b } : null, k.role === 'dam' ? { name, ...b } : null, null)
        if (no) throw new Say('This birth date does not fit its foal {name}.', { name: k.name })
      }
      const [bred] = await t<{ id: number; name: string }[]>`select p.id, p.name from horses x join people p on p.id = x.breeder_id where x.id = ${id}`
      const breeder = await breederOf(t, f, h.owner_id, bred)
      // The form has these fields only for the owner and admin. Being late, or no stallion any more, ends stud service by itself.
      const terms = f.has('at_stud') && (isOwner(me, h) || me.role === 'admin') ? stud(f) : { at_stud: h.at_stud, stud_fee: h.stud_fee, stud_note: h.stud_note }, male = sex === 'male' && !gelding && !late
      if (male && terms.at_stud && !canStand({ sex, gelding, late, ...b })) throw new Say('{name} is too young for stud service. A colt can be offered from about two years.', { name })
      const at_stud = male && terms.at_stud, stud_fee = at_stud ? terms.stud_fee : null, stud_note = at_stud ? terms.stud_note : ''
      const sell = late ? { for_sale: false, sale_price: null, sale_note: '' } : f.has('for_sale') && (isOwner(me, h) || me.role === 'admin') ? sale(f) : { for_sale: h.for_sale, sale_price: h.sale_price, sale_note: h.sale_note }
      await t`update horses set name = ${name}, name_key = ${nameKey(name)}, born = ${b.born}, born_year_only = ${b.born_year_only}, colour = ${coat.colour}, colour_name = ${coat.colour_name}, markings = ${text(f, 'markings', 200)}, about = ${lines(f, 'about', 2000)}, height = ${tall.height}, measured_on = ${tall.measured_on}, microchip = ${microchip}, at_state = ${at.state}, at_district = ${at.district}, at_taluka = ${at.taluka}, at_address = ${at.address}, at_place = ${at.place}, breeder_id = ${breeder}, sex = ${sex}, gelding = ${gelding}, late = ${late}, at_stud = ${at_stud}, stud_fee = ${stud_fee}, stud_note = ${stud_note}, ${t(sell)} where id = ${id}`
      if (at_stud !== h.at_stud || stud_fee !== h.stud_fee || stud_note !== h.stud_note) await log(t, me, id, at_stud ? `At stud, covering charge ${stud_fee ? rupees(stud_fee) : 'on request'}` : 'Not at stud')
      if (sell.for_sale !== h.for_sale || sell.sale_price !== h.sale_price) await log(t, me, id, sell.for_sale ? `For sale, price ${sell.sale_price ? rupees(sell.sale_price) : 'on request'}` : 'Not for sale')
      if (late !== h.late) await log(t, me, id, late ? 'Marked as late' : 'No longer marked as late')
      if (late) await t`delete from pregnancies where mare_id = ${id}`
      // A new birth date can change who had to approve the parents.
      if (b.born !== h.born || b.born_year_only !== h.born_year_only) for (const p of parents) {
        const own = await owners(t, p.id), by = p.role === 'sire' ? sireApprover(own, b, p.covered_on) : damApprover(own, b)
        await t`update parentage set approver_id = ${by} where foal_id = ${id} and role = ${p.role} and status = 'pending'`
      }
      await log(t, me, id, `Edited details${breeder === (bred?.id ?? null) ? '' : `, breeder was ${bred?.name ?? 'not known'}`}${changed ? `: was ${h.name}, born ${h.born ?? 'not known'}` : ''}`)
    })
    return { to: '/horse/' + id }
  })
}

/** For a horse listed by mistake. Foals would lose a parent, so a horse that has any stays. */
export async function removeHorse(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    const files = await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)`
      const h = await lockHorse(t, id)
      if (!canEdit(me, h) || f.get('sure') !== 'yes') throw new Say('Only the owner can do this.')
      if ((await t`select 1 from parentage where parent_id = ${id} and status <> 'rejected' union all select 1 from gaps where ancestor_id = ${id} union all select 1 from pregnancies where stallion_id = ${id} union all select 1 from coverings where status = 'verified' and (mare_id = ${id} or stallion_id = ${id})`).length) throw new Say('This horse has foals or coverings in the register, so it cannot be removed.')
      const kept = await t<{ id: string; stored: boolean }[]>`select id, stored from files where horse_id = ${id}`
      await t`delete from horses where id = ${id}`
      await log(t, me, id, `Removed ${h.name}, born ${h.born ?? 'not known'}, owner ${h.owner_name ?? 'not known'}`)
      return kept
    })
    await forgetFiles(files)
    return { to: '/farm/' + me.id }
  })
}
