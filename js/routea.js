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
var V = '?v=799', BASE = 'assets/map/routea/';
var texCache = {}, ready = false, builtFor = null, occluders = []; // v70.95 遮擋淡化物件
function tex(name, rx, ry) {
  if (texCache[name]) return texCache[name];
  var t = new THREE.TextureLoader().load(BASE + name + V, function () { t.__ok = 1; checkReady(); });
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; // v70.98 鏡像重複:石頭跨接縫連續,無接縫線/鬼影 t.repeat.set(rx || 1, ry || 1);
  // v70.95 地圖糊修:anisotropy 4->16(掠射角地面不再糊成一片)+mipmap線性過濾
  t.anisotropy = 16; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  texCache[name] = t; return t;
}
function checkReady() {
  ready = ['tile_s_hq.webp','brick_s_hq.webp','grass_s_hq.webp','wall_hq.webp','roof_hq.webp','wood_hq.webp',
    'awning_hq.webp','stone_hq.webp','water_hq.webp','leaf_hq.webp','wall_plaster_hq.webp'].every(function (n) {
      return texCache[n] && texCache[n].__ok; });
}
function lam(map, color) { return new THREE.MeshLambertMaterial({ map: map || null, color: color || 0xffffff }); }
var M = null;
function mats() {
  if (M) return M;
  M = {
    tile: lam(tex('tile_s_hq.webp'), 0xe2d4ba), brick: lam(tex('brick_s_hq.webp'), 0xa88a70), grass: lam(tex('grass_s_hq.webp'), 0x9fb489),
    wall: lam(tex('wall_plaster_hq.webp',2,1), 0xe9ddc9), wallSide: lam(tex('wall_plaster_hq.webp',2,1), 0xb3a284), wallSideW: lam(tex('wall_plaster_hq.webp',2,1), 0xd6c8aa), // v70.98 素牆貼圖(舊wall_hq含假窗+木樑每面重複=假扁平),木構改真3D樑柱
    wallBack: lam(tex('wall_plaster_hq.webp',2,1), 0xd8c8ac), roof: lam(tex('roof_hq.webp'), 0xd8c8bc), // v70.96 屋瓦 repeat2->1 瓦片放大不再糊
    wood: lam(tex('wood_hq.webp'), 0xcbb59a), woodDark: lam(tex('wood_hq.webp'), 0x8a6f52),
    found: lam(tex('stone_hq.webp', 2, 1), 0x9c948a),
    awning: lam(tex('awning_hq.webp')), stone: lam(tex('stone_hq.webp', 3, 1)),
    water: new THREE.MeshLambertMaterial({ map: tex('water_hq.webp', 2, 2), color: 0xa8cede, transparent: true, opacity: 0.94 }),
    trunk: lam(tex('wood_hq.webp'), 0x9a7a5c),
    leaf: lam(tex('leaf_hq.webp', 2, 2), 0xa9bc92), leaf2: lam(tex('leaf_hq.webp', 2, 2), 0xc0cda6), leaf3: lam(tex('leaf_hq.webp', 2, 2), 0x8fa37c),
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
  [-9, -17, 0.9], [9, -17, 0.9], [-16, 26, 1], [16, 26, 1],
  [-5.9, 20.4, 1.15], [5.9, 20.4, 1.15]]; // v70.94 傳送門兩側樹冠
var CRATES = [[-11.6, 12.4], [11.8, 9.6], [-11.8, -6.4], [11.6, 15.4], [-6.4, 18.6], [6.4, 18.6]];

function colliders() {
  var cs = [];
  function rect(key, x0, x1, z0, z1) { cs.push({ rect: 1, x0: x0, x1: x1, z0: z0, z1: z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, __z86c: 1, key: key }); }
  function circ(key, x, z, r) { cs.push({ x: x, z: z, r: r, __z86c: 1, key: key }); }
  circ('ra-fountain', 0, 1, 4.45); // v70.97 池緣外徑3.79+邊距加大,不可踩上池邊
  HOUSES.forEach(function (h, i) {
    var rot = Math.abs(Math.sin(h[2])) > 0.5, hw = (rot ? h[4] : h[3]) / 2, hd = (rot ? h[3] : h[4]) / 2;
    // v70.95 北側視覺遮擋帶+2.4:站在屋後(北)時腳被屋體擋住、上半身疊在
    // 屋頂坡面上=看起來站屋頂/穿房子只剩頭。footprint 向北擴到腳與
    // 身體投影都離開屋頂範圍;屋後本是死巷,不擋十字大道/四向城門。
    rect('ra-house' + i, h[0] - hw - 0.4, h[0] + hw + 0.4, h[1] - hd - 2.4, h[1] + hd + 0.4); // v70.98 北帶2.4:腳離開屋頂投影,不站屋頂/只剩頭
  });
  rect('ra-inn', INN[0] - 2.25, INN[0] + 2.25, INN[1] - 4.4, INN[1] + 2.65); // v70.98 北帶加深
  rect('ra-shop', SHOP[0] - 2.15, SHOP[0] + 2.15, SHOP[1] - 4.2, SHOP[1] + 2.45); // v70.98 北帶加深
  STALLS.forEach(function (s, i) { rect('ra-stall' + i, s[0] - 1.95, s[0] + 1.95, s[1] - 3.0, s[1] + 0.8); }); // v70.98 北帶加深不站攤棚
  rect('ra-board', BOARD[0] - 1.35, BOARD[0] + 1.35, BOARD[1] - 2.0, BOARD[1] + 0.55); // v70.98 北帶加深
  rect('ra-portal', PORTAL[0] - 2.7, PORTAL[0] + 2.7, PORTAL[1] - 3.2, PORTAL[1] + 1.45); // v70.98 北帶3.2:不進石拱後消失/站屋脊
  LAMPS.forEach(function (l, i) { circ('ra-lamp' + i, l[0], l[1], 0.8); }); // v70.98 街燈r0.8不站路燈/貼燈柱
  TREES.forEach(function (t, i) { // v70.95 樹冠投影矩形:舊r0.62只擋樹幹,人站樹冠北緣身體疊進樹冠=站樹冠;北擴2.0/南1.15/側1.15
    rect('ra-tree' + i, t[0] - 1.4 * t[2], t[0] + 1.4 * t[2], t[1] - 2.3 * t[2], t[1] + 1.25 * t[2]); }); // v70.98 樹冠投影全涵蓋,不站樹冠/卡樹冠下
  CRATES.forEach(function (c, i) { rect('ra-crate' + i, c[0] - 0.7, c[0] + 1.35, c[1] - 0.7, c[1] + 0.85); }); // 木箱+旁邊木桶整體,不可穿/站
  [[7.4, 4], [-7.4, 4], [-6, -6], [-7.6, -2.2], [-8.8, 9.2]].forEach(function (k, i) { circ('ra-npc' + i, k[0], k[1], 0.55); }); // 卡普拉/鐵匠/巴基力/旅館/委託人實體
  [[-4.6, 8.6], [4.6, 8.6]].forEach(function (b, i) { rect('ra-bench' + i, b[0] - 1.05, b[0] + 1.05, b[1] - 0.45, b[1] + 0.45); }); // 長椅實體(舊版漏)
  // 四向城門拱柱（通道保留：南北 |x|<3.2、東西 |z|<3.2）
  circ('ra-gate-s-l', -3.7, 29.5, 0.95); circ('ra-gate-s-r', 3.7, 29.5, 0.95);
  circ('ra-gate-n-l', -3.7, -28, 0.95); circ('ra-gate-n-r', 3.7, -28, 0.95);
  circ('ra-gate-w-u', -28.6, -3.7, 0.95); circ('ra-gate-w-d', -28.6, 3.7, 0.95);
  circ('ra-gate-e-u', 28.6, -3.7, 0.95); circ('ra-gate-e-d', 28.6, 3.7, 0.95);
  return cs;
}

function blob(g, x, z, rx, rz, op) {
  var b = new THREE.Mesh(new THREE.CircleGeometry(1, 24),
    new THREE.MeshBasicMaterial({ color: 0x2e3a2a, transparent: true, opacity: op || 0.26, depthWrite: false }));
  b.rotation.x = -Math.PI / 2; b.scale.set(rx, rz, 1); b.position.set(x, 0.07, z);
  b.renderOrder = 4; g.add(b);
}
var geoCache98 = {};
function boxGeo(w, h, d) {
  var k = w.toFixed(2) + ',' + h.toFixed(2) + ',' + d.toFixed(2);
  if (!geoCache98[k]) geoCache98[k] = new THREE.BoxGeometry(w, h, d);
  return geoCache98[k];
}
function box(g, w, h, d, m, x, y, z, ry) {
  var o = new THREE.Mesh(boxGeo(w, h, d), m);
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
  // v70.94 屋頂雙坡明暗差(西坡亮/東坡暗)+山牆中間色,俯視不再像平面
  geo.addGroup(0, 6, 0); geo.addGroup(6, 6, 1); geo.addGroup(12, 6, 2);
  return new THREE.Mesh(geo, [
    new THREE.MeshLambertMaterial({ map: m.map, color: 0xdcc8b4, side: THREE.DoubleSide }),
    new THREE.MeshLambertMaterial({ map: m.map, color: 0xead9c8, side: THREE.DoubleSide }),
    new THREE.MeshLambertMaterial({ map: m.map, color: 0x967c68, side: THREE.DoubleSide })]);
}
function house(g, x, z, ry, w, d, wh, rh) {
  var m = mats(), hg = new THREE.Group();
  wh += 0.55; rh = Math.max(1.35, rh - 0.3); // v70.94 牆面加高/屋頂壓低,正面與側牆看得見
  // v70.93 側牆深度:Box六面不同明度(側牆暗/正面亮/背面中),不再像平面貼圖
  var walls = new THREE.Mesh(new THREE.BoxGeometry(w, wh, d),
    [m.wallSide, m.wallSideW, m.woodDark, m.found, m.wall, m.wallBack]); // 東側暗/西側亮
  walls.position.y = wh / 2; hg.add(walls);
  // 石基座(寬出牆面)+牆基接地影帶
  var found = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.42, d + 0.36), m.found);
  found.position.y = 0.21; hg.add(found);
  var skirt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.1, d + 0.55),
    new THREE.MeshBasicMaterial({ color: 0x3a3428, transparent: true, opacity: 0, depthWrite: false })); // v70.97 去半透明方形裙邊
  skirt.position.y = 0.06; skirt.renderOrder = 4; hg.add(skirt);
  // 屋簷厚度:簷口木樑框(四邊)+屋頂
  var eave = new THREE.Mesh(new THREE.BoxGeometry(w + 0.85, 0.22, d + 0.85), m.woodDark);
  eave.position.y = wh + 0.05; hg.add(eave);
  var roof = gableRoof(w + 0.7, rh, d + 0.7, m.roof); roof.position.y = wh + 0.16; hg.add(roof);
  // v70.94 屋脊樑+南簷口深色 fascia(厚度)+簷下影帶
  var ridge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, d + 0.95), m.woodDark);
  ridge.position.set(0, wh + 0.16 + rh + 0.05, 0); hg.add(ridge);
  [-1, 1].forEach(function (sgn) {
    var fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 0.95, 0.46, 0.2), m.woodDark);
    fascia.position.set(0, wh - 0.02, sgn * (d / 2 + 0.42)); hg.add(fascia);
    var shade = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.62, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x4a3d2c, transparent: true, opacity: 0, depthWrite: false })); // v70.97 去半透明影帶碎片
    shade.position.set(0, wh - 0.55, sgn * (d / 2 + 0.04)); shade.renderOrder = 4; hg.add(shade);
  });
  // v70.94 轉角扶壁(45度斜面)+側牆回折翼牆:相機正南下也看得到側面體積
  [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) {
    var but = new THREE.Mesh(new THREE.BoxGeometry(0.62, wh * 0.92, 0.62),
      sx > 0 ? m.wallSide : m.wallBack);
    but.position.set(sx * (w / 2 + 0.16), wh * 0.46, sz * (d / 2 + 0.16));
    but.rotation.y = Math.PI / 4; hg.add(but);
    var butCap = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.2, 0.85), m.found);
    butCap.position.set(sx * (w / 2 + 0.16), wh * 0.92 + 0.1, sz * (d / 2 + 0.16));
    butCap.rotation.y = Math.PI / 4; hg.add(butCap);
  }); });
  [-1, 1].forEach(function (sx) {
    var wing = new THREE.Mesh(new THREE.BoxGeometry(0.34, wh * 0.78, 1.5),
      sx > 0 ? m.wallSide : m.wallBack);
    wing.position.set(sx * (w / 2 + 0.17), wh * 0.39, d / 2 + 0.55); hg.add(wing);
    var wingCap = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 1.75), m.woodDark);
    wingCap.position.set(sx * (w / 2 + 0.17), wh * 0.78 + 0.09, d / 2 + 0.55); hg.add(wingCap);
  });
  // 山牆三角面改牆面貼圖(舊版屋頂貼圖=平面感來源)
  [-1, 1].forEach(function (sgn) {
    var gv = new Float32Array([-w/2,0,0, w/2,0,0, 0,rh*0.92,0]);
    var gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.BufferAttribute(gv, 3));
    gg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0,0,1,0,.5,1]), 2));
    gg.computeVertexNormals();
    var gm = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ map: m.wall.map, color: sgn > 0 ? 0xe9ddc9 : 0xcabfa8, side: THREE.DoubleSide }));
    gm.position.set(0, wh + 0.16, sgn * (d / 2 + 0.02)); hg.add(gm);
  });
  // 煙囪(體積感)
  var chim = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, 0.55), m.found);
  chim.position.set(w * 0.27, wh + rh * 0.72, 0); hg.add(chim);
  var chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.75), m.woodDark);
  chimCap.position.set(w * 0.27, wh + rh * 0.72 + 0.62, 0); hg.add(chimCap);
  // 四角木柱
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function (c) {
    var post = new THREE.Mesh(new THREE.BoxGeometry(0.24, wh, 0.24), m.woodDark);
    post.position.set(c[0] * (w / 2 - 0.02), wh / 2, c[1] * (d / 2 - 0.02)); hg.add(post);
  });
  var door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.8, 0.14), m.wood);
  door.position.set(0, 0.9, d / 2 + 0.06); hg.add(door);
  var step = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.6), m.found);
  step.position.set(0, 0.09, d / 2 + 0.42); hg.add(step);
  [-w / 4, w / 4].forEach(function (wx) {
    var win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.12), m.lamp);
    win.position.set(wx, wh * 0.58, d / 2 + 0.05); hg.add(win);
    var frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.07), m.woodDark);
    frame.position.set(wx, wh * 0.58, d / 2 + 0.02); hg.add(frame);
  });
  // 側牆窗(左右側面各一,證明側牆存在)
  [-1, 1].forEach(function (sgn) {
    var sw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.8), m.lamp);
    sw.position.set(sgn * (w / 2 + 0.04), wh * 0.58, 0); hg.add(sw);
    var sf = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.95), m.woodDark);
    sf.position.set(sgn * (w / 2 + 0.01), wh * 0.58, 0); hg.add(sf);
  });
  // v70.97 精緻RO建築細節:門廊雨棚+招牌+窗台花箱+百葉窗+老虎窗+石角柱,逐屋色差,不再假盒子
  var seed97 = hash(x * 1.7, z * 2.3);
  var porch = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 0.95), m.awning);
  porch.position.set(0, 2.02, d / 2 + 0.5); porch.rotation.x = 0.28; hg.add(porch);
  [-0.78, 0.78].forEach(function (px2) {
    var pp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.95, 8), m.trunk);
    pp.position.set(px2, 0.98, d / 2 + 0.88); hg.add(pp);
  });
  var sign = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.5, 0.07), m.wood);
  sign.position.set(w / 2 - 0.55, 2.25, d / 2 + 0.22); sign.rotation.z = (seed97 - 0.5) * 0.14; hg.add(sign);
  [-w / 4, w / 4].forEach(function (wx2) {
    var fb = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.3), m.woodDark);
    fb.position.set(wx2, wh * 0.58 - 0.62, d / 2 + 0.18); hg.add(fb);
    var fl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 9, 7), seed97 > 0.5 ? m.leaf2 : m.leaf);
    fl.scale.set(1.5, 0.55, 0.7); fl.position.set(wx2, wh * 0.58 - 0.42, d / 2 + 0.2); hg.add(fl);
    [-0.58, 0.58].forEach(function (sx2) {
      var sh2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.92, 0.06), m.woodDark);
      sh2.position.set(wx2 + sx2, wh * 0.58, d / 2 + 0.07); hg.add(sh2);
    });
  });
  if (seed97 > 0.35) { // 老虎窗
    var dorm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.8), m.wall);
    dorm.position.set((seed97 - 0.5) * w * 0.7, wh + rh * 0.42, d * 0.22); hg.add(dorm);
    var dwin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 0.08), m.lamp);
    dwin.position.set((seed97 - 0.5) * w * 0.7, wh + rh * 0.42, d * 0.22 + 0.42); hg.add(dwin);
    var droof = gableRoof(1.25, 0.45, 1.05, m.roof);
    droof.position.set((seed97 - 0.5) * w * 0.7, wh + rh * 0.42 + 0.48, d * 0.22); hg.add(droof);
  }
  var band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.2, d + 0.14), m.woodDark); // 樓層木樑帶
  band.position.y = wh * 0.52; hg.add(band);
  // v70.98 真木構:正面/背面/側面樑柱+斜撐+窗櫺+門框+屋脊瓦+簷托,房子不再假扁平貼圖
  var beamM = m.woodDark;
  [-1, 1].forEach(function (fz) {
    [-w / 2 + 0.18, -w / 4, w / 4, w / 2 - 0.18].forEach(function (bx) {
      var post2 = new THREE.Mesh(boxGeo(0.22, wh, 0.1), beamM);
      post2.position.set(bx, wh / 2, fz * (d / 2 + 0.05)); hg.add(post2);
    });
    [0.32, wh - 0.28].forEach(function (by) {
      var hb = new THREE.Mesh(boxGeo(w, 0.24, 0.1), beamM);
      hb.position.set(0, by, fz * (d / 2 + 0.05)); hg.add(hb);
    });
    [-1, 1].forEach(function (sx3) {
      var diag = new THREE.Mesh(boxGeo(0.18, 1.5, 0.09), beamM);
      diag.position.set(sx3 * (w / 2 - 0.75), wh - 0.95, fz * (d / 2 + 0.05));
      diag.rotation.z = sx3 * 0.7; hg.add(diag);
    });
  });
  [-1, 1].forEach(function (fx) {
    [-d / 2 + 0.18, 0, d / 2 - 0.18].forEach(function (bz) {
      var sp2 = new THREE.Mesh(boxGeo(0.1, wh, 0.22), beamM);
      sp2.position.set(fx * (w / 2 + 0.05), wh / 2, bz); hg.add(sp2);
    });
    [0.32, wh - 0.28].forEach(function (by2) {
      var hb2 = new THREE.Mesh(boxGeo(0.1, 0.24, d), beamM);
      hb2.position.set(fx * (w / 2 + 0.05), by2, 0); hg.add(hb2);
    });
  });
  // 窗櫺十字+窗台(正面兩窗)
  [-w / 4, w / 4].forEach(function (wx3) {
    var mv = new THREE.Mesh(boxGeo(0.07, 0.9, 0.05), beamM);
    mv.position.set(wx3, wh * 0.58, d / 2 + 0.13); hg.add(mv);
    var mh = new THREE.Mesh(boxGeo(0.8, 0.07, 0.05), beamM);
    mh.position.set(wx3, wh * 0.58, d / 2 + 0.13); hg.add(mh);
    var sill = new THREE.Mesh(boxGeo(1.05, 0.12, 0.3), m.found);
    sill.position.set(wx3, wh * 0.58 - 0.52, d / 2 + 0.14); hg.add(sill);
  });
  // 門框+門楣+門環
  [-0.58, 0.58].forEach(function (dx2) {
    var df = new THREE.Mesh(boxGeo(0.18, 2.0, 0.16), beamM);
    df.position.set(dx2, 1.0, d / 2 + 0.08); hg.add(df);
  });
  var lintel = new THREE.Mesh(boxGeo(1.45, 0.24, 0.18), beamM);
  lintel.position.set(0, 2.02, d / 2 + 0.08); hg.add(lintel);
  var knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), m.lamp);
  knob.position.set(0.32, 0.95, d / 2 + 0.18); hg.add(knob);
  // 屋脊瓦列+簷下托樑
  for (var rz = -d / 2; rz <= d / 2; rz += 0.62) {
    var rt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 8, 1, false, 0, Math.PI), m.roof);
    rt.rotation.x = Math.PI / 2; rt.rotation.y = Math.PI / 2;
    rt.position.set(0, wh + 0.16 + rh + 0.12, rz); hg.add(rt);
  }
  for (var ex = -w / 2 + 0.4; ex <= w / 2 - 0.3; ex += 0.85) {
    var brk = new THREE.Mesh(boxGeo(0.14, 0.34, 0.5), beamM);
    brk.position.set(ex, wh - 0.18, d / 2 + 0.3); hg.add(brk);
  }
  // 逐屋色差(牆/屋頂微 tint,克隆材質只套本屋牆體與屋頂)
  var tint98 = 0.92 + seed97 * 0.14;
  walls.material = walls.material.map(function (mm) {
    var c = mm.clone(); c.color = mm.color.clone().multiplyScalar(tint98); return c;
  });
  roof.material = roof.material.map(function (mm) {
    var c = mm.clone();
    c.color = mm.color.clone().offsetHSL((seed97 - 0.5) * 0.03, 0, (seed97 - 0.5) * 0.05);
    return c;
  });
  hg.position.set(x, 0, z); hg.rotation.y = ry; g.add(hg);
  var rot = Math.abs(Math.sin(ry)) > 0.5;
  blob(g, x + 0.35, z + 0.35, (rot ? d : w) * 0.68, (rot ? w : d) * 0.68, 0.34);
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
  var m = mats(), seed = hash(x, z);
  // v70.93 樹幹加粗+分叉(舊版細桿+圓球=棒棒糖)
  cyl(g, 0.24 * s, 0.42 * s, 2.1 * s, m.trunk, x, 1.05 * s, z, 10);
  cyl(g, 0.34 * s, 0.52 * s, 0.5 * s, m.trunk, x, 0.25 * s, z, 10); // 根部膨大
  [[-0.55, 2.35, 0.15, 0.62], [0.6, 2.45, -0.1, -0.58], [0.05, 2.6, 0.5, 0.3]].forEach(function (b) {
    var br = cyl(g, 0.09 * s, 0.17 * s, 1.35 * s, m.trunk, x + b[0] * s * 0.55, b[1] * s, z + b[2] * s, 8);
    br.rotation.z = b[3]; br.rotation.x = b[2] * 0.5;
  });
  // 樹冠:不規則多球錯落(大小/扁率/旋轉逐樹種子變化)+降飽和材質
  var blobs = [[0,3.35,0,1.12],[-0.95,2.85,0.3,0.82],[0.9,2.95,-0.35,0.88],[-0.45,3.85,-0.4,0.74],
   [0.55,3.8,0.45,0.7],[0.15,2.6,0.75,0.68],[-0.7,2.55,-0.65,0.64],[1.05,3.4,0.35,0.58],[-1.1,3.3,-0.15,0.6]];
  blobs.forEach(function (p, i) {
    var jx = (hash(x + i * 3.1, z) - 0.5) * 0.36, jz = (hash(x, z + i * 2.7) - 0.5) * 0.36;
    var o = new THREE.Mesh(new THREE.SphereGeometry(p[3] * s, 11, 9),
      [m.leaf, m.leaf2, m.leaf3][i % 3]);
    o.position.set(x + (p[0] + jx) * s, p[1] * s, z + (p[2] + jz) * s);
    o.scale.set(1 + (hash(i, x) - 0.5) * 0.45, 0.72 + hash(i, z) * 0.3, 1 + (hash(z, i) - 0.5) * 0.45);
    o.rotation.set(hash(i,x)*0.7, hash(i,z)*3.1, hash(x,i)*0.7);
    g.add(o);
  });
  blob(g, x + 0.3, z + 0.3, 1.7 * s, 1.55 * s, 0.34);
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

