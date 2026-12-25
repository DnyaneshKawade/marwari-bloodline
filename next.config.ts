import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['sharp'],
  // The share picture reads these from disk, so the host has to pack them with it.
  outputFileTracingIncludes: { '/card/*': ['./server/fonts/*.ttf', './public/coat/*.webp', './public/logo.svg'], '/file/*': ['./server/fonts/*.ttf'] },
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  // Near me and Check a pairing were removed on 22 Dec 2026; their old links still lead to the horses.
  redirects: async () => ['/near', '/match'].map(source => ({ source, destination: '/horses', permanent: false })),
  headers: async () => [{
    source: '/:path*',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ],
  }, {
    // Not to be found on Google, but still readable, so that a link sent on WhatsApp shows its picture and name.
    source: '/:dir(horse|horses|discover|farm|farms|ask|card|file|saved|members|api)/:rest*',
    headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }],
  }, {
    source: '/:dir(coat|logo.svg)/:file*',
    headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
  }],
}
export default config
