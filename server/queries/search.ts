import 'server-only'
import { publicId } from '../../domain/access'
import { nameKey, parentsLine } from '../../domain/breeding'
import { AGES, HEIGHTS, limits, stateOf, type Filters, type Kind } from '../../domain/search'
import type { Wish } from '../../domain/find'
import type { Glance, Hit, Horse } from '../../domain/types'
import { db } from '../db'

const like = (q: string) => '%' + q.trim().replace(/[\\%_]/g, '\\$&') + '%'

const idIn = (q: string) => { const n = /^(?:mbr-?)?0*(\d{1,9})$/i.exec(q.trim())?.[1]; return n ? +n : 0 }

/** Ids that match by name, owner, stud farm or public ID. Each part can use its own index. */
function matches(q: string) {
  const sql = db(), key = nameKey(q)
  return sql`(select id from horses where ${key ? sql`name_key like ${'%' + key + '%'}` : sql`false`}
    union select id from horses where owner_id in (select id from people where name ilike ${like(q)} or farm ilike ${like(q)})
    union select ${idIn(q)}::int union select kept_id from joins where gone_id = ${idIn(q)} and undone_at is null)`
}

export const PAGE = 24

/** A horse of these types. Under four years a male is a colt and a female a filly; an unknown age counts as grown. */
export function ofTypes(kinds: Kind[]) {
  const sql = db(), young = sql`born > current_date - 1461`
  const types: Record<Kind, Part> = { stallion: sql`sex = 'male' and not gelding and (${young}) is not true`, mare: sql`sex = 'female' and (${young}) is not true`, colt: sql`sex = 'male' and not gelding and ${young}`, filly: sql`sex = 'female' and ${young}`, gelding: sql`gelding` }
  return any(kinds.map(k => types[k]))
}
type Part = ReturnType<ReturnType<typeof db>>
const any = (parts: Part[]) => parts.length ? db()`and (${parts.reduce((a, b) => db()`${a} or ${b}`)})` : db()``

/** Horses in these places: where the horse itself is, or its owner when the horse has no place of its own. */
function placed(test: (state: Part, district: Part, taluka: Part) => Part) {
  const sql = db()
  return sql`and (at_state <> '' and (${test(sql`at_state`, sql`at_district`, sql`at_taluka`)}) or at_state = '' and owner_id in (select id from people where ${test(sql`state`, sql`district`, sql`taluka`)}))`
}

/** Limits of age (months), year of birth, height (inches), charge and price (rupees). */
function within({ age, born, height, fee, price }: Pick<Wish, 'age' | 'born' | 'height' | 'fee' | 'price'>) {
  const sql = db(), all = sql``, months = (n: number) => sql`current_date - make_interval(months => ${Math.min(n, 12_000)}::int)`, year = (n: number) => Math.min(Math.max(Math.trunc(n), 1), 9998)
  return sql`${age ? sql`and not late` : all} ${age?.from !== undefined ? sql`and born <= ${months(age.from)}` : all} ${age?.to !== undefined ? sql`and born > ${months(age.to)}` : all}
    ${born?.from !== undefined ? sql`and born >= make_date(${year(born.from)}::int, 1, 1)` : all} ${born?.to !== undefined ? sql`and born < make_date(${year(born.to)}::int + 1, 1, 1)` : all}
    ${height?.from !== undefined ? sql`and height >= ${height.from}` : all} ${height?.to !== undefined ? sql`and height <= ${height.to}` : all}
    ${fee ? sql`and at_stud` : all} ${fee?.from !== undefined ? sql`and stud_fee >= ${fee.from}` : all} ${fee?.to !== undefined ? sql`and stud_fee <= ${fee.to}` : all}
    ${price ? sql`and for_sale` : all} ${price?.from !== undefined ? sql`and sale_price >= ${price.from}` : all} ${price?.to !== undefined ? sql`and sale_price <= ${price.to}` : all}`
}

