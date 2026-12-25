/* FIX754 · v70.54 退回修復（存檔槽隔離／被圍移動／面板收合／居民落點）
   根因：
   11) app 大廳 enterSelected：所選槽位為空且其他槽有存檔時，強制改選
       第一個有存檔的槽（空 Slot2 被忽略、繼承 Slot1 血量/寵物/公會）。
   10) 被圍不動：WASD 不清 player.target，updatePlayer 鎖定分支覆寫
       手動移動意圖改成站著打怪；點地點到巨大怪 sprite 變鎖定不移動。
   2) 說明面板與 MVP 雷達預設全開擋場景。
   8) 居民走動路徑可穿進整圖噴泉、腳底錨點/比例需守。 */
(function () {
  'use strict';
  if (window.__FIX754__) return;

  /* ---------- 11. 存檔槽完全隔離：空槽新建不繼承他槽 ---------- */
  var RESERVED = /^ro(Slot\d|Active|LobbyReturn|LobbyCfg)$/;
  function slotGet(n) {
    try { return JSON.parse(localStorage.getItem('roSlot' + n) || 'null'); } catch (e) { return null; }
  }
  function freshSlot(n) {
    // 先把目前進行中槽位備份回去（就地返回大廳選空槽時不遺失原角色）
    try {
      var act = +localStorage.getItem('roActive');
      if (act && act !== n && slotGet(act) && window.__RO3__ &&
          window.__LOBBY__ && window.__LOBBY__.saveSlot) {
        if (window.__SAVE__ && window.__SAVE__.write) { try { window.__SAVE__.write(true); } catch (e) {} }
        window.__LOBBY__.saveSlot(act);
      }
    } catch (e) {}
    // 清掉全部遊戲狀態鍵（血量/職業/背包/寵物 roPet_v1/公會 roGuildRep_v1/
    // 日常/技能/排行身分），只保留三槽存檔本身與大廳設定
    var kill = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (!k) continue;
      if (k.indexOf('ro') === 0 && !RESERVED.test(k)) kill.push(k);
      else if (k === 'yiyuRankId' || k === 'yiyuRankName') kill.push(k);
    }
    kill.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    try {
      localStorage.setItem('roSlot' + n, JSON.stringify({
        keys: {}, meta: { name: '冒險者' }, at: Date.now(), fresh754: 1
      }));
      localStorage.setItem('roActive', String(n));
      localStorage.removeItem('roLobbyReturn');
    } catch (e) {}
    location.reload();
  }
  // capture 階段攔截「進入遊戲」：選中空槽就走全新角色，不讓 app 改選他槽
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('#lbEnter');
    if (!btn) return;
    var selEl = document.querySelector('.lb-slot.sel');
    if (!selEl) return;
    var n = +selEl.dataset.n;
    if (!(n >= 1 && n <= 3)) return;
    if (slotGet(n)) return; // 有存檔：交給 app 原流程
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    freshSlot(n);
  }, true);

  /* ---------- 10. 被圍仍可移動脫困 ---------- */
  var keysDown = {};
  window.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) {
      keysDown[k] = true;
      // 手動移動意圖優先：清鎖定，updatePlayer 不再覆寫成站著打怪
      var R = window.__RO3__;
      if (R && R.player && !window.__LOBBY_ON__) R.player.target = null;
    }
  }, true);
  window.addEventListener('keyup', function (e) { keysDown[(e.key || '').toLowerCase()] = false; }, true);
  window.addEventListener('blur', function () { keysDown = {}; });

  var lastPos = null, lastCheck = 0, stuckSince = 0;
  function moveTick() {
    var R = window.__RO3__;
    if (!R || !R.player || !R.ZONE || window.__LOBBY_ON__ || window.__GPAUSE__) return;
    var p = R.player;
    if (p.dead) return;
    var now = Date.now();
    if (now - lastCheck < 100) return;
    lastCheck = now;
    // 點地移動中清鎖定（點到怪 sprite 被鎖定時，moveTarget 存在代表玩家想走）
    if (p.moveTarget && p.target) p.target = null;
    // 前版 分離改 rAF 每幀 separateTick（見下），moveTick 只管脫困
    // 卡住偵測：有移動意圖（按鍵或點地）但 0.45s 幾乎沒位移 → 沿意圖方向
    // 推出一小步脫困（穿怪不穿牆：中央避開噴泉圈、邊界 clamp）
    var intent = null;
    var kx = ((keysDown.d || keysDown.arrowright) ? 1 : 0) - ((keysDown.a || keysDown.arrowleft) ? 1 : 0);
    var kz = ((keysDown.s || keysDown.arrowdown) ? 1 : 0) - ((keysDown.w || keysDown.arrowup) ? 1 : 0);
    if (kx || kz) { var kl = Math.hypot(kx, kz); intent = [kx / kl, kz / kl]; }
    else if (p.moveTarget) {
      var mx = p.moveTarget.x - p.pos.x, mz = p.moveTarget.z - p.pos.z;
      var md = Math.hypot(mx, mz);
      if (md > 0.5) intent = [mx / md, mz / md];
    }
    if (!intent) { stuckSince = 0; lastPos = [p.pos.x, p.pos.z]; return; }
    if (!lastPos) lastPos = [p.pos.x, p.pos.z];
    var moved = Math.hypot(p.pos.x - lastPos[0], p.pos.z - lastPos[1]);
    if (moved > 0.12) { stuckSince = 0; lastPos = [p.pos.x, p.pos.z]; return; }
    if (!stuckSince) { stuckSince = now; return; }
    if (now - stuckSince < 450) return;
    stuckSince = now;
    var BD = 52;
    try { BD = (R.WORLD_MAPS && R.WORLD_MAPS[R.ZONE.id] && R.WORLD_MAPS[R.ZONE.id].bound) || 52; } catch (e) {}
    var nx = Math.max(-BD, Math.min(BD, p.pos.x + intent[0] * 1.7));
    var nz = Math.max(-BD, Math.min(BD, p.pos.z + intent[1] * 1.7));
    if (R.ZONE.id === 'prontera' && Math.hypot(nx, nz) < 6.9) {
      var a = Math.atan2(nz, nx) || 0;
      nx = Math.cos(a) * 6.9; nz = Math.sin(a) * 6.9;
    }
    p.pos.x = nx; p.pos.z = nz;
    p.pos.y = R.terrainY ? R.terrainY(nx, nz) : p.pos.y;
    p.vx = intent[0] * 2; p.vz = intent[1] * 2;
    p.target = null;
    lastPos = [nx, nz];
  }


  /* ---------- 前版 全分離（rAF 每幀） ----------
     前版 無效根因：分離在 100ms interval（lastCheck 節流實際
     約 200ms 一次）+單步上限 0.35+半徑僅 size*0.24（波利中心距
     1.13， sprite 內容寬約1.7 仍重疊一半），怪追擊速度 2.2~2.4/s
     在兩次分離間重新收斂到玩家同點，實機看起來沒分開。
     修法：rAF 每幀（app 更新後、paint 前同幀修正）、半徑
     size*0.36 clamp[0.78,0.98]（波利0.85/毒蘑菇0.90，兩怪中心
     距1.70~1.80；玩家錨0.72→距約1.57，小於攻擊判定
     range+0.85=2.35 不影響出手）、2 趟全修正（單趟上限0.18
     防瞬移，60fps 下修正速度遠大於追擊速度）、怪-怪/怪-玩家/
     怪-寵物/怪-城門守衛全分離、同步 sprite 位置。 */
  function separateTick() {
    var R = window.__RO3__;
    if (!R || !R.player || !R.ZONE || window.__LOBBY_ON__ || window.__GPAUSE__) return 0;
    var p = R.player;
    if (!R.G || !R.G.monsters) return 0;
    var mons = R.G.monsters.filter(function (m) {
      return m && !m.dead && m.pos &&
        Math.abs(m.pos.x - p.pos.x) < 30 && Math.abs(m.pos.z - p.pos.z) < 30;
    });
    if (!mons.length) return 0;
    var rad = function (m) { return Math.max(1.06, Math.min(1.30, (m.size || 2) * 0.50)); }; // v70.59 半徑加大:舊0.95~1.18中心距~2.1但sprite高1.95經俯角投影縱向仍疊,改橢圓度量(見下)
    var petSp = window.__PET__ && window.__PET__.on &&
      window.__PET__.sprite && window.__PET__.sprite();
    var anchors = [[p.pos.x, p.pos.z, 0.86]];
    if (petSp && petSp.visible) anchors.push([petSp.position.x, petSp.position.z, 0.80]);
    if (R.ZONE.id === 'prt_fild08') {
      anchors.push([-4.2, -18.4, 0.80]); anchors.push([4.2, -18.4, 0.80]); // v70.59 守衛站位
    }
    var moved = 0;
    // v70.59 分離實機仍疊根因:舊版歐氏中心距2.1只夠橫向,sprite高1.95
    // 在俯角投影下前後(z)相距2.1仍大面積重疊,且追擊怪全朝玩家同點
    // 收斂、切向無力分開。改:橢圓度量 d=hypot(dx,dz*0.60)(z向需更大
    // 實際間距才算分開)+四趟全修正+仇恨怪環繞切向推力(依序號分配
    // 環繞角,怪群圍成環而非疊同一點)。邏輯座標 m.pos 直接修正,
    // sprite 同步在下方;攻擊判定 range+0.85>=2.35,環半徑2.2不影響出手。
    var ZS = 0.60;
    var aggroNear = mons.filter(function (m) {
      return m.aggro && Math.hypot(m.pos.x - p.pos.x, m.pos.z - p.pos.z) < 5.5;
    });
    for (var pass = 0; pass < 4; pass++) {
      mons.forEach(function (m, i) {
        anchors.forEach(function (c) {
          var dx = m.pos.x - c[0], dz = m.pos.z - c[1];
          var d = Math.hypot(dx, dz * ZS), minD = rad(m) + c[2];
          if (d >= minD) return;
          if (d < 0.001) { var a = i * 2.39996; dx = Math.cos(a); dz = Math.sin(a) / ZS; d = 1; }
          var step = Math.min(minD - d, 0.30);
          m.pos.x += (dx / d) * step; m.pos.z += (dz * ZS / d) * step / ZS; moved++;
        });
        for (var j = i + 1; j < mons.length; j++) {
          var n = mons[j];
          var dx2 = n.pos.x - m.pos.x, dz2 = n.pos.z - m.pos.z;
          var d2 = Math.hypot(dx2, dz2 * ZS), minD2 = rad(m) + rad(n);
          if (d2 >= minD2) continue;
          if (d2 < 0.001) {
            var a2 = (i * 7 + j) * 2.39996;
            dx2 = Math.cos(a2); dz2 = Math.sin(a2) / ZS; d2 = 1;
          }
          var push = Math.min((minD2 - d2) / 2, 0.30);
          var ux = dx2 / d2, uz = dz2 * ZS / d2 / ZS;
          m.pos.x -= ux * push; m.pos.z -= uz * push;
          n.pos.x += ux * push; n.pos.z += uz * push; moved++;
        }
      });
      // 環繞槽位:仇恨怪依序號分配環繞角,朝槽位切向移動分開
      if (aggroNear.length > 1) aggroNear.forEach(function (m, i) {
        var ang = (i / aggroNear.length) * Math.PI * 2 + 0.6;
        var tx = p.pos.x + Math.cos(ang) * 2.25;
        var tz = p.pos.z + Math.sin(ang) * 2.25 / ZS * 0.82;
        var dx = tx - m.pos.x, dz = tz - m.pos.z;
        var d = Math.hypot(dx, dz);
        if (d > 0.15) {
          var st = Math.min(d * 0.16, 0.085);
          m.pos.x += (dx / d) * st; m.pos.z += (dz / d) * st; moved++;
        }
      });
    }
    // 城門安全區(v70.59 擴大):玩家接近門洞(z<-13.5)怪即脫仇恨、
    // 不得越過 z=-14.5 進門洞/中央圍殺(舊版 z<-16.5 才生效,
    // 玩家在門前已被圍 HP42/80)。中央區怪由 townrebuild 清除。
    if (R.ZONE.id === 'prt_fild08' && p.pos.z < -13.5 && Math.abs(p.pos.x) < 8) {
      mons.forEach(function (m) {
        if (m.aggro) { m.aggro = false; if (m.state === 'chase' || m.state === 'windup' || m.state === 'alert') m.state = 'return'; }
        if (m.pos.z < -14.5 && Math.abs(m.pos.x) < 8) m.pos.z = -14.5;
        if (m.windup) m.windup = 0;
      });
    }
    if (R.ZONE.id === 'prontera') {
      mons.forEach(function (m) { m.aggro = false; if (m.windup) m.windup = 0; });
    }
    mons.forEach(function (m) {
      if (m.sprite) { m.sprite.position.x = m.pos.x; m.sprite.position.z = m.pos.z; }
      if (m.flash) { m.flash.position.x = m.pos.x; m.flash.position.z = m.pos.z; }
      if (m.shadow) { m.shadow.position.x = m.pos.x; m.shadow.position.z = m.pos.z; }
    });
    return moved;
  }

  /* ---------- 前版 進城/出城矩形觸發 ----------
     舊版傳送點半徑2.0+加寬±2.6，走門洞偏一點/點地路徑繞開就漏，
     毛毛實看進拱門仍南門。改矩形區：南門 |x|<5.5 且 z<-19.8
     （門洞前）→中央；中央 |x|<5.5 且 z>30.8→南門。warp 後
     1.2s 驗證 ZONE.id，未切換（TRANSIT 卡住）強制 buildZone。 */
  var gateCd = 0, gateTarget759 = null, gateTries759 = 0;
  // v70.59 A 進中央失敗根因鏈:app warpTo 在 buildZone throw 時
  // TRANSIT.busy 永不重置,之後所有 warpTo 全 no-op,玩家留在南門
  // 北側米色建築區、怪持續追擊、地點字仍南門;舊 gateTick 只在
  // 1.2s 後強制 buildZone 一次且吞掉例外,失敗就放棄。改:觸發後
  // 多段驗證(0.7/1.5/2.6/4s),未切換就直接 buildZone 重試(繞過
  // TRANSIT),切換後驗證中央怪已清/整圖平面存在並叫 townrebuild
  // 守衛補齊;例外記錄到 __GATE_ERR759__ 不吞。
  function gateVerify759(to) {
    var R = window.__RO3__;
    if (!R || !R.ZONE || window.__LOBBY_ON__) return;
    if (R.ZONE.id !== to) {
      gateTries759++;
      try { R.buildZone(to); } catch (e) { window.__GATE_ERR759__ = String(e && e.message || e); }
    }
    if (R.ZONE.id === to) {
      gateTarget759 = null; gateTries759 = 0;
      try { if (window.__TOWNREBUILD__) window.__TOWNREBUILD__.guardBodies(R); } catch (e) {}
      syncMiniName759(R);
    }
  }
  function syncMiniName759(R) {
    R = R || window.__RO3__;
    if (!R || !R.ZONE) return;
    var nm = document.querySelector('#mini .mini-name');
    var M = R.WORLD_MAPS && R.WORLD_MAPS[R.ZONE.id];
    if (nm && M && nm.textContent !== M.cn) nm.textContent = M.cn;
  }
  function gateTick() {
    var R = window.__RO3__;
    if (!R || !R.player || !R.ZONE || window.__LOBBY_ON__ || window.__GPAUSE__) return;
    if (R.player.dead) return;
    var now = Date.now();
    if (now < gateCd) return;
    var p = R.player.pos, to = null;
    if (R.ZONE.id === 'prt_fild08' && Math.abs(p.x) < 5.5 && p.z < -19.8) to = 'prontera';
    else if (R.ZONE.id === 'prontera' && Math.abs(p.x) < 5.5 && p.z > 30.8) to = 'prt_fild08';
    if (!to) return;
    gateCd = now + 3000;
    gateTarget759 = to; gateTries759 = 0;
    // 進門先脫仇恨,怪不跟進中央
    if (R.G && R.G.monsters) R.G.monsters.forEach(function (m) { m.aggro = false; if (m.windup) m.windup = 0; });
    try { R.warpTo(to); } catch (e) { window.__GATE_ERR759__ = String(e && e.message || e); }
    [700, 1500, 2600, 4000].forEach(function (ms) {
      setTimeout(function () { if (gateTarget759 === to) gateVerify759(to); }, ms);
    });
  }

  /* ---------- 前版 小地圖：整圖底圖取代實心綠圓 ----------
     app updateMinimap 只填 miniColor 純色圓+小點。rAF 在 app
     幀後重畫：南門/中央用整圖（依平面幾何對位），其他圖用
     漸層+格線；傳送點/怪/玩家點放大重畫。 */
  var miniImgs = {};
  function miniImg(file) {
    if (!miniImgs[file]) { var im = new Image(); im.src = file + '?v=759'; miniImgs[file] = im; }
    return miniImgs[file];
  }
  // v70.59 小地圖單一繪製路徑：舊版 app updateMinimap 每100ms填
  // 實心色圓、fix754 rAF 再疊整圖（未 clearRect、整圖寬264<336
  // 留底色環），兩寫入者競寫=整圖/實心圓反覆切換。改由 render
  // 鉤子在 app updateUI 之後、paint 之前每幀 clearRect 全重畫，
  // app 的實心圓永遠被同幀覆蓋，最終畫面只有本路徑。
  // 標記可分：傳送=青色菱形白邊、怪=紅/粉小圓、玩家=白三角藍心。
  function drawMini758() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.player || window.__LOBBY_ON__) return;
    var cv = document.querySelector('#mini canvas');
    if (!cv) return;
    var g = cv.getContext('2d');
    var S = cv.width, C = S / 2, pad = 14;
    var M = R.WORLD_MAPS && R.WORLD_MAPS[R.ZONE.id];
    var bound = (M && M.bound) || 52;
    var k = (C - pad) / (bound + 4);
    g.clearRect(0, 0, S, S);
    g.save();
    g.beginPath(); g.arc(C, C, C - 8, 0, 6.2832); g.clip();
    // 底：深色襯底（整圖未到時也不是實心綠/米色圓）
    g.fillStyle = '#20301e'; g.fillRect(0, 0, S, S);
    var geo = R.ZONE.id === 'prt_fild08' ? [0, -8.8, 60, 'assets/map/south_full.webp']
      : R.ZONE.id === 'prontera' ? [0, 0, 60, 'assets/map/prontera_center_full.webp'] : null;
    var drew = false;
    if (geo) {
      var im = miniImg(geo[3]);
      if (im.complete && im.naturalWidth > 1) {
        var wpx = geo[2] * k;
        // 整圖外圍以邊緣色延伸填滿圓（先畫放大模糊底、再畫正圖）
        g.globalAlpha = 0.55;
        g.drawImage(im, C - C * 1.15, C - C * 1.15, S * 1.15, S * 1.15);
        g.globalAlpha = 1;
        g.drawImage(im, C + (geo[0] - geo[2] / 2) * k, C + (geo[1] - geo[2] / 2) * k, wpx, wpx);
        drew = true;
      }
    }
    if (!drew) {
      var grad = g.createRadialGradient(C, C, 10, C, C, C);
      grad.addColorStop(0, 'rgba(255,255,255,0.16)');
      grad.addColorStop(1, 'rgba(0,0,0,0.30)');
      g.fillStyle = grad; g.fillRect(0, 0, S, S);
      g.strokeStyle = 'rgba(255,255,255,0.30)'; g.lineWidth = 1.5;
      for (var i = -3; i <= 3; i++) {
        g.beginPath(); g.moveTo(C + i * C / 3.5, 8); g.lineTo(C + i * C / 3.5, S - 8); g.stroke();
        g.beginPath(); g.moveTo(8, C + i * C / 3.5); g.lineTo(S - 8, C + i * C / 3.5); g.stroke();
      }
    }
    // 傳送點：青色菱形（與怪圓點形狀不同）
    (R.ZONE.portals || []).forEach(function (pt) {
      var x = C + pt.x * k, y = C + pt.z * k, r = 9;
      g.fillStyle = '#19c8ff'; g.strokeStyle = '#fff'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y);
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#06324a';
      g.beginPath(); g.arc(x, y, 2.6, 0, 6.2832); g.fill();
    });
    // 怪：紅(主動)/粉(被動)小圓黑邊
    ((R.G && R.G.monsters) || []).forEach(function (m) {
      if (!m || m.dead || !m.pos) return;
      g.fillStyle = (m.def && m.def.aggro > 0) ? '#ff2d2d' : '#ff8fa8';
      g.strokeStyle = 'rgba(0,0,0,0.65)'; g.lineWidth = 1.4;
      g.beginPath(); g.arc(C + m.pos.x * k, C + m.pos.z * k, 5, 0, 6.2832); g.fill(); g.stroke();
    });
    // 玩家：白三角(朝向)+藍心
    var p = R.player;
    var a = p.dir === 'right' ? Math.PI / 2 : p.dir === 'left' ? -Math.PI / 2 : p.dir === 'up' ? Math.PI : 0;
    g.save();
    g.translate(C + p.pos.x * k, C + p.pos.z * k);
    g.rotate(a);
    // v70.59 玩家標記加大加描邊+白光暈,與傳送青菱形/怪紅粉圓可分
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.arc(0, 0, 15, 0, 6.2832); g.fill();
    g.fillStyle = '#fff'; g.strokeStyle = 'rgba(5,15,30,1)'; g.lineWidth = 3.6;
    g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 12); g.lineTo(0, 5.5); g.lineTo(-11, 12);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#0b5fd7'; g.strokeStyle = '#fff'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(0, 0, 4.6, 0, 6.2832); g.fill(); g.stroke();
    g.restore();
    g.restore();
    g.strokeStyle = 'rgba(240,250,255,0.95)'; g.lineWidth = 4;
    g.beginPath(); g.arc(C, C, C - 8, 0, 6.2832); g.stroke();
  }
  function rafLoop758() {
    requestAnimationFrame(rafLoop758);
    if (!renderHookOn) { try { separateTick(); } catch (e) {} } // v70.59 分離改 render 鉤子（app 更新後、繪製前），rAF 只作鉤子未就緒保底
    try { gateTick(); } catch (e) {}
    if (!renderHookOn) { try { drawMini758(); } catch (e) {} } // v70.59 鉤子就緒後小地圖只走 render 路徑
  }
  requestAnimationFrame(rafLoop758);

  /* ---------- 前版 死亡覆蓋清除 + 低等被圍生存 + 版號不壓選單 ----------
     deathpen hide() 只清 innerHTML，#deathOv 元素仍 display:flex
     全屏 z100000，返回大廳（z9000）時覆蓋殘留大廳。改輪詢：
     大廳中或玩家未死亡→覆蓋 display:none+清空；死亡中→flex。
     低等（Lv<10，與 deathpen 新手保護同門檻）受擊後給 0.5s
     無敵幀，避免怪群同幀集火秒殺、保留脫困窗口（不改怪數值）。
     系統選單開啟/大廳時隱藏版號徽章，不壓「匯入存檔」按鈕。 */
  var lastHp758 = null;
  function stateTick758() {
    var R = window.__RO3__;
    var p = R && R.player;
    var ov = document.getElementById('deathOv');
    if (ov) {
      if (window.__LOBBY_ON__ || !p || !p.dead) {
        if (ov.innerHTML) ov.innerHTML = '';
        if (ov.style.display !== 'none') ov.style.display = 'none';
      } else if (ov.style.display !== 'flex') ov.style.display = 'flex';
    }
    var badge = document.getElementById('verBig');
    var menu759 = document.querySelector('#sysMenu.on');
    // v70.59 A 開選單版號仍可見:watcher 綁舊 menu 元素/visfix 每2s
    // 寫回 display。改每100ms以 querySelector 現查同步 body class,
    // CSS !important 為最終裁決,與 B 一致隱藏。
    document.body.classList.toggle('sys-open758', !!menu759);
    if (badge) {
      var hideBadge = window.__LOBBY_ON__ || !!menu759;
      var want = hideBadge ? 'none' : 'block';
      if (badge.style.display !== want) badge.style.display = want;
      if (badge.textContent !== 'v70.59') badge.textContent = 'v70.59';
    }
    // v70.59 標題面板 v18(app.min 大廳模板寫死)統一 v70.59
    var loginEm = document.querySelector('.lb-login-bar em');
    if (loginEm && loginEm.textContent !== 'v70.59') loginEm.textContent = 'v70.59';
    if (p && !p.dead && !window.__LOBBY_ON__) {
      var lv = (window.__SAVE__ && window.__SAVE__.PROG && window.__SAVE__.PROG.lv) || p.lv || 1;
      if (lastHp758 !== null && p.hp < lastHp758 && lv < 10) {
        p.invuln = Math.max(p.invuln || 0, 0.5);
      }
      lastHp758 = p.hp;
    } else lastHp758 = null;
  }

  /* ---------- 2. 說明/MVP 面板預設收合不擋場景 ---------- */
  function panelTick() {
    // 前版 UI 佈局零重疊（桌面）：小地圖14-182 / 地點字186-202 /
    // Lv208-232(right62) + 音樂鈕208-248(right14,40寬) / MVP雷達
    // 254起 / 版號左上14-35。舊版地點字壓小地圖下緣、Lv196與
    // 音樂鈕196同列、MVP雷達206壓Lv與地點字、版號244壓雷達。
    if (!document.getElementById('uiLayout758')) {
      var st = document.createElement('style');
      st.id = 'uiLayout758';
      st.textContent =
        '#mini{top:14px;right:14px}' +
        '#mini .mini-name{bottom:-26px;background:rgba(10,20,36,.55);' +
        'border-radius:8px;padding:1px 0;font-weight:700}' +
        '#lvchip{top:208px;right:62px}' +
        '#bgmBtn{top:208px;right:14px}' +
        '#mvpRadar{top:254px;right:12px}' +
        '@media (max-height:760px){#mvpRadar{top:254px}}';
      document.head.appendChild(st);
    }
    var panel = document.querySelector('#hud .panel');
    if (panel && !panel.dataset.fix754) {
      panel.dataset.fix754 = '1';
      panel.style.display = 'none'; // 預設不擋場景
      var btn = document.createElement('button');
      btn.id = 'helpToggle754';
      btn.textContent = '說明';
      btn.style.cssText = 'position:fixed;left:14px;top:44px;z-index:90;pointer-events:auto;' +
        'background:rgba(10,18,32,.78);color:#ffe9a8;border:1px solid rgba(255,210,74,.6);' +
        'border-radius:8px;padding:3px 12px;font:700 13px "Noto Sans TC",sans-serif;cursor:pointer';
      btn.addEventListener('click', function () {
        panel.style.display = panel.style.display === 'none' ? '' : 'none';
      });
      document.body.appendChild(btn);
    }
    var radar = document.getElementById('mvpRadar');
    if (radar && !radar.dataset.fix754) {
      radar.dataset.fix754 = '1';
      radar.classList.add('fold'); // 預設收合，可點標題展開
    }
  }

  /* ---------- 8. 居民不進噴泉、腳踏實地 ---------- */
  function folkTick() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || R.ZONE.id !== 'prontera' || !R.ZONE.group) return;
    R.ZONE.group.traverse(function (o) {
      if (!o.isSprite || o.renderOrder !== 36) return;
      var d = Math.hypot(o.position.x, o.position.z);
      if (d < 7.4) { // 整圖噴泉半徑≈6.2，居民推到池外石板路
        var a = d > 0.01 ? Math.atan2(o.position.z, o.position.x) : 0.8;
        o.position.x = Math.cos(a) * 7.4;
        o.position.z = Math.sin(a) * 7.4;
      }
      o.position.y = R.terrainY ? R.terrainY(o.position.x, o.position.z) : o.position.y;
      if (o.center && (o.center.x !== 0.5 || o.center.y !== 0)) o.center.set(0.5, 0);
    });
  }

  setInterval(function () {
    try { moveTick(); } catch (e) {}
    try { panelTick(); } catch (e) {}
    try { stateTick758(); } catch (e) {}
  }, 100);
  setInterval(function () { try { folkTick(); } catch (e) {} }, 500);


  /* ================= v70.59 實看未過修復（render 鉤子統一最終寫入） =================
     根因總覽（mock 過、實機無效的共同原因）：app tick 的 rAF 在
     世界 boot 時才註冊，包裝模組 rAF 在 script 載入時註冊，
     幀序為包裝→app：包裝修正後 app updateMonster 重設怪
     scale=m.size、updateUI 重設血條(腳下/只顯示受傷怪)、
     updateMinimap 填實心圓，然後 renderer.render 繪出 app 版；
     包裝的 3D 修正永遠慢一幀且被覆寫。修法：包裝
     renderer.render，在 app 更新完成、真正繪製前同幀修正
     分離/怪尺寸/影子/血條/名牌基準/小地圖，成為最終寫入者。 */
  var renderHookOn = false;
  var MOB_GEO758 = {
    poring: { cx: 0.539, top: 0.758 }, mush: { cx: 0.539, top: 0.828 },
    worm: { cx: 0.518, top: 0.891 }, imp: { cx: 0.516, top: 0.906 },
    wolf: { cx: 0.455, top: 0.934 }, scorp: { cx: 0.537, top: 0.926 },
    clock: { cx: 0.527, top: 0.934 }, keeper: { cx: 0.459, top: 0.957 },
    skel: { cx: 0.527, top: 0.930 }, crab: { cx: 0.539, top: 0.715 },
    egg: { cx: 0.559, top: 0.848 }, xporing: { cx: 0.613, top: 0.711 }
  };
  var MOB_CAP759 = { dewbug: 1.48, worm: 1.58, poring: 1.72, mush: 1.80, mossling: 1.68, crab: 1.72 };
  function mobWant758(m) {
    var boss = m.mvpId || m.bossId || m.rank === 'mvp' || m.rank === 'boss';
    if (boss) return Math.min(Math.max((m.size || 2) * 0.82, 2.2), 3.2);
    // v70.59 橫寬怪(露芽蟲內容寬接近格寬)封頂更低,不寬於玩家
    var cap = MOB_CAP759[m.mobKey || m.type] || 1.95;
    return Math.min(Math.max((m.size || 2) * 0.82, 1.30), cap);
  }
  function texOk758(t) {
    if (!t || !t.image) return false;
    var im = t.image;
    return im.src ? im.naturalWidth > 1 : (im.width > 1 && im.height > 1);
  }
  var lastGuard758 = 0, lastPlate758 = 0;
  function preRender758() {
    var R = window.__RO3__;
    if (!R || !R.player || !R.ZONE || window.__LOBBY_ON__ || window.__GPAUSE__) return;
    var p = R.player;
    // 1) 分離（app 移動後、繪製前；sprite 同步在 separateTick 內）
    try { separateTick(); } catch (e) {}
    // 2) 怪尺寸/影子/血條最終寫入
    if (R.G && R.G.monsters) R.G.monsters.forEach(function (m) {
      if (!m || !m.sprite || !m.pos) return;
      if (!m.dead) {
        var want = mobWant758(m);
        var ratioY = Math.max(0.82, Math.min(1.18, Math.abs(m.sprite.scale.y) / (m.size || want)));
        var sign = m.sprite.scale.x < 0 ? -1 : 1;
        m.sprite.scale.set(sign * want, want * ratioY, 1);
        if (m.flash) m.flash.scale.copy(m.sprite.scale);
        m.sprite.position.x = m.pos.x; m.sprite.position.z = m.pos.z;
        if (m.flash) { m.flash.position.x = m.pos.x; m.flash.position.z = m.pos.z; }
        if (m.shadow) {
          m.shadow.position.set(m.pos.x, m.pos.y + 0.055, m.pos.z);
          m.shadow.scale.set(want * 0.78, want * 0.44, 1);
          if (m.shadow.material) m.shadow.material.opacity = 0.74; // v70.59 影子加深貼地
          m.shadow.renderOrder = 4;
        }
      }
      // 血條普遍顯示：近距存活怪一律顯示，名牌下方、內容頂上方6px
      if (m.bar) {
        var nearBar = !m.dead && Math.abs(m.pos.x - p.pos.x) + Math.abs(m.pos.z - p.pos.z) < 34;
        if (!nearBar || !R.toScreen) { if (m.bar.style.display !== 'none') m.bar.style.display = 'none'; }
        else {
          var sp = m.sprite;
          var s = R.toScreen(sp.position.x, sp.position.y, sp.position.z);
          var sx = R.toScreen(sp.position.x + 1, sp.position.y, sp.position.z);
          var ppu = Math.abs(sx.x - s.x);
          var geo = MOB_GEO758[m.mobKey || m.type] || { cx: 0.52, top: 0.90 };
          var anchor = (sp.center) ? sp.center.y : 0;
          if (isFinite(s.x) && isFinite(s.y) && s.visible !== false && ppu > 0) {
            var bx = s.x + (geo.cx - 0.5) * Math.abs(sp.scale.x) * ppu;
            var by = s.y - (geo.top - anchor) * Math.abs(sp.scale.y) * ppu - 6;
            m.bar.style.display = 'block';
            m.bar.style.transform = 'translate(' + bx + 'px,' + by + 'px) translate(-50%,-100%)';
            if (m.bar.firstChild && m.maxHp > 0)
              m.bar.firstChild.style.width = Math.max(0, Math.min(1, m.hp / m.maxHp)) * 100 + '%';
          } else if (m.bar.style.display !== 'none') m.bar.style.display = 'none';
        }
      }
    });
    // 3) 玩家影子/走路晃動加強（app bob 0.105 太弱、影子 1.5x0.8 淡）
    if (p.sprite && !p.dead) {
      var moving758 = Math.abs(p.vx || 0) + Math.abs(p.vz || 0) > 0.4;
      if (moving758) {
        var ph = (p.walkT2 || 0) * Math.PI;
        p.sprite.position.y += (0.5 - 0.5 * Math.cos(ph)) * 0.095; // v70.59 bob 可見但不晃(舊0.055看不出)
        if (p.sprite.material) p.sprite.material.rotation += Math.sin(ph / 2) * 0.030;
      }
      if (p.shadow) {
        p.shadow.position.set(p.pos.x, p.pos.y + 0.055, p.pos.z);
        p.shadow.scale.set(1.72, 0.94, 1);
        if (p.shadow.material) p.shadow.material.opacity = 0.76; // v70.59 玩家影子加深
        p.shadow.renderOrder = 4;
      }
    }
    // 4) 玩家 HP/SP 血條置中頭頂（最終寫入，app 腳下版被覆蓋）
    if (R.toScreen && p.sprite && !p.dead) {
      var bars = document.querySelectorAll('.ubar:not(.mon)');
      if (bars.length) {
        var ps = R.toScreen(p.sprite.position.x, p.sprite.position.y, p.sprite.position.z);
        var psx = R.toScreen(p.sprite.position.x + 1, p.sprite.position.y, p.sprite.position.z);
        var pppu = Math.abs(psx.x - ps.x);
        if (isFinite(ps.x) && isFinite(ps.y) && pppu > 0) {
          var headY = ps.y - 0.92 * Math.abs(p.sprite.scale.y) * pppu;
          if (bars[0]) bars[0].style.transform =
            'translate(' + ps.x + 'px,' + (headY - 15) + 'px) translate(-50%,-100%)';
          if (bars[1]) bars[1].style.transform =
            'translate(' + ps.x + 'px,' + (headY - 6) + 'px) translate(-50%,-100%)';
        }
      }
    }
    // 5) 寵物名牌置中內容中心（最終寫入）
    var petSp = window.__PET__ && window.__PET__.sprite && window.__PET__.sprite();
    var petTag = document.getElementById('petTag');
    if (petSp && petTag && R.toScreen) {
      var petOk = window.__PET__.on && petSp.visible && petSp.material &&
        texOk758(petSp.material.map) && Math.abs(petSp.scale.y) > 0.5;
      if (!petOk) { if (petTag.style.display !== 'none') petTag.style.display = 'none'; }
      else {
        var ts = R.toScreen(petSp.position.x, petSp.position.y, petSp.position.z);
        var tsx = R.toScreen(petSp.position.x + 1, petSp.position.y, petSp.position.z);
        var tppu = Math.abs(tsx.x - ts.x);
        var tAnchor = petSp.center ? petSp.center.y : 0;
        var tagX = ts.x + (0.539 - 0.5) * Math.abs(petSp.scale.x) * tppu;
        var tagY = ts.y - (0.76 - tAnchor) * Math.abs(petSp.scale.y) * tppu - 2; // v70.59 名牌貼內容頂不偏上
        if (ts.visible !== false && tppu > 0 && tagX > -30 && tagX < window.innerWidth + 30 && tagY > 30) {
          petTag.style.display = 'block';
          petTag.style.left = tagX + 'px';
          petTag.style.top = tagY + 'px';
          petTag.style.transform = 'translate(-50%,-100%)';
        } else if (petTag.style.display !== 'none') petTag.style.display = 'none';
      }
    }
    // 6) 小地圖單路徑（app 實心圓同幀被覆蓋）+地點字同步 ZONE
    try { drawMini758(); } catch (e) {}
    try { syncMiniName759(R); } catch (e) {}
    // 7) 守衛/名牌板/攤位尺寸節流守正
    var now758 = Date.now();
    if (R.ZONE.id === 'prt_fild08' && now758 - lastGuard758 > 500) {
      lastGuard758 = now758;
      try { if (window.__TOWNREBUILD__) window.__TOWNREBUILD__.ensureNpcs(R); } catch (e) {}
    }
    if ((R.ZONE.id === 'prontera' || R.ZONE.id === 'prt_fild08') && now758 - lastPlate758 > 700) {
      lastPlate758 = now758;
      try { shrinkPlates758(R); } catch (e) {}
    }
    // 8) 互動提示/名牌/泡泡對位
    try { hintTick758(R); } catch (e) {}
    try { bubbleTick758(R); } catch (e) {}
    try { plusTagTick759(R); } catch (e) {}
  }
  // 中央 NPC 名牌板 3.0x0.8 巨牌蓋 NPC 與玩家下半身 -> 2.0x0.53，
  // 位置貼本體頭頂上方；攤位 sprite 高封頂 2.05 不蓋玩家動線。
  function shrinkPlates758(R) {
    if (!R.ZONE || !R.ZONE.group) return 0;
    var n = 0;
    R.ZONE.group.traverse(function (o) {
      if (!o.isSprite) return;
      if (o.renderOrder === 38 && Math.abs(o.scale.y) < 1.5) {
        o.scale.set(2.0, 0.53, 1);
        o.position.y = (R.terrainY ? R.terrainY(o.position.x, o.position.z) : 0) + 2.28;
        n++;
      } else if (o.renderOrder === 40 && Math.abs(o.scale.y) > 2.05) {
        var k = 2.05 / Math.abs(o.scale.y);
        o.scale.set(o.scale.x * k, 2.05, 1);
        n++;
      } else if (R.ZONE.id === 'prt_fild08' && o.renderOrder < 18 &&
                 Math.abs(o.scale.y) > 4.6 && Math.abs(o.scale.x) < 20) {
        // v70.59 南門巨型樹冠封頂:殘留拼貼樹 sprite 高封4.6
        // (整圖內樹木為圖面構圖,不在此列)
        var k2 = 4.6 / Math.abs(o.scale.y);
        o.scale.set(o.scale.x * k2, 4.6, 1);
        n++;
      }
    });
    return n;
  }
  // 委託板等互動提示對位：#plusHint 原為底部置中 pill、nearNpc
  // 半徑11，玩家在副本入口(0,16.5)旁也跳「點擊委託板互動」且
  // 位置在畫面下方看似錯位。改：提示錨定該 NPC 本體上方，
  // 距離>6 不顯示（點擊互動半徑不動）。
  var HINT_POS758 = {
    '委託板': [-5.4, 12.0], '雜貨商人': [5.4, 12.0], '旅館': [-7.6, -2.2],
    '每日商人': [7.6, -2.2], '副本入口': [0, 16.5], '委託人艾蓮': [-8.8, 9.2]
  };
  function hintTick758(R) {
    var hint = document.getElementById('plusHint');
    if (!hint || R.ZONE.id !== 'prontera') return;
    if (!hint.classList.contains('on')) return;
    var txt = hint.textContent || '';
    var name = null;
    Object.keys(HINT_POS758).forEach(function (k) { if (txt.indexOf(k) >= 0) name = k; });
    if (!name || !R.toScreen) return;
    var pos = HINT_POS758[name];
    var d = Math.hypot(R.player.pos.x - pos[0], R.player.pos.z - pos[1]);
    if (d > 6) { hint.style.display = 'none'; return; } // inline display 勝 townplus 每幀 class 重加
    hint.style.display = '';
    var s = R.toScreen(pos[0], (R.terrainY ? R.terrainY(pos[0], pos[1]) : 0) + 2.75, pos[1]);
    if (!isFinite(s.x) || !isFinite(s.y)) return;
    hint.style.left = s.x + 'px';
    hint.style.top = s.y + 'px';
    hint.style.bottom = 'auto';
    hint.style.transform = 'translate(-50%,-100%)';
  }
  // 對話泡泡跟隨：atmos say() 定位一次後冷卻15s不再更新，
  // 鏡頭移動泡泡凍結蓋玩家上半身。改記錄出現時推估世界錨點，
  // 每幀重投影；錨點以玩家位置+螢幕偏移換算。
  var bubAnchor758 = new WeakMap();
  function bubbleTick758(R) {
    if (!R.toScreen || R.ZONE.id !== 'prontera') return;
    document.querySelectorAll('.atm-bub.on').forEach(function (el) {
      var left = parseFloat(el.style.left), top = parseFloat(el.style.top);
      if (!isFinite(left) || !isFinite(top)) return;
      var rec = bubAnchor758.get(el);
      var txt = el.textContent || '';
      if (!rec || rec.txt !== txt) {
        var s0 = R.toScreen(R.player.pos.x, R.player.pos.y, R.player.pos.z);
        var sx0 = R.toScreen(R.player.pos.x + 1, R.player.pos.y, R.player.pos.z);
        var ppu0 = Math.abs(sx0.x - s0.x) || 40;
        rec = { txt: txt,
          wx: R.player.pos.x + (left - s0.x) / ppu0,
          wz: R.player.pos.z + (top - s0.y) / (ppu0 * 0.61) };
        bubAnchor758.set(el, rec);
        return;
      }
      var s = R.toScreen(rec.wx, 2.55, rec.wz);
      if (isFinite(s.x) && isFinite(s.y)) {
        el.style.left = s.x + 'px';
        el.style.top = (s.y - 6) + 'px';
      }
    });
    // v70.59 三個「嗨，冒險者!」泡泡重疊:居民 key 隨座標變動繞過
    // 冷卻、pool 三格同時 on 且錨點相近。收集可見泡泡,矩形重疊
    // 者依序上移一列(34px)錯開,不遮本體。
    var bubs = [];
    document.querySelectorAll('.atm-bub.on').forEach(function (el) {
      var x = parseFloat(el.style.left), y = parseFloat(el.style.top);
      if (isFinite(x) && isFinite(y)) bubs.push({ el: el, x: x, y: y, w: el.offsetWidth || 110 });
    });
    bubs.sort(function (a, b) { return a.y - b.y; });
    var placedB = [];
    bubs.forEach(function (b) {
      var y = b.y, guard = 0;
      while (guard++ < 4 && placedB.some(function (o) {
        return Math.abs(b.x - o.x) < (b.w + o.w) / 2 + 6 && Math.abs(y - o.y) < 34;
      })) y -= 34;
      if (y !== b.y) b.el.style.top = y + 'px';
      placedB.push({ x: b.x, y: y, w: b.w });
    });
  }
  // v70.59 NPC 名牌錨點:townplus tagY=3.95(攤位原高3.82時期),
  // 攤位已封頂2.05、老闆2.0,名牌落在攤位屋頂/建築上。依名牌文字
  // 對應本體座標,以世界Y2.25(副本入口2.35)重投影貼本體頭頂;
  // npcart swapAll 設 tagY2.4 為輔,本處 render 前最終寫入為主。
  var PLUS_TAG759 = {
    '委託板': [-5.4, 12.0, 2.18], '雜貨商人': [5.4, 12.0, 2.30],
    '旅館': [-7.6, -2.2, 2.30], '每日商人': [7.6, -2.2, 2.30],
    '副本入口': [0, 16.5, 2.35], '委託人艾蓮': [-8.8, 9.2, 2.30]
  };
  function plusTagTick759(R) {
    if (!R || !R.ZONE || R.ZONE.id !== 'prontera' || !R.toScreen) return;
    document.querySelectorAll('.plusTag').forEach(function (el) {
      if (el.style.display === 'none') return;
      var pos = PLUS_TAG759[(el.textContent || '').trim()];
      if (!pos) return;
      var ty = R.terrainY ? R.terrainY(pos[0], pos[1]) : 0;
      var s = R.toScreen(pos[0], ty + pos[2], pos[1]);
      if (!isFinite(s.x) || !isFinite(s.y) || s.visible === false) return;
      el.style.left = s.x + 'px';
      el.style.top = s.y + 'px';
      el.style.transform = 'translate(-50%,-100%)';
    });
    // 居民/功能 NPC 3D 名牌板(renderOrder38)貼本體:shrinkPlates 已守
  }
  function installRenderHook758() {
    var R = window.__RO3__;
    if (!R || !R.renderer || typeof R.renderer.render !== 'function') return false;
    if (R.renderer.__hook758) { renderHookOn = true; return true; }
    var origRender = R.renderer.render.bind(R.renderer);
    R.renderer.render = function (scene, camera) {
      try { preRender758(); } catch (e) {}
      return origRender(scene, camera);
    };
    R.renderer.__hook758 = true;
    // toScreen 相容 Vector3 與 (x,y,z)：內部模組有傳 Vector3 者
    // (mvpBadge 等)，原匯出版只收數字會投影出 NaN 定位失效。
    if (typeof R.toScreen === 'function' && !R.__toScreen758) {
      var origToScreen = R.toScreen;
      R.toScreen = function (x, y, z) {
        if (x && typeof x === 'object') return origToScreen(x.x, x.y, x.z);
        return origToScreen(x, y, z);
      };
      R.__toScreen758 = true;
    }
    renderHookOn = true;
    return true;
  }
  installRenderHook758();
  // v70.59 永久守候:就地進世界/重建 renderer 後舊鉤子失效,
  // 分離/小地圖/血條全退回被 app 覆寫(A 既有存檔路徑)。每500ms
  // 檢查 renderer 身分,換了就重裝;renderHookOn 反映真實狀態。
  setInterval(function () {
    var R = window.__RO3__;
    renderHookOn = !!(R && R.renderer && R.renderer.__hook758);
    if (!renderHookOn) installRenderHook758();
  }, 500);

  /* ---------- v70.59 載入遮罩：整圖/本體就緒前不露淡藍空白 ----------
     根因：#loading(#bfe3ff,z50) 在第一幀 render 後就關閉，
     但南門整圖(939KB)與職業表尚未載完，且名牌(z60)在遮罩
     之上，畫面=整片淡藍只剩名牌/血條數秒。改自有遮罩
     z-index 200 蓋過名牌/血條，大廳關閉後顯示至整圖平面
     掛上貼圖+玩家本體貼圖可用才淡出；最長15s保底放行。 */
  var loadMask758 = null, loadMaskSince758 = 0;
  function ensureLoadMask758() {
    if (loadMask758 && loadMask758.parentNode) return loadMask758;
    var el = document.createElement('div');
    el.id = 'loadMask758';
    el.style.cssText = 'position:fixed;inset:0;z-index:200;display:none;' +
      'align-items:center;justify-content:center;flex-direction:column;gap:12px;' +
      'background:radial-gradient(ellipse at 50% 30%,#22335c 0%,#101a30 55%,#05080f 100%);' +
      'color:#e8d6a8;font:700 15px "Noto Sans TC","Microsoft JhengHei",sans-serif;letter-spacing:2px';
    el.innerHTML = '<div style="font-size:26px;letter-spacing:6px">奕語物語</div>' +
      '<div id="loadMaskTxt758" style="font-size:13px;color:#b9c8e2">正在載入普隆德拉…</div>';
    document.body.appendChild(el);
    loadMask758 = el;
    return el;
  }
  function worldReady758() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.id || !R.player) return false;
    if (R.ZONE.id === 'prontera' || R.ZONE.id === 'prt_fild08') {
      if (!window.__TOWNREBUILD__ || !window.__TOWNREBUILD__.planeReady(R)) return false;
    }
    var sp = R.player.sprite;
    if (!sp || !sp.material || !texOk758(sp.material.map)) return false;
    // v70.59 A/B 不一致根因:既有存檔冷快取進場時遮罩只等整圖+玩家,
    // 怪/寵貼圖未到就放行=只剩名牌血條;新角色在暖快取下正常。
    // 遮罩改等近距怪本體貼圖可用(visfix canvas 保底也算可用)、
    // 寵物本體、南門守衛就緒才放行,既有/新角色一致。
    var p = R.player;
    if (R.G && R.G.monsters) {
      for (var i = 0; i < R.G.monsters.length; i++) {
        var m = R.G.monsters[i];
        if (!m || m.dead || !m.pos) continue;
        if (Math.abs(m.pos.x - p.pos.x) + Math.abs(m.pos.z - p.pos.z) > 36) continue;
        if (!m.sprite || !m.sprite.material || !texOk758(m.sprite.material.map)) return false;
      }
    }
    if (window.__PET__ && window.__PET__.on) {
      var petSp = window.__PET__.sprite && window.__PET__.sprite();
      if (!petSp || !petSp.material || !texOk758(petSp.material.map)) return false;
    }
    if (R.ZONE.id === 'prt_fild08' && window.__TOWNREBUILD__ && window.__TOWNREBUILD__.guardState) {
      var gs = window.__TOWNREBUILD__.guardState(R);
      if (gs.count < 2 || gs.texOk < 2) return false;
    }
    return true;
  }
  function loadMaskTick758() {
    var el = ensureLoadMask758();
    var inLobby = !!window.__LOBBY_ON__ ||
      (document.body && document.body.classList.contains('lobby-on'));
    if (inLobby) {
      if (el.style.display !== 'none') el.style.display = 'none';
      loadMaskSince758 = 0;
      return;
    }
    if (worldReady758()) {
      if (el.style.display !== 'none') el.style.display = 'none';
      loadMaskSince758 = 0;
      return;
    }
    if (!loadMaskSince758) loadMaskSince758 = Date.now();
    if (Date.now() - loadMaskSince758 > 15000) {
      // 保底放行不困死玩家（整圖 fallback 平面仍在，不會空白）
      if (el.style.display !== 'none') el.style.display = 'none';
      return;
    }
    if (el.style.display !== 'flex') el.style.display = 'flex';
  }
  setInterval(function () { try { loadMaskTick758(); } catch (e) {} }, 90);
  try { loadMaskTick758(); } catch (e) {}

  /* ---------- v70.59 UI 佈局：版號單一/選單不蓋右欄/Slot 可讀 ---------- */
  function uiCss758() {
    if (document.getElementById('uiCss758')) return;
    var st = document.createElement('style');
    st.id = 'uiCss758';
    st.textContent =
      '#ver{display:none!important}' + // 版號只留左上徽章
      // 系統選單注入9顆入口後高約600px、bottom160向上蓋滿右欄
      // (小地圖/地點字/Lv/MVP)：限高捲動，頂部不侵入右欄區
      '#sysMenu{max-height:max(180px,calc(100vh - 210px));overflow-y:auto;width:204px;z-index:95}' +
      'body.sys-open758 #verBig{display:none!important}' +
      // v70.59 選單開啟零重疊:浮鈕(波利跟隨/公會 bottom262/312
      // z90)與 MVP 雷達(top254)壓選單按鈕/匯入存檔一帶,開啟時
      // 一律讓位隱藏,關閉自動恢復;選單限高捲動不蓋右欄上方
      'body.sys-open758 #petChip,body.sys-open758 #guildBtn,' +
      'body.sys-open758 #mvpRadar{display:none!important}' +
      // v70.59 大廳角色貼台座:預覽 canvas pad16 使腳底浮空,
      // 下移貼齊台座橢圓,選中上浮改小
      '.lb-spot canvas{transform:translateY(15px)}' +
      '.lb-slot.sel .lb-spot canvas{transform:translateY(7px) scale(1.04)}' +
      '.lb-ped{margin-top:-14px}' +
      '#lvchip{z-index:70;background:rgba(255,255,255,.92)}' +
      '#bgmBtn{z-index:70}' +
      '#mini{z-index:65}' +
      '#mini .mini-name{z-index:66}' +
      '.plusTag{font-size:11px!important;padding:2px 7px!important}' +
      // 大廳 Slot 標籤：深色底襯+亮字，與 ◀▶ 鈕拉開間距不重疊
      '.lb-slot-name{color:#fff8e2!important;background:rgba(30,18,8,.55);' +
      'border-radius:8px;padding:2px 6px;margin-top:10px;text-shadow:0 1px 2px rgba(0,0,0,.8)}' +
      '.lb-slot-sub{color:#ffeec2!important;background:rgba(30,18,8,.45);' +
      'border-radius:8px;padding:1px 6px;margin-top:3px}' +
      '.lb-slot.empty .lb-slot-name{color:#fff3d0!important}' +
      '.lb-arrow{margin-top:10px!important;gap:10px!important}' +
      '.lb-arrow button{width:36px!important;height:28px!important;font-size:13px!important}';
    document.head.appendChild(st);
  }
  uiCss758();
  // 系統選單開關即時隱藏版號（MutationObserver，不等100ms輪詢）
  (function watchSysMenu758() {
    var menu = document.getElementById('sysMenu');
    if (!menu) { setTimeout(watchSysMenu758, 400); return; }
    var sync = function () {
      document.body.classList.toggle('sys-open758', menu.classList.contains('on'));
    };
    sync();
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['class'] });
    }
  })();

  window.__FIX754__ = { version: '70.59', freshSlot: freshSlot, moveTick: moveTick, separateTick: separateTick, gateTick: gateTick, drawMini758: drawMini758, stateTick758: stateTick758, stateTick757: stateTick758, preRender758: preRender758, worldReady758: worldReady758, loadMaskTick758: loadMaskTick758, shrinkPlates758: shrinkPlates758, hintTick758: hintTick758, bubbleTick758: bubbleTick758, mobWant758: mobWant758, installRenderHook758: installRenderHook758, gateVerify759: gateVerify759, syncMiniName759: syncMiniName759, plusTagTick759: plusTagTick759, renderHookOn: function () { return renderHookOn; } };
})();
