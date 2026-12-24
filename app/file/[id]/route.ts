import { canEdit, canSee, seesAll, seesHorse } from '@/domain/access'
import { can } from '@/domain/rights'
import { getMe } from '@/server/auth'
import { withMark } from '@/server/card'
import { db } from '@/server/db'
import { getHorse } from '@/server/queries/horses'
import { openFile } from '@/server/uploads'

export async function GET(r: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, no = new Response('Not found', { status: 404 })
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return no
  const [f] = await db()<{ horse_id: number | null; kind: string; mime: string; open: boolean }[]>`select horse_id, kind, mime, open from files f where id = ${id} and not exists (select 1 from people where id = f.person_id and status = 'blocked')`
  if (!f) return no
  const h = f.horse_id ? await getHorse(f.horse_id) : null
  if (!h && f.kind !== 'farm') return no
  // The address of a report cannot be guessed. It stands on the page of the horse and on a shared link.
  const report = f.kind === 'dna' && f.open && !!h && !h.hold && h.dna !== 'none'
  const open = !h || (f.kind === 'photo' && !h.hold)
  if (!open && !report) { const me = await getMe(); if (!(f.kind === 'dna' ? canEdit(me, h) || (h.dna === 'sent' && can(me, 'dna')) : canSee(me, h))) return no }
  const wants = new URL(r.url).searchParams.has('small')
  // Without an approved login only the small size, so that nobody carries the photos away in full.
  if (open && !wants) { const me = await getMe(); if (!(h ? seesHorse(me, h) : seesAll(me))) return new Response('Please log in', { status: 403, headers: { 'Cache-Control': 'no-store' } }) }
  const small = f.kind !== 'dna' && wants
  const d = await openFile(id, small)
  if (!d) return no
  // The kept photo stays as it is. A photo that cannot be marked is still shown.
  const data = h && f.kind === 'photo' && !d.small ? await withMark(d.data, h.id).catch(e => { console.error(e); return d.data }) : d.data
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': d.small ? 'image/webp' : f.mime, 'Cache-Control': open ? `${wants ? 'public' : 'private'}, max-age=2592000, immutable` : 'private, no-store', 'Content-Security-Policy': "default-src 'none'; sandbox",
    'Content-Disposition': f.mime === 'application/pdf' ? 'attachment; filename="dna-report.pdf"' : 'inline' } })
}
