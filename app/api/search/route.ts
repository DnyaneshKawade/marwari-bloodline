import type { NextRequest } from 'next/server'
import { seesAll } from '@/domain/access'
import { getMe } from '@/server/auth'
import { glimpse, suggest } from '@/server/queries/search'

export async function GET(r: NextRequest) {
  const p = r.nextUrl.searchParams, sex = p.get('sex'), q = (p.get('q') ?? '').slice(0, 40)
  return Response.json(!seesAll(await getMe()) ? await glimpse(q) : await suggest(q, sex === 'male' || sex === 'female' ? sex : undefined), { headers: { 'Cache-Control': 'private, max-age=20' } })
}
