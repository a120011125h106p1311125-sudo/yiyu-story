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
    // v70.57 分離改 rAF 每幀 separateTick（見下），moveTick 只管脫困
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


  /* ---------- v70.57 全分離（rAF 每幀） ----------
     v70.57 無效根因：分離在 100ms interval（lastCheck 節流實際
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
    var rad = function (m) { return Math.max(0.78, Math.min(0.98, (m.size || 2) * 0.36)); };
    var petSp = window.__PET__ && window.__PET__.on &&
      window.__PET__.sprite && window.__PET__.sprite();
    var anchors = [[p.pos.x, p.pos.z, 0.72]];
    if (petSp && petSp.visible) anchors.push([petSp.position.x, petSp.position.z, 0.62]);
    if (R.ZONE.id === 'prt_fild08') {
      anchors.push([-4.4, -18.6, 0.62]); anchors.push([4.4, -18.6, 0.62]);
    }
    var moved = 0;
    for (var pass = 0; pass < 2; pass++) {
      mons.forEach(function (m, i) {
        anchors.forEach(function (c) {
          var dx = m.pos.x - c[0], dz = m.pos.z - c[1];
          var d = Math.hypot(dx, dz), minD = rad(m) + c[2];
          if (d >= minD) return;
          if (d < 0.001) { var a = i * 2.39996; dx = Math.cos(a); dz = Math.sin(a); d = 1; }
          var step = Math.min(minD - d, 0.18);
          m.pos.x += (dx / d) * step; m.pos.z += (dz / d) * step; moved++;
        });
        for (var j = i + 1; j < mons.length; j++) {
          var n = mons[j];
          var dx2 = n.pos.x - m.pos.x, dz2 = n.pos.z - m.pos.z;
          var d2 = Math.hypot(dx2, dz2), minD2 = rad(m) + rad(n);
          if (d2 >= minD2) continue;
          if (d2 < 0.001) {
            var a2 = (i * 7 + j) * 2.39996;
            dx2 = Math.cos(a2); dz2 = Math.sin(a2); d2 = 1;
          }
          var push = Math.min((minD2 - d2) / 2, 0.18);
          var ux = dx2 / d2, uz = dz2 / d2;
          m.pos.x -= ux * push; m.pos.z -= uz * push;
          n.pos.x += ux * push; n.pos.z += uz * push; moved++;
        }
      });
    }
    // 城門安全區：玩家進門洞範圍怪不追進來圍殺（守衛站崗區）
    if (R.ZONE.id === 'prt_fild08' && p.pos.z < -16.5 && Math.abs(p.pos.x) < 7) {
      mons.forEach(function (m) {
        if (m.aggro) { m.aggro = false; if (m.state === 'chase' || m.state === 'windup') m.state = 'return'; }
        if (m.pos.z < -15.5 && Math.abs(m.pos.x) < 7) m.pos.z = -15.5;
      });
    }
    mons.forEach(function (m) {
      if (m.sprite) { m.sprite.position.x = m.pos.x; m.sprite.position.z = m.pos.z; }
      if (m.flash) { m.flash.position.x = m.pos.x; m.flash.position.z = m.pos.z; }
      if (m.shadow) { m.shadow.position.x = m.pos.x; m.shadow.position.z = m.pos.z; }
    });
    return moved;
  }

  /* ---------- v70.57 進城/出城矩形觸發 ----------
     舊版傳送點半徑2.0+加寬±2.6，走門洞偏一點/點地路徑繞開就漏，
     毛毛實看進拱門仍南門。改矩形區：南門 |x|<5.5 且 z<-19.8
     （門洞前）→中央；中央 |x|<5.5 且 z>30.8→南門。warp 後
     1.2s 驗證 ZONE.id，未切換（TRANSIT 卡住）強制 buildZone。 */
  var gateCd = 0;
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
    try { R.warpTo(to); } catch (e) {}
    setTimeout(function () {
      var R2 = window.__RO3__;
      if (R2 && R2.ZONE && R2.ZONE.id !== to && !window.__LOBBY_ON__) {
        try { R2.buildZone(to); } catch (e) {}
      }
    }, 1200);
  }

  /* ---------- v70.57 小地圖：整圖底圖取代實心綠圓 ----------
     app updateMinimap 只填 miniColor 純色圓+小點。rAF 在 app
     幀後重畫：南門/中央用整圖（依平面幾何對位），其他圖用
     漸層+格線；傳送點/怪/玩家點放大重畫。 */
  var miniImgs = {};
  function miniImg(file) {
    if (!miniImgs[file]) { var im = new Image(); im.src = file + '?v=757'; miniImgs[file] = im; }
    return miniImgs[file];
  }
  function drawMini757() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.player || window.__LOBBY_ON__) return;
    var cv = document.querySelector('#mini canvas');
    if (!cv) return;
    var g = cv.getContext('2d');
    var S = cv.width, C = S / 2, pad = 14;
    var M = R.WORLD_MAPS && R.WORLD_MAPS[R.ZONE.id];
    var bound = (M && M.bound) || 52;
    var k = (C - pad) / (bound + 4);
    g.save();
    g.beginPath(); g.arc(C, C, C - 8, 0, 6.2832); g.clip();
    var geo = R.ZONE.id === 'prt_fild08' ? [0, 9.7, 96, 'assets/map/south_full.webp']
      : R.ZONE.id === 'prontera' ? [0, 0, 76, 'assets/map/prontera_center_full.webp'] : null;
    var drew = false;
    if (geo) {
      var im = miniImg(geo[3]);
      if (im.complete && im.naturalWidth > 1) {
        var wpx = geo[2] * k;
        g.drawImage(im, C + (geo[0] - geo[2] / 2) * k, C + (geo[1] - geo[2] / 2) * k, wpx, wpx);
        drew = true;
      }
    }
    if (!drew) {
      var grad = g.createRadialGradient(C, C, 10, C, C, C);
      grad.addColorStop(0, 'rgba(255,255,255,0.20)');
      grad.addColorStop(1, 'rgba(0,0,0,0.25)');
      g.fillStyle = grad; g.fillRect(0, 0, S, S);
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5;
      for (var i = -3; i <= 3; i++) {
        g.beginPath(); g.moveTo(C + i * C / 3.5, 8); g.lineTo(C + i * C / 3.5, S - 8); g.stroke();
        g.beginPath(); g.moveTo(8, C + i * C / 3.5); g.lineTo(S - 8, C + i * C / 3.5); g.stroke();
      }
    }
    (R.ZONE.portals || []).forEach(function (pt) {
      g.fillStyle = '#5cccff'; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.arc(C + pt.x * k, C + pt.z * k, 7, 0, 6.2832); g.fill(); g.stroke();
    });
    ((R.G && R.G.monsters) || []).forEach(function (m) {
      if (!m || m.dead || !m.pos) return;
      g.fillStyle = (m.def && m.def.aggro > 0) ? '#ff2d2d' : '#ff8fa8';
      g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(C + m.pos.x * k, C + m.pos.z * k, 5, 0, 6.2832); g.fill(); g.stroke();
    });
    var p = R.player;
    g.fillStyle = '#fff'; g.strokeStyle = 'rgba(20,30,40,0.9)'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(C + p.pos.x * k, C + p.pos.z * k, 7, 0, 6.2832); g.fill(); g.stroke();
    g.fillStyle = '#1d6fd1';
    g.beginPath(); g.arc(C + p.pos.x * k, C + p.pos.z * k, 3.2, 0, 6.2832); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(240,250,255,0.95)'; g.lineWidth = 4;
    g.beginPath(); g.arc(C, C, C - 8, 0, 6.2832); g.stroke();
  }
  function rafLoop757() {
    requestAnimationFrame(rafLoop757);
    try { separateTick(); } catch (e) {}
    try { gateTick(); } catch (e) {}
    try { drawMini757(); } catch (e) {}
  }
  requestAnimationFrame(rafLoop757);

  /* ---------- v70.57 死亡覆蓋清除 + 低等被圍生存 + 版號不壓選單 ----------
     deathpen hide() 只清 innerHTML，#deathOv 元素仍 display:flex
     全屏 z100000，返回大廳（z9000）時覆蓋殘留大廳。改輪詢：
     大廳中或玩家未死亡→覆蓋 display:none+清空；死亡中→flex。
     低等（Lv<10，與 deathpen 新手保護同門檻）受擊後給 0.5s
     無敵幀，避免怪群同幀集火秒殺、保留脫困窗口（不改怪數值）。
     系統選單開啟/大廳時隱藏版號徽章，不壓「匯入存檔」按鈕。 */
  var lastHp757 = null;
  function stateTick757() {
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
    if (badge) {
      var menu = document.getElementById('sysMenu');
      var hideBadge = window.__LOBBY_ON__ || (menu && menu.classList.contains('on'));
      var want = hideBadge ? 'none' : 'block';
      if (badge.style.display !== want) badge.style.display = want;
    }
    if (p && !p.dead && !window.__LOBBY_ON__) {
      var lv = (window.__SAVE__ && window.__SAVE__.PROG && window.__SAVE__.PROG.lv) || p.lv || 1;
      if (lastHp757 !== null && p.hp < lastHp757 && lv < 10) {
        p.invuln = Math.max(p.invuln || 0, 0.5);
      }
      lastHp757 = p.hp;
    } else lastHp757 = null;
  }

  /* ---------- 2. 說明/MVP 面板預設收合不擋場景 ---------- */
  function panelTick() {
    // v70.57 UI 佈局零重疊（桌面）：小地圖14-182 / 地點字186-202 /
    // Lv208-232(right62) + 音樂鈕208-248(right14,40寬) / MVP雷達
    // 254起 / 版號左上14-35。舊版地點字壓小地圖下緣、Lv196與
    // 音樂鈕196同列、MVP雷達206壓Lv與地點字、版號244壓雷達。
    if (!document.getElementById('uiLayout757')) {
      var st = document.createElement('style');
      st.id = 'uiLayout757';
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
    try { stateTick757(); } catch (e) {}
  }, 100);
  setInterval(function () { try { folkTick(); } catch (e) {} }, 500);

  window.__FIX754__ = { version: '70.57', freshSlot: freshSlot, moveTick: moveTick, separateTick: separateTick, gateTick: gateTick, drawMini757: drawMini757, stateTick757: stateTick757 };
})();
