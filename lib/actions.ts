'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import sharp from 'sharp'
import { db, type Tx } from './db'
import { getMe, startSession, endSession, tooMany, ip, type Me } from './auth'
import { hashPassword, checkPassword, cleanPhone } from './password'
import { canEdit, isOwner, publicId, type Horse } from './data'
import { ageOn, SHOW_CLASSES, SHOW_RESULTS, damApprover, MIN_MARE_DAYS, MIN_STALLION_DAYS, nameKey, days, ownerOn, parentProblem, PREGNANCY, sireApprover, today, tooClose, type Birth, type Owned } from './rules'
import { COLOURS, UNKNOWN } from './colours'

export type State = { error?: string; ok?: string }
/** A message meant for the person who sent the form. */
class Say extends Error {}
type Result = { to?: string; ok?: string }

async function run(work: () => Promise<Result>): Promise<State> {
  let r: Result
  try { r = await work() } catch (e) {
    if (e instanceof Say) return { error: e.message }
    if ((e as { constraint_name?: string }).constraint_name === 'horses_microchip_key') return { error: 'This microchip already belongs to another horse in the register.' }
    console.error(e)
    return { error: 'Something went wrong and nothing was saved. Please try again.' }
  }
  revalidatePath('/', 'layout')
  if (r.to) redirect(r.to)
  return { ok: r.ok }
}
async function member(): Promise<Me> {
  const me = await getMe()
  if (!me) throw new Say('Please log in first.')
  if (me.status !== 'active') throw new Say('Admin has not approved your account yet. You can look around until then.')
  return me
}
async function admin(): Promise<Me> {
  const me = await member()
  if (me.role !== 'admin') throw new Say('Only admin can do this.')
  return me
}
const text = (f: FormData, k: string, max = 60) => String(f.get(k) ?? '').trim().replace(/\s+/g, ' ').slice(0, max)
const num = (f: FormData, k: string) => { const n = Number(f.get(k)); return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : 0 }
function date(f: FormData, k: string) {
  const v = text(f, k)
  if (!v) return null
  if (!/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v) throw new Say('Enter a valid date.')
  if (v > today()) throw new Say('The date cannot be in the future.')
  if (v < '1900-01-01') throw new Say('That date is too long ago.')
  return v
}
function year(v: string) {
  if (!v) return null
  if (!/^\d{4}$/.test(v) || +v < 1900 || +v > +today().slice(0, 4)) throw new Say('Enter the birth year as four digits, such as 2015.')
  // The middle of the year, but never a day that has not come yet.
  return [v + '-07-01', today()].sort()[0]
}
function colour(f: FormData) {
  const id = text(f, 'colour'), typed = text(f, 'colour_name', 30)
  if (!COLOURS.some(c => c.id === id)) throw new Say('Choose the colour.')
  if (id === 'other' && !typed) throw new Say('Type the colour.')
  return { colour: id, colour_name: id === 'other' ? typed : '' }
}
const parentColour = (v: string) => COLOURS.some(c => c.id === v && c.id !== 'other') ? v : UNKNOWN
const log = (t: Tx, me: Me, horse: number | null, what: string) => t`insert into history (person_id, horse_id, what) values (${me.id}, ${horse}, ${what})`
async function lockHorse(t: Tx, id: number) {
  await t`select 1 from horses where id = ${id} for update`
  const [h] = await t<Horse[]>`select * from horse_now where id = ${id}`
  if (!h) throw new Say('This horse is not in the register.')
  return h
}
const owners = (t: Tx, id: number) => t<Owned[]>`select person_id, from_date from ownerships where horse_id = ${id} order by seq`

/* Accounts */

