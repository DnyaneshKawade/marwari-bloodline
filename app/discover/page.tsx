import type { Metadata } from 'next'
import { Enough } from '@/components/Enough'
import { Locked } from '@/components/Locked'
import { Reels } from '@/components/Picks'
import { seesAll } from '@/domain/access'
import { wanted } from '@/domain/discover'
import { getMe } from '@/server/auth'
import { getT } from '@/server/language'
import { mayOpen } from '@/server/limits'
import { picksFor } from '@/server/queries/picks'

export const metadata: Metadata = { title: 'Discover horses' }

/** One horse at a time, those that fit the member first. How far they came stands in the address, so the way back from a horse leads to the same place. */
export default async function Discover({ searchParams }: { searchParams: Promise<{ n?: string | string[] }> }) {
  const [me, t, { n }] = await Promise.all([getMe(), getT(), searchParams]), most = wanted(n)
  if (!me || !seesAll(me)) return <div className="w page"><h1>{t('Discover horses')}</h1><Locked next="/discover">{t('Log in to see all horses, their bloodlines and the stud farms.')}</Locked></div>
  if (!await mayOpen('list', `/discover?n=${most}`)) return <Enough next="/discover" />
  const rows = await picksFor(me.id, most + 1, 'all', !!me.look)
  return <div className="discover"><h1 className="sr">{t('Discover horses')}</h1><Reels rows={rows.slice(0, most)} more={rows.length > most} /></div>
}
