import { getMe } from '@/server/auth'
import { db } from '@/server/db'
import { SHEETS } from '@/server/queries/download'
import { log } from '@/server/records'
import { xlsx } from '@/server/xlsx'

/** The list of members or horses as an Excel file, for admin only. Every download is in the log. */
export async function GET(_: Request, { params }: { params: Promise<{ list: string }> }) {
  const { list } = await params, me = await getMe()
  if (me?.role !== 'admin' || me.status !== 'active' || me.look || !Object.hasOwn(SHEETS, list)) return new Response('Not found', { status: 404 })
  const { head, rows } = await SHEETS[list](), day = new Date(Date.now() + 198e5).toISOString().slice(0, 10)
  await db().begin(t => log(t, me, null, `Downloaded the list of ${list} (${rows.length})`))
  return new Response(new Uint8Array(xlsx(list === 'members' ? 'Members' : 'Horses', head, rows)), { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="marwari-studbook-${list}-${day}.xlsx"`, 'Cache-Control': 'private, no-store' } })
}
