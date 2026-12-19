self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function reminderPath(url) {
  return typeof url === 'string' && (url === '/reminders' || url.startsWith('/set/')) ? url : '/dashboard';
}

self.addEventListener('push', (event) => {
  let url = '/dashboard';
  try {
    const data = event.data ? event.data.json() : {};
    url = reminderPath(data.url);
  } catch (error) {
    url = '/dashboard';
  }
  const target = new URL(url, self.location.origin).href;
  event.waitUntil(self.registration.showNotification('Flash Cards', {
    body: 'A card is ready for review.',
    data: { url },
    navigate: target,
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = reminderPath(event.notification.data && event.notification.data.url);
  const target = new URL(path, self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (!client.url.startsWith(self.location.origin) || typeof client.navigate !== 'function') continue;
      try {
        const opened = await client.navigate(target);
        if (opened) return opened.focus();
      } catch (error) {
        // iOS can refuse navigate on a starting window; open the destination instead.
      }
    }
    return self.clients.openWindow(target);
  })());
});
