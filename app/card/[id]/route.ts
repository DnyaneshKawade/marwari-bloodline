import { today } from '@/domain/breeding'
import { isLanguage, translator } from '@/domain/language'
import { momentsOf } from '@/domain/moments'
import { SHAPES, cardUrl, makeCard, type Shape } from '@/server/card'
import { wordsOf } from '@/server/language'
import { mayOpen } from '@/server/limits'
import { getHorse, showsOf } from '@/server/queries/horses'
import { isShared } from '@/server/share'

/** Only the one current address of a picture makes it; any other leads there. So nobody can keep the server busy with made-up addresses, and the host keeps each picture. */
export async function GET(r: Request, { params }: { params: Promise<{ id: string }> }) {
  const h = await getHorse(+(await params).id)
  if (!h || h.hold) return new Response('Not found', { status: 404 })
  const url = new URL(r.url), as = url.searchParams.get('as') ?? '', l = url.searchParams.get('l') ?? undefined
  const shape: Shape = Object.hasOwn(SHAPES, as) ? as as Shape : 'wide', language = isLanguage(l) ? l : 'en', code = url.searchParams.get('s') ?? '', shared = await isShared(h.id, code), m = url.searchParams.get('m')
  const news = m ? momentsOf(h, await showsOf(h.id), today()).find(x => x.key === m) : undefined, right = cardUrl(h, shape, language, shared ? code : '', news)
  if (url.pathname + url.search !== right) return new Response(null, { status: 307, headers: { Location: right, 'Cache-Control': 'no-store' } })
  if (!shared && !await mayOpen('horse', String(h.id))) return new Response('Too many pictures today', { status: 429, headers: { 'Cache-Control': 'no-store' } })
  const card = await makeCard(h, shape, translator(await wordsOf(language)), shared ? code : '', news)
  return new Response(new Uint8Array(card), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=604800', 'Content-Disposition': `inline; filename="marwari-studbook-${h.id}.jpg"` } })
}
