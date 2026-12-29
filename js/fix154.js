/* FIX154 v70.154 六項:移動繞路/鑲嵌殘留UI點擊/名牌不穿UI/
   南門導引/野外戰鬥自檢/手機直式。基準v70.153名牌寵物不回歸。 */
(function () {
'use strict';
if (window.__FIX154__) return; window.__FIX154__ = 1;

var style = document.createElement('style');
style.textContent =
  /* 2 UI覆蓋層不擋點擊:純顯示層pointer-events none,按鈕欄置頂可點 */
  '#fix152Layer,#dmgLayer,#atmosTint,#atmosGlow,#atmosBubbles,.ro-sock-cur{pointer-events:none!important}' +
  '#sysBtn,#hotbar,#bagBtn,#skillBtn,#statBtn,#jobBtn{pointer-events:auto!important;z-index:120!important}' +
  '#sysMenu{z-index:121!important}' +
  '.ro-sock-bar:not(.on){pointer-events:none!important;opacity:0!important}' +
  /* 3 名牌層在canvas上、面板下,不穿透UI */
  '#fix152Layer{z-index:60!important}' +
  /* 1 目的地標記 */
  '#fix154Dest{position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;' +
  'border:3px solid #ffd23e;border-radius:50%;pointer-events:none;z-index:59;display:none;' +
  'box-shadow:0 0 10px rgba(255,210,62,.8),inset 0 0 8px rgba(255,210,62,.5)}' +
  '#fix154Dest:after{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;' +
  'margin:-3px;background:#ffd23e;border-radius:50%}' +
  /* 4 導引箭頭+切圖標示 */
  '#fix154Guide{position:fixed;left:50%;bottom:calc(118px + env(safe-area-inset-bottom));' +
  'transform:translateX(-50%);z-index:61;pointer-events:none;display:none;' +
  'background:rgba(24,30,22,.62);color:#ffe9a0;border:1px solid rgba(217,180,90,.7);' +
  'border-radius:999px;padding:3px 12px;font:700 13px "Noto Sans TC",sans-serif;white-space:nowrap}' +
  '#fix154Zone{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top));' +
  'transform:translateX(-50%);z-index:61;pointer-events:none;display:none;' +
  'background:rgba(24,30,22,.62);color:#fff;border:1px solid rgba(217,180,90,.7);' +
  'border-radius:10px;padding:4px 14px;font:900 15px "Noto Sans TC",sans-serif;white-space:nowrap}' +
  /* 6 手機直式 */
  '@media (pointer:coarse) and (orientation:portrait){' +
  'body #sysBtn{top:calc(8px + env(safe-area-inset-top))!important;right:calc(8px + env(safe-area-inset-right))!important}' +
  'body #mini{transform:scale(.72);transform-origin:top left}' +
  'body #fix154Guide{bottom:calc(196px + env(safe-area-inset-bottom));font-size:12px}' +
  'body #hotbar{max-width:96vw!important}' +
  'body .fix152Tag{font-size:11px!important;padding:0 5px!important}}';
document.head.appendChild(style);

var destEl = document.createElement('div'); destEl.id = 'fix154Dest';
var guideEl = document.createElement('div'); guideEl.id = 'fix154Guide';
var zoneEl = document.createElement('div'); zoneEl.id = 'fix154Zone';
function mount() { [destEl, guideEl, zoneEl].forEach(function (e) {
  if (!e.parentNode && document.body) document.body.appendChild(e); }); }
if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

/* ---- 1 移動碰撞繞路:A*格網(用pointBlocked同源碰撞表) ---- */
function astar(R, sx, sz, gx, gz) {
  var B = 34, step = 1.0;
  function key(x, z) { return Math.round(x / step) + ',' + Math.round(z / step); }
  function blocked(x, z) {
    if (Math.abs(x) > B || z < -38 || z > 34) return true;
    return R.pointBlocked && R.pointBlocked(x, z, 0.55);
  }
  if (blocked(gx, gz)) { /* 目的地在障礙內:找最近可走格 */
    var found = null;
    for (var r = 1; r <= 4 && !found; r++)
      for (var a = 0; a < 16 && !found; a++) {
        var nx = gx + Math.cos(a / 16 * 6.283) * r, nz = gz + Math.sin(a / 16 * 6.283) * r;
        if (!blocked(nx, nz)) found = [nx, nz];
      }
    if (!found) return null; gx = found[0]; gz = found[1];
  }
  var open = [{ x: sx, z: sz, g: 0, f: Math.hypot(gx - sx, gz - sz), p: null }];
  var seen = {}; seen[key(sx, sz)] = open[0];
  var dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  var iter = 0;
  while (open.length && iter++ < 4000) {
    var bi = 0;
    for (var i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    var cur = open.splice(bi, 1)[0];
    if (Math.hypot(cur.x - gx, cur.z - gz) < 1.2) {
      var path = [], n = cur;
      while (n) { path.unshift([n.x, n.z]); n = n.p; }
      path.push([gx, gz]);
      return path;
    }
    for (var d = 0; d < 8; d++) {
      var nx2 = cur.x + dirs[d][0] * step, nz2 = cur.z + dirs[d][1] * step;
      if (blocked(nx2, nz2)) continue;
      var k = key(nx2, nz2), g = cur.g + Math.hypot(dirs[d][0], dirs[d][1]) * step;
      if (seen[k] && seen[k].g <= g) continue;
      var node = { x: nx2, z: nz2, g: g, f: g + Math.hypot(gx - nx2, gz - nz2), p: cur };
      seen[k] = node; open.push(node);
    }
  }
  return null;
}
var route154 = null, stuck154 = { x: 0, z: 0, t: 0 };
function navTick(R) {
  if (window.__FIX155__) return; /* v70.155 移動單一權威在 fix155 */
  var p = R.player, pp = p.pos;
  var goal = p.goal || p.moveTarget;
  /* 目的地標記 */
  if (goal && R.toScreen && !p.target) {
    var s = R.toScreen(goal.x, (R.terrainY ? R.terrainY(goal.x, goal.z) : 0), goal.z);
    destEl.style.display = 'block';
    destEl.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px)';
  } else destEl.style.display = 'none';
  if (!goal || p.target) { route154 = null; return; }
  /* 沿既有路徑走 */
  if (route154 && route154.length) {
    var wp = route154[0];
    if (Math.hypot(wp[0] - pp.x, wp[1] - pp.z) < 0.7) route154.shift();
    if (route154.length) {
      wp = route154[0];
      if (!p.moveTarget || Math.hypot(p.moveTarget.x - wp[0], p.moveTarget.z - wp[1]) > 0.1)
        p.moveTarget = { x: wp[0], z: wp[1] };
      return;
    }
    route154 = null;
  }
  /* 直線被擋或卡住>0.8秒:算繞路 */
  var now = Date.now();
  if (Math.hypot(pp.x - stuck154.x, pp.z - stuck154.z) > 0.3) {
    stuck154 = { x: pp.x, z: pp.z, t: now };
  }
  var lineHit = R.lineBlocked && Math.hypot(goal.x - pp.x, goal.z - pp.z) > 1.5 &&
    R.lineBlocked(pp.x, pp.z, goal.x, goal.z, 0.5);
  var stuck = now - stuck154.t > 800 && Math.hypot(goal.x - pp.x, goal.z - pp.z) > 1.5;
  if (lineHit || stuck) {
    var path = astar(R, pp.x, pp.z, goal.x, goal.z);
    if (path && path.length > 1) {
      if (!p.goal) p.goal = { x: goal.x, z: goal.z };
      route154 = path.slice(1);
      p.detourN = 0; p.blockT = 0;
      stuck154.t = now;
    }
  }
}

/* ---- 2 鑲嵌提示殘留清除 ---- */
function socketTick() {
  if (window.__FIX155__) return; /* v70.155 鑲嵌單一權威在 fix155 */
  var bar = document.querySelector('.ro-sock-bar');
  var cur = document.querySelector('.ro-sock-cur');
  if (bar && bar.classList.contains('on') && cur && !cur.classList.contains('on')) {
    bar.classList.remove('on'); /* 提示條殘留:游標已關=模式已結束 */
  }
  if (cur && !cur.classList.contains('on') && document.body.style.cursor === 'none')
    document.body.style.cursor = '';
}
document.addEventListener('keydown', function (e) {
  if (window.__FIX155__) return; /* v70.155 ESC 取消鑲嵌在 fix155 */
  if (e.key === 'Escape') {
    document.querySelectorAll('.ro-sock-bar.on,.ro-sock-cur.on').forEach(function (el) {
      el.classList.remove('on'); });
    document.querySelectorAll('.has-hole').forEach(function (el) {
      el.classList.remove('has-hole'); });
    if (document.body.style.cursor === 'none') document.body.style.cursor = '';
  }
}, true);

/* ---- 3 名牌不穿UI:牌中心落在真UI矩形內就藏 ---- */
function tagTick() {
  var layer = document.getElementById('fix152Layer');
  if (!layer) return;
  var rects = [];
  ['mini', 'sysBtn', 'hotbar', 'mvpRadar', 'lvchip'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el && el.offsetParent !== null) rects.push(el.getBoundingClientRect());
  });
  layer.querySelectorAll('.fix152Tag').forEach(function (el) {
    if (el.style.display === 'none') return;
    var r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var under = rects.some(function (u) {
      return cx > u.left && cx < u.right && cy > u.top && cy < u.bottom; });
    el.style.visibility = under ? 'hidden' : '';
  });
}

