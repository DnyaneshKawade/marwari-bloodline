import type { MetadataRoute } from 'next'
import { db } from '@/server/db'
import { siteUrl } from '@/server/site'

export const dynamic = 'force-dynamic'
/** Horses and farms are left out on purpose: they are not to be found by search engines, and a list of them all is a gift to whoever copies the studbook. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fairs = await db()<{ id: number }[]>`select id from fairs order by id desc limit 2000`
  return [...['', '/fairs', '/terms', '/privacy', '/delete-account'].map(p => ({ url: siteUrl + p })), ...fairs.map(f => ({ url: `${siteUrl}/fairs/${f.id}` }))]
}