function noise98(x, z) {
  var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  var a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
function build(R) {
  var m = mats(), g = new THREE.Group();
  g.userData.__routeA = 1; g.frustumCulled = false;
  /* v70.96 地面清晰度重做（毛毛接手）：舊版每 1 單位格塞整張 1024 貼圖，
     螢幕上 1 格約 55x34px、貼圖被縮小約 16 倍取 mipmap 糊成一片、石頭
     變米粒、每格重複同一圖案+逐格明暗=棋盤格線。改世界座標 UV 連續
     貼圖：貼圖跨 4.2~5.2 單位，石頭約 0.9 單位、縮小約 4 倍細節保留；
     貼圖改無縫衍生檔（tile_s/brick_s/grass_s，對比+銳化，母檔保留）。
     區域邊界格壓暗 20% 勾出廣場/大道邊線。碰撞/NPC 座標不動。 */
  var lists = { tile: [], brick: [], grass: [] }, grid = {};
  for (var ix = -32; ix < 32; ix++) for (var iz = -31; iz < 34; iz++) {
    var cx = ix + 0.5, cz = iz + 0.5, r = Math.hypot(cx, cz - 1), kind;
    if (Math.abs(cx) < 3.4 || Math.abs(cz) < 3.4) kind = 'brick';
    else if (r > 4.1 && r < 6.3) kind = 'brick';
    else if (Math.abs(cx) <= 17.5 && cz >= -19.5 && cz <= 23.5) kind = 'tile';
    else if (Math.abs(cx) <= 27.5 && cz >= -27.5 && cz <= 30.5 &&
             HOUSES.some(function (h) { return Math.abs(cx - h[0]) < 4.6 && Math.abs(cz - h[1]) < 4.2; })) kind = 'tile';
    else kind = 'grass';
    lists[kind].push([cx, cz]); grid[ix + ',' + iz] = kind;
  }
  var base = new THREE.Mesh(new THREE.BoxGeometry(64.4, 0.18, 65.4),
    new THREE.MeshLambertMaterial({ color: 0x6b5f4c }));
  base.position.set(0, -0.12, 1.5); base.renderOrder = 0; g.add(base);
  var SPAN = { tile: 6.6, brick: 5.9, grass: 7.4 }, drawCalls = 0; // v70.98 跨度加大:重複感降、石頭放大更清楚
  Object.keys(lists).forEach(function (kind) {
    var arr = lists[kind]; if (!arr.length) return;
    var pos = [], uv = [], col = [], idx = [], vi = 0, span = SPAN[kind];
    arr.forEach(function (t) {
      var cx = t[0], cz = t[1], x0 = cx - 0.5, x1 = cx + 0.5, z0 = cz - 0.5, z1 = cz + 0.5;
      var y = kind === 'brick' ? 0.03 : 0; // v70.97 去逐格高低差
      var gx = Math.round(cx - 0.5), gz = Math.round(cz - 0.5), edge = 0;
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function (d) {
        var k = grid[(gx + d[0]) + ',' + (gz + d[1])]; if (k && k !== kind) edge = 1; });
      [[x0,z0],[x0,z1],[x1,z1],[x1,z0]].forEach(function (c) {
        pos.push(c[0], y, c[1]); uv.push(c[0] / span, c[1] / span);
        // v70.98 大尺度平滑噪聲(尺度9單位)破貼圖重複,非逐格明暗不棋盤
        var nn = noise98(c[0] / 9, c[1] / 9), vv = 0.93 + nn * 0.12;
        col.push(vv, vv * (kind === 'grass' ? 0.97 + nn * 0.05 : 1), vv * 0.98); });
      idx.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3); vi += 4;
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    var gm = new THREE.MeshLambertMaterial({ map: m[kind].map, color: m[kind].color, vertexColors: true });
    var mesh = new THREE.Mesh(geo, gm);
    mesh.renderOrder = 1; mesh.frustumCulled = false; mesh.userData.__routeA = 1;
    g.add(mesh); drawCalls++;
  });
  /* v70.98 區域邊界石緣:tile/brick/grass交界加低石緣收縫,接縫變設計邊線 */
  (function () {
    var cp = [], cuv = [], cidx = [], cvi = 0;
    function seg(x0, z0, x1, z1) {
      var dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      var nx = -dz / len * 0.09, nz = dx / len * 0.09, hh = 0.1;
      var corners = [[x0 - nx, z0 - nz], [x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz]];
      corners.forEach(function (c) { cp.push(c[0], hh, c[1]); cuv.push(c[0] / 1.4, c[1] / 1.4); });
      cidx.push(cvi, cvi + 1, cvi + 2, cvi, cvi + 2, cvi + 3); cvi += 4;
      corners.forEach(function (c) { cp.push(c[0], 0, c[1]); cuv.push(c[0] / 1.4, c[1] / 1.4); });
      // 南側立面(朝相機)
      cidx.push(cvi + 3, cvi + 2, cvi + 6, cvi + 3, cvi + 6, cvi + 7); cvi += 4;
    }
    Object.keys(grid).forEach(function (k) {
      var parts = k.split(','), gx = +parts[0], gz = +parts[1], kind = grid[k];
      var east = grid[(gx + 1) + ',' + gz], south = grid[gx + ',' + (gz + 1)];
      if (east && east !== kind) seg(gx + 1, gz, gx + 1, gz + 1);
      if (south && south !== kind) seg(gx, gz + 1, gx + 1, gz + 1);
    });
    if (cvi) {
      var cg = new THREE.BufferGeometry();
      cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
      cg.setAttribute('uv', new THREE.Float32BufferAttribute(cuv, 2));
      cg.setIndex(cidx); cg.computeVertexNormals();
      var cm = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ map: m.stone.map, color: 0x8f867a, side: THREE.DoubleSide }));
      cm.renderOrder = 2; cm.frustumCulled = false; g.add(cm);
    }
  })();
  /* 中央噴泉 */
  blob(g, 0, 1, 4.3, 4.3, 0.22);
  cyl(g, 3.5, 3.8, 0.85, m.stone, 0, 0.42, 1, 28);
  var water = cyl(g, 3.15, 3.15, 0.14, m.water, 0, 0.82, 1, 28); water.userData.__raWater = 1;
  var rim = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.24, 10, 36), m.found);
  rim.rotation.x = Math.PI / 2; rim.position.set(0, 0.88, 1); g.add(rim); // v70.94 池緣圓唇厚度
  var fsh = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.5, 32),
    new THREE.MeshBasicMaterial({ color: 0x2e4a52, transparent: true, opacity: 0.3, depthWrite: false }));
  fsh.rotation.x = -Math.PI / 2; fsh.position.set(0, 0.9, 1); fsh.renderOrder = 4; g.add(fsh);
  cyl(g, 0.42, 0.62, 1.7, m.stone, 0, 1.5, 1, 16);
  cyl(g, 1.35, 0.85, 0.42, m.stone, 0, 2.45, 1, 22);
  cyl(g, 1.12, 1.12, 0.1, m.water, 0, 2.66, 1, 22);
  cyl(g, 0.16, 0.3, 0.85, m.stone, 0, 3.05, 1, 12);
  var spray = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.5, 20, 1, true),
    new THREE.MeshBasicMaterial({ map: tex('water_hq.webp', 2, 2), transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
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
  // 副本入口 v70.93:3D石拱(雙層柱+柱基柱頭+拱頂厚度+台階)+雙層光幕體積感
  [-1.5, 1.5].forEach(function (px) {
    box(g, 1.05, 0.5, 1.05, m.found, PORTAL[0] + px, 0.25, PORTAL[1]);          // 柱基
    box(g, 0.78, 3.1, 0.78, m.stone, PORTAL[0] + px, 2.0, PORTAL[1]);          // 主柱
    box(g, 0.5, 3.1, 0.5, m.found, PORTAL[0] + px * 1.32, 2.0, PORTAL[1] - 0.55); // 後排副柱(深度)
    box(g, 1.0, 0.42, 1.0, m.found, PORTAL[0] + px, 3.72, PORTAL[1]);          // 柱頭
    var orb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), m.lamp);
    orb.position.set(PORTAL[0] + px, 4.2, PORTAL[1]); g.add(orb);
  });
  box(g, 4.3, 0.62, 1.15, m.stone, PORTAL[0], 4.05, PORTAL[1]);                // 拱樑(有厚度)
  box(g, 4.7, 0.28, 1.45, m.woodDark, PORTAL[0], 4.48, PORTAL[1]);             // 簷板
  var pRoof = gableRoof(5.0, 0.85, 1.9, m.roof); pRoof.position.set(PORTAL[0], 4.62, PORTAL[1]); g.add(pRoof);
  box(g, 3.6, 0.22, 1.7, m.found, PORTAL[0], 0.11, PORTAL[1] + 0.75);          // 台階
  box(g, 3.0, 0.22, 1.2, m.found, PORTAL[0], 0.3, PORTAL[1] + 0.45);
  [-0.32, 0, 0.32].forEach(function (vz, vi) {
    var veil = new THREE.Mesh(new THREE.PlaneGeometry(2.25 - vi * 0.18, 3.35),
      new THREE.MeshBasicMaterial({ map: tex('water_hq.webp', 1, 2), transparent: true,
        opacity: vi === 1 ? 0.5 : 0.26, side: THREE.DoubleSide, depthWrite: false,
        color: vi === 1 ? 0xbfe4ff : 0x7fb8e8 }));
    veil.position.set(PORTAL[0], 1.95, PORTAL[1] + vz); veil.userData.__raVeil = vi; g.add(veil);
  });
  var glow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24),
    new THREE.MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.22, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(PORTAL[0], 0.09, PORTAL[1] + 0.5); glow.renderOrder = 4; g.add(glow);
  blob(g, PORTAL[0] + 0.3, PORTAL[1] + 0.3, 2.6, 1.5, 0.3);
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
  // v70.95 遮擋淡化登記:高物件(房屋/旅館/商店/攤位/委託板/傳送門/樹)
  // 的上部 mesh 各自 clone 材質(共用材質淡化會全城一起淡),玩家站在
  // 物件北側危險帶(腳投影落在屋頂坡面)時只淡該物件,玩家完整站在
  // 地面可見,不再只剩頭疊在屋頂上像站屋頂(RO 式遮擋處理)。
  occluders = [];
  var tall = colliders().filter(function (c) {
    return c.rect && /ra-(house|inn|shop|stall|board|portal|tree)/.test(c.key); });
  g.updateMatrixWorld(true);
  var wp = new THREE.Vector3();
  g.traverse(function (o) {
    if (!o.isMesh || o.isInstancedMesh) return;
    o.getWorldPosition(wp);
    if (wp.y < 1.0) return;
    for (var i = 0; i < tall.length; i++) {
      var c = tall[i];
      if (wp.x > c.x0 - 0.7 && wp.x < c.x1 + 0.7 && wp.z > c.z0 - 0.7 && wp.z < c.z1 + 0.7) {
        var origMats = Array.isArray(o.material) ? o.material : [o.material];
        if (origMats.some(function (m) { return m.transparent; })) break; // v70.98 光幕/水面/影子不淡化
        o.material = Array.isArray(o.material)
          ? o.material.map(function (m) { return m.clone(); }) : o.material.clone();
        occluders.push({ mesh: o, rect: c });
        break;
      }
    }
  });
  return g;
}

