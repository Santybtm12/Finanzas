// Permite abrir la app sin internet, pero con internet siempre muestra la versión nueva.
const CAJA = 'mis-finanzas-v7';
const ARCHIVOS = ['./', 'manifest.json', 'inter.woff2', 'titulos.woff2', 'icono-180.png', 'icono-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Al llegar una versión nueva: borra la copia vieja y recarga las ventanas abiertas.
self.addEventListener('activate', e => e.waitUntil((async () => {
  const viejas = (await caches.keys()).filter(k => k.startsWith('mis-finanzas-') && k !== CAJA);
  await Promise.all(viejas.map(k => caches.delete(k)));
  await self.clients.claim();
  if (viejas.length) for (const v of await self.clients.matchAll({ type: 'window' })) v.navigate(v.url).catch(() => {});
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const pagina = e.request.mode === 'navigate', clave = pagina ? './' : e.request;
  e.respondWith((async () => {
    const c = await caches.open(CAJA), guardado = await c.match(clave);
    const red = fetch(pagina ? e.request.url : e.request, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(clave, r.clone()); return r; });
    if (!guardado) return red;
    e.waitUntil(red.catch(() => {}));
    if (!pagina) return guardado;
    // La página se pide primero a internet; si falla o tarda más de 3 segundos, se usa la guardada.
    const espera = new Promise(ok => setTimeout(() => ok(guardado), 3000));
    return Promise.race([red.then(r => r.ok ? r : guardado).catch(() => guardado), espera]);
  })());
});
