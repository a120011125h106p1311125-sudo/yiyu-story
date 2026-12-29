/* ART129 v70.129 美術像RO:重複磚/同圖打散+比例統一+接觸陰影+模板NPC名牌
   根因(v70.128 毛毛查驗):art128 中央 house x5/tree x7/stall x3/lamp x10
   全同一張圖同尺寸同朝向=拼貼重複;模板 NPC 無名牌。
   修法:AI 生圖變體母檔 assets/sample129-masters/central-props-variant-master.webp
   衍生 assets/sample129/(house2 藍瓦旅店/well 水井/pine 松樹/stall2 青布攤/
   lamp2 銅綠燈)交替替換約半數,餘者鏡像+色差+尺寸微差(±6%,比例基準不變);
   大道/磚路兩側地面打散草石土肩過渡;接觸陰影加強;模板 NPC 補 DOM 名牌
   同高錨點(2.05 頭頂)距離淡出與怪名牌一致。可回退 enabled=false。 */
(function () {
'use strict';
if (window.__ART129__) return;
var V = '?v=829';
var enabled = true;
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
function hash(x, z) {
  var n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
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
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 1, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.frustumCulled = false;
  m.position.set(x, 0.06, z); m.userData.__art129 = 'shadow';
  parent.add(m); return m;
}
function sprite(parent, path, x, z, h, aspect, ground) {
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex(path), transparent: true, depthTest: true, depthWrite: !ground, alphaTest: ground ? 0 : 0.35 })); /* v70.144 */
  sp.center.set(0.5, 0.02);
  sp.scale.set(h * aspect, h, 1);
  sp.position.set(x, 0, z);
  sp.renderOrder = ground ? 6 : 100 + z;
  sp.frustumCulled = false;
  sp.userData.__art129 = 'prop';
  parent.add(sp);
  if (!ground) addShadow(parent, x, z + 0.15, h * aspect * 0.9, h * aspect * 0.38);
  return sp;
}
function addCollider(R, key, x, z, r) {
  var cs = R.ZONE.colliders || (R.ZONE.colliders = []);
  if (!cs.some(function (c) { return c.key === key; }))
    cs.push({ x: x, z: z, r: r, __z86c: 1, key: key });
}

/* 變體表:原圖 -> [變體檔, 變體寬高比];同高替換,比例基準統一 */
var VARIANTS = {
  'house.webp': ['assets/sample129/house2.webp', 0.837],
  'tree.webp': ['assets/sample129/pine.webp', 0.669],
  'stall.webp': ['assets/sample129/stall2.webp', 0.869],
  'lamp.webp': ['assets/sample129/lamp2.webp', 0.412],
  'wtree.webp': ['assets/sample129/pine.webp', 0.669]
};
var NPC_LABEL = { 'guard.webp': '守衛', 'maid.webp': '女僕', 'blacksmith.webp': '鐵匠' };
var npcTags = []; /* {sp, el, label} */

function srcOf(sp) {
  if (sp.userData && sp.userData.__npcFile) return '/' + sp.userData.__npcFile; /* v70.135 不靠載入競態 */
  var img = sp.material && sp.material.map && sp.material.map.image;
  return (img && (img.src || img.currentSrc)) || '';
}
function varyGroup(grp) {
  if (!grp || grp.userData.__art129v) return;
  grp.userData.__art129v = 1;
  var counts = {};
  grp.traverse(function (o) {
    if (!o.isSprite || o.userData.__art129) return;
    var src = srcOf(o);
    var file = null;
    Object.keys(VARIANTS).concat(Object.keys(NPC_LABEL)).forEach(function (f) {
      if (src.indexOf('/' + f) >= 0) file = f;
    });
    var h = Math.abs(o.scale.y);
    var seed = hash(o.position.x, o.position.z);
    if (file && VARIANTS[file]) {
      counts[file] = (counts[file] || 0) + 1;
      if (counts[file] % 2 === 0) { /* 約半數換 AI 變體圖 */
        o.material.map = tex(VARIANTS[file][0]);
        o.material.needsUpdate = true;
        o.scale.x = h * VARIANTS[file][1];
      } else if (seed > 0.5) {
        o.scale.x = -Math.abs(o.scale.x); /* 鏡像打散 */
      }
      /* 色差+尺寸微差:同圖不再整排複製,基準高不變±6% */
      var k = 0.94 + seed * 0.12;
      o.scale.y = h * k;
      o.scale.x *= k;
      if (o.material.color) o.material.color.setRGB(0.93 + seed * 0.07, 0.92 + seed * 0.06, 0.90 + (1 - seed) * 0.08);
    } else if (o.userData.__art128 === 'prop' && h < 3) {
      /* 野外簇/地面打散件:鏡像+微差 */
      if (seed > 0.5) o.scale.x = -Math.abs(o.scale.x);
      var k2 = 0.92 + seed * 0.16;
      o.scale.x *= k2; o.scale.y *= k2;
    }
    /* 模板 NPC:登記名牌(同高 2.05,不縮放) */
    if (file && NPC_LABEL[file] && !o.userData.__tag129) {
      o.userData.__tag129 = 1;
      o.scale.y = 2.05;
      o.scale.x = Math.abs(o.scale.x) / h * 2.05;
      var el = document.createElement('div');
      el.className = 'npc-name129';
      el.textContent = NPC_LABEL[file];
      document.body.appendChild(el);
      npcTags.push({ sp: o, el: el });
    }
  });
  /* 接觸陰影加強:既有 art128 陰影放大加深,去貼紙感 */
  grp.traverse(function (o) {
    if ((o.userData.__art128 === 'shadow' || o.userData.__art126 === 'shadow') && !o.userData.__art129s) {
      o.userData.__art129s = 1;
      o.scale.set(1.18, 1.18, 1);
      if (o.material) o.material.opacity = 1;
    }
  });
}

