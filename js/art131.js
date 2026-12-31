/* ART131 v70.131:名牌單一權威寫入+美術第三變體資產/重擺
   名牌根因(v70.130 毛毛查驗:錯位漂浮、站在NPC旁名牌沒有):
   同一 .plusTag 每幀被四個寫入者競寫——
   (1) townplus(bundle) rAF:錨 (n.x, n.y+tagY=3.95k, n.z) 建築高,
       s.y<=28 就 display:none(站旁邊時牌投到畫面上緣外=沒名牌);
   (2) fix754 preRender:錨攤位座標(老闆本體 z+1.35 錯位) y2.30,
       且 display:none 時不寫(救不回);
   (3) central tagOcclusion:建築矩形遮擋直接 display:none;
   (4) art130 rAF:錨老闆本體 y2.22、Manhattan 距離<34。
   誰最後寫誰贏,幀間在 3.95 漂浮/2.22 本體/隱藏之間跳=錯位漂浮。
   居民/模板 DOM 名牌同理多寫入者(art129 transform 定位 vs
   art130 left/top),3D 名牌板 center 未統一(0.5,0.5) 壓頭。
   修法:art131 單一權威——本檔 script 順序在所有名牌寫入者之後,
   DOM 名牌由本檔 rAF 最後寫入(同幀 paint 前最終狀態);
   fix754 plusTagTick759 停用、central tagOcclusion 停藏、
   art129/art130 tagTick 停寫(只留資產/登記)。
   錨點一律 NPC 本體座標 (x,z) 偏移 0、y=terrain+2.22(2.05頭頂
   +0.17)、歐氏距離、近距<=8 必顯示(投影夾回畫面內不藏)、
   <34 顯示 18~34 漸淡。3D 名牌板 preRender 最終守正:
   center(0.5,0) 底錨貼 2.22、2.0x0.53、近距必顯。
   美術:AI 生圖第三變體母檔 assets/sample131-masters/
   props-variant2-master.webp,衍生 assets/sample131/
   (house3 紅瓦屋/tree2 圓冠橡樹/stall3 花車/lamp3 石燈/
   crates 木箱桶/hedge 花圃)。中央/野外 house/tree/stall/lamp
   三變體輪替(原圖/v129變體/v131變體),不再鏡像複製同一張;
   樹攤燈確定性重擺打破對稱排;木箱花圃新擺中央象限角與
   南門路邊帶碰撞接觸陰影;尺寸表精確高、腳底錨、暖午光
   tint 統一。可回退 enabled=false。 */
