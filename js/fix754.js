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
    var t128=e.target; if(t128&&(t128.tagName==='INPUT'||t128.tagName==='TEXTAREA'||t128.isContentEditable)) return; // v70.128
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
    /* v70.86 脫困穿牆根因修復：舊版卡住 0.45s 就沿意圖方向瞬移
       1.7，只查中央噴泉圈與舊 ±bound，完全不查 colliders——
       玩家頂著攤位/房屋/拱門柱/水域推，脫困就把人瞬移進
       footprint 內站上屋頂，footprint 加再大也擋不住。改：候選
       落點與路徑都必須不被 footprint 擋（統一碰撞核心），先試
       意圖方向、再試左右側移脫困；全被擋就停下清目的地，
       絕不瞬移穿牆。邊界改 boundRect 矩形夾制。 */
    var dirs = [intent, [-intent[1], intent[0]], [intent[1], -intent[0]]];
    var placed = false, nx = p.pos.x, nz = p.pos.z;
    for (var di = 0; di < dirs.length && !placed; di++) {
      var cand = { x: p.pos.x + dirs[di][0] * 1.7, z: p.pos.z + dirs[di][1] * 1.7 };
      if (R.clampToBound) R.clampToBound(cand);
      if (R.pointBlocked && R.pointBlocked(cand.x, cand.z, 0.5)) continue;
      if (R.lineBlocked && R.lineBlocked(p.pos.x, p.pos.z, cand.x, cand.z, 0.5)) continue;
      nx = cand.x; nz = cand.z; placed = true;
    }
    if (!placed) {
      /* v70.157 不清目的地/不打回:卡住交給 mover detour/側移,脫困只做安全推出。 */
      lastPos = [p.pos.x, p.pos.z]; stuckSince = now; return;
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
    var rad = function (m) { return Math.max(1.06, Math.min(1.30, (m.size || 2) * 0.50)); }; // v70.60 半徑加大:舊0.95~1.18中心距~2.1但sprite高1.95經俯角投影縱向仍疊,改橢圓度量(見下)
    var petSp = window.__PET__ && window.__PET__.on &&
      window.__PET__.sprite && window.__PET__.sprite();
    var anchors = [[p.pos.x, p.pos.z, 0.72]]; // v70.124 玩家錨半徑縮小,配合各向同性分離
    if (petSp && petSp.visible) anchors.push([petSp.position.x, petSp.position.z, 0.80]);
    if (R.ZONE.id === 'prt_fild08') {
      anchors.push([-4.2, -18.4, 0.80]); anchors.push([4.2, -18.4, 0.80]); // v70.60 守衛站位
    }
    var moved = 0;
    // v70.60 分離實機仍疊根因:舊版歐氏中心距2.1只夠橫向,sprite高1.95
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
        anchors.forEach(function (c, ci) {
          // v70.124 玩家錨(ci=0)改各向同性:舊橢圓度量使南北向最小距3.39>近戰出手2.47,追怪打不到;怪-怪/守衛保留橢圓防疊
          var zsA = ci === 0 ? 1 : ZS;
          var dx = m.pos.x - c[0], dz = m.pos.z - c[1];
          var d = Math.hypot(dx, dz * zsA), minD = rad(m) + c[2];
          if (d >= minD) return;
          if (d < 0.001) { var a = i * 2.39996; dx = Math.cos(a); dz = Math.sin(a) / zsA; d = 1; }
          var step = Math.min(minD - d, 0.30);
          m.pos.x += (dx / d) * step; m.pos.z += (dz * zsA / d) * step / zsA; moved++;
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
        var tz = p.pos.z + Math.sin(ang) * 2.15; // v70.124 環繞槽位南北距3.08->2.15,在出手距離內
        var dx = tx - m.pos.x, dz = tz - m.pos.z;
        var d = Math.hypot(dx, dz);
        if (d > 0.15) {
          var st = Math.min(d * 0.16, 0.085);
          m.pos.x += (dx / d) * st; m.pos.z += (dz / d) * st; moved++;
        }
      });
    }
    // 城門安全區(v70.60 擴大):玩家接近門洞(z<-13.5)怪即脫仇恨、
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
  // v70.60 A 進中央失敗根因鏈:app warpTo 在 buildZone throw 時
  // TRANSIT.busy 永不重置,之後所有 warpTo 全 no-op,玩家留在南門
  // 北側米色建築區、怪持續追擊、地點字仍南門;舊 gateTick 只在
  // 1.2s 後強制 buildZone 一次且吞掉例外,失敗就放棄。改:觸發後
  // 多段驗證(0.7/1.5/2.6/4s),未切換就直接 buildZone 重試(繞過
  // TRANSIT),切換後驗證中央怪已清/整圖平面存在並叫 townrebuild
  // 守衛補齊;例外記錄到 __GATE_ERR759__ 不吞。
  function clearWarpOverlay760() {
    // v70.60 app warpTo 在 buildZone throw 時 inner setTimeout 永不排程，
    // #warping 全屏遮罩(z60)與 TRANSIT.busy 永不清除：點擊全被遮罩攔截
    // =進中央後點地不動、怪持續圍聚。遮罩改 pointer-events:none(見
    // uiCss)+本看門狗逾時強制移除，移動不被載入遮罩綁死。
    var w = document.getElementById('warping');
    if (w && w.classList.contains('on')) w.classList.remove('on');
  }
  function gateVerify759(to) {
    var R = window.__RO3__;
    if (!R || !R.ZONE || window.__LOBBY_ON__) return;
    if (R.ZONE.id !== to) {
      gateTries759++;
      try { R.buildZone(to, { spawn: 'portal' }); } catch (e) { window.__GATE_ERR759__ = String(e && e.message || e); }
    }
    if (R.ZONE.id === to) {
      gateTarget759 = null; gateTries759 = 0;
      // 換圖完成清理：怪不跟進(中央清怪由 townrebuild)、鎖定/移動目標
      // 重置、地點字即時同步、warping 遮罩清除，冷路徑也能繼續點地移動
      if (R.player) { R.player.target = null; R.player.moveTarget = null; R.player.goal = null; }
      if (R.G && R.G.monsters) R.G.monsters.forEach(function (m) { m.aggro = false; if (m.windup) m.windup = 0; });
      clearWarpOverlay760();
      loadMaskEpisode760 = null; // 新地圖新遮罩集數(見 loadMask)
      try { if (window.__TOWNREBUILD__) window.__TOWNREBUILD__.guardBodies(R); } catch (e) {}
      syncMiniName759(R);
    } else if (gateTries759 >= 4) {
      // 多段重試仍未切換：先解除遮罩讓玩家能移動/再走一次門，不卡死
      clearWarpOverlay760();
      gateTarget759 = null; gateCd = 0;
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
    [700, 1500, 2600, 4000, 6000].forEach(function (ms) {
      setTimeout(function () { if (gateTarget759 === to) gateVerify759(to); }, ms);
    });
    setTimeout(clearWarpOverlay760, 2600);
  }

  /* ---------- 前版 小地圖：整圖底圖取代實心綠圓 ----------
     app updateMinimap 只填 miniColor 純色圓+小點。rAF 在 app
     幀後重畫：南門/中央用整圖（依平面幾何對位），其他圖用
     漸層+格線；傳送點/怪/玩家點放大重畫。 */
  var miniImgs = {};
  function miniImg(file) {
    if (!miniImgs[file]) { var im = new Image(); im.src = file + '?v=761'; miniImgs[file] = im; }
    return miniImgs[file];
  }
  // v70.60 小地圖整圖開頁即預載(與平面/preload 同 URL ?v=760 共用快取)，
  // 冷進場不再實心綠圓格紋等圖；未就緒時保留上一幀不清空(見 drawMini)。
  miniImg('assets/map/south_full.webp');
  // v70.94 中央路線A:小地圖不用舊整圖(漸層+格線+標記)
  var miniLastZone760 = null;
  // v70.60 小地圖單一繪製路徑：舊版 app updateMinimap 每100ms填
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
    g.fillStyle = '#2c3444'; g.fillRect(0, 0, S, S); // v70.60 未載底色深藍灰，非實心綠
    var geo = R.ZONE.id === 'prt_fild08' ? [0, -8.8, 60, 'assets/map/south_full.webp']
      : null; // v70.94 中央路線A無整圖底圖
    // 整圖未到且同地圖已有好幀：保留上一幀(只更新標記需重畫底圖，
    // 故仍走下方；但底色改深藍灰+載入環，不再實心綠圓)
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
    // v70.60 玩家標記再加大(畫布336顯示168，舊15px只剩7.5 CSS px)+
    // 白光暈環+深描邊，與傳送青菱形/怪紅粉圓一眼可分
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, 20, 0, 6.2832); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.88)';
    g.beginPath(); g.arc(0, 0, 18, 0, 6.2832); g.fill();
    g.fillStyle = '#fff'; g.strokeStyle = 'rgba(5,15,30,1)'; g.lineWidth = 4.2;
    g.beginPath(); g.moveTo(0, -19); g.lineTo(14, 15); g.lineTo(0, 7); g.lineTo(-14, 15);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#0b5fd7'; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.arc(0, 0, 5.6, 0, 6.2832); g.fill(); g.stroke();
    g.restore();
    g.restore();
    g.strokeStyle = 'rgba(240,250,255,0.95)'; g.lineWidth = 4;
    g.beginPath(); g.arc(C, C, C - 8, 0, 6.2832); g.stroke();
  }
  function rafLoop758() {
    requestAnimationFrame(rafLoop758);
    if (!renderHookOn) { try { separateTick(); } catch (e) {} } // v70.60 分離改 render 鉤子（app 更新後、繪製前），rAF 只作鉤子未就緒保底
    try { gateTick(); } catch (e) {}
    if (!renderHookOn) { try { drawMini758(); } catch (e) {} } // v70.60 鉤子就緒後小地圖只走 render 路徑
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
    // v70.60 A 開選單版號仍可見:watcher 綁舊 menu 元素/visfix 每2s
    // 寫回 display。改每100ms以 querySelector 現查同步 body class,
    // CSS !important 為最終裁決,與 B 一致隱藏。
    document.body.classList.toggle('sys-open758', !!menu759);
    // v70.60 第一幀前隱藏遊戲 UI(index inline CSS 以 body.world-on760
    // 為開關)：標題/大廳期不露 HUD/小地圖，進世界才顯示
    document.body.classList.toggle('world-on760', !!(R && !window.__LOBBY_ON__));
    if (badge) {
      var hideBadge = window.__LOBBY_ON__ || !!menu759;
      var want = hideBadge ? 'none' : 'block';
      if (badge.style.display !== want) badge.style.display = want;
      if (window.__VERSION__ && badge.textContent !== window.__VERSION__) badge.textContent = window.__VERSION__; /* v70.140 守單一來源,不寫死 */
    }
    // v70.60 標題面板 v18(app.min 大廳模板寫死)統一 v70.60
    var loginEm = document.querySelector('.lb-login-bar em');
    if (loginEm && window.__VERSION__ && loginEm.textContent !== window.__VERSION__) loginEm.textContent = window.__VERSION__; /* v70.140 登入列同單一來源 */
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
      if (!o.isSprite || (o.renderOrder !== 36 && o.userData.__z85 !== 'folk')) return; // v70.85 z排序標籤
      // v70.95 刪除舊噴泉橢圓(rx8.1) sprite 瞬移:與 routea 統一碰撞
      // (噴泉圓r4.15)互相打架,居民 sprite 每500ms被跳推=左右跳舞來源。
      // 居民位置只由 townplus+routea folkGuard 決定,此處只守y/錨點。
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


  /* ================= v70.60 實看未過修復（render 鉤子統一最終寫入） =================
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
    egg: { cx: 0.559, top: 0.848 }, xporing: { cx: 0.613, top: 0.711 },
    mvp_stormy: { cx: 0.492, top: 0.973 }, mvp_bishop: { cx: 0.541, top: 0.984 },
    mvp_chronos: { cx: 0.506, top: 0.969 }, mvp_starfall_dragon: { cx: 0.500, top: 0.895 },
    mvp_chaos_rift_lord: { cx: 0.496, top: 0.953 },
    mvp_moonlight: { cx: 0.500, top: 0.950 }, mvp_ifrit: { cx: 0.500, top: 0.950 },
    mvp_lord: { cx: 0.500, top: 0.950 }
  };
  var MOB_CAP759 = { dewbug: 1.35, worm: 1.45, poring: 1.35, mush: 1.70, mossling: 1.55, crab: 1.60 }; // v70.60 橫寬怪再封頂，不寬於玩家

  // v70.79 MVP/世界王放大：舊公式只認 mvpId/bossId/m.rank（m.rank 從未寫入，
  // rank 在 def），星墜巨龍/混沌裂隙之主與世界王（__wb）全被當一般怪封頂
  // 格高1.95，內容高約1.7-1.9 < 玩家2.05。改依身分給專屬格高：內容高=
  // 格高x內容佔格（idle0實測0.88-0.98），目標玩家1.3-1.6倍（2.67-3.28）。
  // 小怪/小王（rank boss/mini）不動，維持舊封頂。
  var MVP_CELL778 = { mvp_moonlight: 3.55, mvp_stormy: 3.35, mvp_ifrit: 3.55,
    mvp_lord: 3.65, mvp_bishop: 3.30, mvp_chronos: 3.40,
    mvp_starfall_dragon: 3.60, mvp_chaos_rift_lord: 3.45 };
  var WB_CELL778 = { wb_king: 3.50, wb_guard: 3.40, wb_clock: 3.45 };
  function bossCell778(m, key) {
    if (m.__wb) return WB_CELL778[(m.__wbdef && m.__wbdef.id)] || 3.45;
    var k = m.mvpId ? ('mvp_' + m.mvpId) : (m.bossId ? ('mvp_' + m.bossId) : (m.mobKey || m.type || key));
    if (MVP_CELL778[k]) return MVP_CELL778[k];
    if ((m.def && m.def.rank === 'mvp') || /^mvp_/.test(k || '')) return 3.45;
    return 0;
  }
  function mobWant758(m) {
    var bc = bossCell778(m, m.mobKey || m.type);
    if (bc) return bc;
    var boss = m.mvpId || m.bossId || m.rank === 'mvp' || m.rank === 'boss';
    if (boss) return Math.min(Math.max((m.size || 2) * 0.82, 2.2), 3.2);
    // v70.60 橫寬怪(露芽蟲內容寬接近格寬)封頂更低,不寬於玩家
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
    /* v70.142 名牌同步移preRender758尾真最後寫入(舊版在函式頭,
       後面separate/ensureNpcs/shrink/hint/bubble仍可覆寫);
       early-return路徑也先同步,大廳/世界地圖hideAll成對藏 */
    var syncLast142 = function () {
      try { if (window.__ART132__ && window.__ART132__.sync141) window.__ART132__.sync141(); } catch (e) {}
    };
    var R = window.__RO3__;
    if (!R || !R.player || !R.ZONE || window.__LOBBY_ON__ || window.__GPAUSE__) { syncLast142(); return; }
    var p = R.player;
    // 1) 分離（app 移動後、繪製前；sprite 同步在 separateTick 內）
    try { separateTick(); } catch (e) {}
    // 2) 怪本體/尺寸/影子/血條最終寫入
    if (R.G && R.G.monsters) R.G.monsters.forEach(function (m) {
      if (!m || !m.sprite || !m.pos) return;
      // v70.60 本體守衛移到 render 鉤子(app 更新後、繪製前最終寫入)：
      // 真圖未到掛保底本體真的顯示，不再被 __MOBS__.tick 1x1 canvas 蓋掉
      if (!m.dead && window.__VISFIX__ && window.__VISFIX__.ensureBody) {
        try { window.__VISFIX__.ensureBody(m); } catch (e) {}
      }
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
          if (m.shadow.material) m.shadow.material.opacity = 0.74; // v70.60 影子加深貼地
          m.shadow.renderOrder = 4;
        }
      }
      // 血條普遍顯示：近距存活怪一律顯示，名牌下方、內容頂上方6px
      if (m.bar) {
        var bodyOk760 = m.sprite.material && texOk758(m.sprite.material.map) && m.sprite.visible;
        var nearBar = bodyOk760 && !m.dead && Math.abs(m.pos.x - p.pos.x) + Math.abs(m.pos.z - p.pos.z) < 34;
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
            var by = s.y - (geo.top - anchor) * Math.abs(sp.scale.y) * ppu - 2; // v70.125 血條底貼內容頂2px(舊6px浮空)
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
        //v318 no bob
        if (p.sprite.material) p.sprite.material.rotation = 0; //v318 no tilt
      }
      if (p.shadow) {
        p.shadow.position.set(p.pos.x, p.pos.y + 0.055, p.pos.z);
        p.shadow.scale.set(1.72, 0.94, 1);
        if (p.shadow.material) p.shadow.material.opacity = 0.76; // v70.60 玩家影子加深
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
          var headY = ps.y - (0.90 - (p.sprite.center ? p.sprite.center.y : 0)) * Math.abs(p.sprite.scale.y) * pppu; // v70.125 與app/visfix同公式置中
          if (bars[0]) bars[0].style.transform =
            'translate(' + ps.x + 'px,' + (headY - 14) + 'px) translate(-50%,-100%)';
          if (bars[1]) bars[1].style.transform =
            'translate(' + ps.x + 'px,' + (headY - 5) + 'px) translate(-50%,-100%)';
        }
      }
    }
    // 5) 寵物名牌置中內容中心（最終寫入）
    var petSp = window.__PET__ && window.__PET__.sprite && window.__PET__.sprite();
    var petTag = document.getElementById('petTag');
    if (petSp && petTag && R.toScreen) {
      var petOk = petSp.visible && petSp.material &&
        texOk758(petSp.material.map) && Math.abs(petSp.scale.y) > 0.5;
      if (!petOk) { if (petTag.style.display !== 'none') petTag.style.display = 'none'; }
      else {
        var ts = R.toScreen(petSp.position.x, petSp.position.y, petSp.position.z);
        var tsx = R.toScreen(petSp.position.x + 1, petSp.position.y, petSp.position.z);
        var tppu = Math.abs(tsx.x - ts.x);
        var tAnchor = petSp.center ? petSp.center.y : 0;
        var tagX = ts.x + (0.539 - 0.5) * Math.abs(petSp.scale.x) * tppu;
        var tagY = ts.y - (0.76 - tAnchor) * Math.abs(petSp.scale.y) * tppu - 2; // v70.60 名牌貼內容頂不偏上
        // v70.60 寵物名牌不壓玩家：與玩家頭頂矩形重疊時上移一列
        if (p.sprite && R.toScreen) {
          var pps = R.toScreen(p.sprite.position.x, p.sprite.position.y, p.sprite.position.z);
          var pHeadY = pps.y - 0.92 * Math.abs(p.sprite.scale.y) * tppu;
          if (Math.abs(tagX - pps.x) < 78 && Math.abs(tagY - pHeadY) < 34) tagY = Math.min(tagY, pHeadY - 36);
        }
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
    /* v70.131 plusTag 單一權威 art131:plusTagTick759 停寫(錨攤位錯位競寫根因) */
    syncLast142(); /* v70.142 繪製前最後寫入:成對可見/刪重複體定案 */
    /* v70.143 泡泡移sync之後:讀本幀pairVisible/occludedBy,不用上一幀
       狀態藏人泡泡還留一幀離身;DOM泡泡不影響3D最後寫入 */
    try { bubbleTick758(R); } catch (e) {}
  }
  // 中央 NPC 名牌板 3.0x0.8 巨牌蓋 NPC 與玩家下半身 -> 2.0x0.53，
  // 位置貼本體頭頂上方；攤位 sprite 高封頂 2.05 不蓋玩家動線。
  function shrinkPlates758(R) {
    if (!R.ZONE || !R.ZONE.group) return 0;
    var n = 0;
    R.ZONE.group.traverse(function (o) {
      if (!o.isSprite) return;
      /* v70.141 舊牌ro38/z85 plate源頭刪除(art132),shrink停寫名牌 */
      if ((o.renderOrder === 40 || o.userData.__z85 === 'stall') && Math.abs(o.scale.y) > 2.05) {
        var k = 2.05 / Math.abs(o.scale.y);
        o.scale.set(o.scale.x * k, 2.05, 1);
        n++;
      } else if (R.ZONE.id === 'prt_fild08' && o.renderOrder < 18 &&
                 Math.abs(o.scale.y) > 3.4 && Math.abs(o.scale.x) < 20) {
        // v70.60 南門樹冠封頂再降:殘留拼貼樹 sprite 高封3.4
        // (整圖內樹木為圖面構圖,不在此列)
        var k2 = 3.4 / Math.abs(o.scale.y);
        o.scale.set(o.scale.x * k2, 3.4, 1);
        n++;
      } else if (Math.abs(o.scale.y) > 2.4 && Math.abs(o.scale.x) < 6 &&
                 (R.ZONE.portals || []).some(function (pt) {
                   return Math.hypot(o.position.x - pt.x, o.position.z - pt.z) < 3;
                 })) {
        // v70.60 傳送陣視覺封頂2.4：巨大青色傳送陣不蓋動線/守衛
        var k3 = 2.4 / Math.abs(o.scale.y);
        o.scale.set(o.scale.x * k3, 2.4, 1);
        n++;
      }
    });
    return n;
  }
  // 委託板等互動提示對位：#plusHint 原為底部置中 pill、nearNpc
  // 半徑11，玩家在副本入口(0,16.5)旁也跳「點擊委託板互動」且
  // 位置在畫面下方看似錯位。改：提示錨定該 NPC 本體上方，
  // 距離>6 不顯示（點擊互動半徑不動）。
  /* v70.133 提示錨 NPC 本體座標(老闆含 dz=1.35 本體位,非攤位位);
     優先取 central actor 本體即時座標,表為後備 */
  var HINT_POS758 = {
    '委託板': [-5.4, 12.0], '雜貨商人': [5.4, 13.35], '旅館': [-7.6, -2.2],
    '每日商人': [7.6, -0.85], '副本入口': [0, 16.5], '委託人艾蓮': [-8.8, 10.55]
  };
  var HINT_OWNER_X758 = { '委託人艾蓮': -8.8, '雜貨商人': 5.4, '每日商人': 7.6 };
  function hintBodyPos758(name) {
    var ox = HINT_OWNER_X758[name];
    if (ox !== undefined) {
      try {
        var part = window.__CENTRAL__ && window.__CENTRAL__.part('npc');
        var acts = part && part.actors ? part.actors() : [];
        for (var i = 0; i < acts.length; i++)
          if (acts[i].kind === 'owner' && acts[i].x === ox && acts[i].sp)
            return [acts[i].x, acts[i].z, acts[i]]; /* v70.141 grp座標;v70.146 附actor查bodyCover */
      } catch (e) {}
    }
    return HINT_POS758[name];
  }
  /* v70.135 bubbleDebug:atmos未提供時讀全域除錯狀態+DOM顯示數 */
  if (window.__ATMOS__ && !window.__ATMOS__.bubbleDebug) {
    window.__ATMOS__.bubbleDebug = function () {
      var d = window.__BUBDEBUG135__ || {};
      return { best: d.best || null, dist: d.dist, coolLeft: d.coolLeft,
        showing: document.querySelectorAll('.atm-bub.on').length };
    };
  }
  function hintTick758(R) {
    var hint = document.getElementById('plusHint');
    if (!hint || R.ZONE.id !== 'prontera') return;
    if (!hint.classList.contains('on')) return;
    var txt = hint.textContent || '';
    var name = null;
    Object.keys(HINT_POS758).forEach(function (k) { if (txt.indexOf(k) >= 0) name = k; });
    if (!name || !R.toScreen) return;
    var pos = hintBodyPos758(name);
    /* v70.146 泡泡與名牌同政策:本體被遮(bodyCover>0.3/occludedBy)
       hint同步藏,不再牌被蓋泡泡浮棚頂隔棚離身 */
    if (pos[2] && ((pos[2].bodyCover144 || 0) > 0.3 || pos[2].occludedBy)) {
      hint.style.display = 'none'; return; }
    var d = Math.hypot(R.player.pos.x - pos[0], R.player.pos.z - pos[1]);
    if (d > 11) { hint.style.display = 'none'; return; } /* v70.135 與nearNpc半徑11統一,無6-11空窗 */
    hint.style.display = '';
    var s = R.toScreen(pos[0], (R.terrainY ? R.terrainY(pos[0], pos[1]) : 0) + 2.4, pos[1]); // v70.146 錨老闆頭頂y+2.4貼商人(舊2.85投影落攤棚頂上方隔棚浮空)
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
      /* v70.133 泡泡錨 NPC 本體即時座標每幀投影,不再用玩家位置反推世界錨點;
         無本體錨的泡泡直接隱藏,不漂移 */
      var ent = el.__bubEnt;
      var pos = ent && ent.getPos ? ent.getPos() : null;
      /* v70.136 本體未就緒或玩家已走遠(>8成對被遮)泡泡同步隱藏貼NPC */
      if (!pos || pos.ready === false || pos.occluded ||
          Math.hypot(R.player.pos.x - pos.x, R.player.pos.z - pos.z) > 8) { /* v70.138 被遮同步隱藏不離身 */
        el.style.display = 'none'; return; }
      var s = R.toScreen(pos.x, pos.y || 2.55, pos.z);
      if (isFinite(s.x) && isFinite(s.y)) {
        el.style.display = '';
        el.style.left = s.x + 'px';
        el.style.top = (s.y - 6) + 'px';
      }
    });
    // v70.60 三個「嗨，冒險者!」泡泡重疊:居民 key 隨座標變動繞過
    // 冷卻、pool 三格同時 on 且錨點相近。收集可見泡泡,矩形重疊
    // 者依序上移一列(34px)錯開,不遮本體。
    var bubs = [], seenTxt760 = {};
    document.querySelectorAll('.atm-bub.on').forEach(function (el) {
      var x = parseFloat(el.style.left), y = parseFloat(el.style.top);
      if (!isFinite(x) || !isFinite(y)) return;
      // v70.60 相同台詞泡泡去重：兩句「噴水池的水好涼啊。」上下疊
      // 只留第一句，其餘隱藏(居民 key 變動繞過冷卻的殘留)
      var t760 = (el.textContent || '').trim();
      if (t760 && seenTxt760[t760]) { el.style.display = 'none'; return; }
      if (t760) seenTxt760[t760] = 1;
      /* v70.143 刪復活行:第一段因未就緒/被遮/走遠隱藏的泡泡,
         去重段無條件復活停舊left/top=離身根源;隱藏者不入排版 */
      if (el.style.display === 'none') return;
      bubs.push({ el: el, x: x, y: y, w: el.offsetWidth || 110 });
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
  // v70.60 NPC 名牌錨點:townplus tagY=3.95(攤位原高3.82時期),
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
  // v70.60 永久守候:就地進世界/重建 renderer 後舊鉤子失效,
  // 分離/小地圖/血條全退回被 app 覆寫(A 既有存檔路徑)。每500ms
  // 檢查 renderer 身分,換了就重裝;renderHookOn 反映真實狀態。
  setInterval(function () {
    var R = window.__RO3__;
    renderHookOn = !!(R && R.renderer && R.renderer.__hook758);
    if (!renderHookOn) installRenderHook758();
  }, 500);

  /* ---------- v70.60 載入遮罩：整圖/本體就緒前不露淡藍空白 ----------
     根因：#loading(#bfe3ff,z50) 在第一幀 render 後就關閉，
     但南門整圖(939KB)與職業表尚未載完，且名牌(z60)在遮罩
     之上，畫面=整片淡藍只剩名牌/血條數秒。改自有遮罩
     z-index 200 蓋過名牌/血條，大廳關閉後顯示至整圖平面
     掛上貼圖+玩家本體貼圖可用才淡出；最長15s保底放行。 */
  var loadMask758 = null, loadMaskSince758 = 0, loadMaskEpisode760 = null, loadMaskShown333 = 0;
  function ensureLoadMask758() {
    if (loadMask758 && loadMask758.parentNode) return loadMask758;
    var el = document.createElement('div');
    el.id = 'loadMask758';
    el.style.cssText = 'position:fixed;inset:0;z-index:200;display:none;' +
      'align-items:center;justify-content:center;flex-direction:column;gap:12px;' +
      'background:radial-gradient(ellipse at 50% 30%,#22335c 0%,#101a30 55%,#05080f 100%);' +
      'color:#e8d6a8;font:700 15px "Noto Sans TC","Microsoft JhengHei",sans-serif;letter-spacing:2px';
    el.innerHTML = '<div style="font-size:26px;letter-spacing:6px">奕語物語</div>' +
      '<div id="loadMaskTxt758" style="font-size:13px;color:#b9c8e2">正在載入普隆德拉…</div>' +
      '<div style="width:min(300px,62vw);height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden">' +
      '<div id="loadMaskBar760" style="height:100%;width:0%;background:linear-gradient(90deg,#f0cf85,#fff6d8);transition:width .25s"></div></div>' +
      '<button id="loadMaskRetry337" style="display:none;cursor:pointer;padding:10px 22px;border-radius:8px;border:1px solid #d8b46a;background:linear-gradient(#f6d78d,#e0b562);color:#3b2a08;font-weight:700;font-size:14px">重新載入</button>';
    /* v70.337 世界沒建起來(0/0)逾時不藏遮罩露空白,給可點重試出口 */
    el.querySelector('#loadMaskRetry337').addEventListener('click', function () {
      location.href = location.pathname + '?r=' + Date.now();
    });
    document.body.appendChild(el);
    loadMask758 = el;
    return el;
  }
  function realTex760(t) {
    // 真圖就緒：image complete 且 naturalWidth>1(canvas 保底不算)
    return !!(t && t.image && t.image.src && t.image.complete && t.image.naturalWidth > 1);
  }
  // v70.60 遮罩就緒明細(嚴格)：整圖平面真圖+玩家真圖+近距怪種 idle0
  // 真圖+寵物真圖+守衛真圖+中央 NPC 本體。舊版 texOk 把 canvas 保底/
  // 1x1 外 canvas 算就緒，冷快取遮罩太早淡出=只剩名牌血條/米磚空景；
  // 且 15s 保底計時不重置，第一次逾時後換圖遮罩永遠不再出現。
  function worldReadyDetail760() {
    var R = window.__RO3__;
    var d = { ok: false, done: 0, total: 0, label: '建立場景', zone: null, fallbackOk: false };
    if (!R || !R.ZONE || !R.ZONE.id || !R.player) return d;
    d.zone = R.ZONE.id;
    var checks = [];
    var planeOk334 = true;
    if (R.ZONE.id === 'prontera' || R.ZONE.id === 'prt_fild08') {
      planeOk334 = !!(window.__TOWNREBUILD__ && window.__TOWNREBUILD__.planeReady(R));
      checks.push(['中央路線A地圖', planeOk334]);
    }
    var sp = R.player.sprite;
    // v70.333 職業sheet切幀是canvas貼圖(無src),realTex760永遠判未就緒
    // =遮罩卡「等待玩家本體」;真圖判定改customArt且非pending且貼圖可用
    var playerReal333 = !window.__SHEETPENDING332__ &&
      !!((window.__SHEET__ && window.__SHEET__.customArt) || realTex760(sp && sp.material && sp.material.map)) &&
      !!(sp && sp.material && texOk758(sp.material.map));
    checks.push(['玩家本體', playerReal333]);
    var p = R.player, seenSpecies = {}, mobOk = true, mobFallback = true, hasMob = false;
    if (R.G && R.G.monsters) R.G.monsters.forEach(function (m) {
      if (!m || m.dead || !m.pos) return;
      if (Math.abs(m.pos.x - p.pos.x) + Math.abs(m.pos.z - p.pos.z) > 36) return;
      hasMob = true;
      var key = m.mobKey || m.type;
      if (!seenSpecies[key]) {
        seenSpecies[key] = 1;
        if (!(window.__VISFIX__ && window.__VISFIX__.mobArtReady && window.__VISFIX__.mobArtReady(m))) mobOk = false;
      }
      if (!(m.sprite && m.sprite.visible && m.sprite.material && texOk758(m.sprite.material.map))) mobFallback = false;
    });
    if (hasMob) checks.push(['怪物本體', mobOk]);
    if (window.__PET__ && window.__PET__.on) {
      var petSp = window.__PET__.sprite && window.__PET__.sprite();
      var petReal = !!(petSp && petSp.material && realTex760(petSp.material.map)) ||
        !!(window.__VISFIX__ && window.__VISFIX__.petArtReady && window.__VISFIX__.petArtReady());
      checks.push(['寵物本體', petReal]);
      if (!(petSp && petSp.visible && petSp.material && texOk758(petSp.material.map))) mobFallback = false;
    }
    /* v70.335 城門守衛/中央NPC是非關鍵圖(NPC圖全清未重生,guard2
       不在包內):舊版列遮罩必要檢查+保底門檻,真圖永遠不到=
       冷開遮罩等滿硬上限、guard2逾時看似擋住載入。改不列檢查、
       不擋保底放行;守衛canvas保底本體照常顯示,真圖到自動換。 */
    d.total = checks.length;
    d.done = checks.filter(function (c) { return c[1]; }).length;
    var firstBad = checks.filter(function (c) { return !c[1]; })[0];
    d.label = firstBad ? firstBad[0] : '完成';
    d.ok = d.done === d.total;
    // v70.334 保底放行須地圖真圖+玩家真圖都到:舊版南門免查地圖、
    // 不查玩家,333縮短逾時後遮罩先放行=地圖全黑+本體藏著只剩名牌
    d.fallbackOk = mobFallback && planeOk334 && playerReal333;
    d.planeOk338 = planeOk334; d.mobFallback338 = mobFallback; d.playerReal338 = playerReal333;
    return d;
  }
  function worldReady758() { return worldReadyDetail760().ok; }
  function epReleased125() { return !!(loadMaskEpisode760 && loadMaskEpisode760.released); }
  function loadMaskTick758() {
    var el = ensureLoadMask758();
    var inLobby = !!window.__LOBBY_ON__ ||
      (document.body && document.body.classList.contains('lobby-on'));
    if (inLobby) {
      if (el.style.display !== 'none') el.style.display = 'none';
      loadMaskSince758 = 0; loadMaskEpisode760 = null;
      return;
    }
    // v70.334 硬保底:遮罩連續顯示逾22s一律放行進地圖(地面保底色+
    // 本體未到先藏,真圖到自動換上,不露程序小人/不黑圖),不無限等;
    // 333的6s太短,手機冷開地圖+4.4MB sheet未到就放行=黑圖藏本體
    if (el.style.display === 'flex') {
      if (!loadMaskShown333) loadMaskShown333 = Date.now();
      else if (Date.now() - loadMaskShown333 > 14000) { /* v70.338 連續顯示硬保底22s->14s:手機冷開等滿22s被當進不去;世界已建放行進場(地面保底色/本體後補),0/0仍留重試 */
        if (!window.__RO3__) {
          /* v70.337 0/0=世界未建立,藏遮罩只露空白/凍結大廳且無出口;
             留遮罩+顯示重試按鈕,文字講清卡在哪。 */
          var rt337 = document.getElementById('loadMaskRetry337');
          if (rt337) rt337.style.display = '';
          var tx337 = document.getElementById('loadMaskTxt758');
          if (tx337) tx337.textContent = '場景建立逾時（等待建立場景）';
          return;
        }
        loadMaskShown333 = 0;
        if (loadMaskEpisode760) loadMaskEpisode760.released = true;
        el.style.display = 'none';
        clearWarpOverlay760();
        return;
      }
    } else loadMaskShown333 = 0;
    var d = worldReadyDetail760();
    // v70.125 切圖進行中(warping遮罩/gate目標)立刻顯示本遮罩蓋住拆場景的
    // 空白藍虛空與舊標籤血條;舊版等新zone就緒檢查才顯示,拆場景空窗全露
    var warpingEl = document.getElementById('warping');
    if ((warpingEl && warpingEl.classList.contains('on')) || gateTarget759) {
      if (epReleased125() && loadMaskEpisode760.zone === (gateTarget759 || d.zone)) {
        if (el.style.display !== 'none') el.style.display = 'none'; // v70.333 已逾時放行不反覆閃遮罩
        return;
      }
      if (!loadMaskEpisode760 || loadMaskEpisode760.zone !== (gateTarget759 || d.zone)) {
        loadMaskEpisode760 = { zone: gateTarget759 || d.zone, since: Date.now(), released: false };
        loadMaskSince758 = loadMaskEpisode760.since;
      }
      /* v70.335 warping分支舊版無保底/逾時放行,只有22s連續顯示
         硬保底:冷開warping未清就停「正在載入場景…」等滿22s。
         改:已到目標圖且地圖+玩家真圖就緒2.5s放行;本集數等滿
         20s一律放行進地圖(保底色地面/本體後補),不無限等。 */
      var waitedW335 = Date.now() - loadMaskEpisode760.since;
      if ((waitedW335 > 2500 && d.fallbackOk && (!gateTarget759 || d.zone === gateTarget759)) ||
          waitedW335 > 12000) { /* v70.338 warping硬放行20s->12s */
        loadMaskEpisode760.released = true;
        if (el.style.display !== 'none') el.style.display = 'none';
        clearWarpOverlay760();
        return;
      }
      if (el.style.display !== 'flex') el.style.display = 'flex';
      var wtxt = document.getElementById('loadMaskTxt758');
      if (wtxt) wtxt.textContent = '正在載入' + ((gateTarget759 || d.zone) === 'prontera' ? '普隆德拉中央' : (gateTarget759 || d.zone) === 'prt_fild08' ? '普隆德拉南門' : '場景') + '…';
      return;
    }
    // 每集數(每張地圖一次進入)獨立計時：換圖/重進重新等，不再一次
    // 逾時後永遠放行；同一集數逾時放行後不反覆閃遮罩。
    if (!loadMaskEpisode760 || (d.zone && loadMaskEpisode760.zone && loadMaskEpisode760.zone !== d.zone)) {
      loadMaskEpisode760 = { zone: d.zone, since: Date.now(), released: false };
      loadMaskSince758 = loadMaskEpisode760.since;
    } else if (d.zone && !loadMaskEpisode760.zone) {
      loadMaskEpisode760.zone = d.zone; /* v70.336 zone由null變已知不重置計時,免遮罩雙倍等 */
    }
    var ep = loadMaskEpisode760;
    if (d.ok || ep.released) {
      if (el.style.display !== 'none') el.style.display = 'none';
      clearWarpOverlay760(); // v70.125 場景就緒同步清warping,載入字不殘留
      return;
    }
    var waited = Date.now() - ep.since;
    // 給足等待：地圖+玩家真圖到才保底放行，硬上限20s不卡死
    // (進度條/文字全程顯示在等什麼,逾時進場地面保底色不黑)。
    /* v70.338 手機卡3/4等待玩家本體:地圖+怪物已就緒只差本體時6s放行
       (本體未到先藏名牌血條在,真圖到自動換上,不露程序小人);
       硬上限20s->12s。d.total=0(世界未建立)仍不放行,留重試按鈕。 */
    if ((waited > 2500 && d.fallbackOk) || (waited > 6000 && d.planeOk338 && d.mobFallback338) || (waited > 12000 && d.total > 0)) {
      ep.released = true;
      if (el.style.display !== 'none') el.style.display = 'none';
      return;
    }
    if (el.style.display !== 'flex') el.style.display = 'flex';
    var txt = document.getElementById('loadMaskTxt758');
    if (txt) {
      var wantTxt = '正在載入' + (d.zone === 'prontera' ? '普隆德拉中央' : d.zone === 'prt_fild08' ? '普隆德拉南門' : '場景') +
        '… ' + d.done + '/' + d.total + '（等待' + d.label + '）';
      if (txt.textContent !== wantTxt) txt.textContent = wantTxt;
    }
    var bar = document.getElementById('loadMaskBar760');
    if (bar) bar.style.width = (d.total ? Math.round(d.done / d.total * 100) : 0) + '%';
  }
  setInterval(function () { try { loadMaskTick758(); } catch (e) {} }, 250);
  try { loadMaskTick758(); } catch (e) {}

  /* ---------- v70.60 UI 佈局：版號單一/選單不蓋右欄/Slot 可讀 ---------- */
  function uiCss758() {
    if (document.getElementById('uiCss758')) return;
    var st = document.createElement('style');
    st.id = 'uiCss758';
    st.textContent =
      '#ver{display:none!important}' + // 版號只留左上徽章
      // 系統選單注入9顆入口後高約600px、bottom160向上蓋滿右欄
      // (小地圖/地點字/Lv/MVP)：限高捲動，頂部不侵入右欄區
      // v70.60 選單幾何零重疊：舊 right16/bottom160 與轉職神殿浮鈕
      // (jobChip bottom164)同位、長選單向上蓋小地圖/MVP。改選單移到
      // 右欄左側(right196)，與小地圖/地點/Lv/MVP/浮鈕全不重疊；
      // 窄螢幕退回右側並隱藏右欄浮件。
      '#sysMenu{right:196px;bottom:160px;max-height:max(180px,calc(100vh - 190px));overflow-y:auto;width:204px;z-index:95}' +
      '@media (max-width:760px){#sysMenu{right:8px;width:min(204px,86vw);max-height:calc(100vh - 180px)}' +
      'body.sys-open758 #mini,body.sys-open758 #lvchip,body.sys-open758 #bgmBtn{display:none!important}}' +
      '#warping{pointer-events:none!important}' + // 載入遮罩不攔截點地移動
      '.ubar,.mob-name,#petTag{pointer-events:none!important}' +
      'body.sys-open758 #verBig{display:none!important}' +
      // v70.60 選單開啟零重疊:浮鈕(波利跟隨/公會 bottom262/312
      // z90)與 MVP 雷達(top254)壓選單按鈕/匯入存檔一帶,開啟時
      // 一律讓位隱藏,關閉自動恢復;選單限高捲動不蓋右欄上方
      'body.sys-open758 #petChip,body.sys-open758 #guildBtn,' +
      'body.sys-open758 #jobChip,body.sys-open758 #jobBtn,' +
      'body.sys-open758 #mvpRadar{display:none!important}' +
      // v70.60 大廳角色貼台座:預覽 canvas pad16 使腳底浮空,
      // 下移貼齊台座橢圓,選中上浮改小
      '.lb-spot canvas{transform:translateY(15px)}' +
      '.lb-slot.sel .lb-spot canvas{transform:translateY(7px) scale(1.04)}' +
      // v70.60 自有預覽 canvas 腳底貼台座，不套浮空位移
      '.lb-spot canvas.fix760-preview{transform:none!important;align-self:flex-end}' +
      '.lb-slot.sel .lb-spot canvas.fix760-preview{transform:scale(1.04)!important;transform-origin:50% 100%}' +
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


  /* ---------- v70.60 大廳三台座本體(冷進不只剩光環) ----------
     根因：app frameCanvas 讀 #charSheets 的 img(data-src 未載入、
     只載目前職業)，冷進 naturalWidth=0 走 __TESTBODY__ 保底並被
     PCACHE 快取住；refreshPreview 又以 mode==='select' 判斷(實際
     'char')永不重繪。改自有預覽：依三槽 roJob_v1 載職業表(版本與
     preload/index 對齊)，先畫保底剪影、真圖到裁第一幀 bbox 貼台座。 */
  var SHEET_VER760 = {}; /* v70.330 統一 __CACHE_VER__ */
  var lobbyImg760 = {};
  function slotJob760(n) {
    try {
      var d = JSON.parse(localStorage.getItem('roSlot' + n) || 'null');
      if (!d || !d.keys) return null;
      var jb = JSON.parse(d.keys.roJob_v1 || 'null');
      return (jb && jb.key) ? (jb.key === 'swordman' ? 'sword' : jb.key) : 'novice';
    } catch (e) { return null; }
  }
  function drawLobbyFallback760(cv) {
    var g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    g.fillStyle = 'rgba(20,30,20,0.28)';
    g.beginPath(); g.ellipse(100, 246, 52, 11, 0, 0, 6.29); g.fill();
    g.fillStyle = '#5b84d6'; g.fillRect(72, 128, 56, 82);
    g.fillStyle = '#3d63b8'; g.fillRect(76, 206, 20, 40); g.fillRect(104, 206, 20, 40);
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(100, 92, 38, 0, 6.29); g.fill();
    g.fillStyle = '#6b4a2b'; g.beginPath(); g.arc(100, 78, 40, 3.14, 6.29); g.fill();
    g.fillStyle = '#20202c';
    g.beginPath(); g.ellipse(86, 94, 5, 8, 0, 0, 6.29); g.fill();
    g.beginPath(); g.ellipse(114, 94, 5, 8, 0, 0, 6.29); g.fill();
  }
  function drawLobbySheet760(cv, img) {
    try {
      var cw = Math.floor(img.naturalWidth / 16), ch = Math.floor(img.naturalHeight / 6);
      var t = document.createElement('canvas'); t.width = cw; t.height = ch;
      var tg = t.getContext('2d'); tg.drawImage(img, 0, 0, cw, ch, 0, 0, cw, ch);
      var data = tg.getImageData(0, 0, cw, ch).data;
      var x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (var y = 0; y < ch; y++) for (var x = 0; x < cw; x++) {
        if (data[(y * cw + x) * 4 + 3] > 22) {
          if (x < x0) x0 = x; if (x > x1) x1 = x;
          if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
      if (x1 <= x0 || y1 <= y0) return false;
      var bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      var g = cv.getContext('2d');
      g.clearRect(0, 0, cv.width, cv.height);
      g.fillStyle = 'rgba(20,30,20,0.28)';
      g.beginPath(); g.ellipse(100, 250, 54, 10, 0, 0, 6.29); g.fill();
      var scale = Math.min(190 / bw, 238 / bh);
      var dw = bw * scale, dh = bh * scale;
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      // 腳底貼齊 canvas 底(台座橢圓)，不懸空
      g.drawImage(t, x0, y0, bw, bh, (200 - dw) / 2, 256 - dh, dw, dh);
      return true;
    } catch (e) { return false; }
  }
  function lobbyTick760() {
    if (!window.__LOBBY_ON__ && !document.body.classList.contains('lobby-on')) return;
    document.querySelectorAll('.lb-slot').forEach(function (slot) {
      var n = +slot.dataset.n;
      var spot = slot.querySelector('.lb-spot');
      if (!spot || !(n >= 1 && n <= 3)) return;
      var job = slotJob760(n);
      var cv = spot.querySelector('canvas.fix760-preview');
      if (!job) { if (cv) cv.remove(); return; }
      if (!cv) {
        cv = document.createElement('canvas');
        cv.className = 'fix760-preview'; cv.width = 200; cv.height = 256;
        cv.style.cssText = 'max-width:100%;max-height:100%;width:auto;height:100%;position:relative;z-index:3';
        spot.appendChild(cv);
        drawLobbyFallback760(cv);
        cv.dataset.job760 = '';
      }
      // 原預覽(空白/光環/浮空)隱藏，只留自有預覽避免雙影
      spot.querySelectorAll('canvas:not(.fix760-preview)').forEach(function (o) {
        if (o.style.display !== 'none') o.style.display = 'none';
      });
      if (cv.dataset.job760 === job && cv.dataset.ready760 === '1') return;
      if (cv.dataset.job760 !== job) { cv.dataset.job760 = job; cv.dataset.ready760 = ''; drawLobbyFallback760(cv); }
      var img = lobbyImg760[job];
      if (!img) {
        img = new Image(); img.decoding = 'async';
        img.src = 'assets/char/' + job + '_sheet.webp?v=' + (window.__CACHE_VER__ || '1030');
        lobbyImg760[job] = img;
      }
      if (img.complete && img.naturalWidth > 1 && drawLobbySheet760(cv, img)) {
        cv.dataset.ready760 = '1';
      }
    });
  }
  setInterval(function () { try { lobbyTick760(); } catch (e) {} }, 300);
  try { lobbyTick760(); } catch (e) {}

  window.__FIX754__ = { version: '70.75', freshSlot: freshSlot, moveTick: moveTick, separateTick: separateTick, gateTick: gateTick, drawMini758: drawMini758, stateTick758: stateTick758, stateTick757: stateTick758, preRender758: preRender758, worldReady758: worldReady758, worldReadyDetail760: worldReadyDetail760, clearWarpOverlay760: clearWarpOverlay760, loadMaskTick758: loadMaskTick758, shrinkPlates758: shrinkPlates758, hintTick758: hintTick758, bubbleTick758: bubbleTick758, mobWant758: mobWant758, installRenderHook758: installRenderHook758, gateVerify759: gateVerify759, syncMiniName759: syncMiniName759, plusTagTick759: plusTagTick759, lobbyTick760: lobbyTick760, slotJob760: slotJob760, renderHookOn: function () { return renderHookOn; } };
})();
