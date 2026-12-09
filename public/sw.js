// Сервис-воркер Haqiqat: позволяет открывать приложение без интернета.
// Правовая помощь, самопроверка и страницы работают офлайн; проверка файлов требует интернета.
const CACHE = 'haqiqat-v3';
const SHELL = ['/', '/index.html', '/about.html', '/privacy.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Запросы к серверу проверки и чужие адреса не трогаем и не сохраняем.
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  // Страницы: сначала сеть (чтобы видеть свежую версию), без сети — сохранённая копия.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(url.pathname === '/' ? '/' : url.pathname, copy));
      return res;
    }).catch(() => caches.match(url.pathname, { ignoreSearch: true })
      .then((r) => r || caches.match(url.pathname + '.html'))
      .then((r) => r || caches.match('/'))));
    return;
  }
  // Иконки и прочие файлы: сначала сохранённая копия.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req)));
});
