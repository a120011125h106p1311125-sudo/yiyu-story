/* =========================================================================
   WORLDBOSS · 世界王定時刷新＋公告（v70.72，獨立模組）
   - 盤點：世界王本體在 endgame.js（3 隻輪替隨機、手動召喚、召喚後
     冷卻 8 分鐘、存在 5 分鐘、擊破獎勵＋雲端傷害排行上限 300,000），
     不重做；本模組只補「定時刷新時刻表＋公告＋倒數面板」。
   - 時刻表：本地時間每 2 小時整點（偶數時 00/02/.../22:00）一場。
     理由：既有手動召喚冷卻僅 8 分鐘、獎勵 6,000-7,500z，定時場是
     「保證刷新」而非唯一來源，2 小時間隔避免獎勵膨脹，也讓玩家能
     預約上線；場次窗口 15 分鐘，窗口內進野外即補刷。
   - 整合：到點呼叫既有 __WB__.spawn()（同一隻、不雙刷：場上已有
     世界王就跳過本場）；在城鎮/大廳則掛 pending，進野外自動補刷；
     超過窗口未刷視為錯過，等下一場。
   - 公告：前 5 分鐘預告、刷新（或待補刷）公告、擊破公告（偵測
     __WB__.state().kills 增加）；每場每事件只公告一次，狀態存
     localStorage yiyuWorldBoss_v1，防重整重複公告。不動三槽格式。
   - 入口：☰ 選單「世界王」＋ Alt+R；面板掛 body、pointer-events:auto。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__WORLDBOSS__) return;
  var LS = 'yiyuWorldBoss_v1';
  var SLOT_H = 2;                 /* 每 2 小時一場 */
  var WINDOW_MS = 15 * 60 * 1000; /* 補刷窗口 */
  var PRE_MS = 5 * 60 * 1000;     /* 預告提前量 */
  var BOSSES = ['世界王・黃金蠍王', '世界王・古鐘守衛', '世界王・崩壞時鐘'];
  var S = { pre: '', spawn: '', pending: '', kills: -1 };
  var root = null, entryBtn = null, ready = false;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function slotStart(t) {
    var d = new Date(t);
    d.setMinutes(0, 0, 0);
    d.setHours(d.getHours() - (d.getHours() % SLOT_H));
    return d.getTime();
  }
  function slotKey(t) {
    var d = new Date(slotStart(t));
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':00';
  }
  /* 目前場次：回傳 {key, at, phase:'pre'|'live'|'wait', nextAt} */
  function schedule(now) {
    var cur = slotStart(now), next = cur + SLOT_H * 3600 * 1000;
    if (now - cur <= WINDOW_MS) return { key: slotKey(cur), at: cur, phase: 'live', nextAt: next };
    if (next - now <= PRE_MS) return { key: slotKey(next), at: next, phase: 'pre', nextAt: next };
    return { key: slotKey(next), at: next, phase: 'wait', nextAt: next };
  }
  function fmtClock(t) {
    var d = new Date(t);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fmtLeft(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    return (h ? h + ' 小時 ' : '') + m + ' 分 ' + pad(ss) + ' 秒';
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (d && typeof d === 'object') {
        S.pre = String(d.pre || ''); S.spawn = String(d.spawn || '');
        S.pending = String(d.pending || '');
        S.kills = (typeof d.kills === 'number') ? d.kills : -1;
      }
    } catch (e) {}
  }

  function toast(txt, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = txt; el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('on'); }, ms || 3000);
  }
  function announce(txt) {
    toast(txt, 4000);
    try {
      if (window.__CHAT__ && window.__CHAT__.sys) window.__CHAT__.sys(txt.replace(/<[^>]+>/g, ''));
    } catch (e) {}
  }
  function wb() { return window.__WB__ || null; }
  function mobAlive() {
    var W = wb(); if (!W || !W.mob) return null;
    var m = W.mob();
    return (m && !m.dead) ? m : null;
  }
  function inField() {
    if (window.__LOBBY_ON__) return false;
    var Z = window.__RO3__ && window.__RO3__.ZONE;
    var id = Z && (Z.map || Z.id);
    return !!id && id !== 'prontera' && id !== 'geffen'; // v70.77 吉芬城安全城不刷世界王
  }
  function mapName() {
    var Z = window.__RO3__ && window.__RO3__.ZONE;
    return (Z && (Z.cn || Z.name || Z.map || Z.id)) || '野外';
  }

  function trySpawn(key) {
    var W = wb();
    if (!W || !W.spawn) return false;
    if (mobAlive()) { /* 場上已有世界王（含手動召喚），不雙刷 */ 
      S.spawn = key; S.pending = ''; save(); return true;
    }
    if (!inField()) return false;
    W.spawn();
    if (mobAlive()) {
      var m = mobAlive();
      S.spawn = key; S.pending = ''; save();
      announce('★ <b style="color:#ffd76a">' + (m.__wbn || '世界王') + '</b> 已在 ' +
        mapName() + ' 降臨！（定時場 ' + key.slice(11) + '）');
      return true;
    }
    return false;
  }

  function tick() {
    bindEntry();
    var now = Date.now();
    var sch = schedule(now);
    /* 擊破公告：kills 計數增加（首次只建立基準，不公告） */
    var W = wb();
    if (W && W.state) {
      var k = W.state().kills | 0;
      if (S.kills < 0) { S.kills = k; save(); }
      else if (k > S.kills) {
        S.kills = k; save();
        announce('★ 世界王已被擊破！累計擊破 ' + k + ' 次，下一場 ' + fmtClock(sch.nextAt));
      }
    }
    if (window.__LOBBY_ON__) { close(); paintEntry(); return; }
    if (sch.phase === 'pre' && S.pre !== sch.key) {
      S.pre = sch.key; save();
      announce('★ 世界王將於 ' + fmtClock(sch.at) + ' 降臨（5 分鐘後），請前往野外待命');
    }
    if (sch.phase === 'live' && S.spawn !== sch.key) {
      if (!trySpawn(sch.key) && S.pending !== sch.key) {
        S.pending = sch.key; save();
        announce('★ 世界王定時場（' + fmtClock(sch.at) + '）已到：前往野外將自動降臨（15 分鐘內）');
      }
    }
    if (S.pending && sch.phase !== 'live') { S.pending = ''; save(); }
    paintEntry();
    if (root && root.classList.contains('on')) paint();
  }

  function css() {
    if (document.getElementById('wbCSS')) return;
    var st = document.createElement('style');
    st.id = 'wbCSS';
    st.textContent =
      '#wbPanel{position:fixed;inset:0;z-index:150;display:none;align-items:center;justify-content:center;' +
      'background:rgba(4,10,18,.62);backdrop-filter:blur(3px);font-family:"Microsoft YaHei",sans-serif;pointer-events:auto}' +
      '#wbPanel.on{display:flex}' +
      '.wb-shell{width:min(520px,94vw);max-height:84vh;display:flex;flex-direction:column;pointer-events:auto;' +
      'background:linear-gradient(180deg,#16243a,#0d1623);border:1px solid rgba(225,190,110,.6);' +
      'border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.6);color:#eaf2ff;overflow:hidden}' +
      '.wb-head{display:flex;align-items:center;gap:10px;padding:13px 16px;' +
      'background:linear-gradient(90deg,rgba(200,160,70,.22),rgba(30,52,80,.2));border-bottom:1px solid rgba(225,190,110,.22)}' +
      '.wb-head b{font-size:15px;letter-spacing:2px;color:#ffe9b0;flex:1}' +
      '.wb-x{width:26px;height:26px;border-radius:7px;border:1px solid rgba(180,205,235,.3);' +
      'background:rgba(30,50,75,.5);color:#dbe9fb;font-size:16px;cursor:pointer}' +
      '.wb-body{padding:12px 14px;overflow:auto;font-size:13px;line-height:1.7}' +
      '.wb-next{font-size:15px;color:#ffe9b0;font-weight:700}' +
      '.wb-note{font-size:12px;color:#9fb2ca}' +
      '.wb-btn{border:1px solid rgba(255,210,110,.6);background:rgba(120,85,30,.55);color:#ffe9b0;' +
      'border-radius:6px;padding:6px 16px;font-size:13px;cursor:pointer;margin-top:8px}';
    document.head.appendChild(st);
  }
  function ui() {
    if (root) return;
    css();
    root = document.createElement('div');
    root.id = 'wbPanel';
    root.innerHTML =
      '<div class="wb-shell"><div class="wb-head"><b>👑 世界王・定時刷新</b>' +
      '<button class="wb-x" title="關閉">×</button></div><div class="wb-body"></div></div>';
    document.body.appendChild(root);
    root.querySelector('.wb-x').addEventListener('click', close);
    root.addEventListener('click', function (e) { if (e.target === root) close(); });
  }
  function open() { ui(); root.classList.add('on'); paint(); }
  function close() { if (root) root.classList.remove('on'); }
  function paint() {
    if (!root || !root.classList.contains('on')) return;
    var now = Date.now(), sch = schedule(now), m = mobAlive();
    var status;
    if (m) status = '<b style="color:#ffd76a">' + (m.__wbn || '世界王') + '</b> 正在場上（' + mapName() + '）';
    else if (sch.phase === 'live') status = '本場（' + fmtClock(sch.at) + '）進行中：前往野外將自動降臨';
    else status = '下一場 ' + fmtClock(sch.nextAt) + '，倒數 ' + fmtLeft(sch.nextAt - now);
    root.querySelector('.wb-body').innerHTML =
      '<div class="wb-next">' + status + '</div>' +
      '<div class="wb-note">定時場：每 2 小時整點（00/02/…/22:00），到點在野外自動降臨，' +
      '在城鎮則 15 分鐘內進野外補刷；場上已有世界王不重複刷新。' +
      '手動召喚與傷害排行（上限 300,000）在世界王・首通榜面板。</div>' +
      '<div>可能降臨：' + BOSSES.join('、') + '（隨機一隻）</div>' +
      '<button class="wb-btn" data-rank="1">開啟世界王・首通榜</button>';
    root.querySelector('[data-rank]').addEventListener('click', function () {
      close();
      if (wb() && wb().open) wb().open();
      else toast('世界王面板尚未就緒');
    });
  }
  function paintEntry() {
    if (!entryBtn) return;
    var sch = schedule(Date.now());
    var hot = mobAlive() || sch.phase === 'live';
    entryBtn.innerHTML = (window.__UIICON__ ? window.__UIICON__('worldboss', '👑') : '<i>👑</i>') + '世界王 ' + fmtClock(sch.nextAt) + (hot ? ' 🔴' : '');
  }
  function bindEntry() {
    var menu = document.getElementById('metaMenu');
    if (menu && !entryBtn) {
      entryBtn = document.createElement('button');
      entryBtn.id = 'wbEntry';
      entryBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        menu.classList.remove('on');
        open();
      });
      menu.appendChild(entryBtn);
      paintEntry();
    }
  }
  function install() {
    if (!window.__RO3__) { setTimeout(install, 600); return; }
    ready = true;
    setInterval(tick, 1000);
    tick();
  }
  window.addEventListener('keydown', function (e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if ((e.key || '').toLowerCase() === 'r') {
      e.preventDefault();
      if (root && root.classList.contains('on')) close(); else open();
    }
  });

  load();
  window.__WORLDBOSS__ = {
    open: open, close: close, schedule: schedule,
    snap: function () {
      var sch = schedule(Date.now());
      return { slot: sch.key, phase: sch.phase, nextAt: sch.nextAt,
        pending: S.pending, announcedSpawn: S.spawn, kills: S.kills, ready: ready };
    }
  };
  setTimeout(install, 900);
})();
