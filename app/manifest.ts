import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'Marwari Bloodline', short_name: 'Bloodline', description: 'Trace the bloodline of Marwari horses.', start_url: '/', display: 'standalone', background_color: '#5a0f1a', theme_color: '#5a0f1a',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }
}
