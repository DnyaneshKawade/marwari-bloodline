import { getMe } from '@/lib/auth'
import { canEdit, canSee, getHorse } from '@/lib/data'
import { db } from '@/lib/db'

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, no = new Response('Not found', { status: 404 })
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return no
  const [f] = await db()<{ horse_id: number; kind: string; mime: string }[]>`select horse_id, kind, mime from files where id = ${id}`
  const h = f && await getHorse(f.horse_id)
  if (!h) return no
  const open = f.kind === 'photo' && !h.hold
  if (!open) { const me = await getMe(); if (!(f.kind === 'dna' ? canEdit(me, h) : canSee(me, h))) return no }
  const [d] = await db()<{ data: Buffer }[]>`select data from files where id = ${id}`
  if (!d) return no
  return new Response(new Uint8Array(d.data), { headers: { 'Content-Type': f.mime, 'Cache-Control': open ? 'public, max-age=86400' : 'private, no-store', 'Content-Security-Policy': "default-src 'none'; sandbox",
    'Content-Disposition': f.mime === 'application/pdf' ? 'attachment; filename="dna-report.pdf"' : 'inline' } })
}
