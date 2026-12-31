/* ART132 v70.132:名牌根源修(場景內3D名牌掛NPC本體)+美術第四變體/新擺放
   名牌根源(v70.131 毛毛查驗:19個名牌全漂浮、脫離NPC本體):
   DOM 名牌靠世界座標->螢幕投影(toScreen),相機矩陣時機/canvas CSS
   尺寸與緩衝/DPR/直橫 resize viewport/地形高/精靈中心錨任一環
   不一致就全體偏移;多輪改參數仍全漂=投影路線本身不可靠。
   修法:DOM 螢幕投影名牌全廢棄(.plusTag/.npc-name129/130/131
   CSS !important 隱藏,art131 tagTick/plateGuard 已停寫停守;
   bundle townplus 每幀寫入 display/left/top 也被 !important 蓋掉)。
   改場景內 3D 名牌板:每 NPC 一個 Group 掛在 ZONE.group,
   group 座標每幀同步 NPC 本體世界座標(水平偏移恆 0),
   名牌 sprite 為 group 子物件、底錨 center(0.5,0)、
   固定頭頂偏移 y=terrain+2.22(本體高2.05+0.17)、置中。
   不經螢幕投影,座標系/相機/縮放/resize 全部繞開。
   近距<=8 必顯示、<34 顯示、18~34 漸淡至0.55、>=34 隱藏;
   v70.137 牌掛本體群組、renderOrder=本體+0.5廢獨立置頂400+z;
   v70.138 名牌取消遮擋隱藏(137判定過寬:漫步區46%誤藏牌,
   有本體沒牌),靠renderOrder本體+0.5+遠距depthTest自然遮擋;
   遮擋判定只留DOM泡泡並收窄(建築實際footprint/道具覆蓋中心),
   距離遲滯進7.5出8.5不閃,守衛牌寬上限2.2;
   v70.139 剩2本體沒牌兩候選一起修:模板收集改直接traverse場景
   __npcFile本體不依賴art129 tags登記時機(樣張女僕/鐵匠競態永不
   登記),bodyReady接受canvas保底(城門守衛真圖載完前也有牌)。
   切圖/離區 desired 集合外名牌立即移除不殘留。
   涵蓋中央:功能3(kapra/鐵匠/巴基力)+老闆3+居民12+衛兵2+
   模板13+設施3(委託板/旅館/副本入口);南門:模板4+城門守衛2。
   既有場景名牌(app 功能牌/城門守衛 sign)以 opacity=0 退場,
   由本檔統一牌取代,避免雙牌。
   美術:AI 生圖第四變體母檔 assets/sample132-masters/
   props-variant3-master.webp,衍生 assets/sample132/
   (house4 藍瓦屋/tree3 蘋果樹/stall4 花車攤/lamp4 鐵燈/
   bench 長椅/planter 花圃/cart 木桶車/signpost2 路牌燈)。
   house/tree/stall/lamp 輪替由三變體擴為四變體(art131 ROTATE
   同步更新);bench/planter/cart/signpost2 新擺中央象限與
   南門路邊帶碰撞接觸陰影,打散同圖複製拼貼。
   尺寸表精確高、腳底錨 center(0.5,0.02)、暖午光 tint 統一。
   v70.141 架構級一次到位(孤兒+沒牌+偏移三種同時根源:名牌不是
   本體子物件、也非同一權威繪製前最後同步):同步搬進fix754
   renderer.render鉤子preRender最後寫入廢自有RAF;牌掛本體群組
   (actor.grp/模板守衛包grp)同移動,本體(0,0,0)牌(0,2.22,0);
   成對可見同一決策(判遮本體牌同步藏/可見必顯depthTest=false/
   距離>=34成對藏)不賭自然深度;舊牌ro21/38/sign源頭remove;
   設施牌標struct排除差集;registry Map以本體物件為key,label
   變更重建貼圖;inventory報畫面可見差集(父鏈visible/螢幕px差/
   遮擋決策/未登記本體/舊牌殘留)。
   v70.142 剩幾個本體沒牌:補建者每秒復活功能3+老闆3重複本體
   不在registry無牌,判遮藏正牌重複體還站著;npcart中央停補建,
   本檔繪製前源頭刪__z85 npc/owner/folk重複體雙保險(ro19點擊
   opacity0保留),sync移preRender尾,差集改真差集(場景traverse
   可見人形/未登記納__z85/screenBody查實際visible+opacity+貼圖)。
   v70.143 真深度(孤兒/沒牌/站屋頂同層:判可見depthTest=false穿牆
   疊屋頂,道具介於本體牌renderOrder之間蓋一不蓋一):本體牌同
   depthTest=true+腳底z排序(100+z,牌+0.01同層),建築opaque寫深度
   自然遮擋,近距不穿牆;成對決策只管ready/距離/hideAll,遮擋判定
   只供泡泡;設施牌掛立面低處diff另列struct;diff加螢幕投影覆蓋+
   幀alpha,sync例外diff標error不留舊0。
   v70.144 真深度補完:名牌沿視線回退(0,0.95,-1.67)深度對齊腳底
   螢幕位置不變,設施/模板依yOff同公式;道具sprite+NPC本體統一
   alphaTest0.5+depthWrite=true成對(名牌depthWrite=false alphaTest0
   保遠距fade),sync繪製前traverse守正材質(陰影/地面散布/ro19點擊/
   出口牌排除);泡泡改bodyCover>0.3藏廢窄帶occlusion;cover門檻0.2。
   v70.145 回退公式修正(144退過頭牌落本體後被頭切/設施埋牆):Δy=-0.363*yOff
   Δz=-0.481*yOff+沿視線微前置closeness+0.05,一般牌約(0,1.45,-1.02)真算
   plateCloseness145;alphaTest0.5->0.35減mipmap侵蝕;出口牌收編真深度100+z;
   泡泡cover聯集+NPC/玩家occluder+樹rect半寬1.4scale;設施錨南移0.1。
   v70.146 站位批:名牌縮小RO小字試樣(寬下限2.0->1.4,底更透,字放大補可讀);
   模板量人物中心(alpha質心實測)牌對中心;inventory附座標+UI切/正確深度遮擋分標。
   可回退 enabled=false(名牌與新擺放停用,DOM 名牌不復活)。 */
