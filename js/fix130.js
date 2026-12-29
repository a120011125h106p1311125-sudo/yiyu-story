/* FIX130 v70.130:聊天洗版源頭統一合併(玩家/居民/系統)
   根因(v70.129 毛毛查驗:同文5次全發、居民重複):
   1) fix127/128/129 全是 MutationObserver 事後合併,窗口只有
      連續/5秒/10秒;居民閒聊每16~30秒才發一句(townplus
      folkNextTalk),同句重複必然超過窗口=永遠不合併。玩家連發
      同文只要間隔>10秒(Enter開框/打字/送出)也全發。
   2) 三個 observer 互相干擾:fix128 先把列改成「文 ×2」,
      fix129 再以改過的文字當 base,計數文字疊加;fix127 只刪
      相鄰重複不計數。事後修補不是源頭攔截。
   3) chatlog 內部 push(歡迎/抵達/toast/升級)走 closure,
      不經 window.__CHAT__.push,外部包裝攔不到。
   修法:源頭包裝 __CHAT__.push 與 .sys(兩者 closure 不同,
   必須分別包),同文(去HTML/空白正規化,含kind)180秒內
   同步攔截不新增列,只把既有列計數 ×N 並更新 tick;
   居民同句同規則節流;系統訊息1秒內超過4列不同文合併計數列。
   內部 closure 訊息由長窗口 observer 兜底(掃全列表同文合併)。
   驗收:同文連發5次只剩1列 ×5(玩家/居民/系統各測)。 */
(function () {
  'use strict';
  if (window.__FIX130__) return;
  var WINDOW_MS = 180000; /* 同文合併窗口:涵蓋居民16~30秒閒聊節奏 */
  var recent = {}; /* key -> {t, n, base} */
  var sysWin = { start: 0, count: 0, merged: 0 };

  function plain(html) {
    return String(html || '').replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ').trim().replace(/\s*×\d+\s*$/, '');
  }
  function listEl() { return document.querySelector('#chatBox .cb-list'); }
  function findRow(base) {
    var list = listEl(); if (!list) return null;
    for (var i = list.children.length - 1; i >= 0; i--) {
      var el = list.children[i];
      if (plain(el.textContent) === base) return el;
    }
    return null;
  }
  function bumpRow(base, n) {
    var el = findRow(base);
    if (el) {
      if (!el.__base130) el.__base130 = plain(el.textContent);
      /* 保留原列 HTML 結構(玩家名粗體),只在尾端掛計數 span */
      var c = el.querySelector('.cb-x130');
      if (!c) {
        c = document.createElement('span');
        c.className = 'cb-x130';
        el.appendChild(c);
      }
      c.textContent = ' ×' + n;
      var list = listEl();
      if (list) list.scrollTop = list.scrollHeight;
    }
    if (window.__CHAT__ && window.__CHAT__.setTick)
      window.__CHAT__.setTick(base + ' ×' + n, 'sys');
    return !!el;
  }

  /* 源頭攔截:回傳 true=已合併(不新增列) */
  function dedupe(txt, kind) {
    var base = plain(txt);
    if (!base) return true;
    var key = (kind || 'sys') + '|' + base;
    var now = Date.now();
    var prev = recent[key];
    if (prev && now - prev.t < WINDOW_MS) {
      prev.n++; prev.t = now;
      if (bumpRow(base, prev.n)) return true;
      /* 既有列已被列表上限擠掉:放行重建一列,計數保留 */
      prev.n = Math.max(1, prev.n - 1);
      return false;
    }
    recent[key] = { t: now, n: 1, base: base };
    /* 系統不同文節流:1秒>4列合併成計數列(玩家聊天不節流) */
    if ((kind || 'sys') !== 'chat129') {
      if (now - sysWin.start > 1000) { sysWin.start = now; sysWin.count = 0; sysWin.merged = 0; }
      sysWin.count++;
      if (sysWin.count > 4) {
        sysWin.merged++;
        var mbase = '系統訊息（已合併）';
        if (sysWin.merged === 1) {
          recent['sys|' + mbase] = { t: now, n: 1, base: mbase };
          return 'merged-first';
        }
        bumpRow(mbase, sysWin.merged);
        return true;
      }
    }
    return false;
  }

  function wrapChat() {
    var C = window.__CHAT__;
    if (!C || C.__fix130) return;
    C.__fix130 = true;
    var origPush = C.push, origSys = C.sys;
    C.push = function (txt, kind) {
      var r = dedupe(txt, kind || 'sys');
      if (r === true) return;
      if (r === 'merged-first') return origPush.call(C, '系統訊息（已合併）', 'sys');
      return origPush.call(C, txt, kind);
    };
    if (typeof origSys === 'function') {
      C.sys = function (txt) {
        var r = dedupe(txt, 'sys');
        if (r === true) return;
        if (r === 'merged-first') return origSys.call(C, '系統訊息（已合併）');
        return origSys.call(C, txt);
      };
    }
  }
  wrapChat();
  setInterval(wrapChat, 300);

  /* 內部 closure 訊息兜底:長窗口掃全列表,同文只留一列計數。
     與源頭共用 recent,避免雙重計數:源頭已攔的不會進 DOM。 */
  function guardList() {
    var list = listEl();
    if (!list || list.__fix130) return;
    list.__fix130 = true;
    new MutationObserver(function (muts) {
      var now = Date.now();
      muts.forEach(function (mu) {
        Array.prototype.forEach.call(mu.addedNodes, function (node) {
          if (!node || node.nodeType !== 1 || !node.parentNode) return;
          if (node.classList && node.classList.contains('cb-x130')) return;
          var base = plain(node.textContent);
          if (!base) return;
          /* 找更早的同文列(不含自己) */
          var first = null;
          for (var i = 0; i < list.children.length; i++) {
            var el = list.children[i];
            if (el !== node && plain(el.textContent) === base) { first = el; break; }
          }
          if (!first) return;
          var kind = (node.className || '').replace('cb-l', '').trim() || 'sys';
          var key = kind + '|' + base;
          var prev = recent[key];
          if (!prev) { prev = recent[key] = { t: now, n: 1, base: base }; }
          if (now - prev.t >= WINDOW_MS && prev.n > 1) prev.n = 1;
          prev.n++; prev.t = now;
          node.remove();
          bumpRow(base, prev.n);
        });
      });
      while (list.children.length > 24) list.firstChild.remove();
      Object.keys(recent).forEach(function (k) {
        if (now - recent[k].t > WINDOW_MS * 2) delete recent[k];
      });
    }).observe(list, { childList: true });
  }
  guardList();
  setInterval(guardList, 1000);

  window.__FIX130__ = { version: '70.130', dedupe: dedupe, plain: plain,
    get recent() { return recent; } };
})();
