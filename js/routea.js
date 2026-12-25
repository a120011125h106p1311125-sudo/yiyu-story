/* ROUTEA v70.92 普隆德拉中央路線A整合（主人點頭樣張後）
   網格地面磚（InstancedMesh 逐格 box＋AI 手繪石板貼圖、輕微高低）
   ＋低面數 3D 建築（幾何＋AI 手繪貼圖，拒絕程序圖貼圖）
   ＋柔和光（沿用場景 ambient/dir）＋圓形假陰影。
   舊中央整圖平面與攤位/建築疊圖 sprite 由 townrebuild 源頭停建/清除，
   本檔只建中央 3D 區；NPC/傳送/碰撞座標沿用 v70.91（footprint 對位新建築）。
   屋頂貼圖已降飽和（assets/map/routea/roof.webp 飽和x0.52）；
   樹冠改細：AI 細葉貼圖 leaf.webp＋多層小球冠。 */
(function () {
'use strict'; if (window.__ROUTEA__) return;
var V = '?v=792', BASE = 'assets/map/routea/';
var texCache = {}, ready = false, builtFor = null;
function tex(name, rx, ry) {
  if (texCache[name]) return texCache[name];
  var t = new THREE.TextureLoader().load(BASE + name + V, function () { t.__ok = 1; checkReady(); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1);
  t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  texCache[name] = t; return t;
}
function checkReady() {
  ready = ['tile.webp','brick.webp','grass.webp','wall.webp','roof.webp','wood.webp',
    'awning.webp','stone.webp','water.webp','leaf.webp'].every(function (n) {
      return texCache[n] && texCache[n].__ok; });
}
function lam(map, color) { return new THREE.MeshLambertMaterial({ map: map || null, color: color || 0xffffff }); }
var M = null;
function mats() {
  if (M) return M;
  M = {
    tile: lam(tex('tile.webp'), 0xbfb09a), brick: lam(tex('brick.webp'), 0xa88a70), grass: lam(tex('grass.webp'), 0xa9bd92),
    wall: lam(tex('wall.webp'), 0xe9ddc9), roof: lam(tex('roof.webp', 2, 1), 0xd8c8bc), wood: lam(tex('wood.webp'), 0xcbb59a),
    awning: lam(tex('awning.webp')), stone: lam(tex('stone.webp', 3, 1)),
    water: new THREE.MeshLambertMaterial({ map: tex('water.webp', 2, 2), transparent: true, opacity: 0.92 }),
    trunk: lam(tex('wood.webp'), 0x9a7a5c),
    leaf: lam(tex('leaf.webp', 2, 2)), leaf2: lam(tex('leaf.webp', 2, 2), 0xd8e8c8),
    lamp: new THREE.MeshBasicMaterial({ color: 0xffe6a8 }),
    blob: new THREE.MeshBasicMaterial({ color: 0x2e3a2a, transparent: true, opacity: 0.26, depthWrite: false })
  };
  return M;
}
function hash(x, z) { var h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); }

/* ---- 佈置表（碰撞 footprint 與視覺同源） ---- */
var HOUSES = [ // x,z,ry,w,d,wh,rh
  [-20, -23, 0, 6.5, 5.5, 3.6, 2.4], [-12.5, -23, 0, 6.5, 5.5, 3.3, 2.2],
  [-5.9, -23.5, 0, 4.6, 4.6, 3.0, 2.0], [5.9, -23.5, 0, 4.6, 4.6, 3.0, 2.0],
  [12.5, -23, 0, 6.5, 5.5, 3.6, 2.4], [20, -23, 0, 6.5, 5.5, 3.3, 2.2],
  [-24, -14, Math.PI / 2, 6.5, 5.5, 3.4, 2.3], [-24, 9, Math.PI / 2, 6.5, 5.5, 3.4, 2.3],
  [-24, 18, Math.PI / 2, 6.0, 5.0, 3.1, 2.1],
  [24, -14, -Math.PI / 2, 6.5, 5.5, 3.4, 2.3], [24, 9, -Math.PI / 2, 6.5, 5.5, 3.4, 2.3],
  [24, 18, -Math.PI / 2, 6.0, 5.0, 3.1, 2.1],
  [-20, 26.5, Math.PI, 6.5, 5.0, 3.2, 2.1], [20, 26.5, Math.PI, 6.5, 5.0, 3.2, 2.1],
  [-12.5, 27, Math.PI, 5.5, 4.6, 2.9, 1.9], [12.5, 27, Math.PI, 5.5, 4.6, 2.9, 1.9]
];
var INN = [-10.0, -2.2], SHOP = [-11.2, 9.2]; // 屋體西移,門朝東,功能NPC站門前不壓屋頂           // 功能小屋（旅館/委託人商店）
var STALLS = [[5.4, 12], [7.6, -2.2]];                // 功能攤位（雜貨/每日）
var BOARD = [-5.4, 12], PORTAL = [0, 16.5];           // 委託板/副本入口
var LAMPS = [[-4.4, 6.4], [4.4, 6.4], [-4.4, -4.6], [4.4, -4.6], [-4.4, 20], [4.4, 20],
  [-14, 4.4], [14, 4.4], [-14, -4.4], [14, -4.4], [-4.4, -14], [4.4, -14]];
var TREES = [[-15, -16, 1.1], [15, -16, 1.1], [-15, 20, 1.05], [15, 20, 1.05],
  [-19, -8, 1], [19, -8, 1], [-19, 14, 0.95], [19, 14, 0.95],
  [-9, -17, 0.9], [9, -17, 0.9], [-16, 26, 1], [16, 26, 1]];
var CRATES = [[-11.6, 12.4], [11.8, 9.6], [-11.8, -6.4], [11.6, 15.4], [-6.4, 18.6], [6.4, 18.6]];

function colliders() {
  var cs = [];
  function rect(key, x0, x1, z0, z1) { cs.push({ rect: 1, x0: x0, x1: x1, z0: z0, z1: z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, __z86c: 1, key: key }); }
  function circ(key, x, z, r) { cs.push({ x: x, z: z, r: r, __z86c: 1, key: key }); }
  circ('ra-fountain', 0, 1, 4.05);
  HOUSES.forEach(function (h, i) {
    var rot = Math.abs(Math.sin(h[2])) > 0.5, hw = (rot ? h[4] : h[3]) / 2, hd = (rot ? h[3] : h[4]) / 2;
    rect('ra-house' + i, h[0] - hw, h[0] + hw, h[1] - hd, h[1] + hd);
  });
  rect('ra-inn', INN[0] - 1.9, INN[0] + 1.9, INN[1] - 2.3, INN[1] + 2.3); // ry=90度:x半寬=d/2,z半深=w/2
  rect('ra-shop', SHOP[0] - 1.8, SHOP[0] + 1.8, SHOP[1] - 2.1, SHOP[1] + 2.1);
  STALLS.forEach(function (s, i) { rect('ra-stall' + i, s[0] - 1.6, s[0] + 1.6, s[1] - 1.15, s[1] + 0.45); });
  rect('ra-board', BOARD[0] - 1.1, BOARD[0] + 1.1, BOARD[1] - 0.45, BOARD[1] + 0.45);
  circ('ra-portal-l', PORTAL[0] - 1.5, PORTAL[1], 0.45); circ('ra-portal-r', PORTAL[0] + 1.5, PORTAL[1], 0.45);
  LAMPS.forEach(function (l, i) { circ('ra-lamp' + i, l[0], l[1], 0.32); });
  TREES.forEach(function (t, i) { circ('ra-tree' + i, t[0], t[1], 0.55); });
  CRATES.forEach(function (c, i) { circ('ra-crate' + i, c[0], c[1], 0.6); });
  [[7.4, 4], [-7.4, 4], [-6, -6]].forEach(function (k, i) { circ('ra-npc' + i, k[0], k[1], 0.55); });
  // 四向城門拱柱（通道保留：南北 |x|<3.2、東西 |z|<3.2）
  circ('ra-gate-s-l', -3.7, 29.5, 0.7); circ('ra-gate-s-r', 3.7, 29.5, 0.7);
  circ('ra-gate-n-l', -3.7, -28, 0.7); circ('ra-gate-n-r', 3.7, -28, 0.7);
  circ('ra-gate-w-u', -28.6, -3.7, 0.7); circ('ra-gate-w-d', -28.6, 3.7, 0.7);
  circ('ra-gate-e-u', 28.6, -3.7, 0.7); circ('ra-gate-e-d', 28.6, 3.7, 0.7);
  return cs;
}

function blob(g, x, z, rx, rz, op) {
  var b = new THREE.Mesh(new THREE.CircleGeometry(1, 24),
    new THREE.MeshBasicMaterial({ color: 0x2e3a2a, transparent: true, opacity: op || 0.26, depthWrite: false }));
  b.rotation.x = -Math.PI / 2; b.scale.set(rx, rz, 1); b.position.set(x, 0.07, z);
  b.renderOrder = 4; g.add(b);
}
function box(g, w, h, d, m, x, y, z, ry) {
  var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z); if (ry) o.rotation.y = ry; g.add(o); return o;
}
function cyl(g, rt, rb, h, m, x, y, z, seg) {
  var o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 18), m);
  o.position.set(x, y, z); g.add(o); return o;
}
function gableRoof(w, h, d, m) {
  var hw = w / 2, hd = d / 2;
  var v = new Float32Array([
    -hw,0,-hd, hw,0,-hd, 0,h,-hd,   hw,0,hd, -hw,0,hd, 0,h,hd,
    -hw,0,hd, -hw,0,-hd, 0,h,-hd,  -hw,0,hd, 0,h,-hd, 0,h,hd,
     hw,0,-hd, hw,0,hd, 0,h,hd,    hw,0,-hd, 0,h,hd, 0,h,-hd]);
  var uv = new Float32Array([0,0,1,0,.5,1, 0,0,1,0,.5,1, 0,0,1,0,1,1, 0,0,1,1,0,1,
                             0,0,1,0,1,1, 0,0,1,1,0,1]);
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: m.map, side: THREE.DoubleSide }));
}
function house(g, x, z, ry, w, d, wh, rh) {
  var m = mats(), hg = new THREE.Group();
  var walls = new THREE.Mesh(new THREE.BoxGeometry(w, wh, d), m.wall); walls.position.y = wh / 2; hg.add(walls);
  var roof = gableRoof(w + 0.7, rh, d + 0.7, m.roof); roof.position.y = wh; hg.add(roof);
  var door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.8, 0.12), m.wood);
  door.position.set(0, 0.9, d / 2 + 0.05); hg.add(door);
  [-w / 4, w / 4].forEach(function (wx) {
    var win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.1), m.lamp);
    win.position.set(wx, wh * 0.58, d / 2 + 0.04); hg.add(win);
  });
  hg.position.set(x, 0, z); hg.rotation.y = ry; g.add(hg);
  var rot = Math.abs(Math.sin(ry)) > 0.5;
  blob(g, x, z, (rot ? d : w) * 0.62, (rot ? w : d) * 0.62, 0.3);
}
function stall(g, x, z, ry) {
  var m = mats(), sg = new THREE.Group();
  box(sg, 3.0, 1.05, 1.5, m.wood, 0, 0.55, 0);
  [[-1.4,-0.65],[1.4,-0.65],[-1.4,0.65],[1.4,0.65]].forEach(function (p) {
    cyl(sg, 0.07, 0.07, 2.5, m.trunk, p[0], 1.25, p[1], 8);
  });
  var awn = box(sg, 3.5, 0.1, 2.1, m.awning, 0, 2.55, 0); awn.rotation.x = 0.22;
  box(sg, 2.5, 0.32, 1.0, m.brick, 0, 1.24, 0);
  sg.position.set(x, 0, z - 0.35); sg.rotation.y = ry || 0; g.add(sg);
  blob(g, x, z - 0.35, 2.1, 1.5, 0.3);
}
function tree(g, x, z, s) {
  var m = mats();
  cyl(g, 0.16 * s, 0.26 * s, 1.9 * s, m.trunk, x, 0.95 * s, z, 9);
  // 細化樹冠：多層小球＋細葉貼圖（樣張樹冠較簡修正）
  [[0,3.1,0,1.05],[-0.75,2.6,0.25,0.78],[0.75,2.65,-0.2,0.8],[-0.35,3.5,-0.3,0.72],
   [0.4,3.45,0.35,0.7],[0,2.35,0.55,0.66],[-0.55,2.3,-0.5,0.62]].forEach(function (p, i) {
    var o = new THREE.Mesh(new THREE.SphereGeometry(p[3] * s, 12, 10), i % 2 ? m.leaf2 : m.leaf);
    o.position.set(x + p[0] * s, p[1] * s, z + p[2] * s); o.scale.y = 0.9; g.add(o);
  });
  blob(g, x, z, 1.45 * s, 1.45 * s, 0.3);
}
function lamp(g, x, z) {
  var m = mats();
  cyl(g, 0.06, 0.09, 2.9, m.trunk, x, 1.45, z, 8);
  var s = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), m.lamp);
  s.position.set(x, 3.05, z); g.add(s); blob(g, x, z, 0.5, 0.5, 0.28);
}
function arch(g, x, z, ry) {
  var m = mats(), ag = new THREE.Group();
  [-3.7, 3.7].forEach(function (px) {
    box(ag, 1.1, 4.6, 1.1, m.stone, px, 2.3, 0);
    var cap = gableRoof(1.7, 0.8, 1.7, m.roof); cap.position.set(px, 4.6, 0); ag.add(cap);
  });
  box(ag, 9.2, 0.9, 1.3, m.wood, 0, 4.35, 0);
  var top = gableRoof(9.8, 1.3, 2.0, m.roof); top.position.y = 4.8; ag.add(top);
  ag.position.set(x, 0, z); ag.rotation.y = ry || 0; g.add(ag);
  blob(g, x, z, 4.6, 1.4, 0.22);
}