export async function register(_: State, f: FormData) {
  return run(async () => {
    const name = text(f, 'name'), farm = text(f, 'farm'), place = text(f, 'place'), phone = cleanPhone(text(f, 'phone')), pw = String(f.get('password') ?? '')
    if (!name || !place) throw new Say('Enter your name and your village or city.')
    if (!phone) throw new Say('Enter a 10-digit Indian mobile number.')
    if (pw.length < 8 || pw.length > 200) throw new Say('Use a password of at least 8 characters.')
    if (await tooMany('reg:' + await ip(), 10)) throw new Say('Too many tries. Please wait 15 minutes.')
    const [p] = await db()<{ id: number }[]>`insert into people (name, farm, place, phone, password) values (${name}, ${farm}, ${place}, ${phone}, ${await hashPassword(pw)}) on conflict (phone) do nothing returning id`
    if (!p) throw new Say('This mobile number already has an account. Log in instead.')
    await startSession(p.id)
    return { to: '/' }
  })
}
export async function login(_: State, f: FormData) {
  return run(async () => {
    const phone = cleanPhone(text(f, 'phone')), pw = String(f.get('password') ?? '').slice(0, 200)
    if (await tooMany('in:' + phone, 8) || await tooMany('ip:' + await ip(), 40)) throw new Say('Too many tries. Please wait 15 minutes.')
    const [p] = await db()<{ id: number; password: string; status: string }[]>`select id, password, status from people where phone = ${phone}`
    if (!p || !(await checkPassword(pw, p.password))) throw new Say('The mobile number or password is not right.')
    if (p.status === 'blocked') throw new Say('This account is blocked. Please contact admin.')
    await db()`delete from login_attempts where key = ${'in:' + phone}`
    await startSession(p.id)
    return { to: '/' }
  })
}
export async function logout() { await endSession(); revalidatePath('/', 'layout'); redirect('/') }

export async function setMember(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), id = num(f, 'id'), status = text(f, 'status')
    if (id === me.id) throw new Say('You cannot change your own account here.')
    if (status !== 'active' && status !== 'blocked') throw new Say('Choose what to do.')
    await db().begin(async t => {
      const [p] = await t`update people set status = ${status} where id = ${id} and phone is not null returning name`
      if (!p) throw new Say('This member was not found.')
      if (status === 'blocked') await t`delete from sessions where person_id = ${id}`
      await log(t, me, null, `${status === 'active' ? 'Approved' : 'Blocked'} member ${p.name}`)
    })
    return { ok: status === 'active' ? 'Member approved.' : 'Member blocked.' }
  })
}
export async function resetPassword(_: State, f: FormData) {
  return run(async () => {
    const me = await admin(), id = num(f, 'id'), pw = String(f.get('password') ?? '')
    if (pw.length < 8 || pw.length > 200) throw new Say('Use a password of at least 8 characters.')
    const hashed = await hashPassword(pw)
    await db().begin(async t => {
      const [p] = await t`update people set password = ${hashed} where id = ${id} and phone is not null returning name`
      if (!p) throw new Say('This member was not found.')
      await t`delete from sessions where person_id = ${id}`
      await log(t, me, null, `Set a new password for ${p.name}`)
    })
    return { ok: 'New password set. Tell it to the member yourself.' }
  })
}

/* Horses */

