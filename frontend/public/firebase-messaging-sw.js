/* global firebase */
importScripts('https://www.gstatic.com/firebasejs/12.4.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.4.0/firebase-messaging-compat.js');

const configParams = new URL(self.location.href).searchParams;
firebase.initializeApp({
  apiKey: configParams.get('apiKey'),
  authDomain: configParams.get('authDomain'),
  projectId: configParams.get('projectId'),
  storageBucket: configParams.get('storageBucket'),
  messagingSenderId: configParams.get('messagingSenderId'),
  appId: configParams.get('appId'),
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(payload => {
  // Notification payloads are displayed by FCM automatically. Data-only
  // payloads need an explicit notification so they are not silently lost.
  if (payload.notification) return;

  const data = payload.data || {};
  const title = data.title || data.subject || 'Moneyara Alert';
  const options = {
    body: data.body || data.message || '',
    icon: '/client-logo.png',
    badge: '/favicon.ico',
    data: { ...data, link: data.link || '/client/messages' },
  };
  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = event.notification.data?.link || '/client/messages';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => {
      const existing = windows.find(client => new URL(client.url).origin === self.location.origin);
      if (existing) {
        existing.navigate(target);
        return existing.focus();
      }
      return clients.openWindow(target);
    })
  );
});