/** One page of horses, those with a photo first, and how many there are in all. chosen: horses that stand before all others, in this order. without: horses this member does not want to see here. */
export async function searchHorses(f: Filters, page = 1, chosen: number[] = [], without: number[] = []) {
  const sql = db(), all = sql``
  // A state counts as a whole until one of its districts is chosen.
  const whole = f.state.filter(s => !f.district.some(d => stateOf(d) === s))
  const where = sql`hold is null ${without.length ? sql`and id <> all(${without})` : all} ${f.q ? sql`and id in ${matches(f.q)}` : all} ${ofTypes(f.type)}
    ${f.state.length ? placed((state, district) => sql`${state} = any(${whole}) or ${district} || ', ' || ${state} = any(${f.district})`) : all}
    ${f.colour.length ? sql`and colour = any(${f.colour})` : all} ${f.age.length ? sql`and not late` : all} ${any(f.age.map(a => sql`born <= current_date - make_interval(years => ${AGES[a][1]}) and born > current_date - make_interval(years => ${AGES[a][2]})`))}
    ${any(f.height.map(a => sql`height >= ${HEIGHTS[a][1]} and height < ${HEIGHTS[a][2]}`))}
    ${f.dna ? sql`and dna = 'verified'` : all} ${f.stud ? sql`and at_stud` : all} ${f.sale ? sql`and for_sale` : all}
    ${within({ fee: limits(f.fee) ?? undefined, price: limits(f.price) ?? undefined, age: limits(f.months) ?? undefined, height: limits(f.inches) ?? undefined, born: limits(f.born) ?? undefined })}`
  const skip = (page - 1) * PAGE, first = chosen.slice(skip, skip + PAGE), need = PAGE - first.length
  const [picked, [{ n }]] = await Promise.all([
    need ? sql<{ id: number }[]>`select id from horses where ${where} ${chosen.length ? sql`and id <> all(${chosen})` : all} order by has_photo desc, born desc nulls last, id desc limit ${need} offset ${Math.max(0, skip - chosen.length)}` : [],
    sql<{ n: number }[]>`select count(*)::int as n from horses where ${where}`,
  ])
  const ids = [...first, ...picked.map(r => r.id)], found = ids.length ? await sql<Horse[]>`select * from horse_now where id = any(${ids})` : [], by = new Map(found.map(h => [h.id, h]))
  return { rows: ids.flatMap(id => by.get(id) ?? []), count: n, more: n > page * PAGE }
}
/** Horses that fit the conditions of a question. among: only these horses. */
export async function findHorses(w: Wish, among: number[] | null, most: number, skip = 0) {
  const sql = db(), all = sql``, { sort } = w, money = w.sale ? sql`sale_price` : sql`stud_fee`, bySum = sort === 'cheapest' || sort === 'dearest'
  const where = sql`hold is null ${among ? sql`and h.id = any(${among})` : all} ${w.q ? sql`and h.id in ${matches(w.q)}` : all} ${ofTypes(w.type)} ${w.colour.length ? sql`and colour = any(${w.colour})` : all}
    ${w.place.length ? placed((state, district, taluka) => sql`false ${w.place.reduce((a, p) => sql`${a} or (${state} = ${p.state} ${p.district ? sql`and ${district} = ${p.district}` : all} ${p.taluka ? sql`and ${taluka} = ${p.taluka}` : all})`, all)}`) : all}
    ${within(w)} ${w.stud || bySum && !w.sale ? sql`and at_stud` : all} ${w.sale ? sql`and for_sale` : all}
    ${w.dna ? sql`and dna = 'verified'` : all} ${sort === 'tallest' || sort === 'shortest' ? sql`and height is not null` : sort === 'oldest' || sort === 'youngest' ? sql`and born is not null` : bySum ? sql`and ${money} is not null` : sort === 'foals' ? sql`and f.n > 0` : all}`
  const first = { tallest: sql`height desc,`, shortest: sql`height,`, oldest: sql`born,`, youngest: all, cheapest: sql`${money},`, dearest: sql`${money} desc,`, foals: sql`f.n desc,` }
  const from = sort === 'foals' ? sql`horses h join (select parent_id, count(*)::int as n from parentage g join horses c on c.id = g.foal_id and c.hold is null where g.status <> 'rejected' group by 1) f on f.parent_id = h.id` : sql`horses h`
  const [picked, [{ n }]] = await Promise.all([
    most ? sql<{ id: number; foals: number; n: number }[]>`select h.id, ${sort === 'foals' ? sql`f.n` : sql`0`} as foals, ${sort === 'foals' ? sql`(count(*) over ())::int` : sql`0`} as n from ${from} where ${where} order by ${sort ? first[sort] : all} born desc nulls last, h.id desc limit ${most} offset ${skip}` : Promise.resolve([]),
    // Counting foals takes the longest, so that list counts itself.
    sort === 'foals' && most ? [{ n: 0 }] : sql<{ n: number }[]>`select count(*)::int as n from ${from} where ${where}`,
  ])
  const rows = picked.length ? await sql<Horse[]>`select * from horse_now where id = any(${picked.map(r => r.id)})` : [], by = new Map(rows.map(r => [r.id, r]))
  return { count: n || (picked[0]?.n ?? 0), rows: picked.flatMap(p => { const h = by.get(p.id); return h ? [{ ...h, foals: p.foals }] : [] }) }
}

