/* =========================================================================
   ORXcoin ($ORX) - Background Web Push Service Worker (v5.3)
   Handles push notifications while closed/backgrounded & deep-link routing
   ========================================================================= */

const ORX_DEFAULT_ICON = '/logo.png.jpg?v=5.3';

self.addEventListener('install', function (event) {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', function (event) {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = {
      title: 'ORXcoin ($ORX)',
      body: event.data ? event.data.text() : ''
    };
  }

  const title = data.title || 'ORXcoin ($ORX)';
  const targetTab = data.targetTab || (data.data && data.data.targetTab) || 'homeTab';
  const eventKey = data.eventKey || (data.data && data.data.eventKey) || ('orx_' + Date.now());
  const deepUrl = data.url || ('/?tab=' + encodeURIComponent(targetTab));

  const options = {
    body: data.body || '',
    icon: data.icon || ORX_DEFAULT_ICON,
    badge: data.badge || ORX_DEFAULT_ICON,
    tag: eventKey,
    renotify: false,
    requireInteraction: Boolean(data.requireInteraction),
    vibrate: [140, 60, 180],
    dir: data.dir || 'auto',
    lang: data.lang || 'ar',
    data: {
      url: deepUrl,
      targetTab: targetTab,
      eventKey: eventKey,
      eventType: data.eventType || ''
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const notifData = (event.notification && event.notification.data) || {};
  const targetTab = notifData.targetTab || 'homeTab';
  const targetUrl = notifData.url || ('/?tab=' + encodeURIComponent(targetTab));

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if ('focus' in client) {
          return client.focus().then(function (focused) {
            if (focused && typeof focused.postMessage === 'function') {
              focused.postMessage({ type: 'ORX_OPEN_TAB', tab: targetTab });
            }
            return focused;
          });
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return null;
    })
  );
});

self.addEventListener('pushsubscriptionchange', function (event) {
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      clientList.forEach(function (client) {
        client.postMessage({ type: 'ORX_PUSH_SUBSCRIPTION_CHANGED' });
      });
    })
  );
});
