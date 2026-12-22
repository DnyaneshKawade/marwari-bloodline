import { COLOURS, UNKNOWN } from '@/lib/colours'
import { horseSvg } from '@/lib/horse-art'

/** /coat/bay.svg is the whole horse, /coat/bay-head.svg the head. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const [, id, head] = /^([a-z-]+?)(-head)?\.svg$/.exec((await params).file) ?? []
  if (!id || (id !== UNKNOWN && !COLOURS.some(c => c.id === id))) return new Response('Not found', { status: 404 })
  return new Response(horseSvg(id, !!head), { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=31536000, immutable' } })
}
