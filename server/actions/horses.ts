'use server'
import { canEdit, publicId } from '../../domain/access'
import { PREGNANCY, TYPES, type HorseType, damApprover, days, nameKey, parentProblem, sireApprover, typeProblem } from '../../domain/breeding'
import type { Horse } from '../../domain/types'
import { db } from '../db'
import { Say, type State, birth, chip, colour, date, member, lines, location, num, run, stud, text } from '../form'
import { crowded, duplicateOf, insertHorse, link, lockHorse, log, outsider, owners, readParent, setStud } from '../records'
import { readFile, saveFile } from '../uploads'

export async function addHorse(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), name = text(f, 'name', 40), type = text(f, 'type') as HorseType, sex = type === 'mare' || type === 'filly' ? 'female' : 'male', gelding = type === 'gelding', other = f.get('whose') === 'other'
    if (!nameKey(name)) throw new Say('Enter the name of the horse.')
    if (!Object.hasOwn(TYPES, type)) throw new Say('Choose which it is: stallion, colt, mare, filly or gelding.')
    const coat = colour(f), b = birth(f), covered = date(f, 'covered'), microchip = chip(f), ownerName = text(f, 'owner'), at = location(f)
    if (other && !ownerName) throw new Say("Enter the owner's name.")
    if (!other && !b.born) throw new Say('Enter the date of birth or the birth year.')
    const unfit = typeProblem(type, b)
    if (unfit) throw new Say(unfit)
    const terms = !other && (type === 'stallion' || type === 'colt') ? stud(f) : null
    const hasReport = f.get('dna') === 'yes', report = hasReport ? await readFile(f, 'report', true) : null, photo = await readFile(f, 'photo', false)
    if (hasReport && !report) throw new Say('Attach the DNA report, or choose No.')
    const id = await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)` // one add at a time, so two people cannot add the same horse together
      const sire = await readParent(t, me, f, 'sire', 'male'), dam = await readParent(t, me, f, 'dam', 'female')
      const bad = parentProblem(b, sire, dam, covered)
      if (bad) throw new Say(...bad)
      const [twin] = sire?.id && dam?.id && b.born && !b.born_year_only ? await t<{ id: number; name: string }[]>`select h.id, h.name from horses h join parentage s on s.foal_id = h.id and s.parent_id = ${sire.id} join parentage d on d.foal_id = h.id and d.parent_id = ${dam.id} where h.born = ${b.born}` : []
      const hold = twin ? `Possible duplicate of ${twin.name} (${publicId(twin.id)}).` : await duplicateOf(t, name, sex, b.born) ?? (dam && await crowded(t, dam, b))
      const id = await insertHorse(t, me, { ...b, name, sex, gelding, ...coat, markings: text(f, 'markings', 200), about: lines(f, 'about', 2000), microchip, hold,
        owner: other ? await outsider(t, ownerName, at) : me.id, from: other || b.born_year_only ? null : b.born })
      if (terms?.at_stud) await setStud(t, me, { id, name, sex, gelding, ...b }, terms)
      const foal = { id, ...b }
      const s = sire && await link(t, me, foal, 'sire', sire, covered), d = dam && await link(t, me, foal, 'dam', dam, null)
      // The stallion owner already confirmed this covering, so the foal needs no second approval.
      if (s && d?.ok && b.born && !b.born_year_only) {
        const [p] = await t<{ covered_on: string; approver_id: number | null }[]>`select covered_on, approver_id from pregnancies where mare_id = ${d.parent} and stallion_id = ${s.parent} and status = 'verified'`
        if (p && Math.abs(days(p.covered_on, b.born) - PREGNANCY.usual) < 45) {
          await t`update parentage set status = 'verified', approver_id = ${p.approver_id}, covered_on = ${p.covered_on}, decided_at = now() where foal_id = ${id} and role = 'sire'`
          await t`delete from pregnancies where mare_id = ${d.parent}`
        }
      }
      if (photo) await saveFile(t, me, { horse: id }, 'photo', photo)
      if (report) { await saveFile(t, me, { horse: id }, 'dna', report); await t`update horses set dna = 'sent' where id = ${id}` }
      return id
    })
    return { to: '/horse/' + id }
  })
}

export async function editHorse(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), name = text(f, 'name', 40)
    if (!nameKey(name)) throw new Say('Enter the name of the horse.')
    const coat = colour(f), b = birth(f), microchip = chip(f)
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      const changed = name !== h.name || b.born !== h.born || b.born_year_only !== h.born_year_only
      if (changed && me.role !== 'admin') {
        const [v] = await t`select 1 from parentage where status = 'verified' and approver_id is distinct from ${me.id} and (foal_id = ${id} or parent_id = ${id})`
        if (v || h.dna === 'verified') throw new Say('This horse has verified records, so only admin can change its name or birth.')
      }
      const parents = await t<(Horse & { role: string; covered_on: string | null })[]>`select h.*, g.role, g.covered_on from parentage g join horse_now h on h.id = g.parent_id where g.foal_id = ${id} and g.status <> 'rejected'`
      const s = parents.find(p => p.role === 'sire') ?? null, d = parents.find(p => p.role === 'dam') ?? null
      const bad = parentProblem(b, s, d, s?.covered_on ?? null)
      if (bad) throw new Say(...bad)
      for (const k of await t<(Horse & { role: string })[]>`select h.*, g.role from parentage g join horse_now h on h.id = g.foal_id where g.parent_id = ${id} and g.status <> 'rejected'`) {
        const no = parentProblem(k, k.role === 'sire' ? { name, ...b } : null, k.role === 'dam' ? { name, ...b } : null, null)
        if (no) throw new Say('This birth date does not fit its foal {name}.', { name: k.name })
      }
      const gelding = h.sex === 'male' && !!f.get('gelding')
      await t`update horses set name = ${name}, name_key = ${nameKey(name)}, born = ${b.born}, born_year_only = ${b.born_year_only}, colour = ${coat.colour}, colour_name = ${coat.colour_name}, markings = ${text(f, 'markings', 200)}, about = ${lines(f, 'about', 2000)}, microchip = ${microchip}, gelding = ${gelding}, at_stud = at_stud and not ${gelding}::boolean where id = ${id}`
      // A new birth date can change who had to approve the parents.
      if (b.born !== h.born || b.born_year_only !== h.born_year_only) for (const p of parents) {
        const own = await owners(t, p.id), by = p.role === 'sire' ? sireApprover(own, b, p.covered_on) : damApprover(own, b)
        await t`update parentage set approver_id = ${by} where foal_id = ${id} and role = ${p.role} and status = 'pending'`
      }
      await log(t, me, id, `Edited details${changed ? `: was ${h.name}, born ${h.born ?? 'not known'}` : ''}`)
    })
    return { to: '/horse/' + id }
  })
}