(function () {
'use strict';
if (window.__ART131__) return;
var V = '?v=832';
var enabled = true;
var NPC_H = 2.05, TAG_Y = NPC_H + 0.17; /* 2.22 */
var NEAR = 8, SHOW_D = 34, FADE_D = 18;

function hash(x, z) {
  var n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
var texCache = {};
function tex(path) {
  if (!texCache[path]) {
    var t = new THREE.TextureLoader().load(path + V);
    t.anisotropy = 16; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    texCache[path] = t;
  }
  return texCache[path];
}

/* ============ 名牌單一權威 ============ */
var css = document.createElement('style');
css.id = 'art131CSS';
css.textContent =
  '.npc-name131{position:fixed;left:0;top:0;z-index:122;pointer-events:none;' +
  'transform:translate(-50%,-100%);white-space:nowrap;display:none;color:#fff;' +
  'font:700 11px/1.25 "Noto Sans TC","Microsoft YaHei",sans-serif;' +
  'text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 4px rgba(0,0,0,.75),-1px 0 0 rgba(43,33,24,.8),1px 0 0 rgba(43,33,24,.8)}' +
  '.npc-name131.guard{color:#bfe3ff}';
(document.head || document.documentElement).appendChild(css);

/* 功能NPC plusTag 本體座標(老闆站攤前 z+1.35,與 central layout owners 一致) */
var PLUS_BODY = {
  '委託板': [-5.4, 12.0], '雜貨商人': [5.4, 13.35], '旅館': [-7.6, -2.2],
  '每日商人': [7.6, -0.85], '副本入口': [0, 16.5], '委託人艾蓮': [-8.8, 10.55]
};
function distTo(R, x, z) {
  return (R.player && R.player.pos)
    ? Math.hypot(x - R.player.pos.x, z - R.player.pos.z) : 0;
}
function fadeOf(d) { return d <= FADE_D ? 1 : Math.max(0.55, 1 - (d - FADE_D) / (SHOW_D - FADE_D) * 0.45); }
/* 單一投影:錨=本體(x,terrain+2.22,z)偏移0;近距必顯(夾回畫面),遠距出畫面才藏 */
function placeTag(el, R, x, z) {
  var d = distTo(R, x, z);
  if (d >= SHOW_D) { el.style.display = 'none'; return { d: d, shown: false }; }
  var ty = R.terrainY ? R.terrainY(x, z) : 0;
  var s = R.toScreen(x, ty + TAG_Y, z);
  if (!s || !isFinite(s.x) || !isFinite(s.y)) { el.style.display = 'none'; return { d: d, shown: false }; }
  var W = window.innerWidth, H = window.innerHeight;
  if (d > NEAR && (s.visible === false || s.x < -60 || s.x > W + 60 || s.y < 10 || s.y > H + 40)) {
    el.style.display = 'none'; return { d: d, shown: false };
  }
  var cx = Math.max(24, Math.min(W - 24, s.x));
  var cy = Math.max(16, Math.min(H - 8, s.y));
  el.style.display = 'block';
  el.style.opacity = fadeOf(d);
  el.style.left = cx + 'px';
  el.style.top = cy + 'px';
  el.style.transform = 'translate(-50%,-100%)';
  return { d: d, shown: true, sx: cx, sy: cy };
}

var folkTags = [];   /* {el} 居民/衛兵,本檔自建 */
var lastInventory = [];
function tagTick() {
  requestAnimationFrame(tagTick); /* 先登記:保持在 townplus/central/art129/130 之後 */
  var R = window.__RO3__;
  var wmap = document.getElementById('wmap');
  var hide = !enabled || !R || !R.toScreen || window.__LOBBY_ON__ ||
    (wmap && wmap.classList.contains('on'));
  var inv = [];
  if (hide) {
    folkTags.forEach(function (t) { t.el.style.display = 'none'; });
    document.querySelectorAll('.plusTag,.npc-name129,.npc-name130').forEach(function (el) {
      el.style.display = 'none';
    });
    lastInventory = inv;
    return;
  }
  var zone = R.ZONE && R.ZONE.id;
  /* 1) 居民12+衛兵2:錨 folk 本體座標(central actor 同源) */
  var tp = window.__TOWNPLUS__;
  var folk = (zone === 'prontera' && tp && tp.folkRaw) ? (tp.folkRaw() || []) : [];
  while (folkTags.length < folk.length) {
    var el = document.createElement('div');
    el.className = 'npc-name131';
    document.body.appendChild(el);
    folkTags.push({ el: el });
  }
  folkTags.forEach(function (t, i) {
    var f = folk[i];
    if (!f) { t.el.style.display = 'none'; return; }
    var isGuard = i >= folk.length - 2 && folk.length >= 14;
    var label = isGuard ? '普隆德拉守衛' : '居民';
    if (t.el.textContent !== label) {
      t.el.textContent = label;
      t.el.className = 'npc-name131' + (isGuard ? ' guard' : '');
    }
    var r = placeTag(t.el, R, f.x, f.z);
    inv.push({ name: label, src: 'folk', zone: zone, bodyX: f.x, bodyZ: f.z,
      anchorX: f.x, anchorZ: f.z, anchorY: TAG_Y, offset: 0, dist: r.d, shown: r.shown });
  });
  /* art130 舊 folk 名牌停寫後一律隱藏,避免雙牌 */
  document.querySelectorAll('.npc-name130').forEach(function (el) { el.style.display = 'none'; });
  /* 2) 功能NPC plusTag:錨本體,覆寫 townplus 的 3.95 建築高寫入 */
  if (zone === 'prontera') {
    document.querySelectorAll('.plusTag').forEach(function (el) {
      var name = (el.textContent || '').trim();
      var pos = PLUS_BODY[name];
      if (!pos) { el.style.display = 'none'; return; }
      var r = placeTag(el, R, pos[0], pos[1]);
      inv.push({ name: name, src: 'plusTag', zone: zone, bodyX: pos[0], bodyZ: pos[1],
        anchorX: pos[0], anchorZ: pos[1], anchorY: TAG_Y, offset: 0, dist: r.d, shown: r.shown });
    });
  } else {
    document.querySelectorAll('.plusTag').forEach(function (el) { el.style.display = 'none'; });
  }
  /* 3) 模板NPC(art129 登記):錨 sprite 本體座標 */
  var tags129 = (window.__ART129__ && window.__ART129__.tags) || [];
  tags129.forEach(function (t) {
    if (!t.sp || !t.sp.parent) { t.el.style.display = 'none'; return; }
    var p = t.sp.position;
    var r = placeTag(t.el, R, p.x, p.z);
    inv.push({ name: t.el.textContent, src: 'template', zone: zone, bodyX: p.x, bodyZ: p.z,
      anchorX: p.x, anchorZ: p.z, anchorY: TAG_Y, offset: 0, dist: r.d, shown: r.shown });
  });
  lastInventory = inv;
}
/* v70.132 DOM 投影名牌全廢棄:tagTick 停跑,名牌改 art132 場景內3D牌掛本體 */

/* 3D 名牌板:preRender 最終守正(底錨貼頭頂、近距必顯),render 前最後寫入 */
function plateGuard(R) {
  return; /* v70.141 舊牌源頭刪除、名牌單一權威art132成對決策,停寫 */
  if (!R || !R.ZONE || !R.ZONE.group) return;
  R.ZONE.group.traverse(function (o) {
    if (!o.isSprite || !o.userData) return;
    var u = o.userData;
    var isPlate = u.__z85 === 'plate' || u.__gateGuardSign !== undefined ||
      (typeof u.geffenProp === 'string' && u.geffenProp.indexOf('npctag') === 0) ||
      (o.renderOrder === 38 && Math.abs(o.scale.y) < 1.5);
    if (!isPlate) return;
    var d = distTo(R, o.position.x, o.position.z);
    o.visible = d < SHOW_D;
    o.center.set(0.5, 0); /* 底錨:牌底貼 2.22,不壓頭不漂浮 */
    o.scale.set(2.0, 0.53, 1);
    o.position.y = (R.terrainY ? R.terrainY(o.position.x, o.position.z) : 0) + TAG_Y;
    if (o.material) { o.material.depthTest = true; o.material.rotation = 0; }
  });
}
function installRenderHook() {
  var R = window.__RO3__;
  if (!R || !R.renderer || typeof R.renderer.render !== 'function') return false;
  if (R.renderer.__hook131) return true;
  var orig = R.renderer.render.bind(R.renderer);
  R.renderer.render = function (scene, camera) {
    if (enabled && !window.__LOBBY_ON__) { try { plateGuard(window.__RO3__); } catch (e) {} }
    return orig(scene, camera);
  };
  R.renderer.__hook131 = true;
  return true;
}
/* v70.132 plateGuard 停守:既有場景名牌由 art132 統一退場+新牌取代 */

/* ============ 美術第三變體+重擺 ============ */
var ASPECT131 = { house3: 491 / 621, tree2: 529 / 614, stall3: 465 / 631,
  lamp3: 218 / 491, crates: 403 / 365, hedge: 402 / 381 };
/* 三變體輪替表:類別 -> [[路徑,寬高比] x3],精確高(尺寸表) */
var ROTATE = {
  house: { h: 7.2, files: ['house.webp', 'house2.webp', 'house3.webp', 'house4.webp'],
    paths: ['assets/sample126/house.webp', 'assets/sample129/house2.webp', 'assets/sample131/house3.webp', 'assets/sample132/house4.webp'],
    aspects: [568 / 669, 584 / 698, ASPECT131.house3, 492 / 622] },
  tree: { h: 5.2, files: ['tree.webp', 'pine.webp', 'tree2.webp', 'wtree.webp', 'tree3.webp'],
    paths: ['assets/sample126/tree.webp', 'assets/sample129/pine.webp', 'assets/sample131/tree2.webp', 'assets/sample132/tree3.webp'],
    aspects: [550 / 590, 444 / 664, ASPECT131.tree2, 470 / 599] },
  stall: { h: 3.6, files: ['stall.webp', 'stall2.webp', 'stall3.webp', 'stall4.webp'],
    paths: ['assets/sample126/stall.webp', 'assets/sample129/stall2.webp', 'assets/sample131/stall3.webp', 'assets/sample132/stall4.webp'],
    aspects: [527 / 605, 510 / 587, ASPECT131.stall3, 465 / 631] },
  lamp: { h: 3.4, files: ['lamp.webp', 'lamp2.webp', 'lamp3.webp', 'lamp4.webp'],
    paths: ['assets/sample126/lamp.webp', 'assets/sample129/lamp2.webp', 'assets/sample131/lamp3.webp', 'assets/sample132/lamp4.webp'],
    aspects: [223 / 573, 184 / 447, ASPECT131.lamp3, 206 / 564] }
};
var TINT_PROP = [1.0, 0.98, 0.93];
function srcFile(sp) {
  var img = sp.material && sp.material.map && sp.material.map.image;
  var src = (img && (img.src || img.currentSrc)) || '';
  var m = src.match(/\/([a-z0-9_-]+\.webp)/i);
  return m ? m[1] : '';
}
var shadowTex = null;
function addShadow(parent, x, z, w, d) {
  if (!shadowTex) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(16,22,12,0.62)');
    gr.addColorStop(0.62, 'rgba(16,22,12,0.34)');
    gr.addColorStop(1, 'rgba(16,22,12,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(c);
  }
  var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.95, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.frustumCulled = false;
  m.position.set(x, 0.06, z); m.userData.__art131 = 'shadow';
  parent.add(m); return m;
}
function sprite131(parent, file, x, z, h, aspect) {
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex('assets/sample131/' + file), transparent: true, depthTest: true, depthWrite: true, alphaTest: 0.35 })); /* v70.144 */
  sp.center.set(0.5, 0.02);
  sp.scale.set(h * aspect, h, 1);
  sp.position.set(x, 0, z);
  sp.renderOrder = 100 + z;
  sp.frustumCulled = false;
  sp.userData.__art131 = 'prop';
  if (sp.material.color) sp.material.color.setRGB(TINT_PROP[0], TINT_PROP[1], TINT_PROP[2]);
  parent.add(sp);
  addShadow(parent, x, z + 0.15, h * aspect * 0.85, h * aspect * 0.36);
  return sp;
}
function addCollider(R, key, x, z, r) {
  var cs = R.ZONE.colliders || (R.ZONE.colliders = []);
  if (!cs.some(function (c) { return c.key === key; }))
    cs.push({ x: x, z: z, r: r, __z86c: 1, key: key });
}
function moveCollider(R, oldX, oldZ, newX, newZ) {
  var cs = R.ZONE.colliders || [];
  var best = null, bd = 1e9;
  cs.forEach(function (c) {
    if (!c.key || c.key.indexOf('art128-') !== 0) return;
    var d = Math.hypot((c.x || 0) - oldX, (c.z || 0) - oldZ);
    if (d < bd) { bd = d; best = c; }
  });
  if (best && bd < 1.5) {
    var dx = newX - oldX, dz = newZ - oldZ;
    best.x += dx; best.z += dz;
    if (best.rect) { best.x0 += dx; best.x1 += dx; best.z0 += dz; best.z1 += dz; }
  }
}