type NewHorse = Birth & { name: string; sex: 'male' | 'female'; colour: string; colour_name?: string; markings?: string; microchip?: string | null; owner: number | null; from: string | null; hold: string | null }
async function insertHorse(t: Tx, me: Me, h: NewHorse) {
  const [r] = await t<{ id: number }[]>`insert into horses (name, name_key, sex, born, born_year_only, colour, colour_name, markings, microchip, listed_by, hold)
    values (${h.name}, ${nameKey(h.name)}, ${h.sex}, ${h.born}, ${h.born_year_only}, ${h.colour}, ${h.colour_name ?? ''}, ${h.markings ?? ''}, ${h.microchip || null}, ${me.id}, ${h.hold}) returning id`
  await t`insert into ownerships (horse_id, person_id, from_date) values (${r.id}, ${h.owner}, ${h.from})`
  await log(t, me, r.id, 'Added ' + h.name)
  return r.id
}
/** An owner who is not a member: reuse the same name and place, else add one. No name = not known. */
async function outsider(t: Tx, name: string, place: string) {
  if (!name) return null
  const all = await t<{ id: number; name: string; place: string }[]>`select id, name, place from people where phone is null and lower(left(name, 1)) = lower(left(${name}, 1))`
  const found = all.find(p => nameKey(p.name) === nameKey(name) && nameKey(p.place) === nameKey(place))
  return found?.id ?? (await t<{ id: number }[]>`insert into people (name, place, status) values (${name}, ${place}, 'active') returning id`)[0].id
}
async function duplicateOf(t: Tx, name: string, sex: string, born: string | null) {
  const [d] = await t<{ id: number; name: string }[]>`select id, name from horses where name_key = ${nameKey(name)} and sex = ${sex}
    ${born ? t`and (born is null or extract(year from born) = ${+born.slice(0, 4)})` : t``} order by id limit 1`
  return d ? `Possible duplicate of ${d.name} (${publicId(d.id)}).` : null
}
type Parent = Birth & { id: number; name: string; add?: () => Promise<number> }
/** Reads a sire or dam field: a listed horse, a new one to add, or nothing. */
async function readParent(t: Tx, me: Me, f: FormData, k: string, sex: 'male' | 'female'): Promise<Parent | null> {
  const v = text(f, k)
  if (!v) return null
  if (v !== 'new') {
    const [h] = await t<Horse[]>`select * from horse_now where id = ${num(f, k)} and sex = ${sex}`
    if (!h || (h.hold && h.listed_by !== me.id && me.role !== 'admin')) throw new Say('Choose the horse from the list again.')
    return h
  }
  const name = text(f, k + '_name', 40)
  if (!nameKey(name)) throw new Say(`Enter the name of the ${sex === 'male' ? 'stallion' : 'mare'}.`)
  const born = year(text(f, k + '_year')), owner = text(f, k + '_owner'), place = text(f, k + '_place')
  return { id: 0, name, born, born_year_only: !!born, add: async () => insertHorse(t, me, {
    name, sex, born, born_year_only: !!born, colour: parentColour(text(f, k + '_colour')), owner: await outsider(t, owner, place), from: null, hold: await duplicateOf(t, name, sex, born) }) }
}
async function link(t: Tx, me: Me, foal: Birth & { id: number }, role: 'sire' | 'dam', p: Parent, covered: string | null, toAdmin = false) {
  const parent = p.add ? await p.add() : p.id
  if (parent === foal.id) throw new Say('A horse cannot be its own parent.')
  // A horse whose birth is not known could otherwise close a loop in the tree.
  const [loop] = await t`with recursive up(id) as (select ${parent}::int union select g.parent_id from parentage g join up on g.foal_id = up.id) select 1 from up where id = ${foal.id}`
  if (loop) throw new Say(`${p.name} is already a descendant of this horse, so it cannot be its parent.`)
  const own = await owners(t, parent)
  let by = toAdmin ? null : role === 'sire' ? sireApprover(own, foal, covered) : damApprover(own, foal)
  // Admin records old bloodlines whose owners are not members, so nobody else could confirm them.
  if (me.role === 'admin' && !toAdmin && !(by && (await t`select 1 from people where id = ${by} and phone is not null`).length)) by = me.id
  const ok = by === me.id
  await t`insert into parentage (foal_id, role, parent_id, status, approver_id, covered_on, decided_at) values (${foal.id}, ${role}, ${parent}, ${ok ? 'verified' : 'pending'}, ${by}, ${covered}, ${ok ? new Date() : null})
    on conflict (foal_id, role) do update set parent_id = excluded.parent_id, status = excluded.status, approver_id = excluded.approver_id, covered_on = excluded.covered_on, decided_at = excluded.decided_at`
  await log(t, me, foal.id, `Named ${p.name} (${publicId(parent)}) as ${role}`)
  return { parent, ok }
}
async function crowded(t: Tx, dam: Parent, foal: Birth, foalId = 0) {
  if (!dam.id) return null
  const others = await t<(Birth & { name: string })[]>`select h.name, h.born, h.born_year_only from parentage g join horses h on h.id = g.foal_id where g.parent_id = ${dam.id} and g.status <> 'rejected' and h.id <> ${foalId}`
  const o = others.find(x => tooClose(x, foal))
  return o ? `${dam.name} already has a foal, ${o.name}, born less than 11 months apart.` : null
}
function birth(f: FormData): Birth {
  const day = date(f, 'born')
  return day ? { born: day, born_year_only: false } : (b => ({ born: b, born_year_only: !!b }))(year(text(f, 'year')))
}
const chip = (f: FormData) => {
  const c = text(f, 'chip', 30).replace(/[\s-]/g, '').toUpperCase()
  if (c && !/^[0-9A-Z]{9,20}$/.test(c)) throw new Say('Check the microchip number. It usually has 15 digits.')
  return c || null
}

