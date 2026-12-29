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
   可回退 enabled=false(名牌與新擺放停用,DOM 名牌不復活)。 */
(function () {
'use strict';
if (window.__ART132__) return;
var V = '?v=839';
var enabled = true;
var NPC_H = 2.05, TAG_Y = 2.22; /* 2.22 固定頭頂偏移 */
var NEAR = 8, SHOW_D = 34, FADE_D = 18;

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
  g.fillStyle = 'rgba(24,30,22,0.45)'; /* v70.135 底更透,不成黑條 */
  var r = 34;
  g.beginPath();
  g.moveTo(10 + r, 18); g.arcTo(630, 18, 630, 142, r); g.arcTo(630, 142, 10, 142, r);
  g.arcTo(10, 142, 10, 18, r); g.arcTo(10, 18, 630, 18, r); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(217,180,90,0.85)'; g.lineWidth = 5; g.stroke();
  g.font = '900 76px "Noto Sans TC","Microsoft YaHei",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; /* v70.135 描邊變細不吃白字 */ g.strokeStyle = 'rgba(43,33,24,0.92)';
  g.strokeText(label, 320, 84);
  g.fillStyle = color;
  g.fillText(label, 320, 84);
  var t = new THREE.CanvasTexture(c);
  t.anisotropy = 16; t.generateMipmaps = false; /* v70.135 關mipmap縮小模糊,小字不被平均掉 */
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  plateTexCache[key] = t;
  return t;
}
function plateWidth(label) { /* v70.135 牌面放大到字可讀:居民2字寬2.04,字高估算>=10px */
  /* v70.138 守衛6字牌寬上限2.2(原2.6近本體2倍寬放大偏感),字高仍>=10px */
  var cap = label === '普隆德拉守衛' ? 2.2 : 2.6;
  return Math.max(2.0, Math.min(cap, 1.6 + label.length * 0.22));
}
/* v70.138 距離遲滯:進近距<7.5、出近距>8.5,邊界8附近不閃;
   holder=牌entry/模板userData/actor,本體與牌各自同規則同門檻 */
function nearHyst138(holder, d) {
  if (holder.__near138 === undefined) holder.__near138 = d <= NEAR;
  else if (holder.__near138 && d > 8.5) holder.__near138 = false;
  else if (!holder.__near138 && d < 7.5) holder.__near138 = true;
  return holder.__near138;
}

/* registry: key -> {grp, plate, label, src, zone, getPos, bodyX, bodyZ, dist, shown} */
var registry = {};
var lastInventory = [];
function ensurePlate(R, key, label, color, src, parent) {
  var e = registry[key];
  /* v70.137 名牌掛本體群組:central actor.grp / 模板城門本體parent /
     設施zone群組;空殼或parent換了重建自癒 */
  parent = parent || R.ZONE.group;
  if (e && e.plate.parent === e.grp && e.grp.parent === parent &&
      inCurrentGroup(R, e.grp)) return e;
  if (e) removePlate(key);
  var grp = new THREE.Group();
  grp.userData.__art132 = 'nameplate-group';
  grp.frustumCulled = false;
  var w = plateWidth(label);
  var plate = new THREE.Sprite(new THREE.SpriteMaterial({
    map: plateTex(label, color), transparent: true,
    depthTest: true, depthWrite: false, opacity: 1 })); /* v70.135 近距<=8 syncPlate 切false站旁必顯,遠距true不穿牆 */
  plate.center.set(0.5, 0); /* 底錨貼頭頂偏移,不壓頭 */
  plate.scale.set(w, w * 0.27, 1); /* v70.135 高比0.27字可讀 */
  plate.userData.__plateW = w; plate.userData.__plateH = w * 0.27;
  plate.position.set(0, 0, 0); /* group 原點=本體座標+頭頂偏移,水平偏移0 */
  plate.frustumCulled = false;
  plate.userData.__art132plate = 1; plate.userData.__art132 = 'nameplate';
  grp.add(plate);
  parent.add(grp);
  e = registry[key] = { grp: grp, plate: plate, label: label, src: src,
    zone: R.ZONE.id, bodyX: 0, bodyZ: 0, dist: 0, shown: false, parent: parent };
  return e;
}
function removePlate(key) {
  var e = registry[key];
  if (!e) return;
  if (e.grp.parent) e.grp.parent.remove(e.grp);
  if (e.plate.material) e.plate.material.dispose(); /* 貼圖快取共用不 dispose */
  delete registry[key];
}
function fadeOf(d) {
  return d <= FADE_D ? 1 : Math.max(0.55, 1 - (d - FADE_D) / (SHOW_D - FADE_D) * 0.45);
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
      rects.push({ key: 'tree' + i, x0: t[0] - 0.9 * t[2], x1: t[0] + 0.9 * t[2],
        z0: t[1] - 0.9 * t[2], z1: t[1] + 0.9 * t[2], h: 4.5 * t[2] });
    });
  } catch (err) {}
  return rects;
}
function collectOccluders137(R, bodySet) {
  var now = Date.now();
  if (occCache137.zone === R.ZONE.id && now - occCache137.t < 250)
    return occCache137;
  var props = [], rects = [];
  R.ZONE.group.traverse(function (o) {
    if (!o.isSprite || !o.visible || bodySet.has(o)) return;
    if (o.userData && (o.userData.__art132plate || o.userData.__actorBody137)) return;
    var h = Math.abs(o.scale.y || 0), w = Math.abs(o.scale.x || 0);
    if (h <= TAG_Y || o.renderOrder <= 6) return; /* v70.138 高>牌高2.22才可能遮泡泡 */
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
  return occCache137;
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
function syncPlate(R, e, x, z, hideAll, yOff, bodyReady, occludedBy) {
  var ty = R.terrainY ? R.terrainY(x, z) : 0;
  e.yOff = (yOff === undefined ? TAG_Y : yOff);
  e.grp.position.set(x, ty + e.yOff, z); /* 與本體同 x/z,水平距離恆0 */
  var d = (R.player && R.player.pos)
    ? Math.hypot(x - R.player.pos.x, z - R.player.pos.z) : 0;
  /* v70.137 牌renderOrder=本體+0.5(近320.5+z/遠100.5+z),廢400+z置頂;
     v70.138 近/遠以遲滯判定(進7.5出8.5),邊界不閃 */
  e.near138 = nearHyst138(e, d);
  e.bodyRenderOrder = (e.near138 ? 320 : 100) + z;
  e.plate.renderOrder = e.bodyRenderOrder + 0.5;
  e.bodyX = x; e.bodyZ = z; e.dist = d;
  e.inScene = e.plate.parent === e.grp && inCurrentGroup(R, e.grp);
  e.bodyTexReady = bodyReady !== false;
  e.occludedBy = occludedBy || null; /* v70.138 僅供泡泡,不藏名牌 */
  e.bodyScreenVisible = e.bodyTexReady && !e.occludedBy;
  /* v70.138 名牌取消遮擋隱藏:shown只看就緒,遮擋靠renderOrder
     本體+0.5+遠距depthTest自然蓋牌,不再有本體沒牌 */
  e.shown = e.inScene && !hideAll && d < SHOW_D && e.bodyTexReady;
  e.plate.visible = e.shown;
  if (e.plate.material) {
    e.plate.material.opacity = e.near138 ? 1 : fadeOf(d);
    e.plate.material.depthTest = !e.near138; /* 近距站旁必顯示,遠距自然遮擋 */
  }
}
function inCurrentGroup(R, sp) {
  var o = sp;
  while (o) { if (o === R.ZONE.group) return true; o = o.parent; }
  return false;
}

/* 既有場景名牌退場(app 功能牌/城門守衛 sign):opacity=0 持久,
   其他模組只寫 visible/scale/position 不寫 opacity,不會復活雙牌 */
function retireOldPlates(R) {
  R.ZONE.group.traverse(function (o) {
    if (!o.isSprite || !o.userData || o.userData.__art132plate) return;
    var u = o.userData;
    var isPlate = u.__z85 === 'plate' || u.__gateGuardSign !== undefined ||
      (typeof u.geffenProp === 'string' && u.geffenProp.indexOf('npctag') === 0) ||
      ((o.renderOrder === 21 || o.renderOrder === 38) && Math.abs(o.scale.y) < 1.5);
    if (!isPlate) return;
    o.visible = false;
    if (o.material) o.material.opacity = 0;
  });
}

var FUNC_LABEL = { kapra: '卡普拉職員', blacksmith: '忽克連鐵匠' };
var OWNER_LABEL = { '-8.8': '委託人艾蓮', '5.4': '雜貨商人', '7.6': '每日商人' };
/* v70.134 設施牌移正錨實際建築:委託板屋頂頂2.9/旅館建築中心(-10,-2.2)屋簷上/
   副本入口拱門屋頂4.62上;舊旅館牌偏建築中心2.4、委託板牌壓板面、入口牌懸拱門內 */
var STRUCT = [['委託板', -5.4, 12.0, 2.98], ['旅館', -10.0, -2.2, 4.85], ['副本入口', 0, 16.5, 4.78]];

function collectDesired(R) {
  var want = {}; /* key -> {label,color,src,x,z} */
  var zone = R.ZONE.id;
  if (zone === 'prontera') {
    var C = window.__CENTRAL__;
    var npcPart = C && C.part ? C.part('npc') : null;
    var actors = (npcPart && npcPart.actors) ? (npcPart.actors() || []) : [];
    actors.forEach(function (a, i) {
      if (!a || !a.sp || !inCurrentGroup(R, a.sp)) return;
      var label, color = '#ffffff', src = a.kind;
      if (a.kind === 'func') {
        label = a.single ? '巴基力轉生使者' : (FUNC_LABEL[a.sheet] || a.sheet);
        color = '#ffe9a0';
      } else if (a.kind === 'owner') {
        label = OWNER_LABEL[String(a.x)] || '商人'; color = '#ffe9b0';
      } else if (a.kind === 'guard') {
        label = '普隆德拉守衛'; color = '#bfe3ff';
      } else {
        label = '居民';
      }
      want['actor:' + a.kind + ':' + i + ':' + (a.sheet || a.single || '')] =
        { label: label, color: color, src: src, x: a.sp.position.x, z: a.sp.position.z, sp: a.sp, actor: a };
    });
    STRUCT.forEach(function (s) {
      want['struct:' + s[0]] = { label: s[0], color: '#ffe9b0', src: 'struct', x: s[1], z: s[2], yOff: s[3] };
    });
  }
  if (zone === 'prontera' || zone === 'prt_fild08') {
    /* v70.139 模板收集改直接traverse場景__npcFile本體(建立時登記,
       art126/128),不依賴art129 tags掃描時機:舊路徑buildCentral只等
       grp128、跑完設旗永不重掃,grp126樣張女僕(12.6,10.5)/鐵匠
       (14.2,10.5)晚建就永不登記=恰2本體沒牌(冷載入競態約一成)。
       key=file+座標穩定,不隨登記順序/時機變。 */
    var TPL_LABEL139 = { 'guard.webp': '守衛', 'maid.webp': '女僕',
      'blacksmith.webp': '鐵匠' };
    R.ZONE.group.traverse(function (sp) {
      if (!sp.isSprite || !sp.userData) return;
      var file = sp.userData.__npcFile;
      if (!file || !TPL_LABEL139[file]) return;
      var label = TPL_LABEL139[file];
      want['template:' + file + ':' +
        sp.position.x.toFixed(1) + ',' + sp.position.z.toFixed(1)] =
        { label: label, color: '#fff3d6', src: 'template', yOff: 2.12, /* 模板頭頂2.027+間隙0.09 */
          x: sp.position.x, z: sp.position.z, sp: sp, npcFile: file };
      /* 模板 NPC 本體統一:精確高2.05/腳底錨/暖午光 tint */
      if (Math.abs(Math.abs(sp.scale.y) - NPC_H) > 0.01)
        sp.scale.y = NPC_H;
      sp.center.set(0.5, 0.02);
      if (sp.material && sp.material.color)
        sp.material.color.setRGB(1.0, 0.98, 0.93);
    });
  }
  if (zone === 'prt_fild08') {
    var guards = [];
    R.ZONE.group.traverse(function (o) {
      if (o.isSprite && o.userData && o.userData.__gateGuard &&
          o.userData.__gateGuardSign === undefined &&
          o.userData.__gateGuardShadow === undefined) guards.push(o);
    });
    guards.forEach(function (sp, i) {
      want['gateGuard:' + i] = { label: '普隆德拉守衛', color: '#bfe3ff',
        src: 'gateGuard', x: sp.position.x, z: sp.position.z, sp: sp };
    });
  }
  return want;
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
function plateTick() {
  requestAnimationFrame(plateTick);
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.ZONE.group) {
    Object.keys(registry).forEach(removePlate);
    lastInventory = [];
    return;
  }
  var wmap = document.getElementById('wmap');
  var hideAll = !enabled || !!window.__LOBBY_ON__ ||
    (wmap && wmap.classList.contains('on'));
  var zone = R.ZONE.id;
  if (zone !== 'prontera' && zone !== 'prt_fild08') {
    Object.keys(registry).forEach(removePlate); /* 切圖清理不殘留 */
    lastInventory = [];
    return;
  }
  try {
    retireOldPlates(R);
    var want = collectDesired(R);
    Object.keys(registry).forEach(function (key) {
      if (!want[key]) removePlate(key);
    });
    var inv = [];
    var bodySet137 = new Set();
    Object.keys(want).forEach(function (k2) { if (want[k2].sp) bodySet137.add(want[k2].sp); });
    /* v70.139 inventory補模板筆數座標(中央應6/南門應4,少哪個座標即定因) */
    var tpl139 = Object.keys(want).filter(function (k3) {
      return want[k3].src === 'template'; }).map(function (k3) {
      return { file: want[k3].npcFile, label: want[k3].label,
        x: +want[k3].x.toFixed(1), z: +want[k3].z.toFixed(1) }; });
    Object.keys(want).forEach(function (key) {
      var w = want[key];
      var parent137 = (w.actor && w.actor.grp) ||
        (w.sp && w.sp.parent) || R.ZONE.group;
      var e = ensurePlate(R, key, w.label, w.color, w.src, parent137);
      e.zone = zone;
      var br136 = bodyReady136(w);
      /* v70.136 模板/城門本體近距與牌同depthTest=false+320+z成對必顯,
         遠距同true+100+z成對被遮(central本體在npc.js同政策) */
      if (w.sp && !w.actor && w.sp.material) {
        var pd136 = (R.player && R.player.pos)
          ? Math.hypot(w.x - R.player.pos.x, w.z - R.player.pos.z) : 999;
        var tn138 = nearHyst138(w.sp.userData, pd136); /* v70.138 遲滯同牌 */
        w.sp.material.depthTest = !tn138;
        w.sp.renderOrder = (tn138 ? 320 : 100) + w.z;
        w.sp.visible = br136;
      }
      var pd137 = (R.player && R.player.pos)
        ? Math.hypot(w.x - R.player.pos.x, w.z - R.player.pos.z) : 999;
      var occ137 = w.src === 'struct' ? null
        : occlusionAt137(R, w.x, w.z, pd137, bodySet137);
      if (w.actor) { w.actor.occludedBy = occ137;
        w.actor.bodyScreenVisible = br136 && !occ137; }
      if (w.sp && w.sp.userData) w.sp.userData.__occludedBy137 = occ137;
      syncPlate(R, e, w.x, w.z, hideAll, w.yOff, br136, occ137);
      /* v70.134 inventory 說實話:bodyWorld 取本體 sprite 世界座標,
         plateWorld 取名牌群組世界座標,水平距以兩者對照,不只報錨點自洽 */
      var bw = worldOf(w.sp, w.x, w.z), pw = worldOf(e.grp, e.grp.position.x, e.grp.position.z);
      inv.push({ name: w.label, src: w.src, zone: zone,
        bodyX: +w.x.toFixed(2), bodyZ: +w.z.toFixed(2),
        plateX: +e.grp.position.x.toFixed(2), plateZ: +e.grp.position.z.toFixed(2),
        bodyWorld: bw, plateWorld: pw,
        horizontalDist: +Math.hypot(pw.x - bw.x, pw.z - bw.z).toFixed(3),
        headOffset: e.yOff, dist: +e.dist.toFixed(2), inScene: !!e.inScene, shown: e.shown,
        plateW: +(e.plate.userData.__plateW || 0).toFixed(2),
        plateH: +(e.plate.userData.__plateH || 0).toFixed(3),
        plateScreenPx: +(((e.plate.userData.__plateH || 0) / 16.5) *
          ((window.innerHeight || 800))).toFixed(1),
        fontScreenPx: +(((e.plate.userData.__plateH || 0) / 16.5) *
          ((window.innerHeight || 800)) * 76 / 160).toFixed(1),
        bodyOpacity: (w.sp && w.sp.material && w.sp.material.opacity !== undefined) ? +w.sp.material.opacity.toFixed(2) : null,
        imgLoaded: w.actor ? !!(w.actor.img && w.actor.img.naturalWidth > 1) : null,
        bodyTexReady: br136,
        /* v70.137 inventory說實話:畫面配對欄位,不只邏輯配對 */
        bodyVisible: w.sp ? !!w.sp.visible : null,
        bodyDepthTest: (w.sp && w.sp.material) ? !!w.sp.material.depthTest : null,
        bodyRenderOrder: w.sp ? +w.sp.renderOrder.toFixed(2) : +e.bodyRenderOrder.toFixed(2),
        plateDepthTest: e.plate.material ? !!e.plate.material.depthTest : null,
        plateRenderOrder: +e.plate.renderOrder.toFixed(2),
        plateParentIsBodyGroup: !!(w.actor ? e.grp.parent === w.actor.grp
          : (w.sp ? e.grp.parent === w.sp.parent : e.grp.parent === R.ZONE.group)),
        occludedBy: e.occludedBy, bodyScreenVisible: e.bodyScreenVisible,
        bubbleOccludedBy: e.occludedBy, plateOccludedBy: null,
        near138: !!e.near138,
        visualCenterOffset: w.actor && w.actor.visualCenterOffset !== undefined
          ? +w.actor.visualCenterOffset.toFixed(3) : 0,
        playerDist: +e.dist.toFixed(2),
        bubbleAnchorDelta: w.actor ? +Math.hypot(
          w.actor.sp.position.x - w.x, w.actor.sp.position.z - w.z).toFixed(3) : 0,
        errors: window.__ART132_ERR__ || null,
        usingFallback: w.actor ? !!w.actor.usingFallback : null,
        /* v70.139 保底就緒狀態+模板筆數座標 */
        bodyTexKind: bodyTexKind139(w),
        fallbackReady: bodyTexKind139(w) === 'canvas-fallback' ? br136 : null,
        npcFile: w.npcFile || null,
        templateCount: tpl139.length, templateCoords: tpl139 });
    });
    lastInventory = inv;
  } catch (err) { window.__ART132_ERR__ = String(err && err.message || err); }
}
requestAnimationFrame(plateTick);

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
    depthTest: true, depthWrite: false }));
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
setInterval(tick, 500);
window.__ART132__ = {
  version: '70.139',
  get enabled() { return enabled; },
  set enabled(v) { enabled = !!v; },
  inventory: function () { return lastInventory; },
  occlusionAt: function (x, z, dist) {
    var R = window.__RO3__; if (!R || !R.ZONE || !R.ZONE.group) return null;
    return occlusionAt137(R, x, z, dist === undefined ? 999 : dist, new Set());
  },
  TAG_Y: TAG_Y, NEAR: NEAR, SHOW_D: SHOW_D,
  scope: ['nameplates in-scene 3D plates on NPC body group, DOM projection abolished',
    'horizontalDist 0, headOffset 2.22, near hysteresis 7.5/8.5 paired must-show, plate no occlusion-hide (natural depth), bubble occlusion narrowed, plate renderOrder=body+0.5, guard plate width<=2.2',
    'central func3+owner3+folk12+guard2+template13+struct3, south template4+gateGuard2',
    'art fourth variants house4/tree3/stall4/lamp4 rotate (art131 ROTATE)',
    'bench/planter/cart/signpost2 new placement central+south with colliders/shadows']
};
})();
