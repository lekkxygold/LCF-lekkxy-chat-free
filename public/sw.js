
self.addEventListener('push', (event) => {
  let payload = {
    title: 'LCF HUB',
    body: 'You have new activity on LCF HUB.',
    url: '/',
    icon: '/logo192.png',
    badge: '/logo192.png',
    tag: 'lcf-notification',
  };

  if (event.data) {
    try {
      const incoming = event.data.json();
      payload = { ...payload, ...incoming };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const options = {
    body: payload.body,
    icon: payload.icon,
    badge: payload.badge,
    tag: payload.tag,
    renotify: true,
    data: { url: payload.url || '/' },
    vibrate: [150, 100, 150],
  };

  event.waitUntil(
    self.registration.showNotification(
      payload.title || 'LCF HUB',
      options
    )
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil((async () => {
    let targetUrl;

    try {
      targetUrl = new URL(
        event.notification.data?.url || '/',
        self.location.origin
      );

      if (targetUrl.origin !== self.location.origin) {
        targetUrl = new URL('/', self.location.origin);
      }
    } catch {
      targetUrl = new URL('/', self.location.origin);
    }

    const windows = await clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });

    for (const client of windows) {
      if (client.url.startsWith(self.location.origin)) {
        await client.focus();

        if (client.url !== targetUrl.href) {
          await client.navigate(targetUrl.href);
        }

        return;
      }
    }

    await clients.openWindow(targetUrl.href);
  })());
});
