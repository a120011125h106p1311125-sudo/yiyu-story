/* =========================================================================
   MAPART · v66 地圖美術升級（AI 生圖地面貼圖，取代程序繪製地面）
   - 第一批：town 普隆德拉 / grass 南門草原 / forest 吉芬森林 / sand 夢羅克沙漠
   - 作法：包裝 __WORLD3__.groundTex，有生圖貼圖的地面種類改用圖片，
     還沒生圖的種類自動退回原本的程序貼圖，不影響其他地圖。
   - 貼圖非同步載入：先回傳 THREE.Texture，圖片到了自動更新，
     不佔首屏、不擋進世界。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__MAPART__) return;

  var FILES = {
    town: 'assets/map/town.webp?v=757',
    grass: 'assets/map/grass.webp?v=757',
    forest: 'assets/map/forest.webp?v=662',
    sand: 'assets/map/sand.webp?v=662',
    maple: 'assets/map/maple.webp?v=662',
    cherry: 'assets/map/cherry.webp?v=662',
    snow: 'assets/map/snow.webp?v=662',
    sea: 'assets/map/sea.webp?v=662',
    lava: 'assets/map/lava.webp?v=663',
    gothic: 'assets/map/gothic.webp?v=663',
    abbey: 'assets/map/abbey.webp?v=663',
    lab: 'assets/map/lab.webp?v=663',
    clock: 'assets/map/clock.webp?v=663',
    kunlun: 'assets/map/kunlun.webp?v=716',
    juno: 'assets/map/juno.webp?v=718',
    starfall: 'assets/map/starfall.webp?v=720',
    worldroot: 'assets/map/worldroot.webp?v=722'
  };
  var cache = {};

  // v70.44 地面空白修復：舊版直接回傳空圖 Texture，未載入/載入失敗時
  // 整片地面空白且永遠不恢復。改先用程序地面 canvas 當底圖（永不空白），
  // 生圖載入成功後原地換 image；失敗自動重試 3 次。
  function imageTex(kind, orig) {
    if (cache[kind]) return cache[kind];
    var base = null;
    try { base = orig ? orig(kind) : null; } catch (e) {} // v70.50 整圖平面下墊正確種類地面（中央石板/南門草地），整圖未載完也不套錯/不空白
    var tex = new THREE.Texture(base && base.image ? base.image : undefined);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    cache[kind] = tex;
    var tries = 0;
    (function load() {
      var img = new Image();
      img.onload = function () {
        if (img.naturalWidth > 1) { tex.image = img; tex.needsUpdate = true; tex.__ready = true; }
      };
      img.onerror = function () { if (++tries < 3) setTimeout(load, 1500 * tries); };
      img.src = FILES[kind] + (tries ? '&rt=' + tries : '');
    })();
    return tex;
  }

  function patch() {
    var patched = false;
    ['__WORLD3__', '__WORLD2__'].forEach(function (name) {
      var W = window[name];
      if (!W || typeof W.groundTex !== 'function' || W.__mapart) return;
      var orig = W.groundTex;
      W.groundTex = function (kind) {
        if (FILES[kind] && typeof THREE !== 'undefined') {
          try { return imageTex(kind, orig); } catch (e) { /* 退回程序貼圖 */ }
        }
        return orig(kind);
      };
      W.__mapart = true;
      patched = true;
    });
    return patched;
  }

  // __WORLD3__ 在 app.js 載入時建立；本檔排在 worldplus 之後，
  // 一般情況一次就 patch 成功，保險起見再輪詢幾次。
  if (!patch()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (patch() || ++tries > 40) clearInterval(iv);
    }, 250);
  }

  // 閒置時預抓，讓第一次換地圖不用等圖
  // v70.45 只預載城鎮地面；其他地圖地面用到再載，不與 NPC/怪物貼圖搶頻寬
  (function () { [FILES.town,FILES.grass].forEach(function(f){var i=new Image();i.src=f;}); })();

  window.__MAPART__ = { files: FILES, cache: cache, version: '70.57' };
})();
