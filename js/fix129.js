/* FIX129 v70.129:P0 真聊天輸入框+熱鍵全停 / 聊天洗版限頻合併
   根因(v70.128 毛毛查驗):chatlog.js 只有系統訊息流(cb-list/cb-tick),
   全遊戲根本沒有聊天 <input>——fix128 的 typing 防護永遠不觸發,
   按 1 直接走 hotbar onKey 放治療。本檔在 app 前載入:
   1) capture 全鍵防護:typing 時所有 keydown/keyup/keypress 一律
      stopPropagation(字元預設輸入不 preventDefault,照常進框),
      Alt/F1~F9 另 preventDefault,ESC 離開輸入,Enter 送出聊天。
   2) 真輸入框注入 #chatBox 底部(常駐可見,直橫可點),Enter 全域
      開啟/聚焦,送出進訊息流+玩家頭上泡泡,↑↓ 歷史。
   3) 洗版:同文 10 秒合併 ×N、系統訊息節流(每秒>4 列合併計數)、
      上限 24 列、可收合沿用 chatlog。 */
(function () {
  'use strict';
  if (window.__FIX129__) return;
  var input = null, hist = [], histIdx = -1, bubble = null, bubbleUntil = 0;

  function isTypingEl(t) {
    return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' ||
      t.tagName === 'SELECT' || t.isContentEditable));
  }
  function typing(e) {
    return isTypingEl(e && e.target) || isTypingEl(document.activeElement);
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function playerName() {
    try {
      var R = window.__RO3__, S = window.__SAVE__;
      return (R && R.player && (R.player.name || R.player.charName)) ||
        (S && S.PROG && (S.PROG.name || S.PROG.charName)) || '你';
    } catch (e) { return '你'; }
  }
  function sendChat() {
    if (!input) return;
    var txt = input.value.trim().slice(0, 120);
    input.value = ''; histIdx = -1;
    if (!txt) { input.blur(); return; }
    hist.push(txt); if (hist.length > 30) hist.shift();
    if (window.__CHAT__ && window.__CHAT__.push)
      window.__CHAT__.push('<b>' + esc(playerName()) + '</b>：' + esc(txt), 'chat129');
    showBubble(txt);
    input.blur(); /* RO:送出後離開輸入,熱鍵恢復;再按 Enter 繼續聊 */
  }
  function showBubble(txt) {
    if (!bubble) {
      bubble = document.createElement('div');
      bubble.id = 'chatBubble129';
      document.body.appendChild(bubble);
    }
    bubble.textContent = txt;
    bubble.style.display = 'block';
    bubbleUntil = Date.now() + 3500;
  }
  function bubbleTick() {
    requestAnimationFrame(bubbleTick);
    if (!bubble || bubble.style.display === 'none') return;
    var R = window.__RO3__;
    if (Date.now() > bubbleUntil || !R || !R.player || !R.toScreen || window.__LOBBY_ON__) {
      bubble.style.display = 'none'; return;
    }
    var p = R.player.pos || R.player.sprite && R.player.sprite.position;
    if (!p) { bubble.style.display = 'none'; return; }
    var s = R.toScreen(p.x, 2.6, p.z);
    if (!s || !isFinite(s.x)) { bubble.style.display = 'none'; return; }
    bubble.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px) translate(-50%,-100%)';
  }
  requestAnimationFrame(bubbleTick);

  /* ---- 全鍵防護(capture,先於 app/hotbar/所有模組) ---- */
  function guard(e) {
    if (typing(e)) {
      /* v70.158 源頭放行:聊天空輸入+移動鍵(WASD/方向鍵)先 blur,
         不 stopPropagation,同一事件繼續到 app KEYMV(不再疊 blur 重送層);
         preventDefault 防字元插入。聊天有文字/IME/修飾鍵照舊全停打字。
         ArrowUp/Down 歷史只在有文字時(空輸入歸移動)。 */
      var inChat0 = input && (e.target === input || document.activeElement === input);
      var moveKey = /^[wasd]$/i.test(e.key || '') ||
        /^Arrow(Up|Down|Left|Right)$/.test(e.key || '');
      if (inChat0 && moveKey && !e.altKey && !e.ctrlKey && !e.metaKey &&
          !e.isComposing && !(input.value || '')) {
        e.preventDefault();
        if (document.activeElement === input) input.blur();
        return;
      }
      e.stopPropagation();
      if (e.type !== 'keydown') return;
      var inChat = input && (e.target === input || document.activeElement === input);
      if (e.key === 'Escape' && window.__ROITEM__ && window.__ROITEM__.socketOn &&
          window.__ROITEM__.socketOn()) {
        return; /* v70.155 鑲嵌中 ESC 優先取消鑲嵌,不 blur 不截斷,交 fix155/app */
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      } else if (e.key === 'Enter' && inChat && !e.isComposing) {
        e.preventDefault(); sendChat();
      } else if (inChat && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        if (hist.length) {
          histIdx = e.key === 'ArrowUp'
            ? Math.min(hist.length - 1, histIdx + 1)
            : Math.max(-1, histIdx - 1);
          input.value = histIdx >= 0 ? hist[hist.length - 1 - histIdx] : '';
        }
      } else if (e.altKey || /^F[1-9]$/.test(e.key || '')) {
        e.preventDefault(); /* Alt+字母/數字、F1~F9 不觸發面板技能 */
      }
      /* 其餘鍵:只 stopPropagation 不 preventDefault——
         123abc、Backspace、Ctrl+C/V/A 字元與編輯照常,遊戲收不到 */
      return;
    }
    /* 非輸入:Enter 開啟聊天(大廳/未進世界不攔) */
    if (e.type === 'keydown' && e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey &&
        !window.__LOBBY_ON__ && document.body.classList.contains('world-on760')) {
      ensureInput();
      if (input) { e.preventDefault(); e.stopPropagation(); input.focus(); }
    }
  }
  ['keydown', 'keyup', 'keypress'].forEach(function (ev) {
    window.addEventListener(ev, guard, true);
  });

  /* ---- 真輸入框注入 ---- */
  var css = [
    'body #chatDock{z-index:160!important;opacity:.96!important}',
    'body #chatBox .cb-input129{display:flex;gap:5px;padding:5px 6px;align-items:center;',
    ' background:rgba(255,248,230,.96);border-top:2px solid #b98a3e}',
    'body #chatInput129{flex:1;min-width:0;height:34px;padding:0 10px;border:1.5px solid #b98a3e;',
    ' border-radius:8px;background:#fffdf4;color:#3d2c10;font:16px "Noto Sans TC","Microsoft YaHei",sans-serif;',
    ' outline:none;pointer-events:auto!important;box-sizing:border-box}',
    'body #chatInput129:focus{border-color:#e0a83e;box-shadow:0 0 0 3px rgba(224,168,62,.35)}',
    'body #chatSend129{flex:none;height:34px;padding:0 14px;border:1.5px solid #8a6420;border-radius:8px;',
    ' background:linear-gradient(180deg,#f6d98a,#e0a83e);color:#4a3208;font:700 14px "Noto Sans TC",sans-serif;',
    ' cursor:pointer;pointer-events:auto!important}',
    'body #chatBox .cb-l.chat129{color:#ffe9b0}',
    'body #chatBubble129{position:fixed;left:0;top:0;z-index:170;display:none;pointer-events:none;',
    ' max-width:min(260px,70vw);padding:6px 12px;border:2px solid #b98a3e;border-radius:14px;',
    ' background:rgba(255,250,235,.96);color:#3d2c10;font:600 13px/1.4 "Noto Sans TC",sans-serif;',
    ' word-break:break-all;box-shadow:0 4px 14px rgba(0,0,0,.3)}',
    '@media (pointer:coarse) and (orientation:portrait){',
    ' body #chatDock{max-width:min(78vw,340px)!important}',
    ' body #chatInput129{height:38px}body #chatSend129{height:38px;padding:0 12px}}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'fix129CSS'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  function ensureInput() {
    if (input && input.isConnected) return input;
    var box = document.getElementById('chatBox');
    if (!box) return null;
    var row = box.querySelector('.cb-input129');
    if (!row) {
      row = document.createElement('div');
      row.className = 'cb-input129';
      row.innerHTML = '<input id="chatInput129" type="text" maxlength="120" ' +
        'placeholder="按 Enter 聊天…" autocomplete="off" enterkeyhint="send">' +
        '<button id="chatSend129" type="button">送出</button>';
      box.appendChild(row);
      row.addEventListener('click', function (e) { e.stopPropagation(); });
      row.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      row.querySelector('#chatSend129').addEventListener('click', function () {
        ensureInput(); sendChat();
      });
    }
    input = row.querySelector('#chatInput129');
    return input;
  }
  ensureInput();
  setInterval(ensureInput, 1000);

  /* ---- 洗版限頻合併(加強 fix127/128) ----
     同文 10 秒內合併 ×N;系統列每秒超過 4 列,超出合併成計數列;
     玩家聊天列不節流。列表上限 24 列。 */
  function guardChat() {
    var list = document.querySelector('#chatBox .cb-list');
    if (!list || list.__fix129) return;
    list.__fix129 = true;
    var recent = {}, winStart = 0, winCount = 0, mergedEl = null, mergedN = 0;
    new MutationObserver(function (muts) {
      var now = Date.now();
      if (now - winStart > 1000) { winStart = now; winCount = 0; mergedEl = null; mergedN = 0; }
      muts.forEach(function (mu) {
        Array.prototype.forEach.call(mu.addedNodes, function (node) {
          if (!node || node.nodeType !== 1 || !node.parentNode) return;
          var isChat = node.classList && node.classList.contains('chat129');
          var txt = node.textContent || '';
          var prev = recent[txt];
          if (prev && now - prev.t < 10000 && prev.el && prev.el.parentNode && prev.el !== node) {
            prev.n = (prev.n || 1) + 1; prev.t = now;
            if (!prev.el.__base129) prev.el.__base129 = prev.el.textContent;
            prev.el.textContent = prev.el.__base129 + ' ×' + prev.n;
            node.remove(); return;
          }
          recent[txt] = { t: now, el: node, n: 1 };
          if (!isChat) {
            winCount++;
            if (winCount > 4) {
              mergedN++;
              if (mergedEl && mergedEl.parentNode) {
                mergedEl.textContent = '系統訊息 ×' + mergedN + '（已合併）';
                node.remove();
              } else { mergedEl = node; node.textContent = '系統訊息 ×1（已合併）'; }
            }
          }
        });
      });
      while (list.children.length > 24) list.firstChild.remove();
      Object.keys(recent).forEach(function (k) { if (now - recent[k].t > 30000) delete recent[k]; });
    }).observe(list, { childList: true });
  }
  guardChat();
  setInterval(guardChat, 3000);

  window.__FIX129__ = { version: '70.158', focusChat: function () { ensureInput(); if (input) input.focus(); },
    get input() { return input; },
    get chatLen() { return input ? (input.value || '').length : null; } };
})();
