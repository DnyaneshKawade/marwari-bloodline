import 'server-only'
import { publicId } from '../domain/access'
import { type Birth, damApprover, ownerOn, sireApprover } from '../domain/breeding'
import { UNDO_DAYS, compare, joined, type Entry, type Side } from '../domain/join'
import type { Me } from '../domain/types'
import type { Sql, Tx } from './db'
import { Say, refuse } from './form'
import { log, owners } from './records'

type Row = Record<string, unknown>
/** Everything that changed, so that it can be taken back. Tables hold whole rows as they were; moved holds the keys of rows that only changed hands. */
type Undo = {
  gone: Row; before: Row; after: Row
  owners: { gone: Row[]; kept: Row[]; now: number[] }
  parents: { gone: Row[]; kept: Row[]; now: Row[] }
  dropped: Record<string, Row[]>
  moved: { foals: [number, string][]; files: string[]; covers: string[]; /** Missing in joins made before photos had sides. */ sides?: [string, string][]; shows: number[]; reports: number[]; mares: number[]; asMare: number[]; asStallion: number[]; inFoal: boolean; open: string[]; /** Missing in older joins. */ videos?: number[]; posts?: number[]; /** Ancestors behind an unknown parent: those of the entry that went, those the other one took over, and the horses it stood behind. */ gaps?: { gone: Row[]; taken: string[]; behind: [number, string][] } }
}
const OPEN = ['transfers', 'sales', 'claims']

export const entry = async (t: Sql, id: number) => (await t<Entry[]>`select h.*, x.breeder_id, b.name as breeder, l.name as lister, s.parent_id as sire_id, d.parent_id as dam_id,
    (select string_agg(coalesce(nullif(p.farm, ''), p.name, 'not known') || coalesce(' from ' || o.from_date, ''), ', then ' order by o.seq) from ownerships o left join people p on p.id = o.person_id where o.horse_id = h.id) as owners
  from horse_now h join horses x on x.id = h.id left join people b on b.id = x.breeder_id join people l on l.id = h.listed_by
  left join parentage s on s.foal_id = h.id and s.role = 'sire' left join parentage d on d.foal_id = h.id and d.role = 'dam' where h.id = ${id}`)[0] ?? null

const rowsOf = async (t: Tx, table: string, where: ReturnType<Tx>) => (await t<{ r: Row }[]>`select to_jsonb(x) as r from ${t(table)} x where ${where}`).map(x => x.r)
/** Writes rows back as they were. Only the columns that were saved are named, so a column added later gets its default. */
async function putBack(t: Tx, table: string, rows: Row[]) {
  if (!rows.length) return
  const cols = Object.keys(rows[0]).filter(c => !(table === 'horses' && c === 'sound'))
  await t`insert into ${t(table)} (${t(cols)}) select ${t(cols)} from jsonb_populate_recordset(null::${t(table)}, ${t.json(rows as never)})`
}

/** Sends the open questions about this horse to whoever owned it on the day that counts. Those with admin stay there. */
async function reask(t: Tx, horse: number) {
  const own = await owners(t, horse)
  for (const f of await t<(Birth & { foal_id: number; role: 'sire' | 'dam'; covered_on: string | null })[]>`select g.foal_id, g.role, g.covered_on, f.born, f.born_year_only from parentage g join horses f on f.id = g.foal_id where g.parent_id = ${horse} and g.status = 'pending' and g.approver_id is not null`)
    await t`update parentage set approver_id = ${f.role === 'sire' ? sireApprover(own, f, f.covered_on) : damApprover(own, f)} where foal_id = ${f.foal_id} and role = ${f.role}`
  for (const c of await t<{ mare_id: number; covered_on: string }[]>`select mare_id, covered_on from pregnancies where stallion_id = ${horse} and status = 'pending' and approver_id is not null`)
    await t`update pregnancies set approver_id = ${ownerOn(own, c.covered_on)} where mare_id = ${c.mare_id}`
  for (const c of await t<{ id: number; covered_on: string }[]>`select id, covered_on from coverings where mare_id = ${horse} and status = 'pending' and approver_id is not null`)
    await t`update coverings set approver_id = ${ownerOn(own, c.covered_on)} where id = ${c.id}`
}

