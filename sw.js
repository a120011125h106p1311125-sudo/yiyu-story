/* 奕語物語 · v62.0 離線快取層
   背景：CDN 邊緣冷啟動實測 TTFB 最慢 23 秒、且無 cache-control。
   策略：首次不預抓（避免與首屏搶頻寬），等首屏進世界後再在背景把資源灌進
   CacheStorage；之後每次開啟 js/css/貼圖直接本機讀，不再走 CDN。 */
'use strict';

var VER = '1035'; // v70.146 由 js/version.js __CACHE_VER__ 同步(打包 assert 對齊),舊快取activate清除
var CACHE = 'ro3-cache-v' + VER;
var HTML_CACHE = 'ro3-html-v' + VER;

var CORE = [
  'css/game.css?v=' + VER,
  'js/three.min.js?v=' + VER,
  'js/app.min.js?v=' + VER,
  'js/townplus.js?v=' + VER,
  'js/atmos.js?v=' + VER,
  'js/townart.js?v=' + VER,
  'js/wildart.js?v=' + VER,
  'js/bundle.min.js?v=' + VER,
  'js/central/npc.js?v=' + VER,
  'js/art132.js?v=' + VER
]; /* v70.330 NPC保底圖全清未重生,停預熱不存在檔案 */

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function () { return self.skipWaiting(); }).catch(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    try {
      var ks = await caches.keys();
      await Promise.all(ks.map(function (k) {
        if (k !== CACHE && k !== HTML_CACHE) return caches.delete(k);
      }));
    } catch (err) {}
    try { await self.clients.claim(); } catch (err) {}
  })());
});

/* v70.335 所有網路請求加逾時:CDN對不存在檔/冷邊緣無回應時,
   舊版fetch無逾時永久掛住連線,冷開遮罩等圖+重載整頁無回應。
   逾時視同失敗走快取/保底,不無限等。 */
function fetchT335(req, opts, ms) {
  var ctrl = new AbortController();
  var tid = setTimeout(function () { ctrl.abort(); }, ms);
  var o = {}; opts = opts || {};
  for (var k in opts) o[k] = opts[k];
  o.signal = ctrl.signal;
  return fetch(req, o).then(function (r) { clearTimeout(tid); return r; },
    function (e) { clearTimeout(tid); throw e; });
}

/* 背景預熱：一次兩個、間隔 250ms，不跟首屏搶頻寬 */
function warm(list) {
  var c;
  return caches.open(CACHE).then(function (cc) {
    c = cc;
    var i = 0;
    function step() {
      if (i >= list.length) return;
      var batch = list.slice(i, i + 2); i += 2;
      Promise.all(batch.map(function (u) {
        return c.match(u).then(function (hit) {
          if (hit) return;
          return fetchT335(u, { cache: 'reload' }, 8000).then(function (r) {
            if (r && r.ok) return c.put(u, r);
          }).catch(function () {}); /* v70.335 預熱逾時跳過,不掛住整批 */
        });
      })).then(function () { setTimeout(step, 250); });
    }
    step();
  });
}

self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'warm') {
    var extra = d.extra || [];
    warm(CORE.concat(extra));
    if (e.ports && e.ports[0]) { try { e.ports[0].postMessage('warmed'); } catch (x) {} }
  }
});

function isAsset(url) {
  return /\.(js|css|webp|png|jpg|jpeg|gif|svg|woff2?|ttf|json|mp3|ogg)$/i.test(url.pathname);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u;
  try { u = new URL(req.url); } catch (err) { return; }
  if (u.origin !== self.location.origin) return;

  // 1) HTML：先網路（保新），3.5s 內沒回來就吃快取
  if (req.mode === 'navigate' || /\.html?$/i.test(u.pathname)) {
    e.respondWith((async function () {
      var hc = await caches.open(HTML_CACHE);
      try {
        var ctrl = new AbortController();
        var tid = setTimeout(function () { ctrl.abort(); }, 9000);
        var res = await fetch(req, { signal: ctrl.signal, cache: 'no-store' });
        clearTimeout(tid);
        if (res && res.ok) { hc.put(req, res.clone()); return res; }
        var hit = await hc.match(req);
        return hit || res;
      } catch (err) {
        var hit2 = await hc.match(req);
        if (hit2) return hit2;
        return new Response('<meta charset="utf-8"><body style="background:#0e1621;color:#cfe6ff;font:16px/1.7 sans-serif;padding:28px">離線，且尚無本機快取。請連上網路後重新整理。</body>', { headers: { 'content-type': 'text/html;charset=utf-8' } });
      }
    })());
    return;
  }

  // 2) js/css：network-first（v70.156 冷載入必跑新版,不吃舊快取）,離線才吃快取
  if (/\.(js|css)$/i.test(u.pathname)) {
    e.respondWith((async function () {
      var c = await caches.open(CACHE);
      try {
        var resN = await fetchT335(req, { cache: 'no-cache' }, 6000); /* v70.335 6s無回應吃快取,不掛重載 */
        if (resN && resN.ok) { c.put(req, resN.clone()); return resN; }
        var hitN = await c.match(req, { ignoreSearch: true });
        return hitN || resN;
      } catch (err) {
        var hitN2 = await c.match(req, { ignoreSearch: true });
        if (hitN2) return hitN2;
        throw err;
      }
    })());
    return;
  }
  // 3) 其他靜態資源：先快取（秒開），背景悄悄更新
  if (isAsset(u)) {
    e.respondWith((async function () {
      var c = await caches.open(CACHE);
      var hit = await c.match(req);
      if (hit) {
        fetch(req).then(function (res) {
          if (res && res.ok) c.put(req, res.clone());
        }).catch(function () {});
        return hit;
      }
      try {
        var res2 = await fetchT335(req, {}, 8000); /* v70.335 非關鍵圖8s逾時保底,不佔連線擋冷開 */
        if (res2 && res2.ok) c.put(req, res2.clone());
        return res2;
      } catch (err) {
        var hit3 = await c.match(req, { ignoreSearch: true });
        if (hit3) return hit3;
        /* v70.335 逾時/失敗回404讓載入端走保底後補,不throw掛住頁面 */
        return new Response('', { status: 404, statusText: 'asset timeout 335' });
      }
    })());
    return;
  }
});