/* 地面打散:大道/磚路兩側草石土肩,打斷重複磚邊與拼貼直邊 */
var GROUND = [['grass1.webp', 308 / 254], ['grass2.webp', 261 / 241],
  ['grass3.webp', 256 / 239], ['grass4.webp', 234 / 123],
  ['stone1.webp', 161 / 157], ['stonepair.webp', 199 / 171],
  ['flatstone.webp', 221 / 127]];
function scatter(parent, pts) {
  pts.forEach(function (p, i) {
    var g = GROUND[i % GROUND.length];
    var h = 0.7 + hash(p[0], p[1]) * 0.6;
    var sp = sprite(parent, 'assets/sample126/' + g[0], p[0], p[1], h, g[1], true);
    if (hash(p[1], p[0]) > 0.5) sp.scale.x = -Math.abs(sp.scale.x);
    if (sp.material.color) sp.material.color.setRGB(0.9 + hash(p[0] * 3, p[1]) * 0.1, 0.95, 0.88 + hash(p[1], p[0] * 3) * 0.1);
  });
}
function buildCentral(R) {
  var g = R.ZONE.group;
  if (g.userData.__art129c) { /* v70.133 查本體:grp還在且有子物件才算建好,空殼/被刪重建 */
    var ok133 = false;
    g.traverse(function (o) { if (o.userData && o.userData.__art129 === 'central' && o.children && o.children.length) ok133 = true; });
    if (ok133) return; delete g.userData.__art129c;
  }
  var grp128 = null, grp126 = null;
  g.traverse(function (o) {
    if (o.userData.__art128 === 'central') grp128 = o;
    if (o.userData.__art126 === 'central-sample') grp126 = o;
  });
  if (!grp128) return; /* 等 art128 建好再打散 */
  g.userData.__art129c = 1;
  varyGroup(grp128);
  if (grp126) varyGroup(grp126); /* 樣張 NPC 補名牌/陰影 */
  var grp = new THREE.Group(); grp.userData.__art129 = 'central'; g.add(grp);
  /* 水井變體進中央西北象限空地(避大道/出生/既有建築) */
  sprite(grp, 'assets/sample129/well.webp', -13.5, -13.5, 3.1, 0.68);
  addCollider(R, 'art129-well', -13.5, -13.5, 1.25);
  var pts = [];
  for (var z = -20; z <= 20; z += 3.7) {
    pts.push([4.7 + (hash(z, 1) - 0.5), z + (hash(z, 2) - 0.5) * 2]);
    pts.push([-4.7 + (hash(z, 3) - 0.5), z + 1.8 + (hash(z, 4) - 0.5) * 2]);
    pts.push([z + (hash(z, 5) - 0.5) * 2, 4.7 + (hash(z, 6) - 0.5)]);
    pts.push([z + 1.8 + (hash(z, 7) - 0.5) * 2, -4.7 + (hash(z, 8) - 0.5)]);
  }
  scatter(grp, pts.filter(function (p) { return Math.abs(p[0]) > 4.2 && Math.abs(p[1]) > 4.2 || Math.abs(p[0]) > 6 || Math.abs(p[1]) > 6; }));
}
function buildWild(R) {
  var g = R.ZONE.group;
  if (g.userData.__art129w) { /* v70.133 查本體:grp還在且有子物件才算建好,空殼/被刪重建 */
    var ok133 = false;
    g.traverse(function (o) { if (o.userData && o.userData.__art129 === 'wild' && o.children && o.children.length) ok133 = true; });
    if (ok133) return; delete g.userData.__art129w;
  }
  var grp128 = null, grp126 = null;
  g.traverse(function (o) {
    if (o.userData.__art128 === 'wild') grp128 = o;
    if (o.userData.__art126 === 'wild-sample') grp126 = o;
  });
  if (!grp128) return;
  g.userData.__art129w = 1;
  varyGroup(grp128);
  if (grp126) varyGroup(grp126);
  var grp = new THREE.Group(); grp.userData.__art129 = 'wild'; g.add(grp);
  /* 南門水井路邊(不擋磚路/出生/城門通道) */
  sprite(grp, 'assets/sample129/well.webp', 7.6, -6.5, 3.1, 0.68);
  addCollider(R, 'art129-well-south', 7.6, -6.5, 1.25);
  /* 磚路兩側土肩打散:草石交錯、間距不均,破直矩形硬邊 */
  var pts = [];
  for (var z = -18; z <= 19; z += 2.9) {
    pts.push([3.5 + hash(z, 11) * 0.9, z + (hash(z, 12) - 0.5) * 1.8]);
    pts.push([-3.5 - hash(z, 13) * 0.9, z + 1.4 + (hash(z, 14) - 0.5) * 1.8]);
  }
  scatter(grp, pts);
}