/** Is x among the ancestors of y? */
const isAncestor = async (t: Tx, x: number, y: number) => (await t`with recursive up(id) as (select parent_id from ways where foal_id = ${y} union select g.parent_id from ways g join up on g.foal_id = up.id) select 1 from up where id = ${x}`).length > 0

/** Makes one horse of two. picks: for each line where both differ, the entry whose value stays. */
export async function join(t: Tx, me: Me, kept: number, gone: number, picks: Record<string, Side>) {
  if (kept === gone) throw refuse('Choose two different horses.')
  await t`select 1 from horses where id in (${kept}, ${gone}) order by id for update`
  const [a, b] = [await entry(t, kept), await entry(t, gone)]
  if (!a || !b) throw new Say('This horse is not in the register.')
  if (a.sex !== b.sex) throw refuse('One is male and the other female, so they are not the same horse.')
  if (await isAncestor(t, kept, gone) || await isAncestor(t, gone, kept)) throw refuse('One is an ancestor of the other, so they are not the same horse.')
  // What only one side knows is taken from there. A choice counts only where there is one.
  const side: Record<string, Side> = Object.fromEntries(compare(a, b, 'a').map(r => [r.key, r.ask ? picks[r.key] ?? r.pick : r.pick]))
  const both = t`horse_id in (${kept}, ${gone})`

  const [before] = await rowsOf(t, 'horses', t`id = ${kept}`), [goneRow] = await rowsOf(t, 'horses', t`id = ${gone}`)
  const own = { gone: await rowsOf(t, 'ownerships', t`horse_id = ${gone}`), kept: await rowsOf(t, 'ownerships', t`horse_id = ${kept}`) }
  const parents = { gone: await rowsOf(t, 'parentage', t`foal_id = ${gone}`), kept: await rowsOf(t, 'parentage', t`foal_id = ${kept}`) }
  const dropped: Undo['dropped'] = {}, moved = { open: [] as string[] } as Undo['moved']

  // The owners of one entry stay as they are, never a mixture. Open transfers, sales and claims belong to them.
  if (side.owner === 'b') {
    await t`delete from ownerships where horse_id = ${kept}`; await t`delete from ownerships where horse_id = ${gone}`
    await putBack(t, 'ownerships', own.gone.map(r => ({ ...r, horse_id: kept })))
  }
  const loser = side.owner === 'b' ? kept : gone
  for (const table of OPEN) {
    dropped[table] = await rowsOf(t, table, t`horse_id = ${loser}`)
    await t`delete from ${t(table)} where horse_id = ${loser}`
    if (loser === kept && (await t`update ${t(table)} set horse_id = ${kept} where horse_id = ${gone} returning 1`).length) moved.open.push(table)
  }

  for (const role of ['sire', 'dam'] as const) if (side[role] === 'b') {
    await t`delete from parentage where foal_id = ${kept} and role = ${role}`
    await t`update parentage set foal_id = ${kept} where foal_id = ${gone} and role = ${role}`
  }
  moved.foals = (await t<{ foal_id: number; role: string }[]>`update parentage set parent_id = ${kept} where parent_id = ${gone} returning foal_id, role`).map(r => [r.foal_id, r.role])

  // The ancestors behind an unknown parent go along where the horse that stays has nothing on that side.
  const gaps = await rowsOf(t, 'gaps', t`foal_id = ${gone}`)
  moved.gaps = { gone: gaps, taken: (await t<{ path: string }[]>`update gaps g set foal_id = ${kept} where foal_id = ${gone} and ancestor_id <> ${kept} and not exists (select 1 from ways w where w.foal_id = ${kept} and left(w.way, 1) = left(g.path, 1)) returning path`).map(r => r.path),
    behind: (await t<{ foal_id: number; path: string }[]>`update gaps set ancestor_id = ${kept} where ancestor_id = ${gone} and foal_id <> ${kept} returning foal_id, path`).map(r => [r.foal_id, r.path]) }

  // Where both entries have the same show or covering, the confirmed one stays.
  const rank = t`(x.status = 'verified') desc, (x.status = 'pending') desc`
  dropped.shows = await rowsOf(t, 'shows', t`x.id in (select id from (select x.id, row_number() over (partition by x.show, x.year, x.class order by ${rank}, x.horse_id = ${kept} desc) as n from shows x where ${both}) s where n > 1)`)
  dropped.coverings = await rowsOf(t, 'coverings', t`x.id in (select id from (select x.id, row_number() over (partition by case when mare_id = ${gone} then ${kept} else mare_id end, case when stallion_id = ${gone} then ${kept} else stallion_id end, covered_on order by ${rank}, x.id) as n from coverings x where mare_id in (${kept}, ${gone}) or stallion_id in (${kept}, ${gone})) s where n > 1)`)
  dropped.reports = await rowsOf(t, 'reports', t`x.horse_id = ${gone} and x.open and exists (select 1 from reports k where k.horse_id = ${kept} and k.open and k.person_id = x.person_id)`)
  for (const table of ['shows', 'coverings', 'reports']) if (dropped[table].length) await t`delete from ${t(table)} where id in ${t(dropped[table].map(r => r.id as number))}`
  const ids = async (q: Promise<readonly Row[]>) => (await q).map(r => r.id as number)
  moved.shows = await ids(t`update shows set horse_id = ${kept} where horse_id = ${gone} returning id`)
  moved.reports = await ids(t`update reports set horse_id = ${kept} where horse_id = ${gone} returning id`)
  moved.asMare = await ids(t`update coverings set mare_id = ${kept} where mare_id = ${gone} returning id`)
  moved.asStallion = await ids(t`update coverings set stallion_id = ${kept} where stallion_id = ${gone} returning id`)
  moved.mares = (await t<{ mare_id: number }[]>`update pregnancies set stallion_id = ${kept} where stallion_id = ${gone} returning mare_id`).map(r => r.mare_id)
  // One mare is in foal once: the later covering is the one that counts.
  dropped.pregnancies = (await rowsOf(t, 'pregnancies', t`mare_id in (${kept}, ${gone}) order by covered_on desc, status = 'verified' desc, mare_id = ${kept} desc`)).slice(1)
  for (const p of dropped.pregnancies) await t`delete from pregnancies where mare_id = ${p.mare_id as number}`
  moved.inFoal = (await t`update pregnancies set mare_id = ${kept} where mare_id = ${gone} returning 1`).length > 0

  moved.covers = (await t<{ id: string }[]>`select id from files where cover and ${both}`).map(r => r.id)
  await t`update files set cover = false where cover and horse_id = ${gone} and exists (select 1 from files where horse_id = ${kept} and cover)`
  // Both may have a photo of the same side. The one of the horse that stays keeps it.
  moved.sides = (await t<{ id: string; side: string }[]>`select g.id, g.side from files g join files k on k.side = g.side and k.horse_id = ${kept} where g.horse_id = ${gone}`).map(r => [r.id, r.side])
  if (moved.sides.length) await t`update files set side = null where id in ${t(moved.sides.map(x => x[0]))}`
  moved.files = (await t<{ id: string }[]>`update files set horse_id = ${kept} where horse_id = ${gone} returning id`).map(r => r.id)

  moved.videos = await ids(t`update videos v set horse_id = ${kept} where horse_id = ${gone} and not exists (select 1 from videos where horse_id = ${kept} and url = v.url) returning id`)

  moved.posts = await ids(t`update posts set horse_id = ${kept} where horse_id = ${gone} returning id`)

  await t`insert into show_less (person_id, horse_id, farm_id, kind, at) select person_id, ${kept}, farm_id, kind, at from show_less where horse_id = ${gone} on conflict do nothing`
  // Whoever saved the one that goes has the other from now on. Undoing a join leaves it that way.
  await t`insert into saved_horses (person_id, horse_id, at) select person_id, ${kept}, at from saved_horses where horse_id = ${gone} on conflict do nothing`
  await t`insert into list_horses (list_id, person_id, horse_id) select list_id, person_id, ${kept} from list_horses where horse_id = ${gone} on conflict do nothing`
  // Requests for a covering move too, one open for each pair, and only while the mare is still with whoever asked. Undoing a join leaves them.
  for (const [mine, other] of [['mare_id', 'stallion_id'], ['stallion_id', 'mare_id']]) {
    await t`delete from covering_requests r where ${t(mine)} = ${gone} and status = 'pending' and exists (select 1 from covering_requests k where k.${t(mine)} = ${kept} and k.${t(other)} = r.${t(other)} and k.status = 'pending')`
    await t`update covering_requests set ${t(mine)} = ${kept} where ${t(mine)} = ${gone}`
  }
  await t`delete from covering_requests r using horses m where r.mare_id = ${kept} and m.id = r.mare_id and m.owner_id is distinct from r.by_id`
  await t`update joins set kept_id = ${kept} where kept_id = ${gone}`
  await t`delete from horses where id = ${gone}`
  // Admin has looked at both, so nothing is held back any more.
  await t`update horses set ${t({ ...joined(a, b, side), hold: null } as Row as never)} where id = ${kept}`
  await reask(t, kept)

  const [after] = await rowsOf(t, 'horses', t`id = ${kept}`)
  const undo: Undo = { gone: goneRow, before, after, owners: { ...own, now: (await t<{ seq: number }[]>`select seq from ownerships where horse_id = ${kept} order by seq`).map(r => r.seq) }, parents: { ...parents, now: await rowsOf(t, 'parentage', t`foal_id = ${kept}`) }, dropped, moved }
  await t`insert into joins (gone_id, gone_name, kept_id, into_id, by_id, undo) values (${gone}, ${b.name}, ${kept}, ${kept}, ${me.id}, ${t.json(undo as never)})`
  await log(t, me, kept, `Joined with the duplicate ${b.name} (${publicId(gone)})`)
}

