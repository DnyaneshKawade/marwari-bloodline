// Shows notifications and opens the right page. It keeps no pages, so the site is always the newest.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('push', e => {
  let n = {}
  try { n = e.data.json() } catch { /* an empty message still has to show something */ }
  e.waitUntil(self.registration.showNotification(n.title || 'Marwari Studbook', { body: n.body || '', tag: n.tag || 'studbook', renotify: true, icon: '/icon-192.png', badge: '/badge.png', data: { url: n.url || '/' } }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = new URL(e.notification.data?.url || '/', self.location.origin)
  if (url.origin !== self.location.origin) return
  e.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))[0]
    if (open) try { await open.navigate(url.href); return await open.focus() } catch { /* a page that cannot be moved: open a new one */ }
    return self.clients.openWindow(url.href)
  })())
})