/* 三變體輪替+重擺:同類第 i 件用第 i%3 變體,精確高,樹攤燈確定性偏移破對稱 */
function rotateGroup(R, grp, zoneId) {
  if (!grp) return;
  if (grp.userData.__art131r) { /* 守正:art130 snap jitter 不得蓋回精確尺寸/變體 */
    (grp.userData.__art131list || []).forEach(function (p) {
      var cat = ROTATE[p.cat];
      if (srcFile(p.sp) !== cat.paths[p.vi].split('/').pop()) {
        p.sp.material.map = tex(cat.paths[p.vi]); p.sp.material.needsUpdate = true;
      }
      p.sp.scale.set(p.h * cat.aspects[p.vi], p.h, 1);
      p.sp.center.set(0.5, 0.02);
      if (p.sp.material.color) p.sp.material.color.setRGB(TINT_PROP[0], TINT_PROP[1], TINT_PROP[2]);
    });
    return;
  }
  if (!grp.userData.__art129v) return; /* 等 art129 打散先完成,避免其鏡像/微差蓋輪替 */
  grp.userData.__art131r = 1;
  grp.userData.__art131list = [];
  var counts = {};
  var props = [];
  grp.traverse(function (o) {
    if (!o.isSprite || !o.material) return;
    var f = srcFile(o);
    Object.keys(ROTATE).forEach(function (cat) {
      if (ROTATE[cat].files.indexOf(f) >= 0) props.push({ sp: o, cat: cat });
    });
  });
  /* 依位置排序保證輪替穩定,不受 traverse 順序影響 */
  props.sort(function (a, b) {
    return ((a.grp?a.grp.position.z:a.sp.position.z) - (b.grp?b.grp.position.z:b.sp.position.z)) || ((a.grp?a.grp.position.x:a.sp.position.x) - (b.grp?b.grp.position.x:b.sp.position.x)); /* v70.141 grp座標 */
  });
  props.forEach(function (p) {
    var cat = ROTATE[p.cat];
    var i = counts[p.cat] = (counts[p.cat] || 0) + 1;
    var vi = (i - 1) % 4; /* v70.132 四變體輪替 */
    var sp = p.sp;
    sp.material.map = tex(cat.paths[vi]);
    sp.material.needsUpdate = true;
    var h = cat.h;
    if (zoneId === 'prt_fild08' && p.cat === 'tree') h = 5.6;
    sp.scale.set(h * cat.aspects[vi], h, 1); /* 精確尺寸表,不鏡像不微差 */
    sp.center.set(0.5, 0.02);
    if (sp.material.color) sp.material.color.setRGB(TINT_PROP[0], TINT_PROP[1], TINT_PROP[2]);
    sp.userData.__art131 = 'rotated-' + p.cat + vi;
    grp.userData.__art131list.push({ sp: sp, cat: p.cat, vi: vi, h: h });
    if (p.cat !== 'house') { /* 重擺:確定性偏移 ±0.7,打破對稱排/整排複製 */
      var ox = sp.position.x, oz = sp.position.z;
      var dx = (hash(ox, oz) - 0.5) * 1.4;
      var dz = (hash(oz, ox) - 0.5) * 1.4;
      /* 不推入大道/磚路淨空 */
      if (Math.abs(ox) > 5 && Math.abs(ox + dx) < 5) dx = 0;
      if (Math.abs(oz) > 5 && Math.abs(oz + dz) < 5 && zoneId === 'prontera') dz = 0;
      sp.position.x += dx; sp.position.z += dz;
      sp.renderOrder = 100 + sp.position.z;
      moveCollider(R, ox, oz, sp.position.x, sp.position.z);
    }
  });
}

