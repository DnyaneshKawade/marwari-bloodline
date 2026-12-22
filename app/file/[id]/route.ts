import { canEdit, canSee } from '@/domain/access'
import { getMe } from '@/server/auth'
import { db } from '@/server/db'
import { getHorse } from '@/server/queries/horses'

export async function GET(r: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, no = new Response('Not found', { status: 404 })
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return no
  const [f] = await db()<{ horse_id: number; kind: string; mime: string }[]>`select horse_id, kind, mime from files where id = ${id}`
  const h = f && await getHorse(f.horse_id)
  if (!h) return no
  const open = f.kind === 'photo' && !h.hold
  if (!open) { const me = await getMe(); if (!(f.kind === 'dna' ? canEdit(me, h) : canSee(me, h))) return no }
  const small = f.kind === 'photo' && new URL(r.url).searchParams.has('small')
  const [d] = await db()<{ data: Buffer; thumb: boolean }[]>`select ${small ? db()`coalesce(thumb, data)` : db()`data`} as data, thumb is not null as thumb from files where id = ${id}`
  if (!d) return no
  return new Response(new Uint8Array(d.data), { headers: { 'Content-Type': small && d.thumb ? 'image/webp' : f.mime, 'Cache-Control': open ? 'public, max-age=2592000, immutable' : 'private, no-store', 'Content-Security-Policy': "default-src 'none'; sandbox",
    'Content-Disposition': f.mime === 'application/pdf' ? 'attachment; filename="dna-report.pdf"' : 'inline' } })
}