function ensure(R) {
  if (R && R.renderer && !ensure._dpr97) { ensure._dpr97 = 1; try { // v70.97 地圖畫質:DPR下限1.5(軟體渲染0.9整畫面放大糊)
    R.renderer.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio || 1)));
    R.renderer.setSize(window.innerWidth, window.innerHeight, false); } catch (e) {} }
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
      if (o.userData && o.userData.__raVeil !== undefined) o.material.opacity = (o.userData.__raVeil === 1 ? 0.5 : 0.26) + Math.sin(t * 2.2 + o.userData.__raVeil) * 0.09;
  });
})();
/* 居民漫步不進屋:townplus 錨點/巡邏路線與新屋體重疊者推出門前 */
function folkGuard() {
  var R = window.__RO3__, tp = window.__TOWNPLUS__;
  if (!R || !R.ZONE || R.ZONE.id !== 'prontera' || !tp || !tp.folkRaw) return;
  var folk = tp.folkRaw();
  var cs = colliders().filter(function (c) { return c.key.indexOf('ra-gate') !== 0; });
  folk.forEach(function (f) {
    // v70.95 衛兵路線改走淨空車道:舊西線x=-8.6貼商店pad邊(-8.4)內、
    // 東線x=11.5穿木箱rect,每150ms被推出又走回=左右跳舞震盪根因。
    // 新西線x=-7.55(商店/委託板/委託人圓皆淨空)、東線x=10.2(木箱淨空)。
    if (f.route && f.__raRoute !== 95) {
      f.__raRoute = 95;
      f.route = f.x < 0 ? [[-7.55, 6.0], [-7.55, 15.5]] : [[10.2, 14.5], [10.2, 3.0]]; // 西線起點z6避開鐵匠NPC圓(-7.4,4),舊起點在圓內被推北卡死
      f.ri = 0; f.x = f.route[0][0]; f.z = f.route[0][1];
      f.tx = f.route[1][0]; f.tz = f.route[1][1]; f.wait = 0;
    }
    // v70.97 目標在footprint內/直線穿footprint/目標擠人:取消重抽,不走上屋頂樹冠傳送門攤棚、不擠3-4人
    if (!f.route && R.pointBlocked && (R.pointBlocked(f.tx, f.tz, 0.55) ||
        (R.lineBlocked && Math.hypot(f.tx - f.x, f.tz - f.z) > 1.2 && R.lineBlocked(f.x, f.z, f.tx, f.tz, 0.55)) ||
        folk.some(function (o) { return o !== f && Math.hypot(o.x - f.tx, o.z - f.tz) < 1.7; }))) {
      f.tx = f.x; f.tz = f.z; f.wait = Math.max(f.wait || 0, 0.6);
    }
  });
  // v70.95 NPC 互撞避讓:兩兩最小間距1.05,重疊時各退一半;退讓落點
  // 被 footprint 擋時改切線滑開(牆角兩人同點時直退全被擋=重疊卡死,
  // 實測 minDist 0.003),迭代3趟。玩家也算障礙,只推 NPC。
  function separate() {
    for (var pass = 0; pass < 6; pass++) // v70.97 分離迭代加強
    for (var i = 0; i < folk.length; i++) for (var j = i + 1; j < folk.length; j++) {
      var a = folk[i], b = folk[j];
      var dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d >= 1.5) continue; // v70.97 NPC間距1.5不重疊
      if (d < 0.01) { dx = (i % 2 ? 1 : -1); dz = 0.3; d = Math.hypot(dx, dz); }
      var push = (1.5 - d) / 2, ux = dx / d, uz = dz / d;
      var tries = [[-ux, -uz], [-uz, ux], [uz, -ux]];
      for (var t = 0; t < tries.length; t++) {
        var ax = a.x + tries[t][0] * push, az = a.z + tries[t][1] * push;
        if (!R.pointBlocked || !R.pointBlocked(ax, az, 0.55)) { a.x = ax; a.z = az; break; }
      }
      var triesB = [[ux, uz], [uz, -ux], [-uz, ux]];
      for (var t2 = 0; t2 < triesB.length; t2++) {
        var bx = b.x + triesB[t2][0] * push, bz = b.z + triesB[t2][1] * push;
        if (!R.pointBlocked || !R.pointBlocked(bx, bz, 0.55)) { b.x = bx; b.z = bz; break; }
      }
    }
  }
  separate();
  if (R.player && R.player.pos) folk.forEach(function (f) {
    var dx = f.x - R.player.pos.x, dz = f.z - R.player.pos.z, d = Math.hypot(dx, dz);
    if (d < 1.25 && d > 0.01) {
      var nx = R.player.pos.x + dx / d * 1.25, nz = R.player.pos.z + dz / d * 1.25;
      if (!R.pointBlocked || !R.pointBlocked(nx, nz, 0.55)) { f.x = nx; f.z = nz; }
    }
  });
  folk.forEach(function (f) {
    // v70.95 統一碰撞推出(每幀 rAF 呼叫,不再150ms):來向用上一幀位置,
    // 推出側一致不翻面;被擋且目標在障礙另一側時取消目標+短暫等待,
    // 不再頂牆走回造成左右震盪。舊版北帶/南帶瞬移滑邊已刪除
    // (footprint 本身已含北側遮擋帶,瞬移正是跳舞來源之一)。
    var hitC = (R.resolveColliders && R.pointBlocked) ? R.pointBlocked(f.x, f.z, 0.55) : null;
    if (hitC) {
      var px = (f.__px95 === undefined ? f.x : f.__px95);
      var pz = (f.__pz95 === undefined ? f.z + 1 : f.__pz95);
      var otx = f.tx, otz = f.tz;
      R.resolveColliders(f, 0.55, null, px, pz);
      if (!f.route) {
        // v70.95 繞角 waypoint:目標在建築另一側時舊版取消目標重抽,
        // 被擋在死巷(如商店西側)的居民永遠走不出去站著不動。
        // 改走該 rect 最近牆角(繞行成本最低且落點不被擋),到角後
        // townplus 自然重抽目標。圓形障礙維持取消+等待。
        var wp = null;
        if (hitC.rect) {
          var corners = [[hitC.x0 - 1.1, hitC.z0 - 1.1], [hitC.x1 + 1.1, hitC.z0 - 1.1],
                         [hitC.x0 - 1.1, hitC.z1 + 1.1], [hitC.x1 + 1.1, hitC.z1 + 1.1]];
          var best = 1e9;
          corners.forEach(function (cn) {
            if (R.pointBlocked(cn[0], cn[1], 0.55)) return;
            // 牆角本身也要走得到(直線不穿 footprint),否則繞角變成
            // 朝對角牆角直走再撞牆的無限迴圈(長椅實測卡死)
            if (R.lineBlocked && R.lineBlocked(f.x, f.z, cn[0], cn[1], 0.55)) return;
            var cost = Math.hypot(cn[0] - f.x, cn[1] - f.z) +
                       Math.hypot(cn[0] - otx, cn[1] - otz);
            if (cost < best) { best = cost; wp = cn; }
          });
        }
        if (wp && Math.hypot(wp[0] - f.x, wp[1] - f.z) > 0.4) {
          f.tx = wp[0]; f.tz = wp[1]; f.wait = 0;
        } else { f.tx = f.x; f.tz = f.z; f.wait = Math.max(f.wait || 0, 0.5); }
      }
    }
    f.__px95 = f.x; f.__pz95 = f.z;
    // v70.98 卡樹/卡牆脫困:有目標但2.5秒幾乎沒動,改走廣場淨空點(直線不穿footprint)
    var now98 = Date.now();
    if (!f.__stuckT98 || Math.hypot(f.x - (f.__stuckX98 || 0), f.z - (f.__stuckZ98 || 0)) > 0.35) {
      f.__stuckT98 = now98; f.__stuckX98 = f.x; f.__stuckZ98 = f.z;
    } else if (now98 - f.__stuckT98 > 2500 && Math.hypot(f.tx - f.x, f.tz - f.z) > 1.2 && !(f.wait > 0)) {
      var exits98 = [[0, 9.5], [-7.55, 10], [10.2, 8], [0, -10], [-3.4, 14.6], [3.4, 14.6]];
      for (var ei = 0; ei < exits98.length; ei++) {
        var ex98 = exits98[ei];
        if (R.pointBlocked && R.pointBlocked(ex98[0], ex98[1], 0.55)) continue;
        if (R.lineBlocked && R.lineBlocked(f.x, f.z, ex98[0], ex98[1], 0.55)) continue;
        f.tx = ex98[0]; f.tz = ex98[1]; break;
      }
      f.__stuckT98 = now98; f.__stuckX98 = f.x; f.__stuckZ98 = f.z;
    }
    if (f.sp) { f.sp.position.x = f.x; f.sp.position.z = f.z; }
  });
  separate(); // 碰撞推出後再分離一次,避免推出落點重疊
  folk.forEach(function (f) { if (f.sp) { f.sp.position.x = f.x; f.sp.position.z = f.z; f.sp.renderOrder = 100 + f.z; } if (f.sh) { f.sh.visible = false; } }); // v70.97 深度依腳底z統一;直立影子sprite隱藏去碎片
}
/* v70.94 寵物波利跟隨也走統一碰撞(中央/南門),不站傳送門/屋頂。
   跟隨目標=玩家+(1.15,0.55)可能落在屋內/傳送門內,d>7瞬移與召喚落點
   亦不查碰撞(歷史根因);故每幀(rAF)推出,150ms間隔會被看見站屋頂。 */
