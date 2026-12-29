/* v70.128 美術推廣（楊城市「可以」+「美術優化 要像RO」，毛毛正式轉達併入同一批）
   樣張模板（sample126 AI 生圖母檔 assets/sample126-masters/、衍生 assets/sample126/）推廣：
   中央整區建築/噴泉/樹攤燈、野外 prt_fild08 整圖成簇+地面打散、
   南門小怪波利模板（果凍壓縮伸展+接觸陰影+比例統一）、中央/南門 NPC 三類模板。
   其他地圖與全怪不一次全換。碰撞/深度/陰影/名牌沿用 art126 第一層不回歸。
   可回退：window.__ART128__.enabled=false 停用本推廣（樣張 art126 不受影響）。 */
(function () {
'use strict';
if (window.__ART128__) return;
var V = '?v=828';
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
var shadowTex = null;
function addShadow(parent, x, z, w, d) {
  if (!shadowTex) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(18,24,14,0.55)');
    gr.addColorStop(0.62, 'rgba(18,24,14,0.30)');
    gr.addColorStop(1, 'rgba(18,24,14,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(c);
  }
  var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.9, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.frustumCulled = false;
  m.position.set(x, 0.06, z); m.userData.__art128 = 'shadow';
  parent.add(m); return m;
}
function sprite(parent, file, x, z, h, aspect, ground) {
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex('assets/sample126/' + file), transparent: true, depthTest: true, depthWrite: !ground, alphaTest: ground ? 0 : 0.35 })); /* v70.144 地面層不寫 */
  sp.center.set(0.5, 0.02);
  sp.scale.set(h * aspect, h, 1);
  sp.position.set(x, 0, z);
  sp.renderOrder = ground ? 6 : 100 + z;
  sp.frustumCulled = false;
  sp.userData.__art128 = 'prop'; sp.userData.__z85 = 'sample126';
  sp.userData.__npcFile = file; /* v70.135 建立時登記,不靠貼圖載入後src */
  parent.add(sp);
  if (!ground) addShadow(parent, x, z + 0.15, h * aspect * 0.82, h * aspect * 0.34);
  return sp;
}
function addCollider(R, key, x, z, r) {
  var cs = R.ZONE.colliders || (R.ZONE.colliders = []);
  if (!cs.some(function (c) { return c.key === key; }))
    cs.push({ x: x, z: z, r: r, __z86c: 1, key: key });
}
function addRect(R, key, x0, x1, z0, z1) {
  var cs = R.ZONE.colliders || (R.ZONE.colliders = []);
  if (!cs.some(function (c) { return c.key === key; }))
    cs.push({ rect: 1, x0: x0, x1: x1, z0: z0, z1: z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, __z86c: 1, key: key });
}
var A = { house: 568 / 669, fountain: 504 / 532, tree: 550 / 590, stall: 527 / 605,
  lamp: 223 / 573, guard: 392 / 884, maid: 361 / 728, blacksmith: 373 / 743,
  wtree: 559 / 647, boulder: 410 / 334, signpost: 320 / 465, fence: 456 / 368, bush: 481 / 381 };

