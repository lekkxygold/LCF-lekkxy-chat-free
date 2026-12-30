
self.addEventListener('push', (event) => {
  let payload = {
    title: 'LCF HUB',
    body: 'You have new activity on LCF HUB.',
    url: '/',
    icon: '/icon-192.png',
    badge: '/badge-72.png',
    tag: 'lcf-notification',
  };

  try {
    if (event.data) {
      payload = { ...payload, ...event.data.json() };
    }
  } catch (error) {
    console.error('Invalid push notification payload:', error);
  }

  const notificationOptions = {
    body: payload.body,
    icon: payload.icon,
    badge: payload.badge,
    tag: payload.tag,
    data: {
      url: payload.url || '/',
    },
    vibrate: [150, 100, 150],
  };

  event.waitUntil(
    self.registration.showNotification(
      payload.title || 'LCF HUB',
      notificationOptions
    )
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || '/',
    self.location.origin
  );

  // Only allow navigation within LCF HUB's own origin.
  if (targetUrl.origin !== self.location.origin) {
    return;
  }

  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    }).then(async (clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin)) {
          await client.focus();

          if (client.url !== targetUrl.href) {
            await client.navigate(targetUrl.href);
          }

          return;
        }
      }

      return clients.openWindow(targetUrl.href);
    })
  );
});
