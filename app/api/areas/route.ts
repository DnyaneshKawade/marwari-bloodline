import type { NextRequest } from 'next/server'
import { areas } from '@/server/queries/places'

/** The lists for choosing a place step by step. They are the same for everybody, so they can be kept for a day. */
export async function GET(r: NextRequest) {
  const get = (k: string) => (r.nextUrl.searchParams.get(k) ?? '').slice(0, 60)
  return Response.json(await areas({ state: get('state'), district: get('district'), taluka: get('taluka') }), { headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' } })
}