/* ---- 中央整區：四象限建築/樹/攤/燈（避大道 |x|<5、|z|<5 與出生落點[3.6,7]、傳送） ---- */
function buildCentral(R) {
  var g = R.ZONE.group;
  if (g.userData.__art128c) { /* v70.133 查本體:grp還在且有子物件才算建好,空殼/被刪重建 */
    var ok133 = false;
    g.traverse(function (o) { if (o.userData && o.userData.__art128 === 'central' && o.children && o.children.length) ok133 = true; });
    if (ok133) return; delete g.userData.__art128c;
  }
  g.userData.__art128c = 1;
  var grp = new THREE.Group(); grp.userData.__art128 = 'central'; g.add(grp);
  // 建築立面推四象限（東北樣張 house 已在 art126，其餘三象限+北排補齊）
  [[-17.5, -10.5], [17.5, 12.5], [-17.5, 12.5], [-10.5, -17.5], [10.5, -17.5]].forEach(function (p, i) {
    sprite(grp, 'house.webp', p[0], p[1], 7.2, A.house);
    addRect(R, 'art128-house' + i, p[0] - 2.3, p[0] + 2.3, p[1] - 1.7, p[1] + 1.1);
  });
  // 樹/攤/燈整區分佈
  [[-13.5, -4.5], [13.5, 10.5], [-13.5, 6.5], [-8.5, -13.5], [8.5, 14.5], [-20.5, 2.5], [20.5, -3.5]]
    .forEach(function (p, i) {
      sprite(grp, 'tree.webp', p[0], p[1], 5.2, A.tree);
      addCollider(R, 'art128-tree' + i, p[0], p[1], 0.7);
    });
  [[-13.0, 5.5], [13.0, -6.5], [-8.0, 11.5]].forEach(function (p, i) {
    sprite(grp, 'stall.webp', p[0], p[1], 3.6, A.stall);
    addRect(R, 'art128-stall' + i, p[0] - 1.2, p[0] + 1.2, p[1] - 0.9, p[1] + 0.4);
  });
  // 大道兩側街燈（不擋通道）
  [[5.2, -14], [-5.2, -14], [5.2, -7], [-5.2, -7], [5.2, 14], [-5.2, 14],
   [14, 5.2], [-14, 5.2], [14, -5.2], [-14, -5.2]].forEach(function (p, i) {
    sprite(grp, 'lamp.webp', p[0], p[1], 3.4, A.lamp);
    addCollider(R, 'art128-lamp' + i, p[0], p[1], 0.35);
  });
  // v70.135 中央守衛只留巡邏一套:大道口站崗守衛改路牌裝飾(碰撞同步),不錯配
  [[4.2, -16.5], [-4.2, -16.5], [4.2, 16.5], [-4.2, 16.5],
   [16.5, 4.2], [-16.5, -4.2]]
    .forEach(function (p, i) {
      sprite(grp, 'signpost.webp', p[0], p[1], 2.6, A.signpost);
      addCollider(R, 'art128-sign' + i, p[0], p[1], 0.35);
    });
  // 女僕/鐵匠模板近攤位（同高 2.05，不取代功能 NPC）
  [[-9.2, 5.4, 'maid'], [9.4, -10.6, 'blacksmith'], [-8.6, 16.8, 'maid'], [-7.4, -12.2, 'blacksmith']] /* v70.146 移出建築帶/東邊緣x<=9.5:離inn/shop/board/stall/tree冠>=1.6,不貼屋頂線樹冠攤棚 */
    .forEach(function (p) { sprite(grp, p[2] + '.webp', p[0], p[1], 2.05, A[p[2]]); });
}

