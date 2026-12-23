/* Service worker: guarda o app no celular para funcionar sem internet.
 * Mude VERSION a cada atualização: o celular baixa tudo de novo e troca de versão sozinho. */
const VERSION = 'treino-v2';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'anim.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];
const fresh = (u) => new Request(u, { cache: 'reload' }); // ignora o cache HTTP do navegador

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then(async (c) => {
    await c.addAll(FILES.map(fresh));
    try { await c.add(fresh('seed.js')); } catch (err) { /* seed.js é opcional */ }
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// responde do cache na hora (funciona offline) e atualiza a cópia em segundo plano
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
