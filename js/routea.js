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
var V = '?v=794', BASE = 'assets/map/routea/';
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
    tile: lam(tex('tile.webp'), 0xe9dfcd), brick: lam(tex('brick.webp'), 0xa88a70), grass: lam(tex('grass.webp'), 0xa9bd92),
    wall: lam(tex('wall.webp'), 0xe9ddc9), wallSide: lam(tex('wall.webp'), 0x8a7660), wallSideW: lam(tex('wall.webp'), 0xbfae94),
    wallBack: lam(tex('wall.webp'), 0xcabfa8), roof: lam(tex('roof.webp', 2, 1), 0xd8c8bc),
    wood: lam(tex('wood.webp'), 0xcbb59a), woodDark: lam(tex('wood.webp'), 0x8a6f52),
    found: lam(tex('stone.webp', 2, 1), 0x9c948a),
    awning: lam(tex('awning.webp')), stone: lam(tex('stone.webp', 3, 1)),
    water: new THREE.MeshLambertMaterial({ map: tex('water.webp', 2, 2), color: 0xa8cede, transparent: true, opacity: 0.94 }),
    trunk: lam(tex('wood.webp'), 0x9a7a5c),
    leaf: lam(tex('leaf.webp', 2, 2), 0xa9bc92), leaf2: lam(tex('leaf.webp', 2, 2), 0xc0cda6), leaf3: lam(tex('leaf.webp', 2, 2), 0x8fa37c),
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
  circ('ra-fountain', 0, 1, 4.15); // 池緣外徑3.8+邊距,不可站池緣
  HOUSES.forEach(function (h, i) {
    var rot = Math.abs(Math.sin(h[2])) > 0.5, hw = (rot ? h[4] : h[3]) / 2, hd = (rot ? h[3] : h[4]) / 2;
    rect('ra-house' + i, h[0] - hw - 0.5, h[0] + hw + 0.5, h[1] - hd - 0.5, h[1] + hd + 0.5); // v70.94 含屋簷/基座,不可站屋頂邊
  });
  rect('ra-inn', INN[0] - 2.35, INN[0] + 2.35, INN[1] - 2.75, INN[1] + 2.75); // ry=90度:x半寬=d/2,z半深=w/2
  rect('ra-shop', SHOP[0] - 2.25, SHOP[0] + 2.25, SHOP[1] - 2.55, SHOP[1] + 2.55);
  STALLS.forEach(function (s, i) { rect('ra-stall' + i, s[0] - 1.8, s[0] + 1.8, s[1] - 1.45, s[1] + 0.85); }); // 含遮陽棚
  rect('ra-board', BOARD[0] - 1.4, BOARD[0] + 1.4, BOARD[1] - 0.6, BOARD[1] + 0.6);
  rect('ra-portal', PORTAL[0] - 2.6, PORTAL[0] + 2.6, PORTAL[1] - 1.05, PORTAL[1] + 1.65); // v70.94 傳送門整體footprint(柱+光幕+屋頂寬5.0+南台階至+1.6),不可穿門站屋頂/台階
  LAMPS.forEach(function (l, i) { circ('ra-lamp' + i, l[0], l[1], 0.38); }); // 街燈實體
  TREES.forEach(function (t, i) { circ('ra-tree' + i, t[0], t[1], 0.62); }); // 樹幹+根部實體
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
    new THREE.MeshBasicMaterial({ color: 0x3a3428, transparent: true, opacity: 0.34, depthWrite: false }));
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
      new THREE.MeshBasicMaterial({ color: 0x4a3d2c, transparent: true, opacity: 0.32, depthWrite: false }));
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
  var tileGeo = new THREE.BoxGeometry(0.995, 0.22, 0.995) // v70.94 磚縫不露底色藍線;
  var dummy = new THREE.Object3D(), drawCalls = 0;
  Object.keys(lists).forEach(function (kind) {
    var arr = lists[kind]; if (!arr.length) return;
    var im = new THREE.InstancedMesh(tileGeo, m[kind], arr.length);
    arr.forEach(function (t, i) {
      var top = hash(t[0], t[1]) * 0.05 + t[2];
      dummy.position.set(t[0], top - 0.11, t[1]);
      dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      var j = 0.9 + hash(t[0] * 3.7, t[1] * 2.9) * 0.16; // v70.94 逐格明暗抖動,地面不程序重複
      im.setColorAt(i, new THREE.Color(j, j * (0.97 + hash(t[1], t[0]) * 0.05), j * 0.96));
    });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.instanceMatrix.needsUpdate = true;
    im.renderOrder = 1; im.frustumCulled = false; im.userData.__routeA = 1;
    g.add(im); drawCalls++;
  });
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
      new THREE.MeshBasicMaterial({ map: tex('water.webp', 1, 2), transparent: true,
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
      if (o.userData && o.userData.__raVeil !== undefined) o.material.opacity = (o.userData.__raVeil === 1 ? 0.5 : 0.26) + Math.sin(t * 2.2 + o.userData.__raVeil) * 0.09;
  });
})();
/* 居民漫步不進屋:townplus 錨點/巡邏路線與新屋體重疊者推出門前 */
function folkGuard() {
  var R = window.__RO3__, tp = window.__TOWNPLUS__;
  if (!R || !R.ZONE || R.ZONE.id !== 'prontera' || !tp || !tp.folkRaw) return;
  // v70.93 居民/衛兵不站攤位屋頂/傳送門/箱子/噴泉/建築:全 collider 推出
  var cs = colliders().filter(function (c) { return c.key.indexOf('ra-gate') !== 0; }); // v70.94 居民也不穿功能NPC
  tp.folkRaw().forEach(function (f) {
    // v70.93 衛兵舊巡邏路線穿商店/傳送門(bundle內舊路線):改西/東大道往返
    if (f.route && !f.__raRoute) {
      f.__raRoute = 1;
      f.route = f.x < 0 ? [[-8.6, 3.5], [-8.6, 15.5]] : [[11.5, 14.5], [11.5, 3.0]];
      f.ri = 0; f.x = f.route[0][0]; f.z = f.route[0][1]; f.tx = f.route[1][0]; f.tz = f.route[1][1]; // 站位直接移到大道起點,不穿商店
    }
    // 漫步目標落在物件上就取消(不走上攤位/箱子/傳送門)
    if (!f.route) cs.forEach(function (c) {
      var inside = c.rect
        ? (f.tx > c.x0 - 0.55 && f.tx < c.x1 + 0.55 && f.tz > c.z0 - 0.55 && f.tz < c.z1 + 0.55)
        : (Math.hypot(f.tx - c.x, f.tz - c.z) < (c.r || 0.5) + 0.5);
      if (inside) { f.tx = f.x; f.tz = f.z; f.wait = Math.max(f.wait || 0, 0.6); }
    });
    // v70.94 居民/衛兵改走統一碰撞核心(含相鄰rect出口fallback):
    // 舊folk專用推出在北列房屋密集區會互相推入(模擬283/310),
    // 且padN=3.8北推是depthTest=false時代的視覺補償,現已開
    // depthTest正確遮擋,不再需要把人推離屋後3.8。
    if (R.resolveColliders && R.pointBlocked && R.pointBlocked(f.x, f.z, 0.55)) {
      R.resolveColliders(f, 0.55, null, f.x, f.z + 1);
      f.tx = f.x; f.tz = f.z; f.wait = Math.max(f.wait || 0, 0.4);
    }
    // 噴泉環外(中心0,1半徑4.6)
    var fx = f.x, fz = f.z - 1, fd = Math.hypot(fx, fz);
    if (fd < 4.65) { var k = fd < 0.05 ? 0 : 4.65 / fd; f.x = fd < 0.05 ? 0 : fx * k; f.z = 1 + (fd < 0.05 ? 4.65 : fz * k); f.tx = f.x; f.tz = f.z; }
  });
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
  sps.forEach(function (sp) {
    if (sp.material && sp.material.depthTest !== on) sp.material.depthTest = on;
  });
}
(function guardLoop() {
  requestAnimationFrame(guardLoop);
  try { petGuard(); depthGuard(); } catch (e) {}
})();
setInterval(function () { try { ensure(window.__RO3__); folkGuard(); } catch (e) {} }, 150);
try { ensure(window.__RO3__); } catch (e) {}
window.__ROUTEA__ = {
  version: '70.94', ensure: ensure, colliders: colliders,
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
