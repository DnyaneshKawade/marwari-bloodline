import type { MetadataRoute } from 'next'
import { siteUrl } from '@/server/site'
/** Programs that collect texts and pictures for AI, by the names they give themselves. */
const COLLECTORS = ['GPTBot', 'ClaudeBot', 'anthropic-ai', 'CCBot', 'Google-Extended', 'Applebot-Extended', 'PerplexityBot', 'Bytespider', 'Amazonbot', 'meta-externalagent', 'cohere-ai', 'Diffbot', 'omgili', 'ImagesiftBot']
/** Pages of horses and farms are not refused here. A search engine has to read them to see that they are not to be listed (next.config.ts). */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: COLLECTORS, disallow: '/' }, { userAgent: '*', disallow: ['/approvals', '/members', '/profile', '/settings', '/add', '/requests', '/level', '/blocked', '/less', '/following', '/horse/*/request', '/horses/export', '/api/', '/auth/', '/ask?'] }], sitemap: siteUrl + '/sitemap.xml' }
}
