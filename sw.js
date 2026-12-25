/* Service worker: guarda o app no celular para funcionar sem internet.
 * Mude VERSION a cada atualização: o celular baixa tudo de novo e troca de versão sozinho. */
const VERSION = 'treino-v11';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'anim.js', 'guia.js', 'academia3d.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'academia/three.min.js', 'academia/modelos.js', 'academia/movimentos.js', 'academia/academia.json'];
const fresh = (u) => new Request(u, { cache: 'reload' }); // ignora o cache HTTP do navegador

// poucos downloads por vez e novas tentativas: a rede da academia pode falhar no meio
async function guarda(c, u, vezes = 3) {
  for (let i = 1; ; i++) {
    try { return await c.add(fresh(u)); } catch (e) { if (i >= vezes) throw e; await new Promise((r) => setTimeout(r, 300 * i)); }
  }
}
async function emGrupos(lista, fn, n = 4) { for (let i = 0; i < lista.length; i += n) await Promise.all(lista.slice(i, i + n).map(fn)); }

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then(async (c) => {
    await emGrupos(FILES, (u) => guarda(c, u));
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
