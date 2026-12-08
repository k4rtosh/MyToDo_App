/* Service worker: офлайн-оболочка приложения «MyToDo».
   Навигация — всегда сеть (мимо HTTP-кэша, чтобы обновления приезжали сразу),
   при отсутствии сети — кэш. Остальные GET — кэш, при промахе — сеть с докладыванием.

   Версия кэша: поднимать при любом изменении index.html или ассетов.
   Новый воркер НЕ активируется сам: страница показывает «Вышло обновление»,
   после нажатия приходит SKIP_WAITING и происходит перезагрузка. */

const CACHE = 'todo-shell-v24';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.ico',
  './icons/favicon.svg',
  './icons/favicon-16.png',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // ВАЖНО: кэшируем только свои файлы (оболочку приложения).
  // Запросы к Supabase (другой origin) не трогаем — иначе приложение читает
  // задачи из кэша браузера вместо базы и «не видит» изменения с других устройств.
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // HTML-страница: всегда из сети, мимо HTTP-кэша браузера (иначе после деплоя
  // можно ещё десять минут видеть старую версию из-за Cache-Control GitHub Pages)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html').then(hit => hit || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      return res;
    }))
  );
});