/* ---- 野外 prt_fild08 整圖：成簇物件+地面打散（避磚路 |x|<4.5、出生安全圈、傳送） ---- */
function seeded(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function buildWild(R) {
  var g = R.ZONE.group;
  if (g.userData.__art128w) { /* v70.133 查本體:grp還在且有子物件才算建好,空殼/被刪重建 */
    var ok133 = false;
    g.traverse(function (o) { if (o.userData && o.userData.__art128 === 'wild' && o.children && o.children.length) ok133 = true; });
    if (ok133) return; delete g.userData.__art128w;
  }
  g.userData.__art128w = 1;
  var grp = new THREE.Group(); grp.userData.__art128 = 'wild'; g.add(grp);
  var clusterFiles = [['wtree.webp', 5.6, A.wtree, 0.8], ['bush.webp', 2.0, A.bush, 0.9],
    ['boulder.webp', 2.2, A.boulder, 1.1], ['fence.webp', 2.0, A.fence, 0],
    ['signpost.webp', 2.6, A.signpost, 0.35]];
  var groundFiles = [['grass1.webp', 1.1, 308 / 254], ['grass2.webp', 1.0, 261 / 241],
    ['grass3.webp', 0.9, 256 / 239], ['grass4.webp', 0.8, 234 / 123],
    ['stone1.webp', 0.8, 161 / 157], ['stonepair.webp', 0.9, 199 / 171],
    ['flatstone.webp', 0.7, 221 / 127]];
  var ci = 0;
  for (var gx = -3; gx <= 3; gx++) {
    for (var gz = -3; gz <= 3; gz++) {
      ci++;
      var cx = gx * 8.5 + (seeded(ci) - 0.5) * 4;
      var cz = gz * 8.5 + (seeded(ci + 50) - 0.5) * 4;
      if (Math.abs(cx) < 6.5) continue;                       // 磚路+土肩淨空
      if (Math.hypot(cx, cz - 8) < 13) continue;              // 出生安全圈淨空
      if (Math.abs(cx) > 27 || Math.abs(cz) > 27) continue;
      var f = clusterFiles[ci % clusterFiles.length];
      sprite(grp, f[0], cx, cz, f[1], f[2]);
      if (f[3]) addCollider(R, 'art128-w' + ci, cx, cz, f[3]);
      else addRect(R, 'art128-w' + ci, cx - 1.3, cx + 1.3, cz - 0.4, cz + 0.4);
      // 簇邊地面打散 2 件
      for (var k = 0; k < 2; k++) {
        var gf = groundFiles[(ci + k * 3) % groundFiles.length];
        var ox = cx + (seeded(ci * 7 + k) - 0.5) * 5;
        var oz = cz + (seeded(ci * 11 + k) - 0.5) * 5;
        if (Math.abs(ox) < 4.5) continue;
        sprite(grp, gf[0], ox, oz, gf[1], gf[2], true);
      }
    }
  }
  // 南門 NPC 模板：守衛守城門兩側（z=-19 通道外）、女僕近路邊（不擋路/出生）
  sprite(grp, 'guard.webp', 4.6, -19.5, 2.05, A.guard);
  sprite(grp, 'guard.webp', -4.6, -19.5, 2.05, A.guard);
  sprite(grp, 'maid.webp', 5.8, 12.5, 2.05, A.maid);
  sprite(grp, 'blacksmith.webp', -5.8, 12.5, 2.05, A.blacksmith);
}

/* ---- 南門小怪波利模板推廣：果凍壓縮伸展+比例上限（貼圖只換波利，art126 已做；
   其他小怪不套波利皮，僅同模板動態/陰影/尺寸統一，待生圖批次換 sheet） ---- */
var SOUTH_SMALL = { poring: 1, mush: 1, worm: 1, dewbug: 1, mossling: 1,
  green_slime: 1, moss_slime: 1 };
function southMobs(R) {
  ((R.G && R.G.monsters) || []).forEach(function (m) {
    if (!m || m.dead || !m.sprite) return;
    var kind = String(m.kind || m.id || (m.def && m.def.id) || '');
    if (!SOUTH_SMALL[kind]) return;
    var sp = m.sprite;
    if (!sp.userData.__art128mob) {
      sp.userData.__art128mob = 1;
      sp.userData.__base128 = { x: sp.scale.x, y: sp.scale.y };
      m.seed128 = Math.random() * 6.28;
    }
    var base = sp.userData.__base128;
    if (!base || sp.userData.__poring126) return; // 波利果凍 art126 已處理不疊加
    var t = performance.now() / 1000;
    var moving = m.pos && sp.userData.__last128 &&
      Math.hypot(m.pos.x - sp.userData.__last128.x, m.pos.z - sp.userData.__last128.z) > 0.001;
    var ph = moving ? Math.sin(t * 9 + (m.seed128 || 0)) : Math.sin(t * 3.2 + (m.seed128 || 0)) * 0.4;
    sp.scale.set(base.x * (1 - ph * 0.07), base.y * (1 + ph * 0.09), 1);
    sp.userData.__last128 = { x: m.pos.x, z: m.pos.z };
    if (m.shadow && m.shadow.material) m.shadow.material.opacity = 0.68;
  });
}

function tick() {
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.ZONE.group || window.__LOBBY_ON__ || !enabled) return;
  try {
    if (R.ZONE.id === 'prontera') buildCentral(R);
    if (R.ZONE.id === 'prt_fild08') { buildWild(R); southMobs(R); }
  } catch (e) { window.__ART128_ERR__ = String(e && e.message || e); }
}
setInterval(tick, 160);
window.__ART128__ = {
  version: '70.128',
  get enabled() { return enabled; },
  set enabled(v) { enabled = !!v; },
  scope: ['central:house x5+tree x7+stall x3+lamp x10+signpost decor x6+npc maid/blacksmith x4 (v70.135 guard one set)',
    'wild prt_fild08:clusters+ground scatter whole map (road/spawn clear)',
    'south small mobs:jelly squash+shadow (poring sheet art126)',
    'south gate npc:guard x2+maid+blacksmith']
};
})();