/** Districts where a listed horse is, so that no choice leads to an empty list. */
export const horseAreas = () => db()<{ state: string; district: string }[]>`select state, district from people p where state <> '' and exists (select 1 from horses where owner_id = p.id and hold is null and at_state = '')
  union select at_state, at_district from horses where at_state <> '' and hold is null order by 1, 2`

/** Names that sound or look like this one, for when nothing has these letters. */
export const similar = (q: string, sex?: 'male' | 'female', most = 6) => db()<Horse[]>`select * from horse_now where id in (select id from horses where hold is null ${sex ? db()`and sex = ${sex}` : db()``}
    and (sound like '%' || sound_key(${q}) || '%' or sound % sound_key(${q})) order by similarity(sound, sound_key(${q})) desc, id limit ${most}) order by similarity(sound_key(name), sound_key(${q})) desc, id`

/** Suggestions while typing. Best name matches first. Only what is public anyway. */
export async function suggest(q: string, sex?: 'male' | 'female') {
  const sql = db(), key = nameKey(q)
  if (!key) return { horses: [] as Hit[], farms: [] as { id: number; name: string; place: string; checked: boolean }[], similar: false }
  const [horses, farms] = await Promise.all([
    sql<Horse[]>`select * from horse_now where id in (select id from horses where hold is null ${sex ? sql`and sex = ${sex}` : sql``} and id in ${matches(q)}
      order by (name_key = ${key}) desc, (name_key like ${key + '%'}) desc, born desc nulls last limit 7) order by (name_key = ${key}) desc, (name_key like ${key + '%'}) desc, born desc nulls last`,
    sex ? [] : sql<{ id: number; name: string; place: string; checked: boolean }[]>`select id, case when farm = '' then name else farm end as name, place, farm_check is not null as checked from people where phone is not null and role = 'member' and status = 'active' and (name ilike ${like(q)} or farm ilike ${like(q)}) order by id limit 3`,
  ])
  const near = !horses.length && !farms.length && key.length > 2 ? await similar(q, sex) : []
  return { farms: [...farms], horses: [...horses, ...near].map(hitOf), similar: near.length > 0 }
}
/** What a visitor finds: a few horses and farms by their own name, and nothing else about them. */
export async function glimpse(q: string): Promise<Awaited<ReturnType<typeof suggest>>> {
  const sql = db(), key = nameKey(q)
  if (key.length < 2) return { horses: [], farms: [], similar: false }
  const [horses, farms] = await Promise.all([
    sql<Horse[]>`select * from horse_now where id in (select id from horses where hold is null and (name_key like ${'%' + key + '%'} or id = ${idIn(q)}) order by (name_key = ${key}) desc, (name_key like ${key + '%'}) desc, id limit ${GLIMPSE}) order by (name_key = ${key}) desc, (name_key like ${key + '%'}) desc, id`,
    sql<{ id: number; name: string }[]>`select id, farm as name from people where farm ilike ${like(q)} and phone is not null and role = 'member' and status = 'active' order by id limit 2`,
  ])
  const near = !horses.length && !farms.length && key.length > 2 ? await similar(q, undefined, GLIMPSE) : []
  return { farms: farms.map(f => ({ ...f, place: '', checked: false })), horses: [...horses, ...near].map(h => ({ id: h.id, name: h.name, late: h.late, photo: h.photo, colour: h.colour, code: publicId(h.id), year: '', owner: '', parents: '' })), similar: near.length > 0 }
}
const GLIMPSE = 5
export const hitOf = (h: Horse): Hit => ({ id: h.id, name: h.name, late: h.late, code: publicId(h.id), year: h.born?.slice(0, 4) ?? 'year not known', owner: h.owner_farm || h.owner_name || 'owner not known', photo: h.photo, colour: h.colour, parents: parentsLine(h) })

/** For the home page of a visitor: the newest horses, those with a photo first. Everybody gets the same ones, so asking again brings nothing new. */
export const newestGlances = (most: number) => db()<Glance[]>`select id, name, late, photo, colour from horse_now where hold is null and id in (select id from horses where hold is null order by id desc limit 60) order by photo is null, id desc limit ${most}`
/** A few horses of a farm for a visitor. */
export const farmGlances = (farm: number, most: number) => db()<Glance[]>`select id, name, late, photo, colour from horse_now where owner_id = ${farm} and hold is null order by photo is null, id desc limit ${most}`
