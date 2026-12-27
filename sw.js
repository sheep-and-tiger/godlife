// 알림을 보여 주고, 누르면 앱을 연다. 내용은 저장하지 않는다
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let n = {}; try { n = e.data.json().notification || {} } catch { }
  e.waitUntil(self.registration.showNotification(n.title || '갓생살기', { body: n.body || '앱에서 확인해 주세요.', tag: n.tag || 'gs', renotify: true, lang: 'ko', icon: 'icon-180.png' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow('./') }));
});
