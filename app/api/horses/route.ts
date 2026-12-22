import type { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { publicId, type Horse } from '@/lib/data'
import { nameKey } from '@/lib/rules'

/** Suggestions for the sire and dam fields. Only what is public anyway. */
export async function GET(r: NextRequest) {
  const q = (r.nextUrl.searchParams.get('q') ?? '').slice(0, 40), sex = r.nextUrl.searchParams.get('sex') === 'female' ? 'female' : 'male'
  const key = nameKey(q), num = /^(?:mbr-?)?0*(\d{1,9})$/i.exec(q.trim())?.[1], sql = db()
  if (!key) return Response.json([])
  const rows = await sql<Horse[]>`select * from horse_now where hold is null and sex = ${sex} and (name_key like ${'%' + key + '%'} ${num ? sql`or id = ${+num}` : sql``}) order by (name_key = ${key}) desc, name limit 8`
  return Response.json(rows.map(h => ({ id: h.id, name: h.name, code: publicId(h.id), year: h.born?.slice(0, 4) ?? 'year not known', owner: h.owner_farm || h.owner_name || 'owner not known' })))
}