function buildNew(R) {
  var g = R.ZONE.group;
  if (g.userData.__art131n) { /* v70.133 查本體:grp還在且有子物件才算建好,空殼/被刪重建 */
    var ok133 = false;
    g.traverse(function (o) { if (o.userData && o.userData.__art131 === 'new' && o.children && o.children.length) ok133 = true; });
    if (ok133) return; delete g.userData.__art131n;
  }
  g.userData.__art131n = 1;
  var grp = new THREE.Group(); grp.userData.__art131 = 'new'; g.add(grp);
  if (R.ZONE.id === 'prontera') {
    /* 象限角木箱花圃成簇(避大道/出生/傳送/攤位動線) */
    [[-15.5, -7.5, 'crates', 1.9], [15.5, 7.5, 'hedge', 1.7],
     [-15.5, 16.5, 'hedge', 1.7], [15.5, -16.5, 'crates', 1.9],
     [-9.5, -10.5, 'hedge', 1.7], [9.5, 18.5, 'crates', 1.9]].forEach(function (p, i) {
      sprite131(grp, p[2] + '.webp', p[0], p[1], p[3], ASPECT131[p[2]]);
      addCollider(R, 'art131-c' + i, p[0], p[1], 1.0);
    });
  } else if (R.ZONE.id === 'prt_fild08') {
    /* 南門路邊木箱花圃(不擋磚路/出生/城門通道) */
    [[6.8, 3.5, 'crates', 1.9], [-6.8, -3.5, 'hedge', 1.7],
     [7.4, -11.5, 'hedge', 1.7], [-7.4, 10.5, 'crates', 1.9]].forEach(function (p, i) {
      sprite131(grp, p[2] + '.webp', p[0], p[1], p[3], ASPECT131[p[2]]);
      addCollider(R, 'art131-s' + i, p[0], p[1], 1.0);
    });
  }
}

