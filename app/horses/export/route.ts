import { trapped } from '@/server/limits'

/** No person sees the link to this address, and robots.txt forbids it. Whoever opens it is a program that follows every link. */
export async function GET() {
  await trapped()
  return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })
}