/* 模板 NPC 名牌:DOM 投影,錨點=2.05 頭頂上方,距離淡出與怪一致 */
var css = document.createElement('style');
css.id = 'art129CSS';
css.textContent = '.npc-name129{position:fixed;left:0;top:0;z-index:121;pointer-events:none;' +
  'transform:translate(-50%,-100%);display:none;white-space:nowrap;' +
  'font:700 11px/1.25 "Noto Sans TC","Microsoft YaHei",sans-serif;color:#ffe9b0;' +
  'text-shadow:0 1px 2px rgba(0,0,0,.9),0 0 4px rgba(0,0,0,.7)}';
(document.head || document.documentElement).appendChild(css);
function tagTick() {
  requestAnimationFrame(tagTick);
  var R = window.__RO3__;
  var wmap = document.getElementById('wmap');
  var hide = !enabled || !R || !R.toScreen || window.__LOBBY_ON__ ||
    (wmap && wmap.classList.contains('on'));
  for (var i = npcTags.length - 1; i >= 0; i--) {
    var t = npcTags[i];
    if (!t.sp.parent) { t.el.remove(); npcTags.splice(i, 1); continue; }
    if (hide || t.sp.visible === false) { t.el.style.display = 'none'; continue; }
    var p = t.sp.position;
    var d = R.player && R.player.pos
      ? Math.abs(p.x - R.player.pos.x) + Math.abs(p.z - R.player.pos.z) : 0;
    if (d >= 34) { t.el.style.display = 'none'; continue; }
    var s = R.toScreen(p.x, 2.22, p.z);
    if (!s || !isFinite(s.x) || s.visible === false ||
        s.x < -60 || s.x > window.innerWidth + 60 || s.y < 10 || s.y > window.innerHeight + 40) {
      t.el.style.display = 'none'; continue;
    }
    t.el.style.display = 'block';
    t.el.style.opacity = d <= 18 ? 1 : Math.max(0.55, 1 - (d - 18) / 16 * 0.45);
    t.el.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px) translate(-50%,-100%)';
  }
}
/* v70.131 名牌單一權威 art131:本檔 tagTick 停寫,只登記模板NPC名牌 */
function tick() {
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.ZONE.group || window.__LOBBY_ON__ || !enabled) return;
  try {
    if (R.ZONE.id === 'prontera') buildCentral(R);
    if (R.ZONE.id === 'prt_fild08') buildWild(R);
  } catch (e) { window.__ART129_ERR__ = String(e && e.message || e); }
}
setInterval(tick, 200);
window.__ART129__ = {
  version: '70.129',
  get enabled() { return enabled; },
  set enabled(v) { enabled = !!v; },
  tags: npcTags,
  scope: ['central/wild variant swap house2/pine/stall2/lamp2 + mirror/tint/scale jitter',
    'well central+south', 'avenue/road shoulder ground scatter',
    'contact shadow strengthen', 'template NPC nameplates 2.05 anchor']
};
})();
