const SURUM = "kutuphane-v2";
const KABUK = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", ev => {
  ev.waitUntil(caches.open(SURUM).then(c => Promise.all(KABUK.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", ev => {
  ev.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", ev => {
  const r = ev.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);

  // Supabase okuma verisi: önce ağ, internet yoksa son kaydedilen
  if (u.hostname.endsWith(".supabase.co")) {
    if (!u.pathname.startsWith("/rest/v1/")) return;
    ev.respondWith(fetch(r).then(res => {
      if (res.ok) { const k = res.clone(); caches.open(SURUM).then(c => c.put(r.url, k)); }
      return res;
    }).catch(() => caches.match(r.url).then(m => m || new Response("[]", {status: 503, headers: {"Content-Type": "application/json"}}))));
    return;
  }

  // Sayfa ve dosyalar: önce ağ, internet yoksa önbellek
  if (u.origin === location.origin) {
    ev.respondWith(fetch(r).then(res => {
      if (res.ok) { const k = res.clone(); caches.open(SURUM).then(c => c.put(r, k)); }
      return res;
    }).catch(() => caches.match(r, {ignoreSearch: true}).then(m => m || (r.mode === "navigate" ? caches.match("index.html") : Response.error()))));
  }
});
