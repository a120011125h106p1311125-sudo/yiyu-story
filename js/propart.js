/* =========================================================================
   PROPART · v68 樹木建築場景物件升級（AI 生圖，取代程序繪製物件）
   - 物件：主城建築x2 / 市集攤位 / 櫻花樹 / 楓樹 / 松樹 / 鳥居 /
     枯樹 / 仙人掌 / 珊瑚 / 墓碑 / 雪人 / 哥德石柱 / 培養槽 /
     蘋果樹 / 灌木
   - 作法：包裝 __RO3__.buildZone，建完地圖後遍歷場景 sprite，
     依「地圖類型 + 原程序貼圖 canvas 尺寸」辨識物件種類，
     把 material.map 換成生圖貼圖。不改 app.js、不動數值/碰撞。
   - 南門 prt_fild08 完全不動（使用者要求）。
   - 貼圖非同步載入 + 閒置預抓，不佔首屏。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__PROPART__) return;

  var V = '?v=683';
  // name -> [檔案, 寬高比]
  var PROPS = {
    house1: ['house1', 1.043], house2: ['house2', 1.056],
    stall: ['stall', 1.056], sakura: ['sakura', 1.014],
    maple: ['maple', 1.0], pine: ['pine', 0.795],
    torii: ['torii', 1.140], deadtree: ['deadtree', 0.941],
    cactus: ['cactus', 0.756], coral: ['coral', 1.041],
    grave: ['grave', 1.0], snowman: ['snowman', 0.840],
    gpillar: ['gpillar', 0.453], tank: ['tank', 0.564],
    tree: ['tree', 0.998], bush: ['bush', 1.069],
    lamp: ['lamp', 0.430], portal: ['portal', 0.805],
    candle: ['candle', 0.365], kelp: ['kelp', 0.443],
    rock: ['rock', 0.982], shroom: ['shroom', 1.045],
    pillar: ['pillar', 0.373], window: ['window', 0.363],
    fountain: ['fountain', 1.0], temple: ['temple', 1.0],
    carpet: ['carpet', 0.5], fence: ['fence', 1.323]
  };
  var cache = {};

  function imageTex(name) {
    if (cache[name]) return cache[name];
    var img = new Image();
    var tex = new THREE.Texture(img);
    tex.anisotropy = 4;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    img.onload = function () { tex.needsUpdate = true; };
    img.onerror = function () { delete cache[name]; };
    img.src = 'assets/prop/' + PROPS[name][0] + '.webp' + V;
    cache[name] = tex;
    return tex;
  }

  // 依地圖 props 類型 + 原貼圖尺寸辨識物件；回傳 prop 名稱或 null
  function identify(props, w, h, sp) {
    var key = w + 'x' + h;
    if (key === '512x488') { // 主城建築（4 種配色輪替 -> 2 張生圖輪替）
      var n = Math.round(Math.abs(sp.position.x) + Math.abs(sp.position.z));
      return n % 2 ? 'house1' : 'house2';
    }
    if (key === '160x160') return 'stall';
    if (key === '192x256') {
      if (props === 'sakura') return 'sakura';
      if (props === 'maple') return 'maple';
      if (props === 'snow') return 'pine';
      return null;
    }
    if (key === '96x192') return 'lamp';
    if (key === '64x160') {
      if (props === 'sea') return 'kelp';
      if (props === 'gothic' || props === 'abbey') return 'candle';
      return null;
    }
    if (key === '256x256' && Math.abs(sp.scale.x) > 4 && Math.abs(sp.scale.x) < 5 &&
        sp.center && Math.abs(sp.center.y - 0.5) < 0.01) return 'portal';
    if (key === '256x256' && (props === 'maple' || props === 'sakura')) return 'torii';
    if (key === '160x192') {
      if (props === 'forest') return 'deadtree';
      if (props === 'abbey' || props === 'gothic') return 'grave';
      return null;
    }
    if (key === '128x176') return 'cactus';
    if (key === '192x192') return 'coral';
    if (key === '128x160') return 'snowman';
    if (key === '128x320') return 'gpillar';
    if (key === '160x128' && props === 'lava') return 'rock';
    if (key === '128x128' && props === 'forest') return 'shroom';
    if (key === '128x128' && (props === 'meadow' || props === 'meadow2')) return 'fence';
    if (key === '192x320') return 'window';
    if (key === '128x256') {
      if (props === 'lab') return 'tank';
      if (props === 'tower' || props === 'gothic' || props === 'abbey') return 'gpillar';
      if (props === 'desert' || props === 'sea') return 'pillar';
      return null;
    }
    return null;
  }

  function swapZone(mapId) {
    if (mapId === 'prt_fild08') return 0; // 南門不動
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group || !R.WORLD_MAPS) return 0;
    var M = R.WORLD_MAPS[mapId];
    var props = M ? M.props : '';
    var swapped = 0;
    R.ZONE.group.traverse(function (o) {
      if (o.isMesh && o.material && o.material.map && o.material.map.image) {
        var mim = o.material.map.image;
        var mname = null;
        if (mim.width === 256 && mim.height === 256 && props === 'town') mname = 'fountain';
        else if (mim.width === 256 && mim.height === 256 && props === 'sea') mname = 'temple';
        else if (mim.width === 128 && mim.height === 512) mname = 'carpet';
        if (mname && PROPS[mname]) {
          o.material.map = imageTex(mname);
          o.material.transparent = true;
          o.material.needsUpdate = true;
          swapped++;
        }
        return;
      }
      if (!o.isSprite || !o.material || !o.material.map) return;
      if (o.renderOrder >= 18) return; // 怪物/寵物精靈不換圖
      var map = o.material.map;
      var name = null;
      if (R.TEX && map === R.TEX.tree) name = 'tree';
      else if (R.TEX && map === R.TEX.bush) name = 'bush';
      else {
        var im = map.image;
        if (!im || !im.width) return;
        name = identify(props, im.width, im.height, o);
      }
      if (!name || !PROPS[name]) return;
      o.material.map = imageTex(name);
      if (name === 'portal' && typeof THREE !== 'undefined') o.material.blending = THREE.NormalBlending;
      o.material.needsUpdate = true;
      // 依生圖寬高比修正寬度（高度不變，保留左右翻轉）
      var sign = o.scale.x < 0 ? -1 : 1;
      o.scale.x = sign * Math.abs(o.scale.y) * PROPS[name][1];
      swapped++;
    });
    return swapped;
  }

  function patch() {
    var R = window.__RO3__;
    if (!R || typeof R.buildZone !== 'function' || R.__propart) return false;
    var orig = R.buildZone;
    R.buildZone = function (id, opts) {
      var r = orig.call(this, id, opts);
      try { swapZone(id); } catch (e) { /* 換圖失敗不影響遊戲 */ }
      return r;
    };
    R.__propart = true;
    // 若進世界時本模組才載入完成，補換目前地圖一次
    if (R.ZONE && R.ZONE.id) { try { swapZone(R.ZONE.id); } catch (e) {} }
    return true;
  }
  if (!patch()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (patch() || ++tries > 60) clearInterval(iv);
    }, 250);
  }

  function preload() {
    Object.keys(PROPS).forEach(function (name) {
      var im = new Image();
      im.src = 'assets/prop/' + PROPS[name][0] + '.webp' + V;
    });
  }
  if (window.requestIdleCallback) requestIdleCallback(preload, { timeout: 5000 });
  else setTimeout(preload, 3000);

  window.__PROPART__ = { props: PROPS, swapZone: swapZone, version: '68.0' };
})();
