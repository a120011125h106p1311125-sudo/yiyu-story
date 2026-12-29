/* FIX128 v70.128 累積一批:P0聊天熱鍵/背包關閉鈕/NPC白卡 + 世界地圖節點/聊天洗版
   載入位置在 app.min.js 之前:capture 熱鍵防護先於遊戲 handler 註冊。
   出生安全/名牌血條同錨在 app.js/mobart.js/mobname.js/visfix.js。 */
(function () {
  'use strict';
  if (window.__FIX128__) return;
  window.__FIX128__ = { version: '70.128' };

  /* ---- P0-1 聊天/輸入時熱鍵全停 ----
     根因:多個全域 keydown(capture)未查 e.target 是否 INPUT/TEXTAREA,
     打字 Alt+E/A/C/S/W/T/M、F1~F9、m/l/j/p/wasd 全觸發面板/技能/移動。
     源頭 handler 已逐一補 typing 檢查(app/guildtrade/storypet/title/fix754);
     本防護 capture 先行兜底未盤點模組(worldplus 等):
     - Alt 組合/F1~F9:stopPropagation+preventDefault(輸入框不需要)
     - Ctrl/Cmd 組合放行(複製貼上全選)
     - 純字母熱鍵(m/l/j/p/w/a/s/d)與數字:只 stopPropagation 不 preventDefault,
       字元照常輸入、Enter/Backspace 不攔
     - ESC:離開輸入(blur)+stopPropagation,不連帶關面板 */
  function typing(e) {
    var t = e.target;
    return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable));
  }
  window.addEventListener('keydown', function (e) {
    if (!typing(e)) return;
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (e.target && e.target.blur) e.target.blur();
      return;
    }
    if (e.ctrlKey || e.metaKey) return;
    if (e.altKey || /^F[1-9]$/.test(e.key || '')) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    var k = (e.key || '').toLowerCase();
    if (k.length === 1 && 'mljpwads0123456789'.indexOf(k) >= 0) e.stopPropagation();
  }, true);
  window.addEventListener('keyup', function (e) {
    if (typing(e) && (e.altKey || /^F[1-9]$/.test(e.key || ''))) e.stopPropagation();
  }, true);

  var css = [
    /* ---- P0-2 背包關閉鈕永遠可見可點 ----
       根因:.ro-bag z-index:58 低於名牌120/世界地圖55+面板與常駐UI,
       寬306px 直式溢出、關閉鈕僅16x15px。改最高層級+安全邊距+大鈕 */
    'body .ro-bag{z-index:400!important;width:min(306px,94vw)!important;right:max(8px,env(safe-area-inset-right))!important;top:max(64px,calc(env(safe-area-inset-top) + 56px))!important;max-height:calc(100dvh - 80px)}',
    'body .ro-bag .bg-shell{max-height:inherit;overflow:auto}',
    'body .ro-bag .bg-title{position:sticky;top:0;z-index:2}',
    'body .ro-bag .bg-title button.bg-x{width:30px!important;height:28px!important;flex:none;font-size:17px;line-height:1;cursor:pointer;pointer-events:auto!important;position:relative;z-index:3}',
    /* ---- P0-3 NPC白卡改小膠囊 ----
       根因:#npcDlg shell 固定460px 直式溢出、body空白撐高;
       #plusHint/#npcHint 無寬高上限。改響應式寬+限高+空內容隱藏 */
    'body #npcDlg .nd-shell{width:min(420px,94vw)!important;max-height:82dvh!important}',
    'body #npcDlg .nd-body{flex:0 1 auto!important;min-height:0!important}',
    'body #npcDlg .nd-say{margin-bottom:6px!important;line-height:1.5!important}',
    'body #npcDlg .nd-foot:empty{display:none!important}',
    'body #npcDlg .nd-x{width:30px!important;height:28px!important;flex:none;cursor:pointer}',
    'body #plusHint,body #npcHint{width:fit-content!important;max-width:min(78vw,340px)!important;max-height:44px!important;padding:4px 12px!important;font-size:11px!important;line-height:1.35!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;pointer-events:none!important;border-radius:999px!important}',
    'body #plusHint:empty,body #npcHint:empty{display:none!important}',
    'body .atm-bub{max-width:min(190px,62vw)!important;max-height:64px!important;overflow:hidden!important;pointer-events:none!important}',
    /* ---- 名牌血條同層級(血條120、名牌原60被UI遮/分離感) ---- */
    'body .mob-name{z-index:121!important;pointer-events:none!important}',
    /* ---- 世界地圖節點防重疊:節點瘦身(隱藏英文id、縮padding/字級) ---- */
    'body #wmap .wm-node{padding:4px 9px!important;border-radius:9px!important;max-width:27vw}',
    'body #wmap .wm-node b{font-size:12px!important;white-space:nowrap}',
    'body #wmap .wm-node i{display:none!important}',
    'body #wmap .wm-node em{font-size:9px!important;white-space:nowrap}',
    'body #wmap .wm-node u{font-size:8px!important}',
    '@media (orientation:portrait){body #wmap .wm-canvas{height:min(62dvh,520px)!important}body #wmap .wm-node{padding:3px 6px!important}body #wmap .wm-node b{font-size:11px!important}}',
    /* ---- 聊天洗版:展開限高再收、字級略縮 ---- */
    'body #chatBox.open .cb-list{max-height:96px!important}',
    '@media (pointer:coarse) and (orientation:portrait){body #chatBox.open .cb-list{max-height:72px!important}}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'fix128CSS';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* ---- 聊天洗版限頻加強(fix127 只去連續重複+30列):
     同文 5 秒內重複合併計數、每秒新增上限、列表上限 24 列 ---- */
  function guardChat() {
    var list = document.querySelector('#chatBox .cb-list');
    if (!list || list.__fix128) return;
    list.__fix128 = true;
    var recent = {};
    new MutationObserver(function (muts) {
      var now = Date.now();
      muts.forEach(function (mu) {
        Array.prototype.forEach.call(mu.addedNodes, function (node) {
          if (!node || node.nodeType !== 1 || !node.parentNode) return;
          var txt = node.textContent || '';
          var prev = recent[txt];
          if (prev && now - prev.t < 5000 && prev.el && prev.el.parentNode && prev.el !== node) {
            prev.n = (prev.n || 1) + 1;
            prev.t = now;
            if (!prev.el.__baseTxt) prev.el.__baseTxt = prev.el.textContent;
            prev.el.textContent = prev.el.__baseTxt + ' ×' + prev.n;
            node.remove();
          } else {
            recent[txt] = { t: now, el: node, n: 1 };
          }
        });
      });
      while (list.children.length > 24) list.firstChild.remove();
      Object.keys(recent).forEach(function (k) { if (now - recent[k].t > 30000) delete recent[k]; });
    }).observe(list, { childList: true });
  }
  guardChat();
  setInterval(guardChat, 3000);
})();
