/* SGC Épargne Pilotée — service worker : réseau d'abord, cache en secours (fonctionne hors ligne) */
const CACHE = 'sgc-epargne-v4';
const SHELL = [
  "./",
  "index.html",
  "style.css",
  "core.js",
  "export.js",
  "views.js",
  "features.js",
  "importer.js",
  "app.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/apple-touch-icon.png",
  "logos/sgc-vertical-couleur.svg",
  "logos/sgc-vertical-blanc.svg",
  "logos/sgc-vertical-marine.svg",
  "logos/sgc-horizontal-couleur.svg",
  "logos/sgc-horizontal-blanc.svg",
  "logos/sgc-horizontal-marine.svg",
  "logos/sgc-monogramme-couleur.svg",
  "logos/sgc-monogramme-blanc.svg",
  "logos/sgc-monogramme-marine.svg"
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // jamais d'interception des appels api.github.com
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request).then(m => m || caches.match('index.html'))));
});