export async function addHorse(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), name = text(f, 'name', 40), sex = f.get('sex') === 'female' ? 'female' : 'male', other = f.get('whose') === 'other'
    if (!nameKey(name)) throw new Say('Enter the name of the horse.')
    const coat = colour(f), b = birth(f), covered = date(f, 'covered'), microchip = chip(f), ownerName = text(f, 'owner'), place = text(f, 'place')
    if (other && !ownerName) throw new Say("Enter the owner's name.")
    if (!other && !b.born) throw new Say('Enter the date of birth or the birth year.')
    const hasReport = f.get('dna') === 'yes', report = hasReport ? await readFile(f, 'report', true) : null, photo = await readFile(f, 'photo', false)
    if (hasReport && !report) throw new Say('Attach the DNA report, or choose No.')
    const id = await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)` // one add at a time, so two people cannot add the same horse together
      const sire = await readParent(t, me, f, 'sire', 'male'), dam = await readParent(t, me, f, 'dam', 'female')
      const bad = parentProblem(b, sire, dam, covered)
      if (bad) throw new Say(bad)
      const [twin] = sire?.id && dam?.id && b.born && !b.born_year_only ? await t<{ id: number; name: string }[]>`select h.id, h.name from horses h join parentage s on s.foal_id = h.id and s.parent_id = ${sire.id} join parentage d on d.foal_id = h.id and d.parent_id = ${dam.id} where h.born = ${b.born}` : []
      const hold = twin ? `Possible duplicate of ${twin.name} (${publicId(twin.id)}).` : await duplicateOf(t, name, sex, b.born) ?? (dam && await crowded(t, dam, b))
      const id = await insertHorse(t, me, { ...b, name, sex, ...coat, markings: text(f, 'markings', 200), microchip, hold,
        owner: other ? await outsider(t, ownerName, place) : me.id, from: other || b.born_year_only ? null : b.born })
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
      if (photo) await saveFile(t, me, id, 'photo', photo)
      if (report) { await saveFile(t, me, id, 'dna', report); await t`update horses set dna = 'sent' where id = ${id}` }
      return id
    })
    return { to: '/horse/' + id }
  })
}

export async function addParent(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), role = f.get('role') === 'dam' ? 'dam' : 'sire', covered = role === 'sire' ? date(f, 'covered') : null
    await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)`
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      const [old] = await t`select 1 from parentage where foal_id = ${id} and role = ${role} and status <> 'rejected'`
      if (old) throw new Say(`The ${role} is already recorded. Ask admin if it is wrong.`)
      const p = await readParent(t, me, f, 'parent', role === 'sire' ? 'male' : 'female')
      if (!p) throw new Say('Choose a horse, or add one that is not in the list.')
      const bad = parentProblem(h, role === 'sire' ? p : null, role === 'dam' ? p : null, covered)
      if (bad) throw new Say(bad)
      await link(t, me, h, role, p, covered, role === 'dam' && !!(await crowded(t, p, h, id)))
      if (h.dna === 'verified') await t`update horses set dna = 'sent' where id = ${id}` // the report must be checked against the new parent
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
      if (bad) throw new Say(bad)
      for (const k of await t<(Horse & { role: string })[]>`select h.*, g.role from parentage g join horse_now h on h.id = g.foal_id where g.parent_id = ${id} and g.status <> 'rejected'`) {
        const no = parentProblem(k, k.role === 'sire' ? { name, ...b } : null, k.role === 'dam' ? { name, ...b } : null, null)
        if (no) throw new Say(`This birth date does not fit its foal ${k.name}. ${no}`)
      }
      await t`update horses set name = ${name}, name_key = ${nameKey(name)}, born = ${b.born}, born_year_only = ${b.born_year_only}, colour = ${coat.colour}, colour_name = ${coat.colour_name}, markings = ${text(f, 'markings', 200)}, microchip = ${microchip} where id = ${id}`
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

