/* =========================================================================
   DAILY · 每日任務＋簽到（v70.71，獨立模組）
   - 盤點：每日委託（quests.js dl0-2）與每日懸賞（bounty.js）已存在，不重做；
     本模組補「簽到」與輕量「每日任務」面板，任務進度讀既有系統狀態。
   - 簽到：每日一次、連續天數、7 天一輪；漏簽連續重置為第 1 天。
   - 每日任務 3 件：討伐 30 隻（__SAVE__.onKill 鉤子計數）、
     完成每日委託 1 件（讀 __QUEST__.state.daily.done）、今日簽到。
   - 狀態存 localStorage：yiyuDaily_v1（不動 roSave_v1 三槽格式）；
     日期用本地 YYYY-MM-DD，跨日自動重置任務、防同日重領。
   - 獎勵走既有 API：player.gold / __SAVE__.gainExp / __ROITEM__ 背包。
   - 入口：☰ 選單「每日・簽到」＋ Alt+Y；面板掛 body、pointer-events:auto。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__DAILY__) return;
  var LS = 'yiyuDaily_v1';
  var SIGN = [ /* 7 天一輪；對照經濟：q1 150z、每日委託 170-900z、紅水 25z/藍水 40z/翅膀 80z */
    { gold: 100 },
    { item: 'redPot', n: 3 },
    { gold: 200 },
    { item: 'bluePot', n: 2 },
    { gold: 300 },
    { item: 'flyWing', n: 2 },
    { gold: 500, exp: 300, item: 'redPot', n: 5 }
  ];
  var TASKS = [
    { id: 'kill', title: '討伐魔物', desc: '今日擊退任意魔物 30 隻', need: 30, gold: 150 },
    { id: 'quest', title: '完成每日委託', desc: '今日領取 1 件每日委託獎勵（委託板）', need: 1, gold: 200, item: 'redPot', n: 2 },
    { id: 'sign', title: '今日簽到', desc: '完成今日簽到', need: 1, gold: 100 }
  ];
  var S = { sign: { last: '', streak: 0 }, day: '', kill: 0, claimed: {} };
  var root = null, entryBtn = null, ready = false;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function yesterdayKey() {
    var d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d);
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (d && typeof d === 'object') {
        if (d.sign && typeof d.sign === 'object')
          S.sign = { last: String(d.sign.last || ''), streak: Math.max(0, d.sign.streak | 0) };
        S.day = String(d.day || '');
        S.kill = Math.max(0, d.kill | 0);
        S.claimed = (d.claimed && typeof d.claimed === 'object') ? d.claimed : {};
      }
    } catch (e) {}
    rollDay();
  }
  function rollDay() {
    var today = dayKey();
    if (S.day !== today) { S.day = today; S.kill = 0; S.claimed = {}; save(); }
  }
  function signedToday() { return S.sign.last === dayKey(); }
  /* 下一次簽到是第幾天（1-7）：昨天有簽→連續+1（滿 7 後回 1）；漏簽→1 */
  function nextStreak() {
    if (signedToday()) return S.sign.streak;
    if (S.sign.last === yesterdayKey()) return (S.sign.streak % 7) + 1;
    return 1;
  }
  function questDoneToday() {
    try {
      var d = window.__QUEST__ && window.__QUEST__.state && window.__QUEST__.state.daily;
      if (!d || !d.done) return 0;
      return Object.keys(d.done).filter(function (k) { return d.done[k]; }).length;
    } catch (e) { return 0; }
  }
  function progress(id) {
    rollDay();
    if (id === 'kill') return Math.min(S.kill, 30);
    if (id === 'quest') return Math.min(questDoneToday(), 1);
    if (id === 'sign') return signedToday() ? 1 : 0;
    return 0;
  }
  function claimable() {
    if (!signedToday()) return true;
    return TASKS.some(function (t) { return !S.claimed[t.id] && progress(t.id) >= t.need; });
  }

  function toast(txt) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = txt; el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }
  function player() { return window.__RO3__ && window.__RO3__.player; }
  /* v70.73 獎勵隨等級放大封頂 x3：mul=1+(lv-1)/49，Lv1=1/25=1.49/50=2/75=2.51/100=3(封頂)；只放大金幣，道具/EXP 不放大 */
  function lvMul() {
    var lv = 1;
    try { lv = (window.__SAVE__ && window.__SAVE__.PROG && window.__SAVE__.PROG.lv) || 1; } catch (e) {}
    return Math.min(3, 1 + (Math.max(1, lv) - 1) / 49);
  }
  function scaled(r) {
    if (!r || !r.gold) return r;
    var c = Object.assign({}, r);
    c.gold = Math.round(r.gold * lvMul());
    return c;
  }
  function pay(r) {
    var P = player();
    if (!P) return false;
    if (r.gold) {
      P.gold = (P.gold | 0) + r.gold;
      var el = document.getElementById('uiGold');
      if (el) el.textContent = P.gold;
    }
    if (r.exp && window.__SAVE__ && window.__SAVE__.gainExp) window.__SAVE__.gainExp(r.exp);
    if (r.item) {
      var I = window.__ROITEM__;
      if (I && I.ITEMS[r.item]) {
        var s = I.INV.find(function (x) { return x.id === r.item; });
        if (s) s.n += (r.n || 1); else I.INV.push({ id: r.item, n: r.n || 1 });
        try { I.refresh(); } catch (e) {}
      }
    }
    try { if (window.__SAVE__ && window.__SAVE__.auto) window.__SAVE__.auto(500); } catch (e) {}
    return true;
  }
  function rewardText(r) {
    var parts = [];
    if (r.gold) parts.push(r.gold + 'z');
    if (r.exp) parts.push(r.exp + ' EXP');
    if (r.item) {
      var I = window.__ROITEM__;
      parts.push(((I && I.ITEMS[r.item] && I.ITEMS[r.item].name) || r.item) + ' ×' + (r.n || 1));
    }
    return parts.join('　');
  }

  function doSign() {
    rollDay();
    if (signedToday()) { toast('今日已簽到，明天再來'); return false; }
    if (!player()) { toast('角色尚未就緒，請進遊戲後再簽到'); return false; }
    var streak = nextStreak();
    S.sign = { last: dayKey(), streak: streak };
    save(); /* 先落盤再發獎，防重領 */
    pay(scaled(SIGN[streak - 1]));
    toast('<b>簽到成功！</b> 連續第 ' + streak + ' 天　' + rewardText(scaled(SIGN[streak - 1])));
    paint(); paintEntry();
    return true;
  }
  function doClaim(id) {
    rollDay();
    var t = TASKS.filter(function (x) { return x.id === id; })[0];
    if (!t || S.claimed[id]) return false;
    if (progress(id) < t.need) { toast('任務尚未完成：' + t.title); return false; }
    if (!player()) { toast('角色尚未就緒，請進遊戲後再領取'); return false; }
    S.claimed[id] = 1; save();
    pay(scaled(t));
    toast('<b>每日任務完成！</b> ' + t.title + '　' + rewardText(scaled(t)));
    paint(); paintEntry();
    return true;
  }

  function css() {
    if (document.getElementById('dailyCSS')) return;
    var st = document.createElement('style');
    st.id = 'dailyCSS';
    st.textContent =
      '#dailyPanel{position:fixed;inset:0;z-index:150;display:none;align-items:center;justify-content:center;' +
      'background:rgba(4,10,18,.62);backdrop-filter:blur(3px);font-family:"Microsoft YaHei",sans-serif;pointer-events:auto}' +
      '#dailyPanel.on{display:flex}' +
      '.dy-shell{width:min(560px,94vw);max-height:84vh;display:flex;flex-direction:column;pointer-events:auto;' +
      'background:linear-gradient(180deg,#16243a,#0d1623);border:1px solid rgba(225,190,110,.6);' +
      'border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.6);color:#eaf2ff;overflow:hidden}' +
      '.dy-head{display:flex;align-items:center;gap:10px;padding:13px 16px;' +
      'background:linear-gradient(90deg,rgba(200,160,70,.22),rgba(30,52,80,.2));border-bottom:1px solid rgba(225,190,110,.22)}' +
      '.dy-head b{font-size:15px;letter-spacing:2px;color:#ffe9b0;flex:1}' +
      '.dy-head span{font-size:11px;color:#9fb2ca}' +
      '.dy-x{width:26px;height:26px;border-radius:7px;border:1px solid rgba(180,205,235,.3);' +
      'background:rgba(30,50,75,.5);color:#dbe9fb;font-size:16px;cursor:pointer}' +
      '.dy-body{padding:12px 14px;overflow:auto}' +
      '.dy-sec{font-size:10px;letter-spacing:2px;color:#9db4cf;padding:6px 2px 7px;' +
      'border-bottom:1px solid rgba(120,160,200,.12);margin-bottom:8px}' +
      '.dy-days{display:flex;gap:6px;margin-bottom:10px}' +
      '.dy-day{flex:1;text-align:center;padding:8px 2px;border-radius:8px;font-size:11px;line-height:1.5;' +
      'border:1px solid rgba(130,170,215,.2);background:rgba(22,38,58,.72);color:#b6c7dc}' +
      '.dy-day b{display:block;font-size:11px;color:#e6f0ff}' +
      '.dy-day.got{opacity:.55;border-color:rgba(110,220,150,.45)}' +
      '.dy-day.today{border-color:rgba(255,210,110,.75);box-shadow:0 0 14px rgba(255,190,80,.15) inset;color:#ffe9b0}' +
      '.dy-card{border:1px solid rgba(130,170,215,.2);border-radius:9px;margin-bottom:10px;' +
      'background:rgba(22,38,58,.72);padding:10px 12px}' +
      '.dy-card.ready{border-color:rgba(255,210,110,.65)}' +
      '.dy-card.done{opacity:.6}' +
      '.dy-top{display:flex;align-items:center;gap:8px}' +
      '.dy-title{font-size:14px;font-weight:700;color:#f2f7ff;flex:1}' +
      '.dy-prog{font-size:11px;color:#91a7c0}' +
      '.dy-desc{font-size:12px;color:#b6c7dc;margin:4px 0}' +
      '.dy-bar{height:6px;background:rgba(10,18,30,.8);border-radius:4px;overflow:hidden;margin:6px 0}' +
      '.dy-bar i{display:block;height:100%;background:linear-gradient(90deg,#4fae7a,#9fe3ad)}' +
      '.dy-foot{display:flex;align-items:center;gap:8px}' +
      '.dy-reward{font-size:11px;color:#ffd98a;flex:1}' +
      '.dy-btn{border:1px solid rgba(255,210,110,.6);background:rgba(120,85,30,.55);color:#ffe9b0;' +
      'border-radius:6px;padding:5px 14px;font-size:12px;cursor:pointer}' +
      '.dy-btn[disabled]{opacity:.45;cursor:default}' +
      '.dy-sign{width:100%;padding:10px;font-size:13px;font-weight:700;margin-bottom:4px}';
    document.head.appendChild(st);
  }

  function ui() {
    if (root) return;
    css();
    root = document.createElement('div');
    root.id = 'dailyPanel';
    root.innerHTML =
      '<div class="dy-shell">' +
      '<div class="dy-head"><b>每日・簽到</b><span class="dy-date"></span>' +
      '<button class="dy-x" title="關閉">×</button></div>' +
      '<div class="dy-body"></div></div>';
    document.body.appendChild(root);
    root.querySelector('.dy-x').addEventListener('click', close);
    root.addEventListener('click', function (e) { if (e.target === root) close(); });
  }
  function open() { ui(); rollDay(); root.classList.add('on'); paint(); }
  function close() { if (root) root.classList.remove('on'); }

  function paint() {
    if (!root || !root.classList.contains('on')) return;
    rollDay();
    root.querySelector('.dy-date').textContent = S.day +
      (signedToday() ? '　連續簽到 ' + S.sign.streak + ' 天' : '');
    var cur = nextStreak();
    var days = SIGN.map(function (r, i) {
      var cls = 'dy-day' + (signedToday() && i < S.sign.streak ? ' got' : '') +
        (!signedToday() && i === cur - 1 ? ' today' : '');
      return '<div class="' + cls + '"><b>第' + (i + 1) + '天</b>' + rewardText(scaled(r)) + '</div>';
    }).join('');
    var cards = TASKS.map(function (t) {
      var n = progress(t.id), done = !!S.claimed[t.id], readyT = !done && n >= t.need;
      return '<div class="dy-card' + (done ? ' done' : readyT ? ' ready' : '') + '">' +
        '<div class="dy-top"><span class="dy-title">' + t.title + '</span>' +
        '<span class="dy-prog">' + n + ' / ' + t.need + (done ? '　已領取' : '') + '</span></div>' +
        '<div class="dy-desc">' + t.desc + '</div>' +
        '<div class="dy-bar"><i style="width:' + Math.round(n / t.need * 100) + '%"></i></div>' +
        '<div class="dy-foot"><span class="dy-reward">獎勵：' + rewardText(scaled(t)) + '</span>' +
        '<button class="dy-btn" data-claim="' + t.id + '"' + (readyT ? '' : ' disabled') + '>' +
        (done ? '已領取' : '領取') + '</button></div></div>';
    }).join('');
    root.querySelector('.dy-body').innerHTML =
      '<div class="dy-sec">簽到（7 天一輪，漏簽連續重置）</div>' +
      '<div class="dy-days">' + days + '</div>' +
      '<button class="dy-btn dy-sign" data-sign="1"' + (signedToday() ? ' disabled' : '') + '>' +
      (signedToday() ? '今日已簽到（連續 ' + S.sign.streak + ' 天）' : '簽到領第 ' + cur + ' 天獎勵') + '</button>' +
      '<div class="dy-sec">每日任務（隔日重置）</div>' + cards;
    root.querySelector('[data-sign]').addEventListener('click', doSign);
    root.querySelectorAll('button[data-claim]').forEach(function (b) {
      b.addEventListener('click', function () { doClaim(b.dataset.claim); });
    });
  }

  function paintEntry() {
    if (entryBtn) entryBtn.innerHTML = (window.__UIICON__ ? window.__UIICON__('daily', '📅') : '<i>📅</i>') + '每日・簽到' + (claimable() ? ' 🔴' : '');
  }
  function bindEntry() {
    var menu = document.getElementById('metaMenu');
    if (menu && !entryBtn) {
      entryBtn = document.createElement('button');
      entryBtn.id = 'dailyEntry';
      entryBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        menu.classList.remove('on');
        open();
      });
      menu.appendChild(entryBtn);
      paintEntry();
    }
  }

  function installHook() {
    var SV = window.__SAVE__;
    if (!SV || !SV.onKill) return false;
    if (SV.__dailyHooked) return true;
    var orig = SV.onKill;
    SV.onKill = function (m) {
      try {
        rollDay();
        if (S.kill < 30) {
          S.kill += 1; save();
          if (S.kill >= 30 && !S.claimed.kill) toast('每日任務完成：<b>討伐魔物</b>　Alt+Y 領取');
          paint(); paintEntry();
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
    SV.__dailyHooked = true;
    return true;
  }

  function tick() {
    bindEntry();
    if (window.__LOBBY_ON__) { close(); return; }
    rollDay();
    paintEntry();
    if (root && root.classList.contains('on')) paint();
  }
  function install() {
    if (!window.__RO3__ || !window.__SAVE__) { setTimeout(install, 600); return; }
    installHook();
    ready = true;
    setInterval(tick, 1500);
    tick();
  }
  window.addEventListener('keydown', function (e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'y') { e.preventDefault(); if (root && root.classList.contains('on')) close(); else open(); }
  });

  load();
  window.__DAILY__ = {
    open: open, close: close, sign: doSign, claim: doClaim,
    snap: function () {
      return { day: S.day, kill: S.kill, claimed: Object.assign({}, S.claimed),
        sign: Object.assign({}, S.sign), signedToday: signedToday(),
        nextStreak: nextStreak(), claimable: claimable(), ready: ready, lvMul: lvMul() };
    }
  };
  setTimeout(install, 900);
})();
