/* FIX155 v70.155 單一權威批:移動路徑+鍵盤繞行+鑲嵌取消。
   v70.154 未過根源:四套權威寫同一組 moveTarget/goal(路點到達直衝
   最終目的地、舊清除競寫、舊路徑劫持新點擊、鍵盤不走繞路);
   鑲嵌清除只清 DOM class 不清 SOCK 狀態、ESC 被聊天防護截斷、
   ✕ 條層級低於背包被蓋。本檔為唯一權威:
   - route 綁目的地 key,新點擊/鍵盤/鎖怪/切圖立即失效舊 route;
     最終目的地另存 route.final,route 期間 p.goal 恆 null,
     路點逐一消費不直衝最終點;route 期間 app detour 清除與
     fix754 脫困清除停用(window.__FIX155_ROUTE__ 守衛),卡住改重算 A*。
   - A* 步距 0.5、斜走查段線不切角、起終點投影可走格、
     邊界讀 boundRect、南門導引終點 (0,31.2) 觸發帶內。
   - 鍵盤頂障礙:切線滑動(app resolveColliders)+卡住自動側移繞行。
   - 鑲嵌取消一律呼叫 __ROITEM__.stopSocket() 清狀態;ESC 優先於
     聊天 blur(fix129 守衛);條 z450 在背包 z400 之上,✕ 36px 可點;
     開機強制取消、右鍵/切圖取消、殘留 DOM 只在狀態已關時清。
   版號/名牌/寵物/導引/美術保留不回歸。 */