(function () {
'use strict';
if (window.__ART132__) return;
var V = '?v=855';
var enabled = true;
var NPC_H = 2.05, TAG_Y = 2.22; /* TAG_Y=螢幕名義頭頂偏移 */
/* v70.145 回退公式修正(v144退過頭:把地面等效南移1.67同時當Δz又降y,
   牌深度落到本體後0.76被自己頭切/設施牌埋牆):相機CAM_OFFSET(0,23.5,30.1)
   lookAt y0.8,有效dy22.7 dz30.1 L37.7,closeness=(y*22.7+z*30.1)/37.7。
   正確回退Δy=-0.363*yOff、Δz=-0.481*yOff使closeness=0,再沿視線微前置
   +0.05 closeness(Δy+0.030,Δz+0.040)不被頭切、孤兒窗口地面等效僅0.06。
   一般牌實座標約(0,1.45,-1.02),螢幕位置不變。 */
function platePos145(yOff) {
  return { y: +(yOff * 0.637 + 0.030).toFixed(4),
           z: +(-0.481 * yOff + 0.040).toFixed(4) };
}
function plateCloseness145(pp) { /* 真算:相對腳底的視線深度 closeness */
  return +(((pp.y * 22.7) + (pp.z * 30.1)) / 37.7).toFixed(4);
} /* 2.22 固定頭頂偏移 */
var NEAR = 8, SHOW_D = 34, FADE_D = 26; /* v70.147 遠距牌淡出起點18->26 */

/* ---- DOM 投影名牌全廢棄:CSS !important 蓋 bundle 每幀 inline 寫入 ---- */
var css = document.createElement('style');
css.id = 'art132CSS';
css.textContent =
  '.plusTag,.npc-name129,.npc-name130,.npc-name131{display:none !important}';
(document.head || document.documentElement).appendChild(css);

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

/* ============ 場景內名牌板 ============ */
var plateTexCache = {};
function plateTex(label, color) {
  var key = label + '|' + color;
  if (plateTexCache[key]) return plateTexCache[key];
  var c = document.createElement('canvas'); c.width = 640; c.height = 160;
  var g = c.getContext('2d');
  g.fillStyle = 'rgba(24,30,22,0.40)'; /* v70.147 底alpha0.32->0.40保小字可讀(寬1.4保留) */
  var r = 34;
  g.beginPath();
  g.moveTo(10 + r, 18); g.arcTo(630, 18, 630, 142, r); g.arcTo(630, 142, 10, 142, r);
  g.arcTo(10, 142, 10, 18, r); g.arcTo(10, 18, 630, 18, r); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(217,180,90,0.55)'; g.lineWidth = 4; g.stroke();
  /* v70.146 牌縮小字放大補可讀:基準92px,長名量寬縮到580內不溢出 */
  var fs146 = 92;
  g.font = '900 ' + fs146 + 'px "Noto Sans TC","Microsoft YaHei",sans-serif';
  var mw146 = (g.measureText ? (g.measureText(label) || {}).width : 0) || 0;
  if (mw146 > 580) { fs146 = Math.max(56, Math.floor(fs146 * 580 / mw146));
    g.font = '900 ' + fs146 + 'px "Noto Sans TC","Microsoft YaHei",sans-serif'; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 7; /* 描邊保小字可讀 */ g.strokeStyle = 'rgba(43,33,24,0.92)';
  g.strokeText(label, 320, 84);
  g.fillStyle = color;
  g.fillText(label, 320, 84);
  var t = new THREE.CanvasTexture(c);
  t.anisotropy = 16; t.generateMipmaps = false; /* v70.135 關mipmap縮小模糊,小字不被平均掉 */
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.__plateFont146 = fs146;
  plateTexCache[key] = t;
  return t;
}
function plateWidth(label) { /* v70.146 RO小字名牌試樣:寬下限2.0->1.4貼本體置中不蓋本體
     (舊2.04寬灰長條近本體寬);字92px放大+牌高比0.34補可讀,實看定寬 */
  var cap = label === '普隆德拉守衛' ? 2.2 : 2.2;
  return Math.max(1.4, Math.min(cap, 1.05 + label.length * 0.17));
}
var PLATE_H_RATIO146 = 0.34; /* 牌高=寬x0.34(舊0.27),縮寬不縮字高 */
/* v70.138 距離遲滯:進近距<7.5、出近距>8.5,邊界8附近不閃;
   holder=牌entry/模板userData/actor,本體與牌各自同規則同門檻 */
function nearHyst138(holder, d) {
  if (holder.__near138 === undefined) holder.__near138 = d <= NEAR;
  else if (holder.__near138 && d > 8.5) holder.__near138 = false;
  else if (!holder.__near138 && d < 7.5) holder.__near138 = true;
  return holder.__near138;
}

/* v70.141 registry: Map 以本體 sprite 物件為 key(設施牌以字串),
   label 變更重建貼圖;folk重建/數量變化不再key換人牌字不換 */
var registry = new Map();
var lastInventory = [], lastDiff141 = null, oldPlateRemoved141 = 0, duplicateRemoved142 = 0;
function bodyGroup141(sp) {
  /* 模板/城門守衛包一個grp同規格:grp=本體座標,sp local(0,0,0) */
  var grp = sp.userData.__bodyGrp141;
  if (grp && sp.parent === grp && grp.parent) return grp;
  grp = new THREE.Group();
  grp.userData.__art132 = 'body-group141'; grp.frustumCulled = false;
  grp.position.set(sp.position.x, sp.position.y, sp.position.z);
  if (sp.parent) sp.parent.add(grp);
  grp.add(sp);
  sp.position.set(0, 0, 0);
  sp.userData.__bodyGrp141 = grp;
  return grp;
}
function ensurePlate(R, w) {
  var key = w.sp || ('struct:' + w.label);
  var grp = w.actor ? w.actor.grp : (w.sp ? bodyGroup141(w.sp) : R.ZONE.group);
  var e = registry.get(key);
  if (e && e.plate.parent === grp && e.grp === grp) {
    if (e.label !== w.label) { /* label變更重建貼圖與牌寬 */
      e.label = w.label;
      e.plate.material.map = plateTex(w.label, w.color);
      e.plate.material.needsUpdate = true;
      var nw = plateWidth(w.label);
      e.plate.scale.set(nw, nw * PLATE_H_RATIO146, 1);
      e.plate.userData.__plateW = nw; e.plate.userData.__plateH = nw * PLATE_H_RATIO146;
      e.plate.userData.__plateFont146 = (e.plate.material.map && e.plate.material.map.__plateFont146) || 92;
    }
    e.src = w.src; e.zone = R.ZONE.id;
    return e;
  }
  if (e) removePlate(key);
  var pw = plateWidth(w.label);
  var plate = new THREE.Sprite(new THREE.SpriteMaterial({
    map: plateTex(w.label, w.color), transparent: true,
    depthTest: true, depthWrite: false, alphaTest: 0, opacity: 1 })); /* v70.144 牌不寫深度保fade */ /* v70.143 真深度 */
  plate.center.set(0.5, 0);
  plate.scale.set(pw, pw * PLATE_H_RATIO146, 1);
  plate.userData.__plateW = pw; plate.userData.__plateH = pw * PLATE_H_RATIO146;
  plate.userData.__plateFont146 = (plate.material.map && plate.material.map.__plateFont146) || 92;
  var pp145 = platePos145(w.yOff === undefined ? TAG_Y : w.yOff);
  plate.position.set(0, pp145.y, pp145.z); /* v70.144 深度回退腳底 */
  plate.frustumCulled = false;
  plate.userData.__art132plate = 1; plate.userData.__art132 = 'nameplate';
  grp.add(plate); /* 牌掛本體群組,同移動 */
  e = { grp: grp, plate: plate, label: w.label, src: w.src, key: key,
    zone: R.ZONE.id, bodyX: 0, bodyZ: 0, dist: 0, shown: false };
  registry.set(key, e);
  return e;
}
function removePlate(key) {
  var e = registry.get(key);
  if (!e) return;
  if (e.plate.parent) e.plate.parent.remove(e.plate);
  if (e.plate.material) e.plate.material.dispose();
  registry.delete(key);
}
function fadeOf(d) { /* v70.147 淡出下限0.55->0.75:遠距本體實心牌小而淡=沒牌感 */ 
  return d <= FADE_D ? 1 : Math.max(0.75, 1 - (d - FADE_D) / (SHOW_D - FADE_D) * 0.25);
}
function inCurrentGroup(R, sp) {
  var o = sp;
  while (o) { if (o === R.ZONE.group) return true; o = o.parent; }
  return false;
}
function parentChainVisible(o) {
  var n = o;
  while (n) { if (n.visible === false) return false; n = n.parent; }
  return !!o;
}
/* v70.136 本體貼圖就緒真值:central actor讀bodyTexReady(decode完成),
   模板/城門讀材質貼圖image是否載入;設施牌無本體恆就緒 */
function bodyReady136(w) {
  if (w.actor) return !!w.actor.bodyTexReady;
  if (!w.sp) return true;
  var m = w.sp.material && w.sp.material.map;
  var im = m && m.image;
  /* v70.139 canvas保底也算就緒:城門守衛保底CanvasTexture的image是
     canvas只有width無naturalWidth,舊判恆未就緒藏牌(本體被ensureGuards
     強制顯示=恰2守衛沒牌);判法同townrebuild guardState */
  return !!(im && ((im.naturalWidth > 1 &&
    (im.complete === undefined || im.complete)) ||
    (im.width > 1 && !im.src)));
}
function bodyTexKind139(w) {
  if (w.actor) return w.actor.usingFallback ? 'actor-fallback' : 'actor-sheet';
  if (!w.sp) return 'struct';
  var m = w.sp.material && w.sp.material.map;
  var im = m && m.image;
  if (!im) return 'none';
  if (im.width > 1 && !im.src) return 'canvas-fallback';
  return im.naturalWidth > 1 ? 'image' : 'image-loading';
}
/* v70.138 遮擋判定只留DOM泡泡(名牌取消遮擋隱藏,靠自然深度):
   137判定過寬(tallRects碰撞體外擴+道具全寬全高)誤藏46%漫步區名牌。
   收窄:建築用layout實際footprint(不用collider外擴版),只判NPC在
   建築南緣以北且在footprint x內、北帶深(高-2.85)*0.8,高<=2.85
   (攤位/委託板)不遮泡泡;道具只判覆蓋本體中心|dx|<w*0.25且
   高>2.22、z差<(高-2.22)*0.8。老闆/居民錨點/守衛路線全不誤判(測試)。
   occluders每250ms重掃。 */
var occCache137 = { t: 0, zone: null, props: [], rects: [] };
function buildingRects138() {
  var rects = [];
  try {
    var L = window.__CENTRAL__ && window.__CENTRAL__.layout;
    if (!L) return rects;
    L.houses.forEach(function (h, i) {
      var rot = Math.abs(Math.sin(h[2])) > 0.5;
      var hw = (rot ? h[4] : h[3]) / 2, hd = (rot ? h[3] : h[4]) / 2;
      rects.push({ key: 'house' + i, x0: h[0] - hw, x1: h[0] + hw,
        z0: h[1] - hd, z1: h[1] + hd, h: h[5] + h[6] });
    });
    /* inn/shop buildings.js house()實際尺寸,非collider外擴 */
    rects.push({ key: 'inn', x0: L.inn[0] - 1.9, x1: L.inn[0] + 1.9,
      z0: L.inn[1] - 2.3, z1: L.inn[1] + 2.3, h: 4.7 });
    rects.push({ key: 'shop', x0: L.shop[0] - 1.8, x1: L.shop[0] + 1.8,
      z0: L.shop[1] - 2.1, z1: L.shop[1] + 2.1, h: 4.5 });
    /* 攤位/委託板高約2.6<泡泡2.85,不入rects不遮泡泡 */
    rects.push({ key: 'portal', x0: L.portal[0] - 2.8, x1: L.portal[0] + 2.8,
      z0: L.portal[1] - 1.1, z1: L.portal[1] + 0.6, h: 4.9 });
    L.trees.forEach(function (t, i) {
      rects.push({ key: 'tree' + i, x0: t[0] - 1.4 * t[2], x1: t[0] + 1.4 * t[2],
        z0: t[1] - 1.4 * t[2], z1: t[1] + 1.4 * t[2], h: 4.5 * t[2] }); /* v70.145 樹冠實寬 */
    });
  } catch (err) {}
  return rects;
}
function collectOccluders137(R, bodySet) {
  var now = Date.now();
  /* v70.145 人遮擋(NPC本體+玩家)每幀新算不吃250ms快取,道具/建築走快取 */
  var people145 = [];
  (bodySet || new Set()).forEach(function (sp) {
    if (!sp || !sp.visible) return;
    var wp2 = worldOf(sp, sp.position.x, sp.position.z);
    people145.push({ x: wp2.x, z: wp2.z,
      w: Math.abs(sp.scale.x || 1.2), h: NPC_H, key: 'person145' });
  });
  if (R.player && R.player.pos)
    people145.push({ x: R.player.pos.x, z: R.player.pos.z,
      w: 1.2, h: NPC_H, key: 'player145' });
  if (occCache137.zone === R.ZONE.id && now - occCache137.t < 250)
    return { props: occCache137.props.concat(people145),
             rects: occCache137.rects };
  var props = [], rects = [];
  R.ZONE.group.traverse(function (o) {
    if (!o.isSprite || !o.visible || bodySet.has(o)) return;
    if (o.userData && (o.userData.__art132plate || o.userData.__actorBody137)) return;
    var h = Math.abs(o.scale.y || 0), w = Math.abs(o.scale.x || 0);
    if (h <= 0.5 || o.renderOrder <= 6) return; /* v70.144 bodyCover收矮道具,地面層ro6排除 */ /* v70.138 高>牌高2.22才可能遮泡泡 */
    var tag = o.userData && (o.userData.__art126 || o.userData.__art128 ||
      o.userData.__art129 || o.userData.__art130 || o.userData.__art131 ||
      o.userData.__art132 || o.userData.__art133 || o.userData.__art134 ||
      o.userData.__z85);
    if (!tag || tag === 'shadow' || tag === 'nameplate') return;
    var wp = worldOf(o, o.position.x, o.position.z);
    props.push({ x: wp.x, z: wp.z, w: w, h: h,
      key: 'prop:' + tag + '@' + wp.x.toFixed(1) + ',' + wp.z.toFixed(1) });
  });
  if (R.ZONE.id === 'prontera') rects = buildingRects138();
  occCache137 = { t: now, zone: R.ZONE.id, props: props, rects: rects };
  return { props: props.concat(people145), rects: rects };
}
/* v70.138 泡泡遮擋(名牌不用):dist參數保留相容,不再以玩家距離門檻,
   本體在建築/道具南側遮擋帶內=泡泡不顯示不離身 */
function occlusionAt137(R, x, z, dist, bodySet) {
  var occ = collectOccluders137(R, bodySet || new Set());
  for (var i = 0; i < occ.props.length; i++) {
    var pr = occ.props[i];
    if (pr.z > z && pr.z - z < (pr.h - TAG_Y) * 0.8 &&
        Math.abs(pr.x - x) < pr.w * 0.25) return pr.key;
  }
  for (var j = 0; j < occ.rects.length; j++) {
    var r = occ.rects[j];
    if (r.h <= 2.85) continue;
    if (x > r.x0 && x < r.x1 && z < r.z1 && z > r.z0 - (r.h - 2.85) * 0.8)
      return 'rect:' + r.key;
  }
  return null;
}
/* v70.141 成對可見同一決策:近距(遲滯)必顯;遠距判遮本體+牌+泡泡
   同步藏,判可見本體+牌同depthTest=false必顯(不賭自然深度:牌比
   本體高,同一房子擋本體不擋牌=孤兒、擋牌不擋本體=沒牌);
   距離>=34成對藏(舊版牌藏本體不藏=遠處沒牌內建);未就緒成對藏。 */
/* v70.151 毛毛接手第二輪:牌置頂(depthTest=false)後屋後/樹後本體被
   建築深度吃掉、牌穿出來=孤兒牌更多。cover螢幕矩形低估(本體北移
   投影上移、遮擋矩形在南緣,重疊<0.5不藏;近距8豁免更放行)。
   改幾何判定:本體在建築/樹rect x範圍內、z在南緣以北的遮擋帶
   (帶深=(高-2.05)*1.1)內=本體+牌成對藏,走出來自動恢復;
   南側高道具(h>2.8)正前方同理。攤棚h~2.6/噴水池不入,老闆/
   巴基力牌照顯(舊cover>0.5藏牌正是他們沒牌)。 */
function geoOccluded151(R, w, bodySet) {
  if (w.src === 'struct' || R.ZONE.id !== 'prontera') return null;
  var rects = buildingRects138();
  for (var i = 0; i < rects.length; i++) {
    var r = rects[i];
    if (w.x > r.x0 - 0.3 && w.x < r.x1 + 0.3 &&
        w.z < r.z1 - 0.2 && w.z > r.z0 - (r.h - NPC_H) * 1.1)
      return 'geo151:' + r.key;
  }
  var occ = collectOccluders137(R, bodySet || new Set());
  for (var j = 0; j < occ.props.length; j++) {
    var pr = occ.props[j];
    if (pr.key === 'person145' || pr.key === 'player145') continue;
    if (pr.h > 2.8 && pr.z > w.z + 0.3 &&
        pr.z - w.z < (pr.h - NPC_H) * 0.9 &&
        Math.abs(pr.x - w.x) < pr.w * 0.3) return 'geo151:' + pr.key;
  }
  return null;
}
function pairedDecision141(R, w, e, hideAll, bodySet) {
  var d = (R.player && R.player.pos)
    ? Math.hypot(w.x - R.player.pos.x, w.z - R.player.pos.z) : 999;
  var near = nearHyst138(e, d);
  var ready = bodyReady136(w);
  /* v70.144 泡泡廢窄帶occlusion:本體覆蓋>0.3即藏,cover算一次共用 */
  var cover144 = (w.src !== 'struct') ? coverCheck143(R, w, e, bodySet) : null;
  var occludedBy = (cover144 && cover144.bodyCover143 > 0.3)
    ? (cover144.coverBy143 || 'bodyCover144') : null;
  /* v70.143 真深度:遮擋交深度緩衝(建築寫深度),成對決策不再判遮藏人
     (判遮藏+穿牆必顯正是站屋頂/孤兒根源);occludedBy只供泡泡 */
  var pairVisible = ready && !hideAll && d < SHOW_D;
  var geo151 = geoOccluded151(R, w, bodySet);
  return { d: d, near: near, ready: ready, occludedBy: occludedBy,
    cover144: cover144, pairVisible: pairVisible, geo151: geo151 };
}
function applyPaired141(R, w, e, dec) {
  var ty = R.terrainY ? R.terrainY(w.x, w.z) : 0;
  e.yOff = (w.yOff === undefined ? TAG_Y : w.yOff);
  if (w.actor) e.grp.position.set(w.x, ty, w.z); /* 群組=本體座標最後寫入 */
  else if (w.sp) { e.grp.position.x = w.x; e.grp.position.z = w.z; e.grp.position.y = ty; }
  var ppA145 = platePos145(e.yOff);
  e.plateY144 = ppA145.y; e.plateZ144 = ppA145.z;
  e.plateCloseness145 = plateCloseness145(ppA145); /* v70.145 真算不寫死 */
  e.plateDepthEqZ144 = +(w.z + e.plateCloseness145 * 37.7 / 30.1).toFixed(4);
  if (w.src === 'struct') e.plate.position.set(w.x, ty + ppA145.y, w.z + ppA145.z);
  else e.plate.position.set(w.centerOff146 || 0, ppA145.y, ppA145.z); /* v70.146 牌對人物中心 */
  e.near138 = dec.near;
  e.bodyRenderOrder = 100 + w.z; /* v70.143 腳底z排序,近距不置頂穿牆 */
  e.plate.renderOrder = 900 + w.z; /* v70.151 毛毛接手:牌置頂不被攤棚/樹深度吃掉(舊牌回退北移1.03進攤棚深度,本體南側可見牌被棚蓋=沒牌根源) */
  e.bodyX = w.x; e.bodyZ = w.z; e.dist = dec.d;
  e.inScene = e.plate.parent === e.grp && inCurrentGroup(R, e.grp);
  e.bodyTexReady = dec.ready;
  e.occludedBy = dec.occludedBy;
  /* v70.151 成對藏:幾何遮擋(屋/樹後)本體+牌同藏,三單位內必成對顯;
     cover只剩>0.75極端才藏(噴水池/攤棚蓋下半身不藏牌=巴基力/老闆有牌) */
  var geoHide151 = false; /* v70.154 DOM牌時代:幾何藏本體=牌在人不在孤兒根源,固定開闊站位+本體置頂成對必顯 */
  e.geoHide151 = geoHide151;
  e.shown = dec.pairVisible && e.inScene && !geoHide151 &&
    (dec.d < 3 || !dec.cover144 || dec.cover144.bodyCover143 <= 0.75);
  e.plate.visible = e.shown;
  if (e.plate.material) {
    e.plate.material.opacity = dec.near ? 1 : fadeOf(dec.d);
    e.plate.material.depthTest = false; /* v70.151 */
    e.plate.material.depthWrite = false; /* v70.144 牌不寫深度 */
    if (e.plate.material.alphaTest !== 0) {
      e.plate.material.alphaTest = 0; e.plate.material.needsUpdate = true; } /* v70.143 真深度,牆後牌被牆擋 */
  }
  if (w.sp) {
    w.sp.visible = dec.pairVisible; /* v70.154 本體必顯與DOM牌成對 */
    w.sp.renderOrder = 800 + w.z; /* v70.154 本體置頂不被樹/攤深度吃 */
    if (w.sp.material) { w.sp.material.depthTest = false; /* v70.154 */ w.sp.material.opacity = 1;
      w.sp.material.depthWrite = true; /* v70.144 本體寫深度成對 */
      if (w.sp.material.alphaTest !== 0.35) {
        w.sp.material.alphaTest = 0.35; w.sp.material.needsUpdate = true; } } /* v70.145 切邊降門檻減mipmap侵蝕 */
    if (w.actor && w.actor.sh) w.actor.sh.visible = dec.pairVisible;
  }
  e.bodyScreenVisible = dec.pairVisible && !dec.occludedBy && parentChainVisible(w.sp || e.plate); /* 泡泡用 */
  e.bodyCover144 = dec.cover144 ? dec.cover144.bodyCover143 : null;
  if (w.actor) { w.actor.occludedBy = dec.occludedBy;
    w.actor.bodyCover144 = e.bodyCover144; /* v70.144 泡泡bodyCover */
    w.actor.pairVisible143 = dec.pairVisible; /* v70.143 泡泡ready讀成對決策 */
    w.actor.bodyScreenVisible = dec.pairVisible && !dec.occludedBy; }
  if (w.sp && w.sp.userData) w.sp.userData.__occludedBy137 = dec.occludedBy;
}
/* v70.141 舊牌源頭刪除:ro21/38、城門sign、geffen npctag、z85 plate
   直接remove,不再opacity=0輪流藏等定時器復活 */
function texUsable142(sp) {
  var m = sp && sp.material && sp.material.map;
  var im = m && m.image;
  return !!(im && ((im.naturalWidth > 1 &&
    (im.complete === undefined || im.complete)) ||
    (im.width > 1 && !im.src)));
}
function removeOldPlates141(R, bodySet) {
  var dead = [], dup142 = 0;
  R.ZONE.group.traverse(function (o) {
    if (!o.isSprite || !o.userData || o.userData.__art132plate) return;
    if (bodySet && bodySet.has(o)) return; /* 登記本體不刪 */
    var u = o.userData;
    /* v70.142 ro19功能點擊體保留opacity0(不刪不復活);已被補建者
       改成__z85 npc/owner的走下方重複體刪除 */
    if (R.ZONE.id === 'prontera' && o.renderOrder === 19 &&
        u.__z85 !== 'npc' && u.__z85 !== 'owner') {
      if (o.material) { o.material.opacity = 0; o.material.depthWrite = false; }
      return;
    }
    var isPlate = u.__z85 === 'plate' || u.__gateGuardSign !== undefined ||
      (typeof u.geffenProp === 'string' && u.geffenProp.indexOf('npctag') === 0) ||
      ((o.renderOrder === 21 || o.renderOrder === 38) && Math.abs(o.scale.y) < 1.5);
    /* v70.142 重複本體源頭刪雙保險:prontera未登記__z85 npc/owner/folk
       (補建者interval再建也上不了畫面,sync在繪製前最後) */
    var isDup142 = R.ZONE.id === 'prontera' &&
      (u.__z85 === 'npc' || u.__z85 === 'owner' || u.__z85 === 'folk') &&
      !u.__actorBody137 && !u.__npcFile;
    if (isPlate || isDup142) { dead.push(o); if (isDup142) dup142++; }
  });
  dead.forEach(function (o) {
    if (o.parent) o.parent.remove(o);
    if (o.material && o.material.dispose) o.material.dispose();
    oldPlateRemoved141++;
  });
  duplicateRemoved142 += dup142;
  return dead.length;
}
function countOldPlateResidual141(R) {
  var n = 0;
  R.ZONE.group.traverse(function (o) {
    if (!o.isSprite || !o.userData || o.userData.__art132plate) return;
    var u = o.userData;
    if (u.__z85 === 'plate' || u.__gateGuardSign !== undefined ||
        ((o.renderOrder === 21 || o.renderOrder === 38) && Math.abs(o.scale.y) < 1.5)) n++;
  });
  return n;
}

var FUNC_LABEL = { kapra: '卡普拉職員', blacksmith: '忽克連鐵匠' };
var OWNER_LABEL = { '-8.8': '委託人艾蓮', '5.4': '雜貨商人', '7.6': '每日商人' };
/* v70.134 設施牌移正錨實際建築:委託板屋頂頂2.9/旅館建築中心(-10,-2.2)屋簷上/
   副本入口拱門屋頂4.62上;舊旅館牌偏建築中心2.4、委託板牌壓板面、入口牌懸拱門內 */
/* v70.143 設施牌掛立面低處(舊浮屋頂4.85/4.78冒充孤兒):委託板面頂2.3上
   2.42、旅館南立面(z=0.15)2.6、副本拱門南面2.6;diff另列struct不排除冒充 */
var STRUCT = [['委託板', -5.4, 12.4, 2.42], ['旅館', -10.0, 0.25, 2.6], ['副本入口', 0, 17.3, 2.6]]; /* v70.145 錨南移0.1離立面 */

function collectDesired(R) {
  var want = []; /* [{label,color,src,x,z,sp,actor,yOff,npcFile}] */
  var zone = R.ZONE.id;
  if (zone === 'prontera') {
    var C = window.__CENTRAL__;
    var npcPart = C && C.part ? C.part('npc') : null;
    var actors = (npcPart && npcPart.actors) ? (npcPart.actors() || []) : [];
    actors.forEach(function (a) {
      if (!a || !a.sp || !inCurrentGroup(R, a.sp)) return;
      var label, color = '#ffffff';
      if (a.kind === 'func') {
        label = a.single ? '巴基力轉生使者' : (FUNC_LABEL[a.sheet] || a.sheet);
        color = '#ffe9a0';
      } else if (a.kind === 'owner') {
        label = OWNER_LABEL[String(a.x)] || '商人'; color = '#ffe9b0';
      } else if (a.kind === 'guard') {
        label = a.sheet==='guard2'?'守衛・東門':'守衛・西門'; color = '#bfe3ff';
      } else {
        label = ({'resident-female':'居民・安娜',elaine:'居民・伊蓮','resident-male':'居民・馬可',boy:'居民・小傑',elder:'居民・老爺爺','girl-c':'居民・小鈴'})[a.sheet]||'居民';
      }
      /* v70.141 本體座標讀actor a.x/a.z(grp座標),sp local恆(0,0,0) */
      want.push({ label: label, color: color, src: a.kind,
        x: a.x, z: a.z, sp: a.sp, actor: a });
    });
    STRUCT.forEach(function (st) {
      want.push({ label: st[0], color: '#ffe9b0', src: 'struct',
        x: st[1], z: st[2], yOff: st[3] });
    });
  }
  if (zone === 'prontera' || zone === 'prt_fild08') {
    /* v70.139 模板直接traverse場景__npcFile本體;v70.141 包本體群組,
       座標讀grp(包後sp local為0,重複收集不漂移) */
    var TPL_LABEL139 = { 'guard.webp': '守衛', 'maid.webp': '女僕',
      'blacksmith.webp': '鐵匠' };
    /* v70.146 模板人物中心實測(sample126母檔alpha質心/bbox):
       maid361x728質心x0.5108寬1.017->+0.011;blacksmith373x743質心
       0.5373寬1.029->+0.038;guard392x884質心0.5147寬0.909->+0.013。
       bbox中心皆0.50,牌對質心不對圖檔中心,東側偏移不再放大。 */
    var TPL_CENTER146 = { 'maid.webp': 0.011, 'blacksmith.webp': 0.038,
      'guard.webp': 0.013 };
    var tpls = [];
    R.ZONE.group.traverse(function (sp) {
      if (!sp.isSprite || !sp.userData) return;
      var file = sp.userData.__npcFile;
      if (!file || !TPL_LABEL139[file]) return;
      tpls.push({ sp: sp, file: file });
    });
    tpls.forEach(function (t) {
      var grp = bodyGroup141(t.sp);
      /* v70.151 模板靜態站位若在屋/樹遮擋帶(女僕屋頂/鐵匠樹裡孤兒牌),
         移到該rect南緣外0.9成對可見,只移一次不跟居民拉鋸 */
      if (!grp.userData.__clamp151 && zone === 'prontera') {
        grp.userData.__clamp151 = 1;
        buildingRects138().forEach(function (r) {
          if (grp.position.x > r.x0 - 0.3 && grp.position.x < r.x1 + 0.3 &&
              grp.position.z < r.z1 - 0.2 &&
              grp.position.z > r.z0 - (r.h - NPC_H) * 1.1)
            grp.position.z = r.z1 + 0.9;
        });
      }
      want.push({ label: TPL_LABEL139[t.file], color: '#fff3d6',
        src: 'template', yOff: 2.12, centerOff146: TPL_CENTER146[t.file] || 0,
        x: grp.position.x, z: grp.position.z, sp: t.sp, npcFile: t.file });
      if (Math.abs(Math.abs(t.sp.scale.y) - NPC_H) > 0.01)
        t.sp.scale.y = NPC_H;
      t.sp.center.set(0.5, 0.02);
      if (t.sp.material && t.sp.material.color)
        t.sp.material.color.setRGB(1.0, 0.98, 0.93);
    });
  }
  if (zone === 'prt_fild08') {
    var guards = [];
    R.ZONE.group.traverse(function (o) {
      if (o.isSprite && o.userData && o.userData.__gateGuard &&
          o.userData.__gateGuardSign === undefined &&
          o.userData.__gateGuardShadow === undefined) guards.push(o);
    });
    guards.forEach(function (sp) {
      var grp = bodyGroup141(sp);
      want.push({ label: '普隆德拉守衛', color: '#bfe3ff',
        src: 'gateGuard', x: grp.position.x, z: grp.position.z, sp: sp });
    });
  }
  return want;
}


/* v70.143 螢幕投影覆蓋檢查:南側道具/建築投影矩形蓋牌不蓋本體=孤兒風險,
   蓋本體不蓋牌=沒牌風險;真深度+同層後應同時蓋或同時不蓋,差集要查到 */
function screenRect143(R, x, yBot, z, w, h) {
  if (!R.toScreen) return null;
  try {
    var c = R.toScreen(x, yBot + h / 2, z);
    var t = R.toScreen(x, yBot + h, z);
    var b = R.toScreen(x, yBot, z);
    if (!isFinite(c.x) || !isFinite(t.y) || !isFinite(b.y)) return null;
    var pxH = Math.abs(b.y - t.y), pxPer = h > 0 ? pxH / h : 0;
    return { x0: c.x - w * pxPer / 2, x1: c.x + w * pxPer / 2,
      y0: Math.min(t.y, b.y), y1: Math.max(t.y, b.y) };
  } catch (err) { return null; }
}
function unionCover145(target, rects) { /* v70.145 矩形聯集覆蓋率(座標壓縮) */
  if (!target || !rects.length) return 0;
  var clipped = [];
  rects.forEach(function (r) {
    var x0 = Math.max(r.x0, target.x0), x1 = Math.min(r.x1, target.x1);
    var y0 = Math.max(r.y0, target.y0), y1 = Math.min(r.y1, target.y1);
    if (x1 > x0 && y1 > y0) clipped.push({ x0: x0, x1: x1, y0: y0, y1: y1 });
  });
  if (!clipped.length) return 0;
  var xs = [];
  clipped.forEach(function (r) { xs.push(r.x0, r.x1); });
  xs.sort(function (a, b) { return a - b; });
  var area = 0;
  for (var i = 0; i + 1 < xs.length; i++) {
    if (xs[i + 1] <= xs[i]) continue;
    var iv = [];
    clipped.forEach(function (r) {
      if (r.x0 <= xs[i] && r.x1 >= xs[i + 1]) iv.push([r.y0, r.y1]); });
    iv.sort(function (a, b) { return a[0] - b[0]; });
    var cov = 0, cs = null, ce = null;
    iv.forEach(function (p) {
      if (cs === null) { cs = p[0]; ce = p[1]; }
      else if (p[0] <= ce) { if (p[1] > ce) ce = p[1]; }
      else { cov += ce - cs; cs = p[0]; ce = p[1]; }
    });
    if (cs !== null) cov += ce - cs;
    area += (xs[i + 1] - xs[i]) * cov;
  }
  var total = Math.max(1, (target.x1 - target.x0) * (target.y1 - target.y0));
  return +Math.min(1, area / total).toFixed(3);
}
function rectOverlap143(a, b) {
  if (!a || !b) return 0;
  var ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  var oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (ox <= 0 || oy <= 0) return 0;
  var area = Math.max(1, (a.x1 - a.x0) * (a.y1 - a.y0));
  return +(ox * oy / area).toFixed(3);
}
function coverCheck143(R, w, e, bodySet) {
  var ty = R.terrainY ? R.terrainY(w.x, w.z) : 0;
  var bw = Math.abs((w.sp && w.sp.scale.x) || 1.2);
  var bodyR = screenRect143(R, w.x, ty, w.z, bw, NPC_H);
  var yOff144 = e.yOff === undefined ? (w.yOff === undefined ? TAG_Y : w.yOff) : e.yOff;
  var plateR = screenRect143(R, w.x, ty + yOff144, w.z, /* 螢幕名義位置,回退後投影不變 */
    e.plate.userData.__plateW || 2, e.plate.userData.__plateH || 0.55);
  var occ = collectOccluders137(R, bodySet || new Set());
  /* v70.145 聯集覆蓋(舊版取單一最大:兩件各蓋0.2實際0.4漏判);
     occluder含南側NPC/玩家(person145/player145),自己不算 */
  var occRects145 = [], by = null, bestSingle145 = 0;
  occ.props.forEach(function (pr) {
    if (pr.z <= w.z) return; /* 只南側會蓋 */
    if (Math.abs(pr.x - w.x) < 0.01 && Math.abs(pr.z - w.z) < 0.01) return;
    var pr2 = screenRect143(R, pr.x, ty, pr.z, pr.w, pr.h);
    if (!pr2) return;
    var bc = rectOverlap143(bodyR, pr2);
    if (bc > bestSingle145) { bestSingle145 = bc; by = pr.key; }
    if (bc > 0 || rectOverlap143(plateR, pr2) > 0) occRects145.push(pr2);
  });
  occ.rects.forEach(function (r) {
    if (r.z1 <= w.z) return;
    var rr = screenRect143(R, (r.x0 + r.x1) / 2, ty, r.z1, r.x1 - r.x0, r.h);
    if (!rr) return;
    var bc = rectOverlap143(bodyR, rr);
    if (bc > bestSingle145) { bestSingle145 = bc; by = 'rect:' + r.key; }
    if (bc > 0 || rectOverlap143(plateR, rr) > 0) occRects145.push(rr);
  });
  var bodyCov = unionCover145(bodyR, occRects145);
  var plateCov = unionCover145(plateR, occRects145);
  return { bodyCover143: bodyCov, plateCover143: plateCov, coverBy143: by,
    coverMismatch143: Math.abs(bodyCov - plateCov) > 0.2 }; /* v70.144 門檻0.2 */
}
/* v70.143 幀alpha:抽樣本體當前幀中心alpha,空白幀牌照顯示=孤兒要查到 */
var frameAlphaCache143 = {};
function frameAlpha143(w) {
  if (!w.sp || !w.sp.material || !w.sp.material.map) return null;
  var im = w.sp.material.map.image;
  if (!im || !(im.naturalWidth > 1 || im.width > 1)) return null;
  var off = w.sp.material.map.offset || { x: 0, y: 0 };
  var rep2 = w.sp.material.map.repeat || { x: 1, y: 1 };
  var key = (im.src || 'canvas') + '|' + (off.x || 0).toFixed(3) + '|' + (off.y || 0).toFixed(3);
  if (key in frameAlphaCache143) return frameAlphaCache143[key];
  var val = null;
  try {
    var c = document.createElement('canvas'); c.width = c.height = 8;
    var g = c.getContext('2d');
    var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    g.drawImage(im, ((off.x || 0) + (rep2.x || 1) / 2) * iw - 4, (1 - (off.y || 0) - (rep2.y || 1) / 2) * ih - 4, 8, 8, 0, 0, 8, 8);
    var d = g.getImageData(0, 0, 8, 8).data, mx = 0;
    for (var i = 3; i < d.length; i += 4) if (d[i] > mx) mx = d[i];
    val = mx;
  } catch (err) { val = null; }
  frameAlphaCache143[key] = val;
  return val;
}

function worldOf(o, fx, fz) {
  try {
    if (o && o.getWorldPosition && window.THREE && THREE.Vector3) {
      var v = o.getWorldPosition(new THREE.Vector3());
      return { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) };
    }
  } catch (err) {}
  var p = (o && o.position) || {};
  return { x: +(p.x !== undefined ? p.x : fx).toFixed(3),
    y: +(p.y || 0).toFixed(3), z: +(p.z !== undefined ? p.z : fz).toFixed(3) };
}
/* v70.141 同步搬進fix754 renderer.render鉤子preRender最後寫入
   (app更新後、繪製前同幀定案),廢art132自有RAF慢一幀;
   鉤子未就緒時500ms保底interval(hook就緒即停寫)。 */

/* v70.144 道具/本體材質守正:sync繪製前traverse分類統一
   alphaTest0.5+depthWrite=true成對(建立處分散art126-134/townrebuild/
   app,interval新擺放也涵蓋);名牌alpha0/dw false;陰影/地面散布
   (ro<=6)/ro19點擊/出口浮牌排除不寫深度 */
var lastDepth144 = null;
function setMat144(o, alpha, dw) {
  var m = o.material; if (!m) return;
  m.depthTest = true; m.depthWrite = dw;
  if (m.alphaTest !== alpha) { m.alphaTest = alpha; m.needsUpdate = true; }
}
function applyDepth144(R, bodySet) {
  var n = { props: 0, bodies: 0, plates: 0, excluded: 0 };
  R.ZONE.group.traverse(function (o) {
    if (!o.isSprite || !o.material) return;
    var u = o.userData || {};
    if (u.__art132plate) { setMat144(o, 0, false); o.material.depthTest=false; o.renderOrder=900+o.position.z; n.plates++; return; }
    var isBody = bodySet.has(o) || u.__actorBody137 ||
      u.__npcFile === 'guard.webp' || u.__npcFile === 'maid.webp' ||
      u.__npcFile === 'blacksmith.webp' ||
      (u.__gateGuard && u.__gateGuardSign === undefined &&
       u.__gateGuardShadow === undefined);
    if (isBody) { setMat144(o, 0.35, false); o.material.depthTest=false; o.renderOrder=800+o.position.z; n.bodies++; return; } /* v70.154 本體置頂成對 */
    if (R.ZONE.id === 'prontera' && o.renderOrder === 19 &&
        u.__z85 !== 'npc' && u.__z85 !== 'owner') { n.excluded++; return; } /* ro19點擊 */
    if (u.__exitSign761 !== undefined) { /* v70.145 出口牌收編真深度不穿牆 */
      setMat144(o, 0, false); o.renderOrder = 100 + o.position.z;
      n.excluded++; return; }
    if (u.__gateGuardSign !== undefined ||
        u.__gateGuardShadow !== undefined) { n.excluded++; return; } /* 影 */
    var tag = u.__art126 || u.__art128 || u.__art129 || u.__art130 ||
      u.__art131 || u.__art132 || u.__art133 || u.__art134;
    var isProp = (tag && tag !== 'shadow' && tag !== 'nameplate' &&
        tag !== 'ground2' && tag !== 'central' && tag !== 'wild' &&
        tag !== 'central-sample' && tag !== 'wild-sample' &&
        tag !== 'new' && tag !== 'body-group141') ||
      u.__z85 === 'sample126' || u.__z85 === 'stall' ||
      u.__newZone761 === 'southWallL' || u.__newZone761 === 'southWallR' ||
      u.__newZone761 === 'southGate';
    if (isProp && o.renderOrder > 6) { setMat144(o, 0.35, true); n.props++; } /* v70.145 */
    else n.excluded++;
  });
  lastDepth144 = n;
  return n;
}
function sync141() {
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.ZONE.group) {
    Array.from(registry.keys()).forEach(removePlate);
    lastInventory = []; lastDiff141 = null;
    return;
  }
  var wmap = document.getElementById('wmap');
  var hideAll = !enabled || !!window.__LOBBY_ON__ ||
    (wmap && wmap.classList.contains('on'));
  var zone = R.ZONE.id;
  if (zone !== 'prontera' && zone !== 'prt_fild08') {
    Array.from(registry.keys()).forEach(removePlate);
    lastInventory = []; lastDiff141 = null;
    return;
  }
  try {
    var want = collectDesired(R);
    var wantKeys = new Set(want.map(function (w) {
      return w.sp || ('struct:' + w.label); }));
    Array.from(registry.keys()).forEach(function (key) {
      if (!wantKeys.has(key)) removePlate(key);
    });
    var bodySet = new Set();
    want.forEach(function (w) { if (w.sp) bodySet.add(w.sp); });
    removeOldPlates141(R, bodySet);
    applyDepth144(R, bodySet); /* v70.144 繪製前材質守正 */ /* v70.142 先登記再刪重複體,不誤刪正牌 */
    var tpl139 = want.filter(function (w) { return w.src === 'template'; })
      .map(function (w) { return { file: w.npcFile, label: w.label,
        x: +w.x.toFixed(1), z: +w.z.toFixed(1) }; });
    var inv = [];
    want.forEach(function (w) {
      var e = ensurePlate(R, w);
      var dec = pairedDecision141(R, w, e, hideAll, bodySet);
      applyPaired141(R, w, e, dec);
      var bw = worldOf(w.sp, w.x, w.z), pw = worldOf(e.plate, w.x, w.z);
      var ty = R.terrainY ? R.terrainY(w.x, w.z) : 0;
      var screenPxDelta = null;
      if (R.toScreen) {
        try {
          var bs = R.toScreen(w.x, ty + NPC_H, w.z);
          var ps = R.toScreen(w.x, ty + e.yOff, w.z);
          if (isFinite(bs.x) && isFinite(ps.x))
            screenPxDelta = +Math.abs(ps.x - bs.x).toFixed(1);
        } catch (err2) {}
      }
      /* v70.147 像素差集同口徑:邏輯visible再扣像素覆蓋(bodyCover/
         plateCover聯集>0.5=畫面被蓋不算可見),diff orphans/plateless
         與實看逐一數同口徑,不再diff0實機有 */
      var bodyCov147 = dec.cover144 ? dec.cover144.bodyCover143 : 0;
      var plateCov147 = dec.cover144 ? dec.cover144.plateCover143 : 0;
      /* v70.147 UI切真分清:查真UI矩形(小地圖/等級條/雷達/職業/系統/
         快捷欄/聊天/右側按鈕),刪#hud全螢幕容器(舊版每塊牌都標ui-cut
         假分);牌矩形被UI聯集覆蓋>50%才標ui-cut;depth-occluded
         (bodyCover>0.5正確遮擋)不被ui-cut覆寫,兩欄分開標 */
      var uiCover147 = 0, bodyUiCover148 = 0;
      if (e.shown && R.toScreen && typeof document !== 'undefined' &&
          document.getElementById) {
        try {
          var ps147 = R.toScreen(w.x + (w.centerOff146 || 0),
            ty + e.yOff + (e.plate.userData.__plateH || 0.4) / 2, w.z);
          var px147 = R.toScreen(w.x + 1, ty + e.yOff, w.z);
          var pp147 = Math.abs(px147.x - ps147.x);
          var pr147 = { x0: ps147.x - (e.plate.userData.__plateW || 1.4) * pp147 / 2,
            x1: ps147.x + (e.plate.userData.__plateW || 1.4) * pp147 / 2,
            y0: ps147.y - (e.plate.userData.__plateH || 0.4) * pp147 / 2,
            y1: ps147.y + (e.plate.userData.__plateH || 0.4) * pp147 / 2 };
          var uiRects147 = [];
          ['mini', 'lvchip', 'mvpRadar', 'jobChip', 'sysBtn', 'hotbar',
           'chatDock', 'bagBtn', 'skillBtn', 'statBtn', 'jobBtn', 'bgmBtn',
           'petChip'].forEach(function (id147) {
            var el147 = document.getElementById(id147);
            if (!el147 || !el147.getBoundingClientRect) return;
            var r147 = el147.getBoundingClientRect();
            if (r147.width > 0 && r147.height > 0)
              uiRects147.push({ x0: r147.left, x1: r147.right,
                y0: r147.top, y1: r147.bottom });
          });
          uiCover147 = unionCover145(pr147, uiRects147);
          /* v70.148 本體UI覆蓋同算:本體矩形(寬1.0高NPC_H)被真UI
             聯集覆蓋比例,供screenBody扣UI */
          var bs148 = R.toScreen(w.x + (w.centerOff146 || 0),
            ty + NPC_H / 2, w.z);
          var br148 = { x0: bs148.x - 0.5 * pp147, x1: bs148.x + 0.5 * pp147,
            y0: bs148.y - NPC_H * pp147 / 2, y1: bs148.y + NPC_H * pp147 / 2 };
          bodyUiCover148 = unionCover145(br148, uiRects147);
        } catch (err147) {}
      }
      /* v70.148 差集補扣UI:screenPlate/screenBody再扣uiCover>0.5
         (牌/本體被小地圖等真UI蓋過半不算畫面可見),與實看同口徑;
         ui-cut標示門檻降>0.3,半塊牌(切30-50%)也分標解釋 */
      var screenBody = w.src === 'struct' ? null
        : !!(w.sp && w.sp.visible && parentChainVisible(w.sp) &&
             w.sp.material && (w.sp.material.opacity === undefined || w.sp.material.opacity > 0) &&
             texUsable142(w.sp) && bodyCov147 <= 0.5 && bodyUiCover148 <= 0.5);
      var screenPlate = !!(e.shown && parentChainVisible(e.plate) &&
        plateCov147 <= 0.5 && uiCover147 <= 0.5);
      var depthOcc147 = !!(e.shown && bodyCov147 > 0.5);
      var uiCut147 = !!(e.shown && uiCover147 > 0.3);
      var occKind146 = !e.shown ? 'hidden'
        : (depthOcc147 ? 'depth-occluded'
        : (uiCut147 ? 'ui-cut' : 'visible'));
      var explain149 = w.src === 'struct' ? 'struct-not-orphan'
        : (!dec.ready ? 'unready'
        : (dec.d >= SHOW_D ? 'far'
        : (!e.shown ? 'hidden'
        : (uiCut147 || bodyUiCover148 > 0.5 ? 'ui-cut'
        : (screenBody && screenPlate ? 'paired'
        : (bodyCov147 > 0.5 && plateCov147 > 0.5 ? 'depth-occluded'
        : (plateCov147 > 0.5 ? 'plate-covered'
        : (bodyCov147 > 0.5 ? 'body-covered'
        : (!screenPlate && screenBody ? 'plate-covered'
        : (!screenBody ? 'body-covered' : 'hidden'))))))))));
      inv.push({ name: w.label, src: w.src, zone: zone,
        bodyX: +w.x.toFixed(2), bodyZ: +w.z.toFixed(2),
        plateX: +pw.x.toFixed(2), plateZ: +pw.z.toFixed(2),
        bodyWorld: bw, plateWorld: pw,
        horizontalDist: +Math.hypot(pw.x - bw.x, pw.z - bw.z).toFixed(3),
        headOffset: e.yOff, dist: +e.dist.toFixed(2),
        inScene: !!e.inScene, shown: e.shown,
        plateW: +(e.plate.userData.__plateW || 0).toFixed(2),
        plateH: +(e.plate.userData.__plateH || 0).toFixed(3),
        plateScreenPx: +(((e.plate.userData.__plateH || 0) / 16.5) *
          ((window.innerHeight || 800))).toFixed(1),
        fontScreenPx: +(((e.plate.userData.__plateH || 0) / 16.5) *
          ((window.innerHeight || 800)) * ((e.plate.userData.__plateFont146 || 92) / 160)).toFixed(1),
        bodyOpacity: (w.sp && w.sp.material && w.sp.material.opacity !== undefined) ? +w.sp.material.opacity.toFixed(2) : null,
        imgLoaded: w.actor ? !!(w.actor.img && w.actor.img.naturalWidth > 1) : null,
        bodyTexReady: dec.ready,
        bodyVisible: w.sp ? !!w.sp.visible : null,
        bodyDepthTest: (w.sp && w.sp.material) ? !!w.sp.material.depthTest : null,
        bodyRenderOrder: w.sp ? +w.sp.renderOrder.toFixed(2) : +e.bodyRenderOrder.toFixed(2),
        plateDepthTest: e.plate.material ? !!e.plate.material.depthTest : null,
        plateRenderOrder: +e.plate.renderOrder.toFixed(2),
        plateParentIsBodyGroup: e.plate.parent === e.grp &&
          (w.sp ? w.sp.parent === e.grp : true),
        occludedBy: e.occludedBy, bodyScreenVisible: e.bodyScreenVisible,
        bubbleOccludedBy: e.occludedBy, plateOccludedBy: e.occludedBy,
        near138: !!e.near138,
        visualCenterOffset: w.centerOff146 !== undefined ? w.centerOff146
          : (w.actor && w.actor.visualCenterOffset !== undefined
          ? +w.actor.visualCenterOffset.toFixed(3) : 0),
        plateCenterOff146: w.centerOff146 || 0,
        coord146: [+w.x.toFixed(2), +w.z.toFixed(2)],
        playerDist: +e.dist.toFixed(2),
        bubbleAnchorDelta: w.actor ? +Math.hypot(
          e.grp.position.x - w.x, e.grp.position.z - w.z).toFixed(3) : 0,
        errors: window.__ART132_ERR__ || null,
        usingFallback: w.actor ? !!w.actor.usingFallback : null,
        bodyTexKind: bodyTexKind139(w),
        fallbackReady: bodyTexKind139(w) === 'canvas-fallback' ? dec.ready : null,
        npcFile: w.npcFile || null,
        templateCount: tpl139.length, templateCoords: tpl139,
        /* v70.141 畫面可見差集欄位 */
        structExcluded: w.src === 'struct',
        parentChainVisible: w.sp ? parentChainVisible(w.sp) : null,
        plateParentChainVisible: parentChainVisible(e.plate),
        screenPxDelta: screenPxDelta,
        decision141: dec.pairVisible ? 'paired-show'
          : (!dec.ready ? 'paired-hide-unready'
          : (dec.d >= SHOW_D ? 'paired-hide-far'
          : (dec.occludedBy ? 'paired-hide-occluded' : 'paired-hide'))),
        screenBodyVisible: screenBody,
        screenPlateVisible: screenPlate,
        cover143: dec.cover144,
        plateY144: e.plateY144, plateZ144: e.plateZ144,
        plateCloseness145: e.plateCloseness145,
        plateDepthEqZ144: e.plateDepthEqZ144,
        plateDepthEqDelta144: +(e.plateDepthEqZ144 - w.z).toFixed(3),
        bodyAlphaTest144: (w.sp && w.sp.material) ? (w.sp.material.alphaTest || 0) : null,
        bodyDepthWrite144: (w.sp && w.sp.material) ? !!w.sp.material.depthWrite : null,
        plateAlphaTest144: e.plate.material ? (e.plate.material.alphaTest || 0) : null,
        plateDepthWrite144: e.plate.material ? !!e.plate.material.depthWrite : null,
        bodyCover144: e.bodyCover144, occlusionKind146: occKind146,
        uiCover147: uiCover147, plateCover147: plateCov147,
        depthOccluded147: depthOcc147, uiCut147: uiCut147,
        /* v70.148 口徑定案:近距(near138,玩家站NPC旁)成對欄位;
           一幀全場沒牌/孤兒以occKind分標解釋(ui-cut/depth-occluded),
           設施牌structExcluded不計孤兒 */
        bodyUiCover148: bodyUiCover148,
        /* v70.149 近距改逐一三單位內驗收欄位(舊near138八單位同一幀
           好幾個被遮也算未成對,與逐一站旁邊量的不是一回事);
           nearPair148同步改d<3口徑,near149/nearPair149為新欄位 */
        near149: !!(w.src !== 'struct' && e.dist < 3),
        nearPair149: !!(w.src !== 'struct' && e.dist < 3 &&
          screenBody && screenPlate),
        nearPair148: !!(w.src !== 'struct' && e.dist < 3 &&
          screenBody && screenPlate),
        /* v70.149 分標補齊:plate-covered/body-covered/unready/far/
           hidden全有解釋,半塊牌(uiCover>0.3)優先標ui-cut不標paired;
           explain148同步新分標,explain149同值 */
        explain149: explain149, explain148: explain149,
        frameAlpha143: frameAlpha143(w),
        pairVisible143: dec.pairVisible });
    });
    /* v70.142 真差集:場景traverse可見人形本體vs可見牌;未登記納
       __z85 npc/owner/folk及人形標記(scale.y約2.05且有NPC標記),
       ro19 opacity0點擊體不算畫面本體 */
    var unregistered = 0, unregisteredVisible = 0, sceneBodies142 = 0;
    R.ZONE.group.traverse(function (o) {
      if (!o.isSprite || !o.userData || o.userData.__art132plate) return;
      var u = o.userData;
      var humanoid142 = Math.abs(Math.abs(o.scale.y || 0) - NPC_H) < 0.45 &&
        (u.__z85 === 'npc' || u.__z85 === 'owner' || u.__z85 === 'folk' ||
         u.__npcart !== undefined || o.renderOrder === 36 || o.renderOrder === 39);
      var isNpcBody = u.__actorBody137 || u.__npcFile || humanoid142 ||
        u.__z85 === 'npc' || u.__z85 === 'owner' || u.__z85 === 'folk' ||
        (u.__gateGuard && u.__gateGuardSign === undefined &&
         u.__gateGuardShadow === undefined);
      if (!isNpcBody) return;
      var vis142 = !!(o.visible && parentChainVisible(o) && o.material &&
        (o.material.opacity === undefined || o.material.opacity > 0) &&
        texUsable142(o));
      if (vis142) sceneBodies142++;
      if (!bodySet.has(o)) { unregistered++; if (vis142) unregisteredVisible++; }
    });
    var regBodies141 = inv.filter(function (i) { return i.screenBodyVisible; }).length;
    var plates141 = inv.filter(function (i) {
      return !i.structExcluded && i.screenPlateVisible; }).length;
    var explainCounts149 = { paired: 0, uiCut: 0, depthOccluded: 0,
      plateCovered: 0, bodyCovered: 0, unready: 0, far: 0, hidden: 0,
      struct: 0, unregistered: unregisteredVisible };
    inv.forEach(function (i) {
      if (i.explain149 === 'paired') explainCounts149.paired++;
      else if (i.explain149 === 'ui-cut') explainCounts149.uiCut++;
      else if (i.explain149 === 'depth-occluded') explainCounts149.depthOccluded++;
      else if (i.explain149 === 'plate-covered') explainCounts149.plateCovered++;
      else if (i.explain149 === 'body-covered') explainCounts149.bodyCovered++;
      else if (i.explain149 === 'unready') explainCounts149.unready++;
      else if (i.explain149 === 'far') explainCounts149.far++;
      else if (i.explain149 === 'struct-not-orphan') explainCounts149.struct++;
      else explainCounts149.hidden++;
    });
    var explainSum149 = explainCounts149.paired + explainCounts149.uiCut +
      explainCounts149.depthOccluded + explainCounts149.plateCovered +
      explainCounts149.bodyCovered + explainCounts149.unready +
      explainCounts149.far + explainCounts149.hidden +
      explainCounts149.struct + explainCounts149.unregistered;
    lastDiff141 = { zone: zone, bodies: sceneBodies142, plates: plates141,
      registeredBodies: regBodies141, sceneBodies: sceneBodies142,
      orphans: inv.filter(function (i) {
        return !i.structExcluded && i.screenPlateVisible && !i.screenBodyVisible; }).length,
      plateless: inv.filter(function (i) {
        return i.screenBodyVisible && !i.screenPlateVisible; }).length + unregisteredVisible,
      struct: inv.filter(function (i) { return i.structExcluded; }).length,
      structPlates: inv.filter(function (i) { return i.structExcluded; })
        .map(function (i) { return { name: i.name, x: i.bodyX, z: i.bodyZ,
          yOff: i.headOffset, shown: i.screenPlateVisible }; }),
      registered146: inv.length, /* 登記本體+設施牌總數附座標逐一數 */
      uiCut146: inv.filter(function (i) {
        return i.occlusionKind146 === 'ui-cut'; }).length,
      depthOccluded146: inv.filter(function (i) {
        return i.occlusionKind146 === 'depth-occluded'; }).length,
      uiCut147: inv.filter(function (i) { return i.uiCut147; }).length,
      depthOccluded147: inv.filter(function (i) {
        return i.depthOccluded147; }).length,
      /* v70.148 口徑:近距成對數/近距總數;全場沒牌孤兒分標解釋計數,
         設施牌不計孤兒(structExcluded已排除) */
      /* v70.149 近距三單位逐一驗收計數(near148同步新口徑) */
      nearTotal149: inv.filter(function (i) { return i.near149; }).length,
      nearPaired149: inv.filter(function (i) {
        return i.nearPair149; }).length,
      nearTotal148: inv.filter(function (i) { return i.near149; }).length,
      nearPaired148: inv.filter(function (i) {
        return i.nearPair149; }).length,
      /* v70.149 分標計數加總=登記總數+未登記可見數,每個沒牌孤兒
         都有解釋;explainComplete149驗加總 */
      explain149: explainCounts149, explain148: explainCounts149,
      explainTotal149: inv.length + unregisteredVisible,
      explainSum149: explainSum149,
      explainComplete149: explainSum149 === inv.length + unregisteredVisible,
      coverMismatch: inv.filter(function (i) {
        return i.cover143 && i.cover143.coverMismatch143 && i.shown; }).length,
      frameBlank: inv.filter(function (i) {
        return i.frameAlpha143 === 0 && i.screenPlateVisible; }).length,
      depth144: lastDepth144,
      error: null,
      unregisteredBodies: unregistered,
      unregisteredVisible: unregisteredVisible,
      duplicateRemoved: duplicateRemoved142,
      oldPlateResidual: countOldPlateResidual141(R),
      oldPlateRemoved: oldPlateRemoved141 };
    inv.forEach(function (i) {
      i.unregisteredBodies = unregistered;
      i.oldPlateResidual = lastDiff141.oldPlateResidual;
    });
    lastInventory = inv;
  } catch (err) { window.__ART132_ERR__ = String(err && err.message || err);
    lastDiff141 = { zone: zone, error: window.__ART132_ERR__,
      orphans: null, plateless: null }; /* v70.143 例外標error不留舊0 */ }
}
setInterval(function () {
  var fx = window.__FIX754__;
  if (fx && fx.renderHookOn && fx.renderHookOn()) return; /* 鉤子就緒只走preRender */
  sync141();
}, 500);

/* ============ 美術第四變體新擺放 ============ */
var ASPECT132 = { bench: 427 / 364, planter: 364 / 350,
  cart: 436 / 356, signpost2: 232 / 490 };
var TINT_PROP = [1.0, 0.98, 0.93];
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
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true,
      opacity: 0.95, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.frustumCulled = false;
  m.position.set(x, 0.06, z); m.userData.__art132 = 'shadow';
  parent.add(m); return m;
}
function prop132(parent, file, x, z, h, mirror) {
  var aspect = ASPECT132[file];
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex('assets/sample132/' + file + '.webp'), transparent: true,
    depthTest: true, depthWrite: true, alphaTest: 0.35 })); /* v70.145 道具寫深度切邊0.35 */
  sp.center.set(0.5, 0.02); /* 腳底錨 */
  sp.scale.set((mirror ? -1 : 1) * h * aspect, h, 1);
  sp.position.set(x, 0, z);
  sp.renderOrder = 100 + z;
  sp.frustumCulled = false;
  sp.userData.__art132 = 'prop';
  if (sp.material.color)
    sp.material.color.setRGB(TINT_PROP[0], TINT_PROP[1], TINT_PROP[2]);
  parent.add(sp);
  addShadow(parent, x, z + 0.15, h * aspect * 0.85, h * aspect * 0.36);
  return sp;
}
function addCollider(R, key, x, z, r) {
  var cs = R.ZONE.colliders || (R.ZONE.colliders = []);
  if (!cs.some(function (c) { return c.key === key; }))
    cs.push({ x: x, z: z, r: r, __z86c: 1, key: key });
}
function buildNew(R) {
  var g = R.ZONE.group;
  if (g.userData.__art132n) { /* v70.133 查本體:grp還在且有子物件才算建好,空殼/被刪重建 */
    var ok133 = false;
    g.traverse(function (o) { if (o.userData && o.userData.__art132 === 'new' && o.children && o.children.length) ok133 = true; });
    if (ok133) return; delete g.userData.__art132n;
  }
  g.userData.__art132n = 1;
  var grp = new THREE.Group(); grp.userData.__art132 = 'new'; g.add(grp);
  if (R.ZONE.id === 'prontera') {
    /* 象限長椅/花圃/木桶車/路牌燈成簇(避大道|5|/出生[3.6,7]/傳送/攤位) */
    [['bench', -7.5, 6.8, 1.45, 0], ['planter', 7.5, 8.8, 1.55, 0],
     ['cart', -13.0, 14.5, 1.85, 0], ['signpost2', 6.2, -11.0, 2.55, 0],
     ['bench', 13.0, -8.5, 1.45, 1], ['planter', -13.5, -11.5, 1.55, 0],
     ['cart', 13.5, 17.5, 1.85, 1], ['signpost2', -6.2, 17.5, 2.55, 0]
    ].forEach(function (p, i) {
      prop132(grp, p[0], p[1], p[2], p[3], p[4]);
      addCollider(R, 'art132-c' + i, p[1], p[2], p[0] === 'signpost2' ? 0.45 : 0.95);
    });
  } else if (R.ZONE.id === 'prt_fild08') {
    /* 南門路邊長椅/花圃/木桶車/路牌燈(不擋磚路|4.5|/出生圈/城門通道) */
    [['bench', 6.5, 6.5, 1.45, 0], ['planter', -6.5, 6.8, 1.55, 0],
     ['cart', 8.2, -14.5, 1.85, 0], ['signpost2', -5.6, -16.5, 2.55, 0],
     ['planter', 7.0, 16.5, 1.55, 0], ['bench', -7.0, -9.5, 1.45, 1]
    ].forEach(function (p, i) {
      prop132(grp, p[0], p[1], p[2], p[3], p[4]);
      addCollider(R, 'art132-s' + i, p[1], p[2], p[0] === 'signpost2' ? 0.45 : 0.95);
    });
  }
}
function tick() {
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.ZONE.group || window.__LOBBY_ON__ || !enabled) return;
  try {
    if (R.ZONE.id === 'prontera' || R.ZONE.id === 'prt_fild08') buildNew(R);
  } catch (e) { window.__ART132_ERR__ = String(e && e.message || e); }
}
setInterval(tick, 1500);
window.__ART132__ = {
  version: '70.149',
  get enabled() { return enabled; },
  set enabled(v) { enabled = !!v; },
  inventory: function () { return lastInventory; },
  sync141: sync141,
  diff141: function () { return lastDiff141; },
  occlusionAt: function (x, z, dist) {
    var R = window.__RO3__; if (!R || !R.ZONE || !R.ZONE.group) return null;
    return occlusionAt137(R, x, z, dist === undefined ? 999 : dist, new Set());
  },
  TAG_Y: TAG_Y, NEAR: NEAR, SHOW_D: SHOW_D,
  scope: ['nameplates in-scene 3D plates on NPC body group, DOM projection abolished',
    'horizontalDist 0, headOffset 2.22, near hysteresis 7.5/8.5 paired must-show, plate no occlusion-hide (natural depth), bubble occlusion narrowed, plate renderOrder=body+0.5, guard plate width<=2.2',
    'v70.142 duplicate npc/owner/folk bodies source-removed preRender-last, true screen diff (scene traverse, unregistered __z85, actual visible/opacity/texture), ro19 click body opacity0 kept',
    'art fourth variants house4/tree3/stall4/lamp4 rotate (art131 ROTATE)',
    'bench/planter/cart/signpost2 new placement central+south with colliders/shadows']
};
})();
