/* CENTRAL CORE v70.129 普隆德拉中央獨立模組（主人定案：切出來獨立重做）
   模組化原則（主人原話：「到時候一個壞掉 修一個 其他就不會動到」）：
   - 地圖 ground.js / 房子 buildings.js / NPC npc.js / 碰撞 collision.js
     各自獨立檔案、各自註冊、各自 try/catch 隔離；修一個只動那個檔案。
   - 本檔只做：共用佈置表（唯讀）、模組註冊表、生命週期、舊介面相容。
   - 舊 routea.js / npcart.js 已停載（檔案保留不刪，其他區不受影響）；
     townrebuild（南門）透過 __ROUTEA__ 相容介面取得中央碰撞，不用改。
   - 功能座標（NPC/攤位/傳送/出生）沿用既有定案，不改功能與數值。 */
(function () {
'use strict';
if (window.__CENTRAL__) return;
var VERSION = '70.127';
var V = '?v=812';

/* ---- 共用佈置表（唯一真相來源；各模組只讀不寫） ---- */
var LAYOUT = Object.freeze({
  houses: [ // x,z,ry,w,d,wallH,roofH,style
    [-20,-23,0,6.5,5.5,3.6,2.4,0],[-12.5,-23,0,6.5,5.5,3.3,2.2,1],
    [-5.9,-23.5,0,4.6,4.6,3.0,2.0,2],[5.9,-23.5,0,4.6,4.6,3.0,2.0,3],
    [12.5,-23,0,6.5,5.5,3.6,2.4,1],[20,-23,0,6.5,5.5,3.3,2.2,0],
    [-24,-14,Math.PI/2,6.5,5.5,3.4,2.3,2],[-24,9,Math.PI/2,6.5,5.5,3.4,2.3,3],
    [-24,18,Math.PI/2,6.0,5.0,3.1,2.1,0],
    [24,-14,-Math.PI/2,6.5,5.5,3.4,2.3,3],[24,9,-Math.PI/2,6.5,5.5,3.4,2.3,2],
    [24,18,-Math.PI/2,6.0,5.0,3.1,2.1,1],
    [-20,26.5,Math.PI,6.5,5.0,3.2,2.1,1],[20,26.5,Math.PI,6.5,5.0,3.2,2.1,2],
    [-12.5,27,Math.PI,5.5,4.6,2.9,1.9,3],[12.5,27,Math.PI,5.5,4.6,2.9,1.9,0]
  ],
  inn: [-10.0,-2.2], shop: [-11.2,9.2],
  stalls: [[5.4,12],[7.6,-2.2]],
  board: [-5.4,12], portal: [0,16.5], fountain: [0,1],
  lamps: [[-4.4,6.4],[4.4,6.4],[-5.6,-8.6],[4.4,-4.6],[-4.4,20],[4.4,20], /* v70.146 巴基力動燈不動人:西燈-4.4->-5.6西移1.2,valkyrie(-4.4,-4.6)不動,燈距人>=4.1不競爭名牌 */
          [-14,4.4],[14,4.4],[-14,-4.4],[14,-4.4],[-4.4,-14],[4.4,-14]],
  trees: [[-15,-16,1.1],[15,-16,1.1],[-15,20,1.05],[15,20,1.05],
          [-19,-8,1],[19,-8,1],[-19,14,0.95],[19,14,0.95],
          [-9,-17,0.9],[9,-17,0.9],[-16,26,1],[16,26,1],
          [-5.9,20.4,1.15],[5.9,20.4,1.15]],
  crates: [[-11.6,12.4],[11.8,9.6],[-11.8,-6.4],[11.6,15.4],[-6.4,18.6],[6.4,18.6]],
  benches: [[-4.6,8.6],[4.6,8.6]],
  funcNpc: [ // 功能 NPC（座標=互動定案，不動）
    { id:'kapra',      sheet:'kapra',      x:5.6,  z:3.0 },
    { id:'blacksmith', sheet:'blacksmith', x:-5.6, z:3.0 },
    { id:'valkyrie',   single:'valkyrie',  x:-4.4, z:-4.6 }
  ],
  owners: [ // 攤位老闆（站攤前）
    { sheet:'woman-c',      x:-8.8, z:9.2,  dz:1.35 },
    { sheet:'grocer-b',     x:5.4,  z:12.0, dz:1.35 },
    { sheet:'daily-b',      x:7.6,  z:-2.2, dz:1.35 }
  ],
  spawnSafe: [2.6,7.0] // v70.155 移出燈柱(4.4,6.4)碰撞,舊[3.6,7]出生即被推
});

/* ---- 共用貼圖工具（各模組共用快取，母檔不動） ---- */
var texCache = {};
function tex(path) {
  if (texCache[path]) return texCache[path];
  /* v70.334 舊版TextureLoader無onerror/逾時重抓,手機載入失敗或掛住
     中央地面永久黑。改自有Image+失敗/掛住20s自動重抓(換rt繞壞快取)。 */
  var img = new Image(); img.decoding = 'async';
  try { img.fetchPriority = 'low'; } catch (e) {}
  var t = new THREE.Texture(img);
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.anisotropy = 4; t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  var tries = 0, done = false;
  function attempt() {
    if (done || tries >= 10) return;
    tries++;
    img.src = path + V + (tries > 1 ? ('&rt334=' + tries) : '');
    setTimeout(function () {
      if (!done && !(img.complete && img.naturalWidth > 1)) attempt();
    }, 20000);
  }
  img.onload = function () {
    if (img.naturalWidth > 1) { done = true; t.__ok = 1; t.needsUpdate = true; }
  };
  img.onerror = function () { if (tries < 10) setTimeout(attempt, 800 * tries); };
  attempt();
  texCache[path] = t; return t;
}
function hash(x, z) { var h = Math.sin(x*127.1 + z*311.7) * 43758.5453; return h - Math.floor(h); }

/* ---- 模組註冊表：每模組 {build(group,ctx), update(ctx,dt), colliders()} ---- */
var parts = {}, errors = {};
function register(name, part) { parts[name] = part; }
function part(name) { return parts[name] || null; }

var builtGroup = null, lastT = 0;
function inCentral(R) { return !!(R && R.ZONE && R.ZONE.id === 'prontera' && R.ZONE.group); }

function ensure(R) {
  if (!inCentral(R)) return false;
  if (R.renderer && !ensure._dpr) { ensure._dpr = 1;
    try { R.renderer.setPixelRatio(Math.min(1, window.devicePixelRatio || 1));
          R.renderer.setSize(window.innerWidth, window.innerHeight, false); } catch (e) {} }
  var found = (builtGroup && builtGroup.parent === R.ZONE.group) ? builtGroup : null;
  if (!found) R.ZONE.group.traverse(function (o) { if (o.userData && o.userData.__central && o.isGroup) found = o; });
  if (found) { found.visible = true; builtGroup = found; return true; }
  var g = new THREE.Group();
  g.userData.__central = 1; g.userData.__routeA = 1; // __routeA: townrebuild purge 保護標籤
  g.frustumCulled = false;
  var ctx = { R: R, layout: LAYOUT, tex: tex, hash: hash, group: g };
  ['ground','buildings','npc','collision'].forEach(function (name) {
    var p = parts[name]; if (!p || !p.build) return;
    try { p.build(g, ctx); } catch (e) { errors[name] = String(e && e.message || e); }
  });
  g.traverse(function (o) { o.userData.__central = 1; o.userData.__routeA = 1; });
  R.ZONE.group.add(g); builtGroup = g;
  return true;
}

function colliders() {
  var out = [];
  ['ground','buildings','npc','collision'].forEach(function (name) {
    var p = parts[name]; if (!p || !p.colliders) return;
    try { out = out.concat(p.colliders(LAYOUT) || []); }
    catch (e) { errors[name] = String(e && e.message || e); }
  });
  return out;
}
function ready() {
  /* v70.334 舊清單四張從未經本快取載入(brick/grass在townrebuild、
     wall/roof在preload各自快取),ready永遠false,遮罩只能等逾時放行
     露黑地面。改查中央實際地面圖central269_ground真就緒。 */
  var t = texCache['assets/map/routea/central269_ground.webp'];
  return !!(t && t.__ok);
}

(function loop(now) {
  requestAnimationFrame(loop);
  var R = window.__RO3__; if (!R) return;
  var dt = Math.min(0.05, ((now || 0) - lastT) / 1000) || 0.016; lastT = now || 0;
  if (!inCentral(R)) return;
  try { ensure(R); } catch (e) { errors.core = String(e && e.message || e); }
  var ctx = { R: R, layout: LAYOUT, tex: tex, hash: hash, group: builtGroup, now: Date.now() };
  ['ground','buildings','npc','collision'].forEach(function (name) {
    var p = parts[name]; if (!p || !p.update) return;
    try { p.update(ctx, dt); } catch (e) { errors[name] = String(e && e.message || e); }
  });
})(0);
setInterval(function () { try { ensure(window.__RO3__); } catch (e) {} }, 400);

window.__CENTRAL__ = {
  version: VERSION, layout: LAYOUT, tex: tex, hash: hash,
  register: register, part: part, parts: parts, errors: errors,
  ensure: ensure, colliders: colliders, ready: ready
};
/* 舊介面相容：townrebuild（南門/碰撞注入）只認 __ROUTEA__，不改它 */
window.__ROUTEA__ = {
  version: VERSION, ensure: ensure, colliders: colliders, ready: ready,
  folkGuard: function () {}, drawCalls: function () { return 0; }
};
})();
