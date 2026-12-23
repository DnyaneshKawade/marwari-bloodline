import type { MetadataRoute } from 'next'
import { siteUrl } from '@/server/site'
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: ['/approvals', '/members', '/profile', '/settings', '/add', '/requests', '/following', '/horse/*/request', '/api/', '/auth/', '/ask?'] }, sitemap: siteUrl + '/sitemap.xml' }
}
