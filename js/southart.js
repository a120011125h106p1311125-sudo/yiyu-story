/* =========================================================================
   SOUTHART · v69.1 南門小調整（AI 生圖）
   - 南門地面與樹木維持原樣（使用者要求不動）。
   - 只換兩個程序圖：遠景城鎮剪影（大面積程序 canvas，最顯眼）
     與灌木。作法比照 propart：包裝 buildZone 後遍歷 sprite 換圖。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__SOUTHART__) return;
  var V = '?v=691';
  var cache = {};

  function imageTex(file) {
    if (cache[file]) return cache[file];
    var img = new Image();
    var tex = new THREE.Texture(img);
    tex.anisotropy = 4;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    img.onload = function () { tex.needsUpdate = true; };
    img.onerror = function () { delete cache[file]; };
    img.src = 'assets/prop/' + file + '.webp' + V;
    cache[file] = tex;
    return tex;
  }

  function swapSouth() {
    return 0; // v70.54 南門只留整圖，舊遠景城鎮/灌木拼貼一律不再換圖疊上（townrebuild 全清）
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return 0;
    var swapped = 0;
    R.ZONE.group.traverse(function (o) {
      if (!o.isSprite || !o.material || !o.material.map) return;
      if (o.renderOrder >= 18) return; // 怪物/寵物精靈不換圖
      if (o.userData && o.userData.artId) return; // 樹木不動
      var w = Math.abs(o.scale.x), h = Math.abs(o.scale.y);
      if (w >= 50 && h >= 10) { // 遠景城鎮（76x18）
        o.material.map = imageTex('town_skyline');
        o.material.opacity = 0.96;
        o.material.needsUpdate = true;
        swapped++;
      } else if (w < 2.2 && h < 2.2 && o.material.map.image &&
                 o.material.map.image.width === 512 &&
                 o.material.map.image.height === 512) { // 灌木
        o.material.map = imageTex('meadow_bush');
        o.material.color.setHex(0xffffff);
        o.material.needsUpdate = true;
        swapped++;
      }
    });
    return swapped;
  }

  function patch() {
    var R = window.__RO3__;
    if (!R || typeof R.buildZone !== 'function' || R.__southart) return false;
    var orig = R.buildZone;
    R.buildZone = function (id, opts) {
      var r = orig.call(this, id, opts);
      if (id === 'prt_fild08') { try { swapSouth(); } catch (e) {} }
      return r;
    };
    R.__southart = true;
    if (R.ZONE && R.ZONE.id === 'prt_fild08') { try { swapSouth(); } catch (e) {} }
    return true;
  }
  if (!patch()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (patch() || ++tries > 40) clearInterval(iv);
    }, 250);
  }

  window.__SOUTHART__ = { version: '70.59', swapSouth: swapSouth };
})();
