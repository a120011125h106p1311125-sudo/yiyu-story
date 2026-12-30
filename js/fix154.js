/* FIX154 v70.154 六項(UI點擊/名牌不穿UI/南門導引/戰鬥自檢/直式/目的地標記)。
   v70.157 移除 A* navTick+鑲嵌清除疊層:移動回 app 原 mover,鑲嵌在 fix155/156。 */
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

/* ---- 1 目的地標記(只顯示,不寫 moveTarget/goal;v70.157 移除 A* 導航疊層) ---- */
function destTick(R) {
  var p = R.player, goal = p.goal || p.moveTarget;
  if (goal && R.toScreen && !p.target) {
    var s = R.toScreen(goal.x, (R.terrainY ? R.terrainY(goal.x, goal.z) : 0), goal.z);
    destEl.style.display = 'block';
    destEl.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px)';
  } else destEl.style.display = 'none';
}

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
    target: !!(p.target && !p.target.dead), route: 0,
    combatFixed: fixed };
}

setInterval(function () {
  mount();
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.player || !R.player.pos) return;
  try { destTick(R); } catch (e) {}
  try { guideTick(R); } catch (e2) {}
  try { combatTick(R); } catch (e3) {}
  try { tagTick(); } catch (e4) {}
}, 150);
})();
