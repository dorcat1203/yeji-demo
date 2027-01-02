// 業績單：把網頁存一份在裝置裡，斷網也打得開。只存網頁本身，不碰業績資料。
const C = 'yeji-page-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('yeji-page-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
// 網址後面那串（登入回來的代號）只留給網頁自己看，存的時候不帶
const clean = r => new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.mode !== 'navigate' || e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  const key = u.origin + u.pathname;
  // 有網路就拿最新的，順便更新存的那份
  const net = fetch(key, { cache: 'no-cache', credentials: 'same-origin' }).then(async r => {
    if (r.ok && !r.redirected && (r.headers.get('content-type') || '').includes('text/html')) await (await caches.open(C)).put(key, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const old = await (await caches.open(C)).match(key);
    if (!old) return clean(await net);
    // 斷網、網站出錯、4 秒還沒回應，就用存的那份
    return clean(await Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(f => setTimeout(f, 4000, old))]));
  })());
});
