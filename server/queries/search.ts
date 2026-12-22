import 'server-only'
import { publicId } from '../../domain/access'
import { nameKey } from '../../domain/breeding'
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

export const TYPES = ['stallion', 'mare', 'colt', 'filly'] as const

export async function searchHorses(q: string, type: string, page = 1, only: { dna?: boolean; stud?: boolean } = {}) {
  const sql = db(), young = sql`born > current_date - 1461`
  const ids = (await sql<{ id: number }[]>`select id from horses h where hold is null ${q.trim() ? sql`and id in ${matches(q)}` : sql``}
    ${type === 'stallion' ? sql`and sex = 'male' and (${young}) is not true` : type === 'mare' ? sql`and sex = 'female' and (${young}) is not true` : type === 'colt' ? sql`and sex = 'male' and ${young}` : type === 'filly' ? sql`and sex = 'female' and ${young}` : sql``}
    ${only.dna ? sql`and dna = 'verified'` : sql``} ${only.stud ? sql`and at_stud` : sql``} order by born desc nulls last, id desc limit ${PAGE + 1} offset ${(page - 1) * PAGE}`).map(r => r.id)
  const rows = ids.length ? await sql<Horse[]>`select * from horse_now where id in ${sql(ids.slice(0, PAGE))} order by born desc nulls last, id desc` : []
  return { rows, more: ids.length > PAGE }
}

/** Suggestions while typing. Best name matches first. Only what is public anyway. */
export async function suggest(q: string, sex?: 'male' | 'female') {
  const sql = db(), key = nameKey(q)
  if (!key) return { horses: [] as Hit[], farms: [] as { id: number; name: string; place: string }[] }
  const [horses, farms] = await Promise.all([
    sql<Horse[]>`select * from horse_now where id in (select id from horses where hold is null ${sex ? sql`and sex = ${sex}` : sql``} and id in ${matches(q)}
      order by (name_key = ${key}) desc, (name_key like ${key + '%'}) desc, born desc nulls last limit 7) order by (name_key = ${key}) desc, (name_key like ${key + '%'}) desc, born desc nulls last`,
    sex ? [] : sql<{ id: number; name: string; place: string }[]>`select id, case when farm = '' then name else farm end as name, place from people where phone is not null and role = 'member' and status = 'active' and (name ilike ${like(q)} or farm ilike ${like(q)}) order by id limit 3`,
  ])
  return { farms: [...farms], horses: horses.map(hitOf) }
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
