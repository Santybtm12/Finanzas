// Guarda la app en el teléfono para que abra sin internet.
const CAJA = 'mis-finanzas-v6';
const ARCHIVOS = ['./', 'manifest.json', 'inter.woff2', 'titulos.woff2', 'icono-180.png', 'icono-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('mis-finanzas-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// Abre al instante lo guardado y, si hay internet, trae la versión nueva para la próxima vez.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const clave = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CAJA).then(async c => {
    const guardado = await c.match(clave);
    const nuevo = fetch(e.request, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(clave, r.clone()); return r; });
    if (!guardado) return nuevo;
    e.waitUntil(nuevo.catch(() => {}));
    return guardado;
  }));
});
