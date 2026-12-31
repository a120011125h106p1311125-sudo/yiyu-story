/* ART130 v70.130:NPC名牌補齊全部+美術統一(色盤/尺寸表/接觸陰影/打散)
   名牌根因(v70.129 毛毛查驗:NPC名牌多數沒有):
   - 中央居民12+衛兵2(townplus addFolk)根本沒建名牌,central
     actor 也只畫本體——這是「多數沒有」主體,art129 只補模板NPC。
   - 功能NPC plusTag 錨點在攤位座標,老闆本體在攤前+1.35,
     名牌與本體錯位;tagOcclusion 還會把部分 plusTag 藏掉。
   - 各來源名牌樣式/錨高/淡出不一致(plusTag/模板DOM/3D牌)。
   修法:居民/衛兵補 DOM 名牌跟隨 folk 座標;plusTag 統一錨
   2.05頭頂+0.17、距離<34顯示18~34漸淡(與怪一致)、不被遮擋藏;
   功能/守衛3D牌守正可見;名牌字體描邊陰影統一。
   美術:尺寸表 snap(±3%位置種子微差保留打散不亂比例)、
   色盤統一暖色調乘算(取代art129逐件隨機色差)、接觸陰影
   統一錨腳底/濃度、地面第二層打散破重複磚。生圖母檔不動,
   不疊程序剪影描邊(避免貼紙感,描邊沿用母檔深棕線+名牌描邊)。
   可回退 enabled=false。 */
