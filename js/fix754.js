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
    // 怪物分離：不疊進玩家身體中心（被圍時留脫困縫隙，不改傷害/仇恨）
    if (R.G && R.G.monsters) {
      R.G.monsters.forEach(function (m) {
        if (!m || m.dead || !m.pos) return;
        var dx = m.pos.x - p.pos.x, dz = m.pos.z - p.pos.z;
        var d = Math.hypot(dx, dz);
        if (d > 0.001 && d < 0.85) {
          m.pos.x = p.pos.x + (dx / d) * 0.85;
          m.pos.z = p.pos.z + (dz / d) * 0.85;
        }
      });
    }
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

  /* ---------- 2. 說明/MVP 面板預設收合不擋場景 ---------- */
  function panelTick() {
    var panel = document.querySelector('#hud .panel');
    if (panel && !panel.dataset.fix754) {
      panel.dataset.fix754 = '1';
      panel.style.display = 'none'; // 預設不擋場景
      var btn = document.createElement('button');
      btn.id = 'helpToggle754';
      btn.textContent = '說明';
      btn.style.cssText = 'position:fixed;left:10px;top:64px;z-index:90;pointer-events:auto;' +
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
  }, 100);
  setInterval(function () { try { folkTick(); } catch (e) {} }, 500);

  window.__FIX754__ = { version: '70.55', freshSlot: freshSlot, moveTick: moveTick };
})();