export async function setInFoal(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), covered = date(f, 'covered')
    if (!covered) throw new Say('Enter the covering date.')
    if (days(covered, today()) > 400) throw new Say('That covering was more than 13 months ago. Add the foal instead.')
    await db().begin(async t => {
      await t`select pg_advisory_xact_lock(1)`
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      if (h.sex !== 'female') throw new Say('Only a mare or filly can be in foal.')
      const age = ageOn(h, covered)
      if (age !== null && age < MIN_MARE_DAYS) throw new Say(`${h.name} was under 30 months old on that date.`)
      const s = await readParent(t, me, f, 'stallion', 'male')
      if (!s) throw new Say('Choose the stallion.')
      const sAge = ageOn(s, covered)
      if (sAge !== null && sAge < MIN_STALLION_DAYS) throw new Say(`${s.name} was too young on that date.`)
      const stallion = s.add ? await s.add() : s.id, by = ownerOn(await owners(t, stallion), covered), status = by === me.id ? 'verified' : 'pending'
      await t`insert into pregnancies values (${id}, ${stallion}, ${covered}, ${status}, ${by}) on conflict (mare_id) do update set stallion_id = excluded.stallion_id, covered_on = excluded.covered_on, status = excluded.status, approver_id = excluded.approver_id`
      await log(t, me, id, `In foal to ${s.name} (${publicId(stallion)}), covered ${covered}`)
    })
    return { to: '/horse/' + id }
  })
}
export async function clearInFoal(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    await db().begin(async t => {
      if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
      await t`delete from pregnancies where mare_id = ${id}`
      await log(t, me, id, 'Removed in foal')
    })
    return { to: '/horse/' + id }
  })
}

export async function addShow(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), show = text(f, 'show', 80), place = text(f, 'place'), cls = text(f, 'class'), result = text(f, 'result'), y = num(f, 'year')
    if (!show) throw new Say('Enter the name of the show.')
    if (y < 1950 || y > +today().slice(0, 4)) throw new Say('Enter the year of the show as four digits, such as 2023.')
    if (!SHOW_CLASSES.includes(cls) || !SHOW_RESULTS.includes(result)) throw new Say('Choose the class and the result.')
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      if (h.born && y < +h.born.slice(0, 4)) throw new Say(`${h.name} was not born yet in ${y}.`)
      const [r] = await t`insert into shows (horse_id, show, place, year, class, result, status, added_by) values (${id}, ${show}, ${place}, ${y}, ${cls}, ${result}, ${me.role === 'admin' ? 'verified' : 'pending'}, ${me.id}) on conflict do nothing returning 1`
      if (!r) throw new Say('This show and class are already recorded for this horse.')
      await log(t, me, id, `Added show record: ${result}, ${cls}, ${show} ${y}`)
    })
    return { ok: me.role === 'admin' ? 'Show record added.' : 'Show record added. It shows as not verified until admin checks it.' }
  })
}
export async function removeShow(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    await db().begin(async t => {
      if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
      const [r] = await t`delete from shows where id = ${num(f, 'show')} and horse_id = ${id} returning show, year, class, result`
      if (r) await log(t, me, id, `Removed show record: ${r.result}, ${r.class}, ${r.show} ${r.year}`)
    })
    return { ok: 'Show record removed.' }
  })
}

export async function sendTransfer(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), phone = cleanPhone(text(f, 'phone'))
    if (!phone) throw new Say("Enter the new owner's 10-digit mobile number.")
    if (await tooMany('move:' + me.id, 20)) throw new Say('Too many tries. Please wait 15 minutes.')
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!isOwner(me, h)) throw new Say('Only the current owner can transfer this horse.')
      const [to] = await t<{ id: number; name: string }[]>`select id, name from people where phone = ${phone} and status = 'active'`
      if (!to) throw new Say('No approved member has this number. Ask the new owner to register first.')
      if (to.id === me.id) throw new Say('This horse is already yours.')
      await t`insert into transfers (horse_id, from_id, to_id) values (${id}, ${me.id}, ${to.id}) on conflict (horse_id) do update set to_id = excluded.to_id, from_id = excluded.from_id, created_at = now()`
      await log(t, me, id, 'Transfer sent to ' + to.name)
    })
    return { to: '/horse/' + id }
  })
}
export async function cancelTransfer(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    await db().begin(async t => {
      const [x] = await t`delete from transfers where horse_id = ${id} and from_id = ${me.id} returning 1`
      if (x) await log(t, me, id, 'Transfer cancelled')
    })
    return { ok: 'Transfer cancelled.' }
  })
}
export async function claimHorse(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse')
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (h.owner_member || h.hold) throw new Say('This horse cannot be claimed.')
      const [c] = await t`insert into claims values (${id}, ${me.id}) on conflict do nothing returning 1`
      if (!c) throw new Say('A claim for this horse is already with admin.')
      await log(t, me, id, 'Claimed as owner')
    })
    return { ok: 'Sent. Admin will check it and may ask for papers.' }
  })
}