(function () {
'use strict';
if (window.__FIX155__) return; window.__FIX155__ = 1;

var style = document.createElement('style');
style.textContent =
  /* 鑲嵌條抬到背包(z400)之上,✕ 放大到可點 */
  '.ro-sock-bar{z-index:450!important;pointer-events:auto!important}' +
  '.ro-sock-bar.on{pointer-events:auto!important}' +
  '.ro-sock-bar button{width:36px!important;height:36px!important;min-width:36px;' +
  'min-height:36px;pointer-events:auto!important;cursor:pointer!important;' +
  'position:relative;z-index:451}' +
  '.ro-sock-cur{z-index:451!important;pointer-events:none!important}';
if (document.head) document.head.appendChild(style);

/* ================= A*（步距 0.5 / 段線檢查 / 投影 / boundRect） ================= */
function boundsOf(R) {
  if (R && R.boundRect) { try { var b = R.boundRect(); if (b) return b; } catch (e) {} }
  return { x0: -34, x1: 34, z0: -38, z1: 34 };
}
function makeBlocked(R, pad) {
  var b = boundsOf(R); pad = pad === undefined ? 0.55 : pad;
  return function (x, z) {
    if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return true;
    return !!(R && R.pointBlocked && R.pointBlocked(x, z, pad));
  };
}
function segClear(R, blocked, ax, az, bx, bz) {
  if (R && R.lineBlocked) return !R.lineBlocked(ax, az, bx, bz, 0.5);
  var len = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(len / 0.25));
  for (var i = 1; i < n; i++) {
    var t = i / n;
    if (blocked(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
  }
  return true;
}
function projectWalkable(blocked, x, z) {
  if (!blocked(x, z)) return [x, z];
  for (var r = 0.5; r <= 6; r += 0.5) {
    var best = null, bd = 1e9;
    for (var a = 0; a < 24; a++) {
      var nx = x + Math.cos(a / 24 * 6.2832) * r, nz = z + Math.sin(a / 24 * 6.2832) * r;
      if (!blocked(nx, nz)) {
        var d = Math.hypot(nx - x, nz - z);
        if (d < bd) { bd = d; best = [nx, nz]; }
      }
    }
    if (best) return best;
  }
  return null;
}
function astar(R, sx, sz, gx, gz) {
  var step = 0.5, blocked = makeBlocked(R);
  var s = projectWalkable(blocked, sx, sz), g = projectWalkable(blocked, gx, gz);
  if (!s || !g) return null;
  sx = s[0]; sz = s[1]; gx = g[0]; gz = g[1];
  if (Math.hypot(gx - sx, gz - sz) < 0.3) return [[sx, sz], [gx, gz]];
  if (segClear(R, blocked, sx, sz, gx, gz)) return [[sx, sz], [gx, gz]];
  function key(x, z) { return Math.round(x / step) + ',' + Math.round(z / step); }
  /* binary heap by f */
  var heap = [], seen = {};
  function push(n) {
    heap.push(n); var i = heap.length - 1;
    while (i > 0) { var p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break;
      var t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; }
  }
  function pop() {
    var top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; var i = 0;
      for (;;) { var l = i * 2 + 1, r = l + 1, m = i;
        if (l < heap.length && heap[l].f < heap[m].f) m = l;
        if (r < heap.length && heap[r].f < heap[m].f) m = r;
        if (m === i) break; var t = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m; } }
    return top;
  }
  var start = { x: sx, z: sz, g: 0, f: Math.hypot(gx - sx, gz - sz), p: null };
  seen[key(sx, sz)] = start; push(start);
  var dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  var iter = 0, goalNode = null;
  while (heap.length && iter++ < 60000) {
    var cur = pop();
    if (seen[key(cur.x, cur.z)] !== cur) continue; /* stale heap entry */
    if (Math.hypot(cur.x - gx, cur.z - gz) < step * 1.05 &&
        segClear(R, blocked, cur.x, cur.z, gx, gz)) { goalNode = cur; break; }
    for (var d = 0; d < 8; d++) {
      var nx = cur.x + dirs[d][0] * step, nz = cur.z + dirs[d][1] * step;
      if (blocked(nx, nz)) continue;
      if (d >= 4) { /* 斜走不切角:兩正交鄰格都要可走 */
        if (blocked(cur.x + dirs[d][0] * step, cur.z)) continue;
        if (blocked(cur.x, cur.z + dirs[d][1] * step)) continue;
      }
      if (!segClear(R, blocked, cur.x, cur.z, nx, nz)) continue;
      var k = key(nx, nz), ng = cur.g + Math.hypot(dirs[d][0], dirs[d][1]) * step;
      if (seen[k] && seen[k].g <= ng) continue;
      var node = { x: nx, z: nz, g: ng, f: ng + Math.hypot(gx - nx, gz - nz), p: cur };
      seen[k] = node; push(node);
    }
  }
  if (!goalNode) return null;
  var path = [], n = goalNode;
  while (n) { path.unshift([n.x, n.z]); n = n.p; }
  path.push([gx, gz]);
  /* 平滑:貪婪取最遠段線可通點,路點不貼障礙切角 */
  var smooth = [path[0]], i0 = 0;
  while (i0 < path.length - 1) {
    var j = path.length - 1;
    while (j > i0 + 1 && !segClear(R, blocked, path[i0][0], path[i0][1], path[j][0], path[j][1])) j--;
    smooth.push(path[j]); i0 = j;
  }
  return smooth;
}

/* ================= 鍵盤頂障礙自動側移 ================= */
function chooseSide(R, blocked, pos, intent) {
  /* 兩側切線:找最小側移量使「側移後再往意圖方向 1.0」可走且段線通 */
  var sides = [[-intent[1], intent[0]], [intent[1], -intent[0]]];
  var best = null;
  for (var si = 0; si < 2; si++) {
    var t = sides[si], found = null;
    for (var off = 0.5; off <= 3.5; off += 0.5) {
      var ex = pos.x + t[0] * off, ez = pos.z + t[1] * off;
      if (blocked(ex, ez)) continue;
      if (!segClear(R, blocked, pos.x, pos.z, ex, ez)) continue;
      var ax = ex + intent[0] * 1.0, az = ez + intent[1] * 1.0;
      if (!blocked(ax, az) && segClear(R, blocked, ex, ez, ax, az)) { found = off; break; }
    }
    if (found !== null && (!best || found < best.off)) best = { t: t, off: found };
  }
  if (best) return best.t;
  /* 都找不到完整繞行:取側移探測較通的一側 */
  var score = sides.map(function (t) {
    var ok = 0;
    for (var d = 0.5; d <= 2.5; d += 0.5)
      if (!blocked(pos.x + t[0] * d, pos.z + t[1] * d)) ok++;
    return ok;
  });
  return score[0] >= score[1] ? sides[0] : sides[1];
}
/* state:{side,lastX,lastZ,lastT,clearSince};回傳是否有側移 */
function assistStep(R, pos, intent, state, now) {
  var blocked = makeBlocked(R, 0.5); /* 玩家半徑;0.55 會擋死貼邊第一步 */
  var aheadX = pos.x + intent[0] * 0.9, aheadZ = pos.z + intent[1] * 0.9;
  var aheadBlocked = blocked(aheadX, aheadZ);
  var moved = Math.hypot(pos.x - state.lastX, pos.z - state.lastZ);
  var dt = Math.max(1, now - state.lastT);
  var slow = moved / dt * 1000 < 1.2; /* 沿意圖幾乎沒位移=頂住 */
  state.lastX = pos.x; state.lastZ = pos.z; state.lastT = now;
  if (!aheadBlocked) {
    if (!state.clearSince) state.clearSince = now;
    if (now - state.clearSince > 500) state.side = null;
    return false;
  }
  state.clearSince = 0;
  if (!slow && state.side === null) return false; /* 還在接近障礙,先讓切線滑動 */
  if (!state.side) state.side = chooseSide(R, blocked, pos, intent);
  var t = state.side, stepLen = 0.18;
  var nx = pos.x + t[0] * stepLen, nz = pos.z + t[1] * stepLen;
  if (blocked(nx, nz) || !segClear(R, blocked, pos.x, pos.z, nx, nz)) {
    /* 選定側被擋:換側重選一次 */
    var other = chooseSide(R, blocked, pos, intent);
    if (other[0] === t[0] && other[1] === t[1]) return false;
    state.side = other; t = other;
    nx = pos.x + t[0] * stepLen; nz = pos.z + t[1] * stepLen;
    if (blocked(nx, nz) || !segClear(R, blocked, pos.x, pos.z, nx, nz)) return false;
  }
  pos.x = nx; pos.z = nz;
  state.lastX = pos.x; state.lastZ = pos.z;
  return true;
}

/* ================= 鑲嵌單一權威 ================= */
function socketOn() {
  var it = window.__ROITEM__;
  if (it && typeof it.socketOn === 'function') { try { return !!it.socketOn(); } catch (e) {} }
  var bar = document.querySelector && document.querySelector('.ro-sock-bar');
  return !!(bar && bar.classList && bar.classList.contains('on'));
}
function cleanSocketDom() {
  if (!document.querySelectorAll) return;
  document.querySelectorAll('.ro-sock-bar.on,.ro-sock-cur.on').forEach(function (el) {
    el.classList.remove('on'); });
  document.querySelectorAll('.has-hole').forEach(function (el) {
    el.classList.remove('has-hole'); });
  if (document.body && document.body.style && document.body.style.cursor === 'none')
    document.body.style.cursor = '';
}
function cancelSocket() {
  var it = window.__ROITEM__;
  if (it && typeof it.stopSocket === 'function') { try { it.stopSocket(); } catch (e) {} }
  cleanSocketDom(); /* 狀態已由 stopSocket 清,DOM 清理只兜殘留外觀 */
  return !socketOn();
}
/* ESC 優先:window capture;fix129 聊天防護見 SOCK 開不 blur 不截斷 */
window.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && socketOn()) {
    e.preventDefault(); e.stopPropagation();
    cancelSocket();
  }
}, true);
window.addEventListener('contextmenu', function (e) {
  if (socketOn()) { e.preventDefault(); cancelSocket(); }
}, true);
window.addEventListener('pointerdown', function (e) {
  if (e.button === 2 && socketOn()) { e.preventDefault(); cancelSocket(); }
}, true);
function bindSocketClose() {
  var btn = document.querySelector && document.querySelector('.ro-sock-bar button');
  if (btn && !btn.__fix155) {
    btn.__fix155 = 1;
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation(); cancelSocket();
    }, true);
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); cancelSocket();
    }, true);
  }
}
function socketTick() {
  bindSocketClose();
  /* 殘留外觀:狀態已關但條/游標還開著才清;正常鑲嵌中不清 */
  if (!socketOn()) {
    var bar = document.querySelector && document.querySelector('.ro-sock-bar.on');
    var cur = document.querySelector && document.querySelector('.ro-sock-cur.on');
    if (bar || cur) cleanSocketDom();
  }
}
/* 開機強制取消:重載不殘留(SOCK 不入存檔,此為兜底) */
cancelSocket();
if (document.addEventListener) document.addEventListener('DOMContentLoaded', cancelSocket);

