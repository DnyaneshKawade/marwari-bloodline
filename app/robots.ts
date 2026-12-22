import type { MetadataRoute } from 'next'
import { siteUrl } from '@/server/site'
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: ['/approvals', '/members', '/profile', '/add', '/near?', '/match?', '/api/', '/auth/'] }, sitemap: siteUrl + '/sitemap.xml' }
}