/* Approvals */

export async function decide(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), what = text(f, 'what'), id = num(f, 'id'), yes = f.get('answer') === 'yes', isAdmin = me.role === 'admin'
    const gone = () => new Say('This was already answered. Refresh the page.')
    await db().begin(async t => {
      const mine = isAdmin ? t`(approver_id = ${me.id} or approver_id is null or approver_id in (select id from people where phone is null))` : t`approver_id = ${me.id}`
      if (what === 'sire' || what === 'dam') {
        const [r] = await t`update parentage set status = ${yes ? 'verified' : 'rejected'}, approver_id = ${me.id}, decided_at = now() where foal_id = ${id} and role = ${what} and parent_id = ${num(f, 'parent')} and status = 'pending' and ${mine} returning 1`
        if (!r) throw gone()
        return log(t, me, id, `${yes ? 'Verified' : 'Rejected'} the ${what}`)
      }
      if (what === 'foal') {
        const stallion = num(f, 'parent'), covered = text(f, 'covered')
        const [r] = yes ? await t`update pregnancies set status = 'verified', approver_id = ${me.id} where mare_id = ${id} and stallion_id = ${stallion} and covered_on = ${covered} and status = 'pending' and ${mine} returning 1`
          : await t`delete from pregnancies where mare_id = ${id} and stallion_id = ${stallion} and covered_on = ${covered} and status = 'pending' and ${mine} returning 1`
        if (!r) throw gone()
        return log(t, me, id, `${yes ? 'Verified' : 'Rejected'} in foal`)
      }
      if (what === 'transfer') {
        const h = await lockHorse(t, id)
        const [r] = await t<{ from_id: number }[]>`delete from transfers where horse_id = ${id} and to_id = ${me.id} returning from_id`
        if (!r || r.from_id !== h.owner_id) throw gone()
        if (yes) await t`insert into ownerships (horse_id, person_id, from_date) values (${id}, ${me.id}, ${today()})`
        return log(t, me, id, yes ? 'Accepted the transfer' : 'Declined the transfer')
      }
      if (!isAdmin) throw new Say('Only admin can do this.')
      if (what === 'show') {
        const [r] = yes ? await t`update shows set status = 'verified' where id = ${id} and status = 'pending' returning horse_id, show, year` : await t`delete from shows where id = ${id} and status = 'pending' returning horse_id, show, year`
        if (!r) throw gone()
        return log(t, me, r.horse_id, `${yes ? 'Verified' : 'Rejected'} show record: ${r.show} ${r.year}`)
      }
      const h = await lockHorse(t, id)
      if (what === 'hold') {
        if (!h.hold) throw gone()
        if (yes) await t`update horses set hold = null where id = ${id}`
        else await t`delete from horses where id = ${id}`
        return log(t, me, id, yes ? 'Made public' : `Removed entry ${h.name}: ${h.hold}`)
      }
      if (what === 'claim') {
        const [c] = await t<{ person_id: number }[]>`delete from claims where horse_id = ${id} returning person_id`
        if (!c || h.owner_member) throw gone()
        if (yes) {
          await t`update ownerships set person_id = ${c.person_id} where seq = (select max(seq) from ownerships where horse_id = ${id})`
          await t`update parentage set approver_id = ${c.person_id} where parent_id = ${id} and status = 'pending' and approver_id is not distinct from ${h.owner_id}`
          await t`update pregnancies set approver_id = ${c.person_id} where stallion_id = ${id} and status = 'pending' and approver_id is not distinct from ${h.owner_id}`
        }
        return log(t, me, id, yes ? `Approved the ownership claim. Owner was ${h.owner_name ?? 'not known'}` : 'Refused the ownership claim')
      }
      if (what === 'dna') {
        const to = ({ yes: 'verified', mismatch: 'mismatch', no: 'none' } as const)[text(f, 'answer') as 'yes' | 'mismatch' | 'no']
        const [file] = await t<{ id: string }[]>`select id from files where horse_id = ${id} and kind = 'dna' order by created_at desc limit 1`
        if (!to || h.dna !== 'sent' || !file || file.id !== text(f, 'file')) throw gone()
        await t`update horses set dna = ${to} where id = ${id}`
        return log(t, me, id, 'DNA report: ' + to)
      }
      throw new Say('Choose what to do.')
    })
    return { ok: 'Saved.' }
  })
}

