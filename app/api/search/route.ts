import type { NextRequest } from 'next/server'
import { suggest } from '@/lib/data'

export async function GET(r: NextRequest) {
  const p = r.nextUrl.searchParams, sex = p.get('sex')
  return Response.json(await suggest((p.get('q') ?? '').slice(0, 40), sex === 'male' || sex === 'female' ? sex : undefined), { headers: { 'Cache-Control': 'public, max-age=20' } })
}
