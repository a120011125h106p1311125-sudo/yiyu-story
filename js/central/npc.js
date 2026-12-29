/* CENTRAL NPC v70.104 中央 NPC（獨立模組：只管 NPC 本體視覺）
   全不同 RO Q 版多幀 sheet、同高 2.05、雙腳交互（步距驅動幀）、
   方向列正確、地面影子跟隨。移動資料讀 townplus folk 記錄，
   碰撞/分離在 collision.js，房子在 buildings.js，互不干涉。
   舊本體（townplus 居民/老闆/攤位 sprite、app 功能 NPC 本體）隱藏，
   只留名牌與互動判定（功能座標不動）。 */
(function () {
'use strict';
var C = window.__CENTRAL__; if (!C || C.part('npc')) return;
var V = '?v=835', NPC_H = 2.05, CELL = NPC_H / 0.891;
var FOLK_SHEETS = ['resident-female','elaine','resident-female-b','elaine-b',
  'resident-male','boy','resident-male-b','boy-b','grocer','elder','elder-b','girl-c'];
var GUARD_SHEETS = ['guardfix','guard2'];
/* v70.135 全員保底單圖:sheet載入/解碼前先顯示本體,不再牌下沒本體 */
var FALLBACK = { kapra:'kafra', blacksmith:'smith', 'woman-c':'woman',
  'grocer-b':'merchant', 'daily-b':'man',
  'resident-female':'woman', elaine:'elaine', 'resident-female-b':'woman2',
  'elaine-b':'woman3', 'resident-male':'man', boy:'boy',
  'resident-male-b':'man2', 'boy-b':'boy', grocer:'merchant',
  elder:'elder', 'elder-b':'elder2', 'girl-c':'girl',
  guardfix:'guard', guard2:'guard2' };
var imgCache = {}, actors = [], built = false;

function sheetImg(name){
  if (imgCache[name]) return imgCache[name];
  var img = new Image(); img.decoding = 'async';
  var tries = 0;
  img.onerror = function(){ if (++tries < 8) setTimeout(function(){
    img.src = 'assets/char/npc/small/' + name + '_sheet.webp' + V + '&rt=' + tries; }, 1200*tries); };
  imgCache[name] = img;
  img.src = 'assets/char/npc/small/' + name + '_sheet.webp' + V; /* v70.135 2048x1024衍生版,母檔4096保留 */
  return img;
}
function singleTex(name){
  var t = new THREE.TextureLoader().load('assets/char/npc/' + name + '.webp' + V);
  t.anisotropy = 16; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function makeActor(g, sheet, x, z, kind){
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({
    transparent:true, depthWrite:false, depthTest:true, opacity:0 }));
  sp.center.set(0.5,0); sp.scale.set(CELL,CELL,1);
  sp.position.set(x,0,z); sp.renderOrder = 100 + z; sp.frustumCulled = false;
  g.add(sp);
  var sh = new THREE.Mesh(new THREE.CircleGeometry(0.55,20),
    new THREE.MeshBasicMaterial({color:0x2e3a2a,transparent:true,opacity:0.32,depthWrite:false}));
  sh.rotation.x = -Math.PI/2; sh.scale.set(1,0.62,1);
  sh.position.set(x,0.06,z); sh.renderOrder = 4; g.add(sh);
  var a = { sp:sp, sh:sh, sheet:sheet, kind:kind, x:x, z:z,
            dir:0, walkDist:0, walking:false, tex:null, fbTex:null };
  if (sheet) {
    var img = sheetImg(sheet);
    var t = new THREE.Texture(img);
    t.anisotropy = 16; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(1/8 - 4/4096, 1/4 - 4/2048); /* 分數內縮,2048衍生版同比例不變 */
    a.tex = t; a.img = img;
    img.addEventListener('load', function(){ t.needsUpdate = true; });
    if (img.complete && img.naturalWidth > 1) t.needsUpdate = true; // v70.104 回城重建:快取圖不再觸發load,手動上傳貼圖否則NPC全消失只剩標籤
    if (FALLBACK[sheet]) {
      a.fbTex = singleTex(FALLBACK[sheet]);
      /* v70.135 冷載入第一幀就掛保底本體+opacity1,sheet好再換多幀 */
      sp.material.map = a.fbTex; sp.material.opacity = 1;
      sp.material.needsUpdate = true; a.usingFallback = true;
      var fh = NPC_H/0.951; sp.scale.set(fh*0.696, fh, 1);
    }
  }
  actors.push(a); return a;
}
function build(g, ctx){
  var L = ctx.layout; actors = []; built = true;
  L.funcNpc.forEach(function(f){
    if (f.sheet) makeActor(g, f.sheet, f.x, f.z, 'func');
    else { // 巴基力單圖（內容佔比0.859）
      var a = makeActor(g, null, f.x, f.z, 'func');
      a.sp.material.map = singleTex(f.single);
      a.sp.material.opacity = 1; a.sp.material.needsUpdate = true;
      var h = NPC_H/0.859; a.sp.scale.set(h*0.696, h, 1); a.single = true;
    }
  });
  L.owners.forEach(function(o){ makeActor(g, o.sheet, o.x, o.z + o.dz, 'owner'); });
  // 居民/衛兵 actor 依 townplus folk 記錄建立（update 時補建，數量對齊）
}
function ensureFolkActors(g){
  var tp = window.__TOWNPLUS__;
  if (!tp || !tp.folkRaw || !g) return [];
  var folk = tp.folkRaw() || [];
  var mine = actors.filter(function(a){ return a.kind==='folk' || a.kind==='guard'; });
  if (mine.length < folk.length) {
    for (var i = mine.length; i < folk.length; i++) {
      var isGuard = i >= folk.length - 2 && folk.length >= 14;
      var sheet = isGuard ? GUARD_SHEETS[i-(folk.length-2)] : FOLK_SHEETS[i % FOLK_SHEETS.length];
      makeActor(g, sheet, folk[i].x, folk[i].z, isGuard ? 'guard' : 'folk');
    }
    mine = actors.filter(function(a){ return a.kind==='folk' || a.kind==='guard'; });
  }
  return folk;
}
function hideOldBodies(R, L){
  var tp = window.__TOWNPLUS__;
  if (tp && tp.folkRaw) (tp.folkRaw()||[]).forEach(function(f){
    if (f.sp) f.sp.visible = false;
    if (f.sh) f.sh.visible = false;
  });
  if (tp && tp.npcsRaw) (tp.npcsRaw()||[]).forEach(function(n){
    if (n.sp) n.sp.visible = false;      // 攤位/建築舊 sprite（3D 版在 buildings）
    if (n.ring) n.ring.visible = false;
  });
  // app 功能 NPC 本體：透明保留（點擊判定還在），名牌保留並對位
  R.ZONE.group.traverse(function(o){
    if (!o.isSprite || o.userData.__central) return;
    if (o.renderOrder === 39 || o.renderOrder === 40 || o.renderOrder === 30) { o.visible = false; return; }
    if (o.renderOrder === 19 || o.renderOrder === 21 || o.renderOrder === 38) {
      for (var i=0;i<L.funcNpc.length;i++){
        var f=L.funcNpc[i];
        if (Math.abs(o.position.x-f.x)<1.2 && Math.abs(o.position.z-f.z)<1.2){
          if (Math.abs(o.scale.y) < 1.5) { // 名牌
            o.visible = window.__R4__ ? window.__R4__.plateVisible(f.x,f.z) : true;
            o.center.set(0.5,0); o.position.set(f.x, NPC_H+0.17, f.z);
            o.renderOrder = 300 + f.z;
            if (o.material) { o.material.depthTest = true; o.material.rotation = 0; }
            o.scale.set(Math.abs(o.scale.x)||2, Math.abs(o.scale.y)||0.53, 1);
          } else { // 本體透明（raycast 判定保留）
            o.position.set(f.x, 0, f.z);
            if (o.material) { o.material.opacity = 0; o.material.depthWrite = false; }
          }
          return;
        }
      }
    }
  });
}
function tagOcclusion(R, L){
  return; /* v70.131 近距必顯不被遮擋藏:停用藏牌,art131 單一權威 */
  var tp = window.__TOWNPLUS__, col = C.part('collision');
  if (!tp || !tp.npcsRaw || !col || !col.tallRects) return;
  var rects = col.tallRects(L).filter(function(c){
    return /ra-(house|inn|shop|stall|portal)/.test(c.key); });
  (tp.npcsRaw()||[]).forEach(function(n){
    if (!n.tag) return;
    var occ = rects.some(function(c){
      return n.x>c.x0 && n.x<c.x1 && n.z<c.z0 && c.z0-n.z<5.5; });
    if (occ) n.tag.style.display = 'none';
  });
}
function update(ctx){
  var R = ctx.R, L = ctx.layout, g = ctx.group;
  if (!built || !g) return;
  tagOcclusion(R, L);
  var folk = ensureFolkActors(g);
  hideOldBodies(R, L);
  var mine = actors.filter(function(a){ return a.kind==='folk' || a.kind==='guard'; });
  mine.forEach(function(a,i){
    var f = folk[i]; if (!f) { a.sp.visible=false; a.sh.visible=false; return; }
    var dx=f.x-a.x, dz=f.z-a.z, d=Math.hypot(dx,dz);
    a.walkDist += d;
    a.walking = d > 0.004;
    if (a.walking) a.dir = Math.abs(dx)>Math.abs(dz) ? (dx>0?3:2) : (dz>0?0:1);
    a.x=f.x; a.z=f.z;
  });
  var now = Date.now();
  actors.forEach(function(a){
    a.sp.visible = true; a.sh.visible = true;
    a.sp.position.set(a.x, 0, a.z);
    a.sh.position.set(a.x, 0.06, a.z);
    a.sp.renderOrder = 100 + a.z;
    if (a.single) return;
    if (a.img && a.img.naturalWidth > 1) {
      if (a.sp.material.map !== a.tex) { a.sp.material.map = a.tex; a.tex.needsUpdate = true; a.sp.material.needsUpdate = true; } // v70.104
      var frame = a.walking ? 4 + (Math.floor(a.walkDist/0.42)%4) : (Math.floor(now/340)%4);
      a.tex.offset.set(frame/8 + 2/4096, 1-(a.dir+1)/4 + 2/2048);
      a.sp.material.opacity = 1; a.usingFallback = false;
      a.sp.scale.set(CELL,CELL,1);
    } else if (a.fbTex) {
      a.usingFallback = true;
      if (a.sp.material.map !== a.fbTex) { a.sp.material.map = a.fbTex; a.sp.material.needsUpdate = true; }
      a.sp.material.opacity = 1;
      var h = NPC_H/0.951; a.sp.scale.set(h*0.696,h,1);
    }
  });
}
C.register('npc', { build:build, update:update,
  actors:function(){ return actors; } });
})();
