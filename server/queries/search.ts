import 'server-only'
import { publicId } from '../../domain/access'
import { nameKey } from '../../domain/breeding'
import { AGES, HEIGHTS, stateOf, type Filters, type Kind } from '../../domain/search'
import type { Hit, Horse } from '../../domain/types'
import { db } from '../db'

const like = (q: string) => '%' + q.trim().replace(/[\\%_]/g, '\\$&') + '%'

const idIn = (q: string) => { const n = /^(?:mbr-?)?0*(\d{1,9})$/i.exec(q.trim())?.[1]; return n ? +n : 0 }

/** Ids that match by name, owner, stud farm or public ID. Each part can use its own index. */
function matches(q: string) {
  const sql = db(), key = nameKey(q)
  return sql`(select id from horses where ${key ? sql`name_key like ${'%' + key + '%'}` : sql`false`}
    union select id from horses where owner_id in (select id from people where name ilike ${like(q)} or farm ilike ${like(q)})
    union select ${idIn(q)}::int)`
}

export const PAGE = 24

/** One page of horses, and how many there are in all. */
export async function searchHorses(f: Filters, page = 1) {
  const sql = db(), young = sql`born > current_date - 1461`, all = sql``
  const types: Record<Kind, ReturnType<typeof sql>> = { stallion: sql`sex = 'male' and not gelding and (${young}) is not true`, mare: sql`sex = 'female' and (${young}) is not true`, colt: sql`sex = 'male' and not gelding and ${young}`, filly: sql`sex = 'female' and ${young}`, gelding: sql`gelding` }
  const any = (parts: ReturnType<typeof sql>[]) => parts.length ? sql`and (${parts.reduce((a, b) => sql`${a} or ${b}`)})` : all
  // A state counts as a whole until one of its districts is chosen.
  const whole = f.state.filter(s => !f.district.some(d => stateOf(d) === s))
  const where = sql`hold is null ${f.q ? sql`and id in ${matches(f.q)}` : all} ${any(f.type.map(k => types[k]))}
    ${f.state.length ? sql`and owner_id in (select id from people where state = any(${whole}) or district || ', ' || state = any(${f.district}))` : all}
    ${f.colour.length ? sql`and colour = any(${f.colour})` : all} ${any(f.age.map(a => sql`born <= current_date - make_interval(years => ${AGES[a][1]}) and born > current_date - make_interval(years => ${AGES[a][2]})`))}
    ${any(f.height.map(a => sql`height >= ${HEIGHTS[a][1]} and height < ${HEIGHTS[a][2]}`))}
    ${f.dna ? sql`and dna = 'verified'` : all} ${f.stud ? sql`and at_stud` : all}`
  const [picked, [{ n }]] = await Promise.all([
    sql<{ id: number }[]>`select id from horses where ${where} order by born desc nulls last, id desc limit ${PAGE} offset ${(page - 1) * PAGE}`,
    sql<{ n: number }[]>`select count(*)::int as n from horses where ${where}`,
  ])
  const rows = picked.length ? await sql<Horse[]>`select * from horse_now where id in ${sql(picked.map(r => r.id))} order by born desc nulls last, id desc` : []
  return { rows, count: n, more: n > page * PAGE }
}
/** Districts where a listed horse is, so that no choice leads to an empty list. */
export const horseAreas = () => db()<{ state: string; district: string }[]>`select state, district from people p where state <> '' and exists (select 1 from horses where owner_id = p.id and hold is null) group by 1, 2 order by 1, 2`

/** Names that sound or look like this one, for when nothing has these letters. */
export const similar = (q: string, sex?: 'male' | 'female', most = 6) => db()<Horse[]>`select * from horse_now where id in (select id from horses where hold is null ${sex ? db()`and sex = ${sex}` : db()``}
    and (sound like '%' || sound_key(${q}) || '%' or sound % sound_key(${q})) order by similarity(sound, sound_key(${q})) desc, id limit ${most}) order by similarity(sound_key(name), sound_key(${q})) desc, id`

/** Suggestions while typing. Best name matches first. Only what is public anyway. */
export async function suggest(q: string, sex?: 'male' | 'female') {
  const sql = db(), key = nameKey(q)
  if (!key) return { horses: [] as Hit[], farms: [] as { id: number; name: string; place: string }[], similar: false }
  const [horses, farms] = await Promise.all([
    sql<Horse[]>`select * from horse_now where id in (select id from horses where hold is null ${sex ? sql`and sex = ${sex}` : sql``} and id in ${matches(q)}
      order by (name_key = ${key}) desc, (name_key like ${key + '%'}) desc, born desc nulls last limit 7) order by (name_key = ${key}) desc, (name_key like ${key + '%'}) desc, born desc nulls last`,
    sex ? [] : sql<{ id: number; name: string; place: string }[]>`select id, case when farm = '' then name else farm end as name, place from people where phone is not null and role = 'member' and status = 'active' and (name ilike ${like(q)} or farm ilike ${like(q)}) order by id limit 3`,
  ])
  const near = !horses.length && !farms.length && key.length > 2 ? await similar(q, sex) : []
  return { farms: [...farms], horses: [...horses, ...near].map(hitOf), similar: near.length > 0 }
}
export const hitOf = (h: Horse): Hit => ({ id: h.id, name: h.name, code: publicId(h.id), year: h.born?.slice(0, 4) ?? 'year not known', owner: h.owner_farm || h.owner_name || 'owner not known', photo: h.photo, colour: h.colour, parents: [h.sire_name, h.dam_name].filter(Boolean).join(' × ') })

/** Totals for the home page, counted at most once a minute. */
const g = globalThis as unknown as { totals?: { at: number; v: Promise<{ horses: number; farms: number; dna: number }> } }
export function totals() {
  if (!g.totals || Date.now() - g.totals.at > 60_000) {
    const v = db()<{ horses: number; farms: number; dna: number }[]>`select count(*)::int as horses, (count(*) filter (where dna = 'verified'))::int as dna, (select count(*)::int from people where phone is not null and role = 'member' and status = 'active') as farms from horses where hold is null`.then(r => r[0])
    v.catch(() => { g.totals = undefined })
    g.totals = { at: Date.now(), v }
  }
  return g.totals.v
}
