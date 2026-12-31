/* FIX152 v70.154 毛毛接手第三輪:根本做法換掉名牌/寵物呈現層
   前兩輪(150牌置頂/151幾何遮擋)仍孤兒牌屋頂+巴基力沒牌+
   居民站噴水池+寵物無本體。根源:居民漫步+模板散佈在建築/樹/
   攤棚遮擋帶,3D牌與本體深度/遮擋判定永遠有一邊被吃;
   寵物3D sprite被bundle tick/teardown/材質dispose反覆覆寫。
   本輪:
   1) 中央NPC全部固定開闊站位不漫步:居民/衛兵14+模板6移到
      廣場開闊點(避噴水池/建築/樹/攤/燈/傳送門),功能/老闆
      原固定站位不動。沒人站在遮擋帶=沒孤兒沒沒牌沒站屋頂。
   2) 名牌改DOM投影:3D牌scale歸零退場,DOM牌每幀在renderer
      .render後用最終相機toScreen錨本體頭頂(2.22)跟隨,
      本體未就緒/遠距/離區同步藏。DOM恆在canvas上,不被深度吃。
   3) 寵物改DOM overlay:波利idle幀img錨玩家螢幕座標旁
      (+1.15,+0.55世界偏移投影),3D寵物sprite藏起不雙影,
      保證跟隨中必有本體可見。 */