/* Photos and DNA reports */

type Upload = { mime: string; data: Buffer; thumb?: Buffer; width?: number; height?: number }
async function readFile(f: FormData, k: string, pdf: boolean): Promise<Upload | null> {
  const x = f.get(k)
  if (!(x instanceof File) || !x.size) return null
  if (x.size > 4e6) throw new Say('This file is too large. Use one under 4 MB.')
  const raw = Buffer.from(await x.arrayBuffer())
  if (pdf && raw.subarray(0, 5).toString() === '%PDF-') return { mime: 'application/pdf', data: raw }
  try {
    // Re-saving removes hidden details such as the place where the photo was taken.
    const img = sharp(raw, { limitInputPixels: 5e7 }).rotate().flatten({ background: '#fff' })
    const [full, thumb] = await Promise.all([
      img.clone().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toBuffer({ resolveWithObject: true }),
      pdf ? undefined : img.clone().resize(640, 800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 74 }).toBuffer(),
    ])
    return { mime: 'image/jpeg', data: full.data, thumb, width: full.info.width, height: full.info.height }
  } catch { throw new Say(pdf ? 'Attach the report as a photo or PDF.' : 'This file is not a photo we can open. Try a JPG or PNG.') }
}
const saveFile = (t: Tx, me: Me, horse: number, kind: 'photo' | 'dna', u: Upload) => t`insert into files (horse_id, kind, mime, data, thumb, width, height, added_by) values (${horse}, ${kind}, ${u.mime}, ${u.data}, ${u.thumb ?? null}, ${u.width ?? null}, ${u.height ?? null}, ${me.id})`

export async function addFile(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), kind = f.get('kind') === 'dna' ? 'dna' : 'photo'
    const u = await readFile(f, 'file', kind === 'dna')
    if (!u) throw new Say('Choose a file first.')
    await db().begin(async t => {
      const h = await lockHorse(t, id)
      if (!canEdit(me, h)) throw new Say('Only the owner can do this.')
      const [n] = await t<{ n: number }[]>`select count(*)::int as n from files where horse_id = ${id} and kind = ${kind}`
      if (kind === 'photo' && n.n >= 12) throw new Say('A horse can have 12 photos. Remove one first.')
      if (kind === 'dna' && h.dna === 'verified') throw new Say('The DNA of this horse is already verified.')
      await saveFile(t, me, id, kind, u)
      if (kind === 'dna') await t`update horses set dna = 'sent' where id = ${id}`
      await log(t, me, id, kind === 'dna' ? 'Sent a DNA report' : 'Added a photo')
    })
    return { ok: kind === 'dna' ? 'Report sent. Admin will check it.' : 'Photo added.' }
  })
}
export async function removePhoto(_: State, f: FormData) {
  return run(async () => {
    const me = await member(), id = num(f, 'horse'), file = text(f, 'file')
    if (!/^[0-9a-f-]{36}$/.test(file)) throw new Say('This photo was not found.')
    await db().begin(async t => {
      if (!canEdit(me, await lockHorse(t, id))) throw new Say('Only the owner can do this.')
      await t`delete from files where id = ${file} and horse_id = ${id} and kind = 'photo'`
      await log(t, me, id, 'Removed a photo')
    })
    return { ok: 'Photo removed.' }
  })
}
