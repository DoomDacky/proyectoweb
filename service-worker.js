// Service worker de Uniformes Mariano's (misma mecánica que Parcial3/segunda:
// install -> precache, activate -> limpia cachés viejas, fetch -> caché).
// Cambia la versión cada vez que modifiques un archivo precacheado.
const CACHE_NAME = 'uniformes-pwa-v2';
const ASSETS = [
    './',
    './index.html',
    './login.html',
    './dashboard.html',
    './kinder.html',
    './primaria.html',
    './secundaria.html',
    './carrito.html',
    './compras.html',
    './perfil.html',
    './manifest.json',
    './CSS/login.css',
    './CSS/perfil.css',
    './CONTROLER/pwa.js',
    './CONTROLER/carrito.js',
    './CONTROLER/local-store.js',
    './CONTROLER/tienda.js',
    './CONTROLER/controler.js',
    './CONTROLER/perfil.js',
    './img/icon-192.png',
    './img/icon-512.png',
    './img/LogoLocal.png',
    './img/ImgLocal.png',
    './img/imgKinder.jpeg',
    './img/ImgKinder2.jpeg',
    './img/imgKinder3.jpeg',
    './img/imgPrimaria.jpeg',
    './img/imgPrimaria2.jpg',
    './img/imgPrimaria3.jpeg',
    './img/imgSecu.jpeg',
    './img/imgSecu2.jpg',
    './img/imgSecu3.jpeg',
    './img/Usuario.jpg',
    'https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css',
    'https://cdn.jsdelivr.net/npm/jquery@3.5.1/dist/jquery.slim.min.js',
    'https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/js/bootstrap.bundle.min.js'
];

// Instalación: guarda los archivos estáticos en caché. Se agregan uno por uno
// para que un archivo faltante no invalide toda la instalación.
self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => Promise.all(
                ASSETS.map((url) => cache.add(url).catch((err) => console.warn('No se cacheó', url, err)))
            ))
            .then(() => self.skipWaiting())
    );
});

// Activación: borra las cachés de versiones anteriores
self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// Fetch:
//  - POST, PHP y /api/ (sesión, ventas, compras, perfiles) -> siempre red, nunca caché.
//  - Páginas HTML -> red primero (para ver cambios) y caché si no hay conexión.
//  - Todo lo demás (css, js, imágenes, CDN) -> caché primero, con red como respaldo.
self.addEventListener('fetch', (e) => {
    const req = e.request;
    const url = new URL(req.url);

    if (req.method !== 'GET' || url.pathname.endsWith('.php') || url.pathname.includes('/api/')) {
        return; // el navegador lo maneja normal
    }

    if (req.mode === 'navigate') {
        e.respondWith(
            fetch(req)
                .then((res) => {
                    const copia = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copia));
                    return res;
                })
                .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html')))
        );
        return;
    }

    e.respondWith(
        caches.match(req).then((cached) => {
            if (cached) return cached;
            return fetch(req).then((res) => {
                if (res.ok) {
                    const copia = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copia));
                }
                return res;
            });
        })
    );
});
