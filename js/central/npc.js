/* CENTRAL NPC v70.104 中央 NPC（獨立模組：只管 NPC 本體視覺）
   全不同 RO Q 版多幀 sheet、同高 2.05、雙腳交互（步距驅動幀）、
   方向列正確、地面影子跟隨。移動資料讀 townplus folk 記錄，
   碰撞/分離在 collision.js，房子在 buildings.js，互不干涉。
   舊本體（townplus 居民/老闆/攤位 sprite、app 功能 NPC 本體）隱藏，
   只留名牌與互動判定（功能座標不動）。 */
(function () {
'use strict';
var C = window.__CENTRAL__; if (!C || C.part('npc')) return;
var V = '?v=1007', NPC_H = 2.05, CELL = NPC_H / 0.891, NEAR136 = 8;
var FOLK_SHEETS = ['resident-female','elaine','resident-male','boy','elder','girl-c'];
var GUARD_SHEETS = ['guardfix','guard2'];
/* v70.138 guardfix走路幀重新置中(原frame5/6/7內容中心0.62-0.77偏右,
   牌置中看似牌偏;母檔masters/guardfix_sheet_pre138.webp保留)。
   下表=置中後small衍生實測視覺中心偏移(世界單位,dir列xframe),
   inventory visualCenterOffset據此回報,不再量錨點恆0盲區。 */
var GUARDFIX_VC138 = [
  [0.004,0.004,0.009,0.004,0,0,0,0],
  [0.004,0.004,0.004,0,0.126,0.004,0.004,0.004],
  [0.004,0,0,0.004,0,0,0,0],
  [0.004,0.004,0,0.009,0.004,0,0,0.004]];
/* v70.135 全員保底單圖:sheet載入/解碼前先顯示本體,不再牌下沒本體 */
var FALLBACK = { kapra:'kafra', blacksmith:'smith', 'woman-c':'woman',
  'grocer-b':'merchant', 'daily-b':'man',
  'resident-female':'woman', elaine:'elaine', 'resident-female-b':'woman2',
  'elaine-b':'woman3', 'resident-male':'man', boy:'boy',
  'resident-male-b':'man2', 'boy-b':'boy', grocer:'merchant',
  elder:'elder', 'elder-b':'elder2', 'girl-c':'girl',
  guardfix:'guard', guard2:'guard2' };
var imgCache = {}, fbCache = {}, actors = [], built = false;

/* v70.136 本體就緒真值:圖下載+decode()完成才算ready,未就緒不掛圖
   不設opacity1(舊版掛未就緒貼圖=本體隱形、名牌孤兒)。 */
function markReady(entry){
  var done = function(){ entry.ready = true;
    if (entry.tex) entry.tex.needsUpdate = true; };
  if (entry.img.decode) entry.img.decode().then(done, done);
  else done();
}
function sheetEntry(name){
  if (imgCache[name]) return imgCache[name];
  var img = new Image(); img.decoding = 'async';
  if ('fetchPriority' in img) img.fetchPriority = 'low'; /* v70.335 NPC圖未重生,非關鍵低優先不搶冷開 */
  var entry = { img: img, ready: false, tex: null };
  var tries = 0;
  img.onload = function(){ markReady(entry); };
  img.onerror = function(){ if (++tries < 2) /* v70.330 圖未重生不狂重試404 */ setTimeout(function(){
    img.src = 'assets/char/npc/small/' + name + '_sheet.webp' + V + '&rt=' + tries; }, 1200*tries); };
  imgCache[name] = entry;
  img.src = 'assets/char/npc/small/' + name + '_sheet.webp' + V; /* 2048衍生版,母檔保留 */
  if (img.complete && img.naturalWidth > 1) markReady(entry); /* 快取圖不觸發load */
  return entry;
}
/* v70.136 保底小衍生512高(母檔保留、顯示尺寸不變),模組載入即高優先
   預載全部16張合計約0.61MB,進中央前先就緒,冷載入本體必出現 */
var FB_PRELOAD136 = ['kafra','smith','woman','merchant','man','woman2',
  'elaine','woman3','boy','man2','elder','elder2','girl','guard','guard2','valkyrie'];
function fbEntry(name){
  if (fbCache[name]) return fbCache[name];
  var img = new Image(); img.decoding = 'async';
  if ('fetchPriority' in img) img.fetchPriority = 'low'; /* v70.335 舊版16張不存在smallfb高優先預載搶冷開連線;改低優先,重生後再調回 */
  var t = new THREE.Texture(img);
  t.anisotropy = 4; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  var entry = { img: img, ready: false, tex: t };
  var tries = 0;
  img.onload = function(){ markReady(entry); };
  img.onerror = function(){ if (++tries < 2) /* v70.330 圖未重生不狂重試404 */ setTimeout(function(){
    img.src = 'assets/char/npc/smallfb/' + name + '.webp' + V + '&rt=' + tries; }, 1200*tries); };
  fbCache[name] = entry;
  img.src = 'assets/char/npc/smallfb/' + name + '.webp' + V;
  if (img.complete && img.naturalWidth > 1) markReady(entry);
  return entry;
}
FB_PRELOAD136.forEach(fbEntry); /* 進中央前優先預載保底本體 */
function makeActor(g, sheet, x, z, kind){ /* v70.232 居民14人各用不同sheet不重複,本體必建 */
  /* v70.137 actor群組:本體+影+名牌(art132掛入)同一群組同一權威;
     居民/守衛update補建也打__central/__routeA,不被purge/覆寫者碰 */
  var grp = new THREE.Group();
  grp.userData.__central = 1; grp.userData.__routeA = 1;
  grp.userData.__actor137 = kind; grp.frustumCulled = false;
  /* v70.141 牌掛本體群組同移動:grp=本體座標,本體sprite(0,0,0)、
     名牌(0,2.22,0)同為grp子物件,座標只寫grp一處,偏移結構上不可能 */
  grp.position.set(x, 0, z);
  g.add(grp);
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({
    transparent:true, depthWrite:true, depthTest:true, alphaTest:0.35, opacity:0 })); /* v70.144 本體寫深度,未就緒opacity0 discard */
  sp.center.set(0.5,0); sp.scale.set(CELL,CELL,1);
  sp.position.set(0,0,0); sp.renderOrder = 100 + z; sp.frustumCulled = false;
  sp.userData.__central = 1; sp.userData.__routeA = 1; sp.userData.__actorBody137 = kind;
  grp.add(sp);
  var sh = new THREE.Mesh(new THREE.CircleGeometry(0.55,20),
    new THREE.MeshBasicMaterial({color:0x2e3a2a,transparent:true,opacity:0.32,depthWrite:false}));
  sh.rotation.x = -Math.PI/2; sh.scale.set(1,0.62,1);
  sh.position.set(0,0.06,0); sh.renderOrder = 4;
  sh.userData.__central = 1; sh.userData.__routeA = 1; grp.add(sh);
  var a = { sp:sp, sh:sh, grp:grp, sheet:sheet, kind:kind, x:x, z:z,
            bodyScreenVisible:true, occludedBy:null, visualCenterOffset:0, near138:undefined,
            dir:0, walkDist:0, walking:false, tex:null, fbTex:null,
            bodyTexReady:false, usingFallback:true, sheetEntry:null, fbEntry:null };
  if (sheet) {
    var se = sheetEntry(sheet);
    var t = new THREE.Texture(se.img);
    t.anisotropy = 4; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.repeat.set(1/8 - 4/4096, 1/4 - 4/2048); /* 分數內縮,2048衍生版同比例不變 */
    a.tex = t; a.img = se.img; a.sheetEntry = se;
    if (FALLBACK[sheet]) {
      a.fbEntry = fbEntry(FALLBACK[sheet]); a.fbTex = a.fbEntry.tex;
      /* v70.136 保底decode完成才掛(update統一處理),未就緒opacity0
         且bodyTexReady=false,名牌泡泡同步不顯示,不再孤兒牌 */
      var fh = NPC_H/0.951; sp.scale.set(fh*0.696, fh, 1);
    }
  }
  actors.push(a); return a;
}
function build(g, ctx){
  var L = ctx.layout; actors.forEach(function(a){ if(a.grp&&a.grp.parent)a.grp.parent.remove(a.grp); }); actors = []; built = true;
  L.funcNpc.forEach(function(f){
    if (f.sheet) makeActor(g, f.sheet, f.x, f.z, 'func');
    else { // 巴基力單圖（內容佔比0.859）v70.136 小衍生+decode就緒才掛
      var a = makeActor(g, null, f.x, f.z, 'func');
      a.fbEntry = fbEntry(f.single); a.fbTex = a.fbEntry.tex;
      var h = NPC_H/0.859; a.sp.scale.set(h*0.696, h, 1); a.single = true;
    }
  });
  L.owners.forEach(function(o){ makeActor(g, o.sheet, o.x, o.z + o.dz, 'owner'); });
  // 居民/衛兵 actor 依 townplus folk 記錄建立（update 時補建，數量對齊）
}
function ensureFolkActors(g){
  var tp = window.__TOWNPLUS__;
  if (!tp || !tp.folkRaw || !g) return [];
  var folk = (tp.folkRaw() || []).slice(0,8);
  var mine = actors.filter(function(a){ return a.kind==='folk' || a.kind==='guard'; });
  if (mine.length < folk.length) {
    for (var i = mine.length; i < folk.length; i++) {
      var isGuard = i >= folk.length - 2 && folk.length >= 8;
      var sheet = isGuard ? GUARD_SHEETS[i-(folk.length-2)] : FOLK_SHEETS[i % FOLK_SHEETS.length];
      makeActor(g, sheet, folk[i].x, folk[i].z, isGuard ? 'guard' : 'folk');
    }
    mine = actors.filter(function(a){ return a.kind==='folk' || a.kind==='guard'; });
  }
  return folk;
}
function hideOldBodies(R, L){
  /* v70.141 舊本體/舊牌源頭刪除(remove),不再visible=false輪流藏:
     townplus居民/老闆/攤位sprite、ro21/38舊牌、ro39/40/30舊本體
     建立後直接移除,覆寫者無從復活;app功能本體ro19透明保留
     (raycast點擊判定還在),名牌由art132統一牌取代。 */
  var tp = window.__TOWNPLUS__;
  function kill(o){ if (o && o.parent) o.parent.remove(o); }
  if (tp && tp.folkRaw) (tp.folkRaw()||[]).forEach(function(f){
    kill(f.sp); kill(f.sh);
  });
  if (tp && tp.npcsRaw) (tp.npcsRaw()||[]).forEach(function(n){
    kill(n.sp); kill(n.ring);
  });
  var dead141 = [];
  R.ZONE.group.traverse(function(o){
    if (!o.isSprite || o.userData.__central) return;
    if (o.userData.__art132plate) return;
    if (o.renderOrder === 39 || o.renderOrder === 40 || o.renderOrder === 30 ||
        o.renderOrder === 21 || o.renderOrder === 38) { dead141.push(o); return; }
    if (o.renderOrder === 19) { /* app功能本體透明保留點擊判定 */
      if (o.material) { o.material.opacity = 0; o.material.depthWrite = false; }
    }
  });
  dead141.forEach(kill);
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
  var now0=Date.now();
  var R = ctx.R, L = ctx.layout, g = ctx.group;
  if (!built || !g) return;
  tagOcclusion(R, L);
  var folk = ensureFolkActors(g);
  if(!update._hb||now0-update._hb>1000){update._hb=now0;hideOldBodies(R,L);} 
  var mine = actors.filter(function(a){ return a.kind==='folk' || a.kind==='guard'; });
  mine.forEach(function(a,i){
    var f = folk[i]; if (!f) { a.sp.visible=false; a.sh.visible=false; return; }
    var dx=f.x-a.x, dz=f.z-a.z, d=Math.hypot(dx,dz);
    a.walkDist += d;
    a.walking = d > 0.0012; /* v70.159 漫步每幀位移小,門檻降到步態看得見(靜止 d=0 不誤判) */
    if (a.walking) a.dir = Math.abs(dx)>Math.abs(dz) ? (dx>0?3:2) : (dz>0?0:1);
    a.x=f.x; a.z=f.z;
    /* v70.151 毛毛接手:居民落點淨空不站噴水池/屋內/樹冠/攤棚/傳送門
       (舊版房屋不分旋轉、只推南,側屋推錯邊仍站屋頂線後) */
    var fd=Math.hypot(a.x-0,a.z-1); if(fd<3.6){var fa=Math.atan2(a.z-1,a.x||0.01);a.x=Math.cos(fa)*3.6;a.z=1+Math.sin(fa)*3.6;}
    (L.houses||[]).forEach(function(h){
      var rot=Math.abs(Math.sin(h[2]))>0.5;
      var hw=(rot?h[4]:h[3])/2+0.7, hd=(rot?h[3]:h[4])/2+0.7;
      if(Math.abs(a.x-h[0])<hw&&Math.abs(a.z-h[1])<hd){
        var dl=a.x-(h[0]-hw),dr=(h[0]+hw)-a.x,dn=a.z-(h[1]-hd),ds=(h[1]+hd)-a.z;
        var m=Math.min(dl,dr,ds); /* 不推北(屋後孤兒),就近推西/東/南 */
        if(m===dl)a.x=h[0]-hw-0.3; else if(m===dr)a.x=h[0]+hw+0.3; else a.z=h[1]+hd+0.3;
      }});
    (L.trees||[]).forEach(function(t){
      var td=Math.hypot(a.x-t[0],a.z-t[1]), tr=1.5*t[2];
      if(td<tr){var ta=Math.atan2(a.z-t[1],a.x-t[0]||0.01);
        a.x=t[0]+Math.cos(ta)*tr; a.z=t[1]+Math.sin(ta)*tr;}});
    [[L.inn,2.6,3.0],[L.shop,2.5,2.8],[L.portal,3.5,1.8]].forEach(function(b){
      if(b[0]&&Math.abs(a.x-b[0][0])<b[1]&&Math.abs(a.z-b[0][1])<b[2])
        a.z=b[0][1]+b[2]+0.3;});
    (L.stalls||[]).forEach(function(s){
      if(Math.abs(a.x-s[0])<2.2&&Math.abs(a.z-s[1])<1.6)a.z=s[1]+1.9;});
  });
  var now = Date.now();
  var pp = (R.player && R.player.pos) || null;
  actors.forEach(function(a){
    a.grp.position.set(a.x, 0, a.z); /* v70.141 群組移動,本體/牌同座標 */
    a.sp.position.set(0, 0, 0);
    a.sh.position.set(0, 0.06, 0);
    /* v70.136 就緒才掛圖:sheet decode完成換多幀,否則保底decode完成
       顯示保底,兩者皆未就緒本體不顯示且bodyTexReady=false */
    if (!a.single && a.sheetEntry && a.sheetEntry.ready) {
      if (a.sp.material.map !== a.tex) { a.sp.material.map = a.tex; a.tex.needsUpdate = true; a.sp.material.needsUpdate = true; }
      var frame = a.walking ? 4 + (Math.floor(a.walkDist/0.42)%4) : 0; /* idle static */
      a.frame138 = frame;
      a.visualCenterOffset = a.sheet === 'guardfix'
        ? GUARDFIX_VC138[a.dir][frame] : 0; /* v70.138 視覺中心偏移實測表 */
      var dRow=(a.walking||a.sheet==='kapra')?a.dir:0; a.tex.offset.set(frame/8 + 2/4096, 1-(dRow+1)/4 + 2/2048);
      a.sp.material.opacity = 1; a.usingFallback = false; a.bodyTexReady = true;
      a.sp.scale.set(CELL,CELL,1);
    } else if (a.fbEntry && a.fbEntry.ready) {
      a.usingFallback = true; a.bodyTexReady = true;
      if (a.sp.material.map !== a.fbTex) { a.sp.material.map = a.fbTex; a.fbTex.needsUpdate = true; a.sp.material.needsUpdate = true; }
      a.sp.material.opacity = 1;
      var h = a.single ? NPC_H/0.859 : NPC_H/0.951; a.sp.scale.set(h*0.696,h,1);
    } else {
      a.bodyTexReady = false; a.usingFallback = true;
      a.sp.material.opacity = 0; /* 未就緒不掛未載圖,不報喜 */
    }
    a.sp.visible = a.bodyTexReady; a.sh.visible = a.bodyTexReady;
    /* v70.137 近距本體與名牌同depthTest=false+renderOrder320+z
       成對必顯(牌=本體+0.5,art132同公式);遠距同true+100+z自然遮擋。
       v70.138 距離遲滯進7.5出8.5(與art132牌同門檻),邊界不閃;
       遮擋判定只供泡泡(occludedBy/bodyScreenVisible),不藏名牌 */
    var d136 = pp ? Math.hypot(a.x - pp.x, a.z - pp.z) : 999;
    a.dist136 = d136;
    if (a.near138 === undefined) a.near138 = d136 <= NEAR136;
    else if (a.near138 && d136 > 8.5) a.near138 = false;
    else if (!a.near138 && d136 < 7.5) a.near138 = true;
    /* v70.141 成對可見同一決策在art132繪製前鉤子最後寫入
       (判遮本體牌同步藏/可見必顯/距離成對),此處只給近距遲滯
       與renderOrder基準,不再各自寫depthTest賭自然深度 */
    a.sp.renderOrder = 100 + a.z; /* v70.143 腳底z排序真深度,近距不置頂穿牆(art132同公式) */
  });
}
C.register('npc', { build:build, update:update,
  actors:function(){ return actors; },
  fbPreload136: FB_PRELOAD136,
  fbReady136: function(){ return FB_PRELOAD136.filter(function(n){
    return fbCache[n] && fbCache[n].ready; }).length; } });
})();
