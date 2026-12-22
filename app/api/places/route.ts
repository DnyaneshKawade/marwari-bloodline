import type { NextRequest } from 'next/server'
import { suggestPlaces } from '@/server/queries/places'

export async function GET(r: NextRequest) {
  return Response.json(await suggestPlaces((r.nextUrl.searchParams.get('q') ?? '').slice(0, 60)), { headers: { 'Cache-Control': 'public, max-age=86400' } })
}