(function () {
'use strict';
if (window.__ART130__) return;
var V = '?v=830';
var enabled = true;
var NPC_H = 2.05, TAG_Y = NPC_H + 0.17;

/* ---- 尺寸表(世界單位,內容高;±3%種子微差) ---- */
var SIZE = {
  'house.webp': 7.2, 'house2.webp': 7.2, 'tree.webp': 5.2, 'pine.webp': 5.2,
  'wtree.webp': 5.6, 'stall.webp': 3.6, 'stall2.webp': 3.6,
  'lamp.webp': 3.4, 'lamp2.webp': 3.4, 'fountain.webp': 3.4, 'well.webp': 3.1,
  'guard.webp': NPC_H, 'maid.webp': NPC_H, 'blacksmith.webp': NPC_H,
  'bush.webp': 2.0, 'boulder.webp': 2.2, 'fence.webp': 2.0, 'signpost.webp': 2.6
};
/* ---- 統一色盤:暖午光乘算,全類同一光源方向感 ---- */
var TINT = {
  prop: [1.0, 0.98, 0.93], npc: [1.0, 0.99, 0.95],
  ground: [0.98, 1.0, 0.94], building: [1.0, 0.97, 0.91]
};
function hash(x, z) {
  var n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function srcFile(sp) {
  var img = sp.material && sp.material.map && sp.material.map.image;
  var src = (img && (img.src || img.currentSrc)) || '';
  var m = src.match(/\/([a-z0-9_-]+\.webp)/i);
  return m ? m[1] : '';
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

/* ---- 美術統一掃描(每區群組一次,新群組重掃) ---- */
function unifyGroup(grp, zoneId) {
  if (!grp || grp.userData.__art130u) return;
  grp.userData.__art130u = 1;
  grp.traverse(function (o) {
    /* 接觸陰影統一:錨腳底(y.06/renderOrder4)、濃度一致 */
    if (o.userData && (o.userData.__art128 === 'shadow' ||
        o.userData.__art126 === 'shadow' || o.userData.__art129 === 'shadow')) {
      o.position.y = 0.06; o.renderOrder = 4;
      if (o.material) o.material.opacity = 0.95;
      return;
    }
    if (!o.isSprite || !o.material) return;
    var f = srcFile(o);
    var isNpc = (f === 'guard.webp' || f === 'maid.webp' || f === 'blacksmith.webp');
    if (SIZE[f] && !o.userData.__art130s) {
      o.userData.__art130s = 1;
      var target = SIZE[f];
      if (zoneId === 'prt_fild08' && (f === 'tree.webp' || f === 'pine.webp')) target = 5.6;
      var jitter = isNpc ? 1 : 0.97 + hash(o.position.x, o.position.z) * 0.06;
      var h = target * jitter;
      var ratio = Math.abs(o.scale.x) / Math.max(0.01, Math.abs(o.scale.y));
      var sign = o.scale.x < 0 ? -1 : 1;
      o.scale.set(sign * h * ratio, h, 1);
      o.center.set(0.5, 0.02); /* 腳底錨統一 */
    }
    if (o.material.color && (SIZE[f] || o.userData.__art128 || o.userData.__art129)) {
      var t = isNpc ? TINT.npc : TINT.prop;
      o.material.color.setRGB(t[0], t[1], t[2]);
    }
  });
}
/* 中央 actor 本體(功能/老闆/居民/衛兵)色調+同高守正 */
function unifyCentralActors() {
  var C = window.__CENTRAL__;
  var npc = C && C.part && C.part('npc');
  if (!npc || !npc.actors) return;
  npc.actors().forEach(function (a) {
    if (a.sp && a.sp.material && a.sp.material.color)
      a.sp.material.color.setRGB(TINT.npc[0], TINT.npc[1], TINT.npc[2]);
    if (a.sh) { /* 接觸陰影錨腳底統一 */
      a.sh.position.set(a.x, 0.06, a.z);
      a.sh.renderOrder = 4;
      if (a.sh.material) a.sh.material.opacity = 0.34;
    }
  });
}

/* ---- 地面第二層打散(不同種子偏移,破重複磚/拼貼直邊) ---- */
var GROUND = [['grass1.webp', 308 / 254], ['grass2.webp', 261 / 241],
  ['grass3.webp', 256 / 239], ['grass4.webp', 234 / 123],
  ['stone1.webp', 161 / 157], ['stonepair.webp', 199 / 171],
  ['flatstone.webp', 221 / 127]];
function scatter2(parent, pts) {
  pts.forEach(function (p, i) {
    var g = GROUND[(i * 3 + 1) % GROUND.length];
    var h = 0.5 + hash(p[0] * 2.3, p[1] * 1.7) * 0.45;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex('assets/sample126/' + g[0]), transparent: true,
      depthTest: true, depthWrite: false }));
    sp.center.set(0.5, 0.02);
    sp.scale.set(h * g[1] * (hash(p[1], p[0]) > 0.5 ? -1 : 1), h, 1);
    sp.position.set(p[0], 0, p[1]);
    sp.renderOrder = 6; sp.frustumCulled = false;
    sp.userData.__art130 = 'ground2';
    if (sp.material.color)
      sp.material.color.setRGB(TINT.ground[0], TINT.ground[1], TINT.ground[2]);
    parent.add(sp);
  });
}
function buildScatter(R) {
  var g = R.ZONE.group;
  if (g.userData.__art130g) { /* v70.133 查本體:grp還在且有子物件才算建好,空殼/被刪重建 */
    var ok133 = false;
    g.traverse(function (o) { if (o.userData && o.userData.__art130 === 'scatter2' && o.children && o.children.length) ok133 = true; });
    if (ok133) return; delete g.userData.__art130g;
  }
  g.userData.__art130g = 1;
  var grp = new THREE.Group(); grp.userData.__art130 = 'scatter2'; g.add(grp);
  var pts = [], z;
  if (R.ZONE.id === 'prontera') {
    for (z = -19; z <= 20; z += 4.3) {
      pts.push([5.6 + (hash(z, 21) - 0.5) * 1.4, z + 1.1 + (hash(z, 22) - 0.5) * 2]);
      pts.push([-5.6 + (hash(z, 23) - 0.5) * 1.4, z + 2.6 + (hash(z, 24) - 0.5) * 2]);
      pts.push([z + 1.4 + (hash(z, 25) - 0.5) * 2, 5.6 + (hash(z, 26) - 0.5) * 1.4]);
      pts.push([z + 2.9 + (hash(z, 27) - 0.5) * 2, -5.6 + (hash(z, 28) - 0.5) * 1.4]);
    }
  } else if (R.ZONE.id === 'prt_fild08') {
    for (z = -17; z <= 18; z += 3.4) {
      pts.push([4.4 + hash(z, 31) * 1.1, z + 0.9 + (hash(z, 32) - 0.5) * 1.6]);
      pts.push([-4.4 - hash(z, 33) * 1.1, z + 2.2 + (hash(z, 34) - 0.5) * 1.6]);
    }
  }
  scatter2(grp, pts);
}

/* ---- NPC 名牌補齊 ---- */
var css = document.createElement('style');
css.id = 'art130CSS';
css.textContent =
  '.npc-name130,.npc-name129,body .plusTag{position:fixed;left:0;top:0;z-index:121;' +
  'pointer-events:none;transform:translate(-50%,-100%);white-space:nowrap;' +
  'font:700 11px/1.25 "Noto Sans TC","Microsoft YaHei",sans-serif;' +
  'text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 4px rgba(0,0,0,.75),-1px 0 0 rgba(43,33,24,.8),1px 0 0 rgba(43,33,24,.8)}' +
  '.npc-name130{display:none;color:#ffffff}' +
  '.npc-name130.guard{color:#bfe3ff}' +
  'body .plusTag{background:transparent!important;border:0!important;box-shadow:none!important;' +
  'color:#ffe9b0!important;padding:0!important;font-size:11px!important}';
(document.head || document.documentElement).appendChild(css);

/* 功能NPC plusTag 錨點:老闆本體座標(攤前+1.35),其餘本體座標 */
var PLUS_POS = {
  '委託板': [-5.4, 12.0], '雜貨商人': [5.4, 13.35], '旅館': [-7.6, -2.2],
  '每日商人': [7.6, -0.85], '副本入口': [0, 16.5], '委託人艾蓮': [-8.8, 10.55]
};
var folkTags = []; /* {el, idx} */
function fadeOf(d) { return d <= 18 ? 1 : Math.max(0.55, 1 - (d - 18) / 16 * 0.45); }
function placeTag(el, R, x, z) {
  var d = R.player && R.player.pos
    ? Math.abs(x - R.player.pos.x) + Math.abs(z - R.player.pos.z) : 0;
  if (d >= 34) { el.style.display = 'none'; return false; }
  var ty = R.terrainY ? R.terrainY(x, z) : 0;
  var s = R.toScreen(x, ty + TAG_Y, z);
  if (!s || !isFinite(s.x) || s.visible === false ||
      s.x < -60 || s.x > window.innerWidth + 60 ||
      s.y < 10 || s.y > window.innerHeight + 40) {
    el.style.display = 'none'; return false;
  }
  el.style.display = 'block';
  el.style.opacity = fadeOf(d);
  el.style.left = s.x + 'px';
  el.style.top = s.y + 'px';
  el.style.transform = 'translate(-50%,-100%)';
  return true;
}
var frame130 = 0;
function tagTick() {
  requestAnimationFrame(tagTick);
  frame130++;
  var R = window.__RO3__;
  var wmap = document.getElementById('wmap');
  var hide = !enabled || !R || !R.toScreen || window.__LOBBY_ON__ ||
    (wmap && wmap.classList.contains('on'));
  if (hide) {
    folkTags.forEach(function (t) { t.el.style.display = 'none'; });
    return;
  }
  /* 居民12+衛兵2:補名牌跟隨 folk 座標(中央 actor 同步移動) */
  var tp = window.__TOWNPLUS__;
  var folk = (R.ZONE && R.ZONE.id === 'prontera' && tp && tp.folkRaw)
    ? (tp.folkRaw() || []) : [];
  while (folkTags.length < folk.length) {
    var el = document.createElement('div');
    el.className = 'npc-name130';
    document.body.appendChild(el);
    folkTags.push({ el: el });
  }
  folkTags.forEach(function (t, i) {
    var f = folk[i];
    if (!f) { t.el.style.display = 'none'; return; }
    var isGuard = i >= folk.length - 2 && folk.length >= 14;
    var label = isGuard ? '普隆德拉守衛' : '居民';
    if (t.el.textContent !== label) {
      t.el.textContent = label;
      t.el.className = 'npc-name130' + (isGuard ? ' guard' : '');
    }
    placeTag(t.el, R, f.x, f.z);
  });
  /* 功能NPC plusTag:統一錨/淡出,不被遮擋藏(補齊一律有名牌) */
  if (R.ZONE && R.ZONE.id === 'prontera') {
    document.querySelectorAll('.plusTag').forEach(function (el) {
      var pos = PLUS_POS[(el.textContent || '').trim()];
      if (pos) placeTag(el, R, pos[0], pos[1]);
    });
  }
  /* 功能/守衛 3D 名牌板:守正可見與錨高(每6幀,避免全場景遍歷過重) */
  if (false && frame130 % 6 === 0 && R.ZONE && R.ZONE.group) { /* v70.141 舊牌源頭刪除停寫 */
    R.ZONE.group.traverse(function (o) {
      if (!o.isSprite || !o.userData) return;
      var u = o.userData;
      var isPlate = u.__z85 === 'plate' || u.__gateGuardSign !== undefined ||
        (typeof u.geffenProp === 'string' && u.geffenProp.indexOf('npctag') === 0);
      if (!isPlate) return;
      var d = R.player && R.player.pos
        ? Math.abs(o.position.x - R.player.pos.x) +
          Math.abs(o.position.z - R.player.pos.z) : 0;
      o.visible = d < 40;
      if (Math.abs(o.scale.y) > 0.01 && Math.abs(o.scale.y) < 1.5) {
        o.scale.y = 0.53;
        o.scale.x = Math.abs(o.scale.x) || 2;
        o.position.y = TAG_Y;
      }
      if (o.material) { o.material.depthTest = true; o.material.rotation = 0; }
    });
  }
}
/* v70.131 名牌單一權威 art131:本檔 tagTick 停寫(美術統一/盤點保留) */
/* 名牌覆蓋盤點(自檢/報告用) */
function inventory() {
  var R = window.__RO3__, tp = window.__TOWNPLUS__;
  var folk = tp && tp.folkRaw ? (tp.folkRaw() || []).length : 0;
  var npcs = tp && tp.npcsRaw ? (tp.npcsRaw() || []) : [];
  var plates = 0, gateSigns = 0;
  if (R && R.ZONE && R.ZONE.group) R.ZONE.group.traverse(function (o) {
    if (!o.isSprite || !o.userData) return;
    if (o.userData.__z85 === 'plate') plates++;
    if (o.userData.__gateGuardSign !== undefined) gateSigns++;
  });
  return {
    zone: R && R.ZONE ? R.ZONE.id : null,
    folkResidentsGuards: folk,
    folkTags: folkTags.length,
    plusTagNpcs: npcs.map(function (n) { return n.name; }),
    plusTagDom: document.querySelectorAll('.plusTag').length,
    templateTags129: document.querySelectorAll('.npc-name129').length,
    plateSprites: plates, gateGuardSigns: gateSigns
  };
}

function tick() {
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.ZONE.group || window.__LOBBY_ON__ || !enabled) return;
  try {
    if (R.ZONE.id === 'prontera' || R.ZONE.id === 'prt_fild08') {
      R.ZONE.group.traverse(function (o) {
        if (o.userData && (o.userData.__art128 === 'central' ||
            o.userData.__art128 === 'wild' ||
            o.userData.__art126 === 'central-sample' ||
            o.userData.__art126 === 'wild-sample' ||
            o.userData.__art129 === 'central' ||
            o.userData.__art129 === 'wild'))
          unifyGroup(o, R.ZONE.id);
      });
      buildScatter(R);
      if (R.ZONE.id === 'prontera') unifyCentralActors();
    }
  } catch (e) { window.__ART130_ERR__ = String(e && e.message || e); }
}
/* v70.276 舊掃描移除,只跑一次 */ tick();
window.__ART130__ = {
  version: '70.130',
  get enabled() { return enabled; },
  set enabled(v) { enabled = !!v; },
  inventory: inventory, SIZE: SIZE, TINT: TINT,
  scope: ['folk resident/guard nameplates + plusTag anchor/fade unify',
    'size table snap +-3%', 'palette tint unify', 'contact shadow foot anchor',
    'ground scatter layer2 central/south']
};
})();