function build(R) {
  var m = mats(), g = new THREE.Group();
  g.userData.__routeA = 1; g.frustumCulled = false;
  /* 網格地面磚：x -32..32、z -31..34，1 單位/格，InstancedMesh 三材質 */
  var lists = { tile: [], brick: [], grass: [] };
  for (var ix = -32; ix < 32; ix++) for (var iz = -31; iz < 34; iz++) {
    var cx = ix + 0.5, cz = iz + 0.5, r = Math.hypot(cx, cz - 1), kind;
    if (Math.abs(cx) < 3.4 || Math.abs(cz) < 3.4) kind = 'brick';            // 十字大道
    else if (r > 4.1 && r < 6.3) kind = 'brick';                              // 噴泉環圈
    else if (Math.abs(cx) <= 17.5 && cz >= -19.5 && cz <= 23.5) kind = 'tile'; // 廣場
    else if (Math.abs(cx) <= 27.5 && cz >= -27.5 && cz <= 30.5 &&
             HOUSES.some(function (h) { return Math.abs(cx - h[0]) < 4.6 && Math.abs(cz - h[1]) < 4.2; })) kind = 'tile';
    else kind = 'grass';
    lists[kind].push([cx, cz, kind === 'brick' ? 0.045 : 0]);
  }
  var tileGeo = new THREE.BoxGeometry(0.98, 0.22, 0.98);
  var dummy = new THREE.Object3D(), drawCalls = 0;
  Object.keys(lists).forEach(function (kind) {
    var arr = lists[kind]; if (!arr.length) return;
    var im = new THREE.InstancedMesh(tileGeo, m[kind], arr.length);
    arr.forEach(function (t, i) {
      var top = hash(t[0], t[1]) * 0.05 + t[2];
      dummy.position.set(t[0], top - 0.11, t[1]);
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.renderOrder = 1; im.frustumCulled = false; im.userData.__routeA = 1;
    g.add(im); drawCalls++;
  });
  /* 中央噴泉 */
  blob(g, 0, 1, 4.3, 4.3, 0.22);
  cyl(g, 3.5, 3.8, 0.85, m.stone, 0, 0.42, 1, 28);
  var water = cyl(g, 3.15, 3.15, 0.14, m.water, 0, 0.82, 1, 28); water.userData.__raWater = 1;
  cyl(g, 0.42, 0.62, 1.7, m.stone, 0, 1.5, 1, 16);
  cyl(g, 1.35, 0.85, 0.42, m.stone, 0, 2.45, 1, 22);
  cyl(g, 1.12, 1.12, 0.1, m.water, 0, 2.66, 1, 22);
  cyl(g, 0.16, 0.3, 0.85, m.stone, 0, 3.05, 1, 12);
  var spray = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.5, 20, 1, true),
    new THREE.MeshBasicMaterial({ map: tex('water.webp', 2, 2), transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
  spray.position.set(0, 3.1, 1); spray.userData.__raSpray = 1; g.add(spray);
  /* 建築/功能物 */
  HOUSES.forEach(function (h) { house(g, h[0], h[1], h[2], h[3], h[4], h[5], h[6]); });
  house(g, INN[0], INN[1], Math.PI / 2, 4.6, 3.8, 2.9, 1.8);   // 旅館小屋（門朝東廣場）
  house(g, SHOP[0], SHOP[1], Math.PI / 2, 4.2, 3.6, 2.8, 1.7); // 委託人商店（門朝東）
  STALLS.forEach(function (s) { stall(g, s[0], s[1], 0); });
  // 委託板：木柱＋板面
  cyl(g, 0.09, 0.11, 2.2, m.trunk, BOARD[0] - 0.8, 1.1, BOARD[1], 8);
  cyl(g, 0.09, 0.11, 2.2, m.trunk, BOARD[0] + 0.8, 1.1, BOARD[1], 8);
  box(g, 2.2, 1.5, 0.14, m.wood, BOARD[0], 1.55, BOARD[1]);
  var bRoof = gableRoof(2.7, 0.6, 0.9, m.roof); bRoof.position.set(BOARD[0], 2.3, BOARD[1]); g.add(bRoof);
  blob(g, BOARD[0], BOARD[1], 1.5, 0.9, 0.3);
  // 副本入口：石柱拱門＋水紋光幕
  [-1.5, 1.5].forEach(function (px) { box(g, 0.7, 3.4, 0.7, m.stone, PORTAL[0] + px, 1.7, PORTAL[1]); });
  box(g, 3.9, 0.6, 0.9, m.stone, PORTAL[0], 3.55, PORTAL[1]);
  var veil = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.1),
    new THREE.MeshBasicMaterial({ map: tex('water.webp', 1, 2), transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
  veil.position.set(PORTAL[0], 1.6, PORTAL[1]); g.add(veil);
  blob(g, PORTAL[0], PORTAL[1], 2.2, 1.2, 0.28);
  /* 四向城門 */
  arch(g, 0, 29.5, 0); arch(g, 0, -28, 0);
  arch(g, -28.6, 0, Math.PI / 2); arch(g, 28.6, 0, Math.PI / 2);
  LAMPS.forEach(function (l) { lamp(g, l[0], l[1]); });
  TREES.forEach(function (t) { tree(g, t[0], t[1], t[2]); });
  CRATES.forEach(function (c) {
    box(g, 0.95, 0.95, 0.95, m.wood, c[0], 0.48, c[1], hash(c[0], c[1]));
    cyl(g, 0.42, 0.46, 0.95, m.wood, c[0] + 0.85, 0.48, c[1] + 0.3, 12);
    blob(g, c[0] + 0.4, c[1], 1.1, 0.9, 0.28);
  });
  // 長椅（廣場南側）與 NPC 腳下假陰影
  [[-4.6, 8.6], [4.6, 8.6]].forEach(function (b) {
    box(g, 2.0, 0.14, 0.6, m.wood, b[0], 0.5, b[1]);
    box(g, 2.0, 0.55, 0.12, m.wood, b[0], 0.85, b[1] + 0.28);
    blob(g, b[0], b[1], 1.3, 0.7, 0.26);
  });
  [[7.4, 4], [-7.4, 4], [-6, -6]].forEach(function (k) { blob(g, k[0], k[1], 0.62, 0.48, 0.32); });
  g.traverse(function (o) { o.userData.__routeA = 1; drawCalls++; });
  g.userData.__raDraw = drawCalls;
  return g;
}

function ensure(R) {
  if (!R || !R.ZONE || !R.ZONE.group || R.ZONE.id !== 'prontera') return false;
  var found = null;
  R.ZONE.group.traverse(function (o) { if (o.userData && o.userData.__routeA && o.isGroup) found = o; });
  if (found) { found.visible = true; builtFor = R.ZONE.group; return true; }
  var g = build(R);
  R.ZONE.group.add(g); builtFor = R.ZONE.group;
  return true;
}
/* 噴泉水面/水柱緩轉（輕量 rAF，僅中央在場時） */
var t0 = Date.now();
(function anim() {
  requestAnimationFrame(anim);
  var R = window.__RO3__;
  if (!R || !R.ZONE || R.ZONE.id !== 'prontera' || !R.ZONE.group) return;
  var t = (Date.now() - t0) / 1000;
  R.ZONE.group.traverse(function (o) {
    if (o.userData && o.userData.__raWater) o.rotation.y = t * 0.12;
    if (o.userData && o.userData.__raSpray) o.rotation.y = -t * 0.5;
  });
})();
/* 居民漫步不進屋:townplus 錨點/巡邏路線與新屋體重疊者推出門前 */
function folkGuard() {
  var R = window.__RO3__, tp = window.__TOWNPLUS__;
  if (!R || !R.ZONE || R.ZONE.id !== 'prontera' || !tp || !tp.folkRaw) return;
  var rects = [[SHOP[0] - 1.8, SHOP[0] + 1.8, SHOP[1] - 2.1, SHOP[1] + 2.1],
               [INN[0] - 1.9, INN[0] + 1.9, INN[1] - 2.3, INN[1] + 2.3]];
  tp.folkRaw().forEach(function (f) {
    rects.forEach(function (r) {
      if (f.x > r[0] && f.x < r[1] && f.z > r[2] && f.z < r[3]) {
        f.x = r[1] + 0.9; f.tx = r[1] + 2.2; f.tz = f.z;
      }
    });
  });
}
setInterval(function () { try { ensure(window.__RO3__); folkGuard(); } catch (e) {} }, 700);
try { ensure(window.__RO3__); } catch (e) {}
window.__ROUTEA__ = {
  version: '70.92', ensure: ensure, colliders: colliders,
  ready: function () { checkReady(); return ready; },
  drawCalls: function () {
    var R = window.__RO3__, n = 0;
    if (R && R.ZONE && R.ZONE.group) R.ZONE.group.traverse(function (o) {
      if (o.userData && o.userData.__routeA && (o.isMesh || o.isInstancedMesh)) n++;
    });
    return n;
  }
};
})();