function petGuard() {
  var R = window.__RO3__, pet = window.__PET__ && window.__PET__.sprite && window.__PET__.sprite();
  if (!R || !R.ZONE || !pet || !R.resolveColliders) return;
  if (R.ZONE.id !== 'prontera' && R.ZONE.id !== 'prt_fild08') return;
  R.resolveColliders(pet.position, 0.35, null, R.player.pos.x, R.player.pos.z);
}
/* v70.94 中央3D區 sprite 開 depthTest:站在房子/傳送門北側(屋後)時身體
   被屋體正確遮擋,不再整個人畫在屋頂上像站屋頂(depthTest=false為舊
   平面整圖時代設定)。離開中央還原false,南門/其他圖行為不變。 */
function depthGuard() {
  var R = window.__RO3__; if (!R || !R.ZONE) return;
  var on = R.ZONE.id === 'prontera';
  var sps = [];
  if (R.player && R.player.sprite) sps.push(R.player.sprite);
  var pet = window.__PET__ && window.__PET__.sprite && window.__PET__.sprite();
  if (pet) sps.push(pet);
  var tp = window.__TOWNPLUS__;
  if (tp && tp.folkRaw) tp.folkRaw().forEach(function (f) { if (f.sp) sps.push(f.sp); });
  // v70.95 功能NPC/攤位老闆舊版不在 depthGuard 名單、又被 npcart/
  // townrebuild 每秒寫回 depthTest=false,站在建築後整個人畫在屋頂上。
  // 中央區所有本體 sprite(renderOrder<300,名牌/出口標示除外)一律
  // depthTest=true 正確遮擋;樹冠疊屋頂、百葉窗等 3D 物件本身 opaque
  // 寫深度,排序由深度緩衝決定不再浮空。
  var now95 = Date.now();
  if (on && R.ZONE.group) { // v70.98 每幀守深度:visfix/townplus寫回false的空窗=站屋頂/深度亂根因
    var kids98 = R.ZONE.group.children;
    for (var ki = 0; ki < kids98.length; ki++) {
      var o = kids98[ki];
      if (o.isSprite && o.renderOrder === 40) { o.visible = false; continue; } // 舊攤位sprite碎片
      if (o.isMesh && o.renderOrder === 50) { // NPC地面圈:改深度測試+縮小,不蓋老闆下半身碎片
        o.renderOrder = 3;
        if (o.material) { o.material.depthTest = true; if (o.material.opacity > 0.4) o.material.opacity = 0.4; }
        if (o.scale.x > 0.8) o.scale.set(0.8, 0.8, 0.8);
        continue;
      }
      if (o.isSprite && o.renderOrder < 300 && sps.indexOf(o) < 0) sps.push(o);
    }
  }
  sps.forEach(function (sp) {
    if (sp.material && sp.material.depthTest !== on) sp.material.depthTest = on;
  });
  // v70.95 遮擋淡化:玩家在高物件北側 7 單位內且 x 在物件寬度內時,
  // 該物件上部半透明(depthWrite關,玩家 sprite 後畫完整可見);
  // 離開危險帶還原不透明。只對玩家,NPC 靠 footprint 北帶+depthTest。
  if (on && R.player && now95 - (depthGuard._f || 0) > 120) {
    depthGuard._f = now95;
    var px = R.player.pos.x, pz = R.player.pos.z;
    occluders.forEach(function (oc) {
      var c = oc.rect;
      // v70.98 玩家在高物件北側遮擋帶(x在寬度內、z在北緣外4.6內)淡化該物件:
      // 玩家完整可見不再進副本入口消失只剩血條/站屋脊。只淡玩家正後方物件。
      var danger = px > c.x0 - 0.4 && px < c.x1 + 0.4 && pz < c.z0 + 0.6 && pz > c.z0 - 4.6;
      var mats = Array.isArray(oc.mesh.material) ? oc.mesh.material : [oc.mesh.material];
      mats.forEach(function (m) {
        var want = danger ? 0.2 : 1;
        if (m.opacity !== want) {
          m.opacity = want; m.transparent = danger; m.depthWrite = !danger;
          m.needsUpdate = true;
        }
      });
    });
  }
  // v70.95 出生/南門回中央落點守衛:落點若在 footprint 內(含北帶)
  // 立刻推到外緣,不站傳送門/東屋頂/樹冠/委託板上。
  if (on && R.player && R.pointBlocked && R.resolveColliders &&
      R.pointBlocked(R.player.pos.x, R.player.pos.z, 0.5)) {
    // v70.98 出生/回城落點在footprint內:往南推出(來向設南側),仍擋就送廣場安全點,不落屋頂
    R.resolveColliders(R.player.pos, 0.5, null, R.player.pos.x, R.player.pos.z + 3);
    if (R.pointBlocked(R.player.pos.x, R.player.pos.z, 0.5)) {
      R.player.pos.x = 0; R.player.pos.z = 9.5;
      R.player.moveTarget = null; R.player.goal = null;
    }
    if (R.player.sprite) R.player.sprite.position.copy(R.player.pos);
  }
  // v70.98 重生點若綁在建築footprint內(舊存檔),校正到廣場
  if (on && now95 - (depthGuard._sp || 0) > 1000) {
    depthGuard._sp = now95;
    var sp98 = window.__SAVEPOINT__;
    if (sp98 && sp98.map === 'prontera' && R.pointBlocked && R.pointBlocked(sp98.x, sp98.z, 0.5)) {
      sp98.x = 0; sp98.z = 9.5;
    }
  }
}
(function guardLoop() {
  requestAnimationFrame(guardLoop);
  try { petGuard(); depthGuard(); folkGuard(); } catch (e) {}
})();
setInterval(function () { try { ensure(window.__RO3__); folkGuard(); } catch (e) {} }, 150);
try { ensure(window.__RO3__); } catch (e) {}
window.__ROUTEA__ = {
  version: '70.98', ensure: ensure, colliders: colliders, folkGuard: folkGuard,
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