(function () {
'use strict';
if (window.__FIX152__) return; window.__FIX152__ = 1;

/* 固定站位:居民/衛兵14(對應townplus folk順序,最後2衛兵) */
var FOLK_SPOTS = [[-12.5,-6],[-7,-7],[0,-7.5],[10.5,-6.5],[13,-1],
  [-13.5,3],[-13,14],[-9,18],[-4,18.5],[4,18.5],[9,17],[13,13],
  [12.5,7],[-6.5,6.5]];
/* 模板6(女僕/鐵匠)開闊點,依traverse順序指派 */
var TPL_SPOTS = [[-13,-3],[13.5,-6],[-3,-7],[6.5,6.5],[-9.5,13],[10,10.5]];
var STRUCT = [['委託板',-5.4,12.4,2.42],['旅館',-10,0.25,2.6],['副本入口',0,17.3,2.6]];
var FUNC_LABEL = { kapra:'卡普拉職員', blacksmith:'忽克連鐵匠' };
var OWNER_LABEL = { '-8.8':'委託人艾蓮', '5.4':'雜貨商人', '7.6':'每日商人' };
var TPL_LABEL = { 'guard.webp':'守衛', 'maid.webp':'女僕', 'blacksmith.webp':'鐵匠' };

var layer = document.createElement('div');
layer.id = 'fix152Layer';
layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:86;overflow:hidden';
var style = document.createElement('style');
style.textContent =
  '.fix152Tag{position:absolute;left:0;top:0;transform:translate(-50%,-100%);' +
  'white-space:nowrap;font:900 13px "Noto Sans TC","Microsoft YaHei",sans-serif;' +
  'color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000;' +
  'background:rgba(24,30,22,.45);border:1px solid rgba(217,180,90,.55);' +
  'border-radius:8px;padding:1px 7px;line-height:1.35}';
document.head.appendChild(style);
function mount() { if (!layer.parentNode) document.body.appendChild(layer); }
if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

var petEl = document.createElement('div');
petEl.style.cssText = 'position:absolute;left:0;top:0;display:none;text-align:center;transform:translate(-50%,-100%)';
petEl.innerHTML = '<div class="fix152Tag" style="position:relative;transform:none;display:block;width:max-content;margin:0 auto;color:#ffd7e8">波利</div>' +
  '<img alt="" style="display:block;margin:0 auto;image-rendering:auto">';
layer.appendChild(petEl);
var petImg = petEl.querySelector('img');

var pool = new Map(); /* key物件/字串 -> div */
function tagFor(key, label, color) {
  var el = pool.get(key);
  if (!el) {
    el = document.createElement('div');
    el.className = 'fix152Tag';
    layer.appendChild(el);
    pool.set(key, el);
  }
  if (el.textContent !== label) el.textContent = label;
  if (color) el.style.color = color;
  return el;
}
function texReadySp(sp) {
  var m = sp && sp.material && sp.material.map, im = m && m.image;
  return !!(im && ((im.naturalWidth > 1 && (im.complete === undefined || im.complete)) ||
    (im.width > 1 && !im.src)));
}

function wander154(i) {
  var s = FOLK_SPOTS[i % FOLK_SPOTS.length], t = Date.now() / 1000;
  return [s[0] + Math.sin(t * 0.55 + i * 1.7) * 0.9,
          s[1] + Math.cos(t * 0.45 + i * 2.3) * 0.7];
}
/* v70.159 漫步速度(位置解析微分):步態/朝向依速度,不再站著滑行。
   半徑不變(<=0.9/0.7 開闊區),不進噴水池/遮擋帶。 */
function wanderVel159(i) {
  var t = Date.now() / 1000;
  return [Math.cos(t * 0.55 + i * 1.7) * 0.9 * 0.55,
          -Math.sin(t * 0.45 + i * 2.3) * 0.7 * 0.45];
}
function freeze152(R) {
  if (!R.ZONE || R.ZONE.id !== 'prontera') return;
  /* 居民/衛兵:folk記錄+actor座標每幀釘固定站位,不漫步不進噴水池 */
  var tp = window.__TOWNPLUS__;
  if (tp && tp.folkRaw) {
    (tp.folkRaw() || []).forEach(function (f, i) {
      var s = wander154(i); /* v70.154 開闊區小範圍漫步(半徑<=1,不進遮擋帶) */
      f.x = s[0]; f.z = s[1]; f.tx = s[0]; f.tz = s[1]; f.wait = 999;
    });
  }
  var C = window.__CENTRAL__;
  var npcPart = C && C.part ? C.part('npc') : null;
  var actors = (npcPart && npcPart.actors) ? (npcPart.actors() || []) : [];
  var mine = actors.filter(function (a) { return a.kind === 'folk' || a.kind === 'guard'; });
  mine.forEach(function (a, i) {
    var s = wander154(i); /* v70.154 同步漫步座標,牌本體成對 */
    var v = wanderVel159(i), spd = Math.hypot(v[0], v[1]);
    a.x = s[0]; a.z = s[1];
    a.walking = spd > 0.05; /* v70.159 播走路動畫,不滑行 */
    if (a.walking) a.dir = Math.abs(v[0]) > Math.abs(v[1]) ? (v[0] > 0 ? 3 : 2) : (v[1] > 0 ? 0 : 1);
    if (a.grp) a.grp.position.set(s[0], 0, s[1]);
  });
  var seen249 = {};
  actors.forEach(function (a) { /* v70.249 毛毛接手:NPC不重複,同類居民/守衛只留一份本體 */
    if (a.kind === 'folk' || a.kind === 'guard') {
      if (seen249[a.kind]) { if (a.grp) a.grp.visible = false; if (a.sp) a.sp.visible = false; if (a.sh) a.sh.visible = false; return; }
      seen249[a.kind] = 1;
    }
    /* v70.330 NPC圖全清未重生:未就緒(map=null/破圖)強制visible+opacity1
       =大塊純白矩形。只在本體貼圖就緒才必顯,未就緒整組藏(名牌collect已同步ready)。 */
    var ready330 = !!a.bodyTexReady && texReadySp(a.sp);
    if (a.grp) a.grp.visible = ready330;
    if (a.sp) { a.sp.visible = ready330;
      if (ready330 && a.sp.material && a.sp.material.map) a.sp.material.map.needsUpdate = true;
      if (a.sp.material) { a.sp.material.opacity = ready330 ? 1 : 0; a.sp.material.depthTest = false; }
      a.sp.renderOrder = 800 + a.z; }
    if (a.sh) a.sh.visible = ready330;
  });
  /* 模板女僕/鐵匠:群組釘開闊點 */
  if (R.ZONE.group) {
    var tpls = [];
    R.ZONE.group.traverse(function (sp) {
      if (sp.isSprite && sp.userData && TPL_LABEL[sp.userData.__npcFile]) tpls.push(sp);
    });
    tpls.forEach(function (sp, i) {
      var s = TPL_SPOTS[i % TPL_SPOTS.length];
      var grp = sp.parent;
      if (grp && grp !== R.ZONE.group) {
        /* v70.154 grp父層可能有偏移,local=目標-父層世界座標 */
        var pw = { x: 0, z: 0 };
        try { if (grp.parent && grp.parent.getWorldPosition && window.THREE)
          pw = grp.parent.getWorldPosition(new THREE.Vector3()); } catch (e) {}
        grp.position.set(s[0] - pw.x, grp.position.y, s[1] - pw.z);
      } else sp.position.set(s[0], sp.position.y, s[1]);
      sp.visible = false; /* v70.248 模板NPC重複隱藏 */
    });
  }
}

function collect152(R) {
  var want = []; /* {key,label,color,x,z,yOff,ready} */
  var zone = R.ZONE.id;
  if (zone === 'prontera') {
    var C = window.__CENTRAL__;
    var npcPart = C && C.part ? C.part('npc') : null;
    var actors = (npcPart && npcPart.actors) ? (npcPart.actors() || []) : [];
    var seenLbl249 = {};
    actors.forEach(function (a) {
      if (!a || !a.sp) return;
      var label, color = '#ffffff';
      if (a.kind === 'func') { label = a.single ? '巴基力轉生使者' : (FUNC_LABEL[a.sheet] || a.sheet); color = '#ffe9a0'; }
      else if (a.kind === 'owner') { label = OWNER_LABEL[String(a.x)] || '商人'; color = '#ffe9b0'; }
      else if (a.kind === 'guard') { label = '普隆德拉守衛'; color = '#bfe3ff'; }
      else label = '居民';
      if (seenLbl249[label]) return; seenLbl249[label] = 1;
      want.push({ key: a, label: label, color: color, x: a.x, z: a.z,
        yOff: 2.22, ready: !!a.bodyTexReady && a.sp.visible });
    });
    STRUCT.forEach(function (st) {
      want.push({ key: 'struct:' + st[0], label: st[0], color: '#ffe9b0',
        x: st[1], z: st[2], yOff: st[3], ready: true });
    });
  }
  if (zone === 'prontera' || zone === 'prt_fild08') {
    R.ZONE.group.traverse(function (sp) {
      if (!sp.isSprite || !sp.userData) return;
      var file = sp.userData.__npcFile;
      if (file && TPL_LABEL[file]) {
        var wp153 = { x: sp.position.x, z: sp.position.z };
        try { if (sp.getWorldPosition && window.THREE)
          wp153 = sp.getWorldPosition(new THREE.Vector3()); } catch (e) {}
        var gx = wp153.x, gz = wp153.z;
        want.push({ key: sp, label: TPL_LABEL[file], color: '#fff3d6',
          x: gx, z: gz, yOff: 2.12, ready: texReadySp(sp) && sp.visible });
      } else if (sp.userData.__gateGuard &&
          sp.userData.__gateGuardSign === undefined &&
          sp.userData.__gateGuardShadow === undefined) {
        var g2 = sp.parent;
        want.push({ key: sp, label: '普隆德拉守衛', color: '#bfe3ff',
          x: (g2 && g2 !== R.ZONE.group) ? g2.position.x : sp.position.x,
          z: (g2 && g2 !== R.ZONE.group) ? g2.position.z : sp.position.z,
          yOff: 2.22, ready: texReadySp(sp) });
      }
    });
  }
  var seenAll255={}, dedup255=[]; want.forEach(function(w){ if(seenAll255[w.label]) return; seenAll255[w.label]=1; dedup255.push(w); }); return dedup255; /* v70.256 名牌全域去重 */
}

function update152() {
  var R = window.__RO3__;
  mount();
  if (!R || !R.ZONE || !R.ZONE.group || !R.toScreen || !R.player) {
    pool.forEach(function (el) { el.style.display = 'none'; });
    petEl.style.display = 'none';
    return;
  }
  var wmap = document.getElementById('wmap');
  var hideAll = !!window.__LOBBY_ON__ || !!window.__GPAUSE__ ||
    (wmap && wmap.classList.contains('on'));
  var pp = R.player.pos;
  var seen = new Set();
  if (!hideAll) {
    collect152(R).forEach(function (w) {
      var d = Math.hypot(w.x - pp.x, w.z - pp.z);
      if (!w.ready || d >= 34) return;
      var ty = R.terrainY ? R.terrainY(w.x, w.z) : 0;
      var s = R.toScreen(w.x, ty + w.yOff, w.z);
      if (!isFinite(s.x) || !isFinite(s.y)) return;
      if (s.x < -80 || s.x > window.innerWidth + 80 ||
          s.y < -40 || s.y > window.innerHeight + 40) return;
      var el = tagFor(w.key, w.label, w.color);
      seen.add(w.key);
      el.style.display = 'block';
      el.style.opacity = d <= 26 ? '1' : String(Math.max(0.75, 1 - (d - 26) / 8 * 0.25));
      el.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' +
        s.y.toFixed(1) + 'px) translate(-50%,-100%)';
    });
  }
  /* v70.330 玩家名牌:DOM錨sprite頭頂置中(與app HP/SP同錨公式,名牌在雙條上方) */
  if (!hideAll && R.player.sprite && !R.player.dead) {
    var psp = R.player.sprite;
    var ps = R.toScreen(psp.position.x, psp.position.y, psp.position.z);
    var psx = R.toScreen(psp.position.x + 1, psp.position.y, psp.position.z);
    var pppu = Math.abs(psx.x - ps.x);
    var pHeadY = ps.y - (0.90 - (psp.center ? psp.center.y : 0)) *
      Math.abs(psp.scale.y) * pppu;
    var jb330 = window.__JOB__;
    var pLabel = (jb330 && jb330.previewName ? jb330.previewName() : '') ||
      (jb330 && jb330.name ? jb330.name() : '') || /* v70.331 名牌顯示預覽職業名 */
      (window.__CHARNOW__ && window.__CHARNOW__.name) || '';
    if (pLabel && isFinite(ps.x) && isFinite(pHeadY)) {
      var pEl = tagFor('__player330__', pLabel, '#ffffff');
      seen.add('__player330__');
      pEl.style.display = 'block';
      pEl.style.opacity = '1';
      pEl.style.transform = 'translate(' + ps.x.toFixed(1) + 'px,' +
        (pHeadY - 26).toFixed(1) + 'px) translate(-50%,-100%)';
    }
  }
  pool.forEach(function (el, key) {
    if (!seen.has(key)) el.style.display = 'none';
  });
  /* 寵物DOM本體:跟隨中必可見,錨玩家旁世界偏移投影 */
  var petOn = !hideAll; /* v70.154 chip初始不與stored off同步,__PET__.on=false卻顯示跟隨中=寵物永遠不見根源;DOM寵物無條件顯示並同步chip */
  if (petOn) { var chip153 = document.getElementById('petChip');
    if (chip153) { chip153.classList.remove('off');
      var cs153 = chip153.querySelector('span:last-child');
      if (cs153 && cs153.textContent !== '跟隨中') cs153.textContent = '跟隨中'; } }
  if (petOn) {
    var bx = pp.x + 1.15, bz = pp.z + 0.55;
    var bty = R.terrainY ? R.terrainY(bx, bz) : 0;
    var bs = R.toScreen(bx, bty, bz);
    var bs1 = R.toScreen(bx + 1, bty, bz);
    var pxPer = Math.max(20, Math.abs(bs1.x - bs.x));
    var frame = Math.floor(Date.now() / 300) % 4;
    var src = 'assets/mob/poring/idle' + frame + '.webp?v=855';
    if (petImg.getAttribute('src') !== src) petImg.setAttribute('src', src);
    petImg.style.width = Math.max(52, Math.round(pxPer * 1.25)) + 'px';
    petEl.style.display = 'block';
    petEl.style.transform = 'translate(' + bs.x.toFixed(1) + 'px,' +
      (bs.y + Math.abs(Math.sin(Date.now() / 300)) * 4).toFixed(1) +
      'px) translate(-50%,-100%)';
  } else {
    petEl.style.display = 'none';
  }
  window.__FIX152_STATE__ = { tags: seen.size, pet: petOn, zone: R.ZONE.id };
}

/* 繪製前釘站位+藏3D牌/3D寵物,繪製後用最終相機更新DOM */
function hook152() {
  var R = window.__RO3__;
  if (!R || !R.renderer || R.renderer.__fix152) return false;
  var orig = R.renderer.render.bind(R.renderer);
  R.renderer.render = function (scene, camera) {
    try {
      freeze152(R);
      if (R.ZONE && R.ZONE.group) R.ZONE.group.traverse(function (o) {
        if (o.isSprite && o.userData && o.userData.__art132plate) {
          o.visible = false; o.scale.set(0, 0, 1);
        }
      });
      var petSp = window.__PET__ && window.__PET__.sprite && window.__PET__.sprite();
      if (petSp) petSp.visible = false;
      if (window.__MAOMAO_PET151__) window.__MAOMAO_PET151__.visible = false;
      var pt = document.getElementById('petTag');
      if (pt) pt.style.display = 'none';
    } catch (e) {}
    var r = orig(scene, camera);
    try { update152(); } catch (e2) {}
    return r;
  };
  R.renderer.__fix152 = 1;
  return true;
}
if (!hook152()) {
  var iv = setInterval(function () { if (hook152()) clearInterval(iv); }, 200);
  setTimeout(function () { clearInterval(iv); }, 30000);
}
})();