/** Takes a join back. What was added to the horse since then stays with it. */
export async function unjoin(t: Tx, me: Me, id: number) {
  const [j] = await t<{ gone_id: number; gone_name: string; kept_id: number; into_id: number; undo: Undo | null; late: boolean }[]>`select gone_id, gone_name, kept_id, into_id, undo, at < now() - make_interval(days => ${UNDO_DAYS}) as late from joins where id = ${id} and undone_at is null for update`
  if (!j) throw refuse('This was already undone.')
  if (j.late || !j.undo) throw refuse(`This can be undone for ${UNDO_DAYS} days only.`)
  if (j.kept_id !== j.into_id) throw refuse('This horse was joined with another one later. Undo that first.')
  const { undo: u, kept_id: kept, gone_id: gone } = j
  await t`select 1 from horses where id = ${kept} for update`
  const now = (await t<{ seq: number }[]>`select seq from ownerships where horse_id = ${kept} order by seq`).map(r => r.seq)
  if (String(now) !== String(u.owners.now)) throw refuse('The owner of this horse has changed since. Undo that first.')

  const [is] = await rowsOf(t, 'horses', t`id = ${kept}`)
  // The microchip is unique, so the horse that stays gives it back before the other one returns.
  const back = Object.fromEntries(Object.keys(u.before).filter(c => !['id', 'sound', 'owner_id'].includes(c) && JSON.stringify(u.before[c]) !== JSON.stringify(u.after[c]) && JSON.stringify(is[c]) === JSON.stringify(u.after[c])).map(c => [c, u.before[c]]))
  // Both at once, because rules join some of them: a height with its day, a colt with its stud service.
  if (Object.keys(back).length) { const cols = Object.keys(back); await t`update horses h set (${t(cols)}) = (select ${t(cols)} from jsonb_populate_record(null::horses, ${t.json(back as never)})) where h.id = ${kept}` }
  const taken = u.gone.microchip && (await t`select 1 from horses where microchip = ${u.gone.microchip as string}`).length
  await putBack(t, 'horses', [{ ...u.gone, ...(taken ? { microchip: null } : {}) }])

  await t`delete from ownerships where horse_id = ${kept}`
  await putBack(t, 'ownerships', [...u.owners.kept, ...u.owners.gone])
  const m = u.moved
  for (const table of m.open) await t`update ${t(table)} set horse_id = ${gone} where horse_id = ${kept}`
  for (const [foal, role] of m.foals) await t`update parentage set parent_id = ${gone} where foal_id = ${foal} and role = ${role} and parent_id = ${kept}`

  for (const path of m.gaps?.taken ?? []) await t`delete from gaps where foal_id = ${kept} and path = ${path}`
  for (const [foal, path] of m.gaps?.behind ?? []) await t`update gaps set ancestor_id = ${gone} where foal_id = ${foal} and path = ${path} and ancestor_id = ${kept}`
  for (const r of m.gaps?.gone ?? []) if ((await t`select 1 from horses where id = ${r.ancestor_id as number}`).length) await putBack(t, 'gaps', [r])

  // A parent may have been joined itself since then. One that is gone for good is left out.
  const real = async (rows: Row[]) => {
    const out: Row[] = []
    for (const r of rows) {
      const [p] = await t<{ id: number }[]>`select id from horses where id = ${r.parent_id as number} union all select kept_id from joins where gone_id = ${r.parent_id as number} and undone_at is null limit 1`
      if (p) out.push({ ...r, parent_id: p.id })
    }
    return out
  }
  await putBack(t, 'parentage', await real(u.parents.gone))
  for (const role of ['sire', 'dam']) {
    const was = u.parents.kept.find(r => r.role === role), set = u.parents.now.find(r => r.role === role)
    if (!set || was?.parent_id === set.parent_id) continue
    // Only when nobody has chosen another parent since.
    if ((await t`delete from parentage where foal_id = ${kept} and role = ${role} and parent_id = ${set.parent_id as number} returning 1`).length && was) await putBack(t, 'parentage', await real([was]))
  }

  if (m.shows.length) await t`update shows set horse_id = ${gone} where id in ${t(m.shows)} and horse_id = ${kept}`
  if (m.reports.length) await t`update reports set horse_id = ${gone} where id in ${t(m.reports)} and horse_id = ${kept}`
  if (m.asMare.length) await t`update coverings set mare_id = ${gone} where id in ${t(m.asMare)} and mare_id = ${kept}`
  if (m.asStallion.length) await t`update coverings set stallion_id = ${gone} where id in ${t(m.asStallion)} and stallion_id = ${kept}`
  if (m.mares.length) await t`update pregnancies set stallion_id = ${gone} where mare_id in ${t(m.mares)} and stallion_id = ${kept}`
  if (m.inFoal) await t`update pregnancies set mare_id = ${gone} where mare_id = ${kept}`
  for (const [table, rows] of Object.entries(u.dropped)) for (const r of rows) await putMissing(t, table, r)

  if (m.files.length) {
    await t`update files set cover = false where id in ${t(m.files)} and horse_id = ${kept}`
    await t`update files set horse_id = ${gone} where id in ${t(m.files)} and horse_id = ${kept}`
    for (const [file, side] of m.sides ?? []) await t`update files f set side = ${side} where id = ${file} and horse_id = ${gone} and side is null and not exists (select 1 from files where horse_id = ${gone} and side = ${side})`
  }
  if (m.videos?.length) await t`update videos set horse_id = ${gone} where id in ${t(m.videos)} and horse_id = ${kept}`
  if (m.posts?.length) await t`update posts set horse_id = ${gone} where id in ${t(m.posts)} and horse_id = ${kept}`
  if (m.covers.length) await t`update files f set cover = true where id in ${t(m.covers)} and not cover and not exists (select 1 from files where horse_id = f.horse_id and cover)`
  await reask(t, kept); await reask(t, gone)
  await t`update joins set undone_at = now(), undo = null where id = ${id}`
  for (const h of [kept, gone]) await log(t, me, h, `Took the join of ${j.gone_name} (${publicId(gone)}) and ${publicId(kept)} back`)
}

/** Puts one row back, unless the same place was filled since or a horse it names is gone. */
async function putMissing(t: Tx, table: string, r: Row) {
  for (const k of ['horse_id', 'mare_id', 'stallion_id']) if (k in r && !(await t`select 1 from horses where id = ${r[k] as number}`).length) return
  // A fair may have been taken out of the calendar since then.
  if (r.fair_id && !(await t`select 1 from fairs where id = ${r.fair_id as number}`).length) r = { ...r, fair_id: null }
  const cols = Object.keys(r)
  await t`insert into ${t(table)} (${t(cols)}) select ${t(cols)} from jsonb_populate_record(null::${t(table)}, ${t.json(r as never)}) on conflict do nothing`
}
