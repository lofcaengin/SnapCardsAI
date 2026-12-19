self.addEventListener('push', (event) => {
  let url = '/dashboard';
  try {
    const data = event.data ? event.data.json() : {};
    if (typeof data.url === 'string' && (data.url === '/reminders' || data.url.startsWith('/set/'))) url = data.url;
  } catch (error) {
    url = '/dashboard';
  }
  event.waitUntil(self.registration.showNotification('Flash Cards', {
    body: 'A card is ready for review.',
    data: { url },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data && event.notification.data.url;
  const path = typeof url === 'string' && (url === '/reminders' || url.startsWith('/set/')) ? url : '/dashboard';
  event.waitUntil(self.clients.openWindow(new URL(path, self.location.origin).href));
});