/* ---- 4 南門導引+切圖標示 ---- */
var lastZone154 = null, zoneUntil154 = 0;
var ZONE_CN = { prontera: '普隆德拉中央', prt_fild08: '普隆德拉南門' };
function guideTick(R) {
  var zid = R.ZONE.id, pp = R.player.pos;
  if (zid !== lastZone154) {
    lastZone154 = zid;
    if (ZONE_CN[zid]) {
      zoneEl.textContent = ZONE_CN[zid];
      zoneEl.style.display = 'block';
      zoneUntil154 = Date.now() + 2600;
    }
    route154 = null;
  }
  if (Date.now() > zoneUntil154) zoneEl.style.display = 'none';
  var def = zid === 'prontera' ? { x: 0, z: 31.2, label: '南門出口' } /* v70.155 終點在觸發帶 z>30.8 內 */
          : zid === 'prt_fild08' ? { x: 0, z: -21, label: '中央城門' } : null;
  if (!def || window.__LOBBY_ON__) { guideEl.style.display = 'none'; return; }
  var dx = def.x - pp.x, dz = def.z - pp.z, d = Math.hypot(dx, dz);
  if (d < 4) { guideEl.style.display = 'none'; return; }
  var arrow = Math.abs(dz) >= Math.abs(dx) ? (dz > 0 ? '▼' : '▲') : (dx > 0 ? '▶' : '◀');
  guideEl.textContent = arrow + ' ' + def.label + ' ' + Math.round(d) + 'm';
  guideEl.style.display = 'block';
  /* 小地圖標記:出口方向寫進小地圖名稱旁 */
  var nm = document.querySelector('#mini .mini-name');
  if (nm && ZONE_CN[zid]) nm.textContent = ZONE_CN[zid] + ' ' + arrow + def.label;
}

