import type { MetadataRoute } from 'next'
import { db } from '@/server/db'
import { siteUrl } from '@/server/site'

export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const horses = await db()<{ id: number }[]>`select id from horses where hold is null order by id desc limit 45000`
  return [...['', '/farms', '/near', '/match', '/privacy'].map(p => ({ url: siteUrl + p })), ...horses.map(h => ({ url: `${siteUrl}/horse/${h.id}` }))]
}