function tick() {
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.ZONE.group || window.__LOBBY_ON__ || !enabled) return;
  try {
    if (R.ZONE.id === 'prontera' || R.ZONE.id === 'prt_fild08') {
      R.ZONE.group.traverse(function (o) {
        if (o.userData && (o.userData.__art128 === 'central' ||
            o.userData.__art128 === 'wild' ||
            o.userData.__art126 === 'central-sample' ||
            o.userData.__art126 === 'wild-sample'))
          rotateGroup(R, o, R.ZONE.id);
      });
      buildNew(R);
    }
  } catch (e) { window.__ART131_ERR__ = String(e && e.message || e); }
}
/* v70.276 舊掃描移除,只跑一次 */ tick();
window.__ART131__ = {
  version: '70.131',
  get enabled() { return enabled; },
  set enabled(v) { enabled = !!v; },
  inventory: function () { return lastInventory; },
  placeTag: placeTag, TAG_Y: TAG_Y, NEAR: NEAR, SHOW_D: SHOW_D,
  scope: ['nameplate single authority: folk/plusTag/template DOM + 3D plates',
    'anchor body offset0 y2.22 euclid near<=8 must-show',
    'art third variants house3/tree2/stall3/lamp3 rotate + crates/hedge new',
    'deterministic reposition tree/stall/lamp, exact size table']
};
})();
