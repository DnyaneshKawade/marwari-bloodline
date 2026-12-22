const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
export const siteUrl = (process.env.SITE_URL || (vercel && 'https://' + vercel) || 'http://localhost:3000').replace(/\/$/, '')