/* ---- 5 野外戰鬥全流程自檢 ---- */
function combatTick(R) {
  var p = R.player, fixed = 0;
  if (p.target && p.target.dead) { p.target = null; fixed++; }
  var mons = (R.G && R.G.monsters) || [];
  mons.forEach(function (m) {
    if (!m || m.dead) return;
    if (m.sprite && !m.sprite.visible && R.ZONE.id !== 'prontera') {
      m.sprite.visible = true; fixed++;
    }
    if (m.pos && R.pointBlocked && R.resolveColliders &&
        R.pointBlocked(m.pos.x, m.pos.z, 0.4)) {
      R.resolveColliders(m.pos, 0.4, null, m.pos.x, m.pos.z + 2); fixed++;
    }
    if (m.hp !== undefined && m.hp < 0) { m.hp = 0; fixed++; }
  });
  window.__FIX154_STATE__ = { zone: R.ZONE.id, monsters: mons.length,
    target: !!(p.target && !p.target.dead), route: route154 ? route154.length : 0,
    combatFixed: fixed };
}

setInterval(function () {
  mount();
  socketTick();
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.player || !R.player.pos) return;
  try { navTick(R); } catch (e) {}
  try { guideTick(R); } catch (e2) {}
  try { combatTick(R); } catch (e3) {}
  try { tagTick(); } catch (e4) {}
}, 150);
window.__FIX154_ASTAR__ = astar;
})();
