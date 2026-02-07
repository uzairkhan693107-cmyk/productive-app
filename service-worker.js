const CACHE_NAME = 'zenith-v1';
const ASSETS_TO_CACHE = [
  './index.html',
  './manifest.json',
  './logo.png',
  './mouse.mp3',
  './Alarm.mp3',
  'https://unpkg.com/react@18/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18/umd/react-dom.production.min.js',
  'https://unpkg.com/@babel/standalone/babel.min.js',
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth-compat.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting(); // Force update if new version
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Opened cache');
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      // Cache hit - return response
      if (response) {
        return response;
      }

      // Clone the request
      const fetchRequest = event.request.clone();

      return fetch(fetchRequest).then((response) => {
        // Check if we received a valid response
        if (!response || response.status !== 200 || response.type !== 'basic' && response.type !== 'cors' && response.type !== 'opaque') {
          return response;
        }

        // Clone the response
        const responseToCache = response.clone();

        caches.open(CACHE_NAME).then((cache) => {
          // Only cache if valid scheme (http/https) to avoid chrome-extension errors
          if (event.request.url.startsWith('http')) {
            cache.put(event.request, responseToCache);
          }
        });

        return response;
      }).catch(err => {
        // Network failed, if it's the main page properly return cached index if possible,
        // but match() above handles specific assets.
        // If navigation request and offline, return index.html?
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('Clearing old cache', cache);
            return caches.delete(cache);
          }
        })
      );
    })
  );
  return self.clients.claim();
});
// Notification Click Handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      if (clientList.length > 0) {
        let client = clientList[0];
        for (let i = 0; i < clientList.length; i++) {
          if (clientList[i].focused) {
            client = clientList[i];
          }
        }
        return client.focus();
      }
      return clients.openWindow('./');
    })
  );
});

// Message Listener for Alarm Triggers
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'ALARM_TRIGGER') {
    const options = {
      body: event.data.body || 'Time to wake up and conquer your goals!',
      icon: './logo.png',
      badge: './logo.png',
      vibrate: [200, 100, 200, 100, 200, 100, 200],
      tag: 'zenith-alarm',
      renotify: true,
      requireInteraction: true,
      actions: [
        { action: 'open', title: 'Open Zenith' }
      ]
    };

    event.waitUntil(
      self.registration.showNotification(event.data.title || 'ZENITH ALARM', options)
    );
  }
});
