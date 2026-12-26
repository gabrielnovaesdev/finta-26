// Finta 26 without internet. Everything of one version is kept together; a new version waits until every page of the old one is closed.
const NOW = "VERSAO", FILES = ["ARQUIVOS"];
self.addEventListener('install', e => e.waitUntil(caches.open(NOW).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'no-cache' })))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('finta-') && k !== NOW).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const home = new URL('./', self.registration.scope).pathname, path = u.pathname === home + 'index.html' ? home : u.pathname; if (!path.startsWith(home) || !FILES.some(f => new URL(f, self.registration.scope).pathname === path)) return;
  e.respondWith(caches.open(NOW).then(c => c.match(path)).then(r => r ?? fetch(e.request)));
});