/* ================= 移動 route 單一權威 ================= */
var route = null; /* {key,zone,final:{x,z},pts,i,recalc} */
var lastZone = null, stuck = { x: 0, z: 0, t: 0 };
var kb = { up: false, down: false, left: false, right: false };
var assistState = { side: null, lastX: 0, lastZ: 0, lastT: 0, clearSince: 0 };
function typing(e) {
  var t = e && e.target;
  return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable));
}
window.addEventListener('keydown', function (e) {
  if (typing(e) || e.altKey || e.ctrlKey || e.metaKey) return;
  var k = (e.key || '').toLowerCase();
  if (k === 'w' || e.code === 'ArrowUp') kb.up = true;
  else if (k === 's' || e.code === 'ArrowDown') kb.down = true;
  else if (k === 'a' || e.code === 'ArrowLeft') kb.left = true;
  else if (k === 'd' || e.code === 'ArrowRight') kb.right = true;
  else return;
  route = null; window.__FIX155_ROUTE__ = 0; /* 鍵盤立即失效舊路徑 */
}, true);
window.addEventListener('keyup', function (e) {
  var k = (e.key || '').toLowerCase();
  if (k === 'w' || e.code === 'ArrowUp') kb.up = false;
  else if (k === 's' || e.code === 'ArrowDown') kb.down = false;
  else if (k === 'a' || e.code === 'ArrowLeft') kb.left = false;
  else if (k === 'd' || e.code === 'ArrowRight') kb.right = false;
}, true);
window.addEventListener('blur', function () {
  kb.up = kb.down = kb.left = kb.right = false;
});
function kbIntent() {
  var x = (kb.right ? 1 : 0) - (kb.left ? 1 : 0);
  var z = (kb.down ? 1 : 0) - (kb.up ? 1 : 0);
  if (!x && !z) return null;
  var l = Math.hypot(x, z); return [x / l, z / l];
}
function destKey(zone, x, z) {
  return zone + ':' + Math.round(x * 10) / 10 + ',' + Math.round(z * 10) / 10;
}
function startRoute(R, final) {
  var p = R.player, pp = p.pos;
  var pts = astar(R, pp.x, pp.z, final.x, final.z);
  if (!pts || pts.length < 2) { route = null; window.__FIX155_ROUTE__ = 0; return false; }
  route = { key: destKey(R.ZONE.id, final.x, final.z), zone: R.ZONE.id,
            final: { x: pts[pts.length - 1][0], z: pts[pts.length - 1][1] },
            pts: pts, i: 1, recalc: 0 };
  window.__FIX155_ROUTE__ = 1;
  p.goal = null; /* 最終目的地只存 route.final,不用 p.goal 語意 */
  p.moveTarget = { x: pts[1][0], z: pts[1][1] };
  p.detourN = 0; p.blockT = 0;
  stuck = { x: pp.x, z: pp.z, t: Date.now() };
  return true;
}
function clearRoute(p) {
  route = null; window.__FIX155_ROUTE__ = 0;
  if (p) { p.moveTarget = null; p.goal = null; }
}
function navTick(R) {
  var p = R.player, pp = p.pos, zone = R.ZONE.id;
  if (zone !== lastZone) { /* 切圖:失效 route + 取消鑲嵌 */
    if (lastZone !== null) { cancelSocket(); clearRoute(p); }
    lastZone = zone; route = null; window.__FIX155_ROUTE__ = 0;
    assistState.side = null;
  }
  var intent = kbIntent();
  var joy = window.__JOY__;
  if (intent || (joy && joy.on)) {
    if (route) { route = null; window.__FIX155_ROUTE__ = 0; }
    if (intent && !p.target) {
      try { assistStep(R, pp, intent, assistState, Date.now()); } catch (e) {}
    }
    return;
  }
  assistState.side = null;
  if (p.target) { /* 鎖怪立即失效 */
    if (route) { route = null; window.__FIX155_ROUTE__ = 0; }
    return;
  }
  if (route) {
    if (route.zone !== zone) { clearRoute(p); return; }
    var wp = route.pts[route.i];
    /* 外部改寫偵測:新點擊/新目的地 vs 中央走廊 helper 劫持 */
    if (p.goal) {
      var gIsWp = wp && Math.hypot(p.goal.x - wp[0], p.goal.z - wp[1]) < 0.2;
      var gIsFinal = Math.hypot(p.goal.x - route.final.x, p.goal.z - route.final.z) < 0.2;
      if (!gIsWp && !gIsFinal) { /* moveTo 等新目的地 */
        var nf = { x: p.goal.x, z: p.goal.z };
        route = null; window.__FIX155_ROUTE__ = 0;
        startRoute(R, nf); return;
      }
      p.goal = null; /* helper 劫持/同目的地:route 權威還原 */
    }
    if (p.moveTarget && wp &&
        Math.hypot(p.moveTarget.x - wp[0], p.moveTarget.z - wp[1]) > 0.2) {
      /* moveTarget 被外部改成新點擊目的地(非當前路點):舊 route 失效 */
      var nf2 = { x: p.moveTarget.x, z: p.moveTarget.z };
      var isCorridor = Math.abs(nf2.x) < 0.2 && Math.abs(Math.abs(nf2.z - 16.5) - 3.2) < 0.2;
      if (!isCorridor) {
        route = null; window.__FIX155_ROUTE__ = 0;
        startRoute(R, nf2); return;
      }
      /* 中央走廊 helper 改寫:還原當前路點 */
    }
    /* 路點消費:接近路點且下一段直通就預先進,不到達就直衝最終點 */
    var blocked = makeBlocked(R);
    while (route.i < route.pts.length) {
      wp = route.pts[route.i];
      var dWp = Math.hypot(wp[0] - pp.x, wp[1] - pp.z);
      var isFinal = route.i === route.pts.length - 1;
      if (dWp < (isFinal ? 0.34 : 0.55)) { route.i++; continue; }
      if (!isFinal && dWp < 1.1) {
        var nxp = route.pts[route.i + 1];
        if (segClear(R, blocked, pp.x, pp.z, nxp[0], nxp[1])) { route.i++; continue; }
      }
      break;
    }
    if (route.i >= route.pts.length) { clearRoute(p); return; }
    wp = route.pts[route.i];
    if (!p.moveTarget || Math.hypot(p.moveTarget.x - wp[0], p.moveTarget.z - wp[1]) > 0.05)
      p.moveTarget = { x: wp[0], z: wp[1] };
    p.goal = null; p.detourN = 0; p.blockT = 0;
    /* 卡住重算(取代舊清除):0.8 秒幾乎沒動且離路點還遠 */
    var now = Date.now();
    if (Math.hypot(pp.x - stuck.x, pp.z - stuck.z) > 0.3) {
      stuck = { x: pp.x, z: pp.z, t: now };
    } else if (now - stuck.t > 800 && Math.hypot(wp[0] - pp.x, wp[1] - pp.z) > 0.8) {
      var final = route.final, rc = route.recalc + 1;
      route = null; window.__FIX155_ROUTE__ = 0;
      if (rc <= 6 && startRoute(R, final)) route.recalc = rc;
      else clearRoute(p);
      stuck = { x: pp.x, z: pp.z, t: now };
    }
    return;
  }
  /* 無 route:目的地來自點地 moveTarget 或 moveTo goal */
  var dest = p.goal || p.moveTarget;
  if (!dest) return;
  var dDest = Math.hypot(dest.x - pp.x, dest.z - pp.z);
  if (dDest < 0.4) return;
  var blocked2 = makeBlocked(R);
  if (segClear(R, blocked2, pp.x, pp.z, dest.x, dest.z)) {
    /* 直線可通不需 route;但清 p.goal 語意,目的地只留 moveTarget */
    if (p.goal) { p.moveTarget = { x: dest.x, z: dest.z }; p.goal = null; }
    return;
  }
  startRoute(R, { x: dest.x, z: dest.z });
}

setInterval(function () {
  try { socketTick(); } catch (e) {}
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.player || !R.player.pos) return;
  if (window.__LOBBY_ON__) return;
  try { navTick(R); } catch (e2) {}
  window.__FIX155_STATE__ = {
    zone: R.ZONE.id, route: route ? route.pts.length - route.i : 0,
    final: route ? route.final : null, socket: socketOn()
  };
}, 50);

window.__FIX155_ASTAR__ = astar;
window.__FIX155_CORE__ = {
  astar: astar, assistStep: assistStep, chooseSide: chooseSide,
  makeBlocked: makeBlocked, segClear: segClear, destKey: destKey,
  socketOn: socketOn, cancelSocket: cancelSocket, navTick: navTick,
  startRoute: startRoute, routeState: function () { return route; }
};
})();
