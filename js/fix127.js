/* FIX127 v70.127 併批補修:直式尺寸/世界地圖置中/聊天限頻/互動卡/名牌層級
   P0 鑲嵌取消與出生安全圈在 app.js/mobart.js;寵物/城門/路寬在 visfix/pet/townrebuild */
(function () {
  'use strict';
  if (window.__FIX127__) return;
  window.__FIX127__ = { version: '70.127' };
  var css = [
    /* 世界地圖置中縮放,不擠右下 */
    'body #wmap{align-items:center!important;justify-content:center!important;padding:12px;box-sizing:border-box}',
    'body #wmap .wm-panel{width:min(760px,94vw)!important;max-height:92dvh;overflow:auto;margin:auto!important}',
    'body #wmap .wm-canvas{height:min(56dvh,440px)!important;min-height:300px}',
    /* 互動白卡不遮人:半透明紙面+上移避角色腳部 */
    'body #plusHint{bottom:calc(176px + env(safe-area-inset-bottom))!important;background:rgba(253,246,227,.92)!important;color:#5a3d16!important;border:2px solid #b98a3e!important;border-radius:999px!important;padding:4px 14px!important;pointer-events:none!important;max-width:86vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    /* 名牌血條不被常駐UI遮:層級高於快捷/搖桿、低於面板世界地圖 */
    'body .plusTag,body #petTag,body .ubar,body .elchip{z-index:120!important;pointer-events:none!important}',
    /* 聊天限高收合 */
    'body #chatBox .cb-list{max-height:0!important}body #chatBox.open .cb-list{max-height:110px!important}',
    '@media (pointer:coarse) and (orientation:portrait){',
    ' body #joyBase{width:88px!important;height:88px!important;left:calc(12px + env(safe-area-inset-left))!important;bottom:calc(16px + env(safe-area-inset-bottom))!important}',
    ' body #joyKnob{width:40px!important;height:40px!important;margin:-20px 0 0 -20px!important}',
    ' body #mobActions{right:calc(10px + env(safe-area-inset-right))!important;bottom:calc(16px + env(safe-area-inset-bottom))!important;gap:8px!important}',
    ' body .ma-btn{width:52px!important;height:52px!important;font-size:11px!important}',
    ' body .ma-btn.attack{width:62px!important;height:62px!important}',
    ' body #hotbar{top:calc(158px + env(safe-area-inset-top))!important;transform:translateX(-50%) scale(.64)!important}', /* v70.159 小地圖縮放後高~138,快捷欄下移不疊 */
    ' body #mvpRadar{width:118px!important;max-width:118px!important;top:calc(44px + env(safe-area-inset-top))!important;right:calc(8px + env(safe-area-inset-right))!important;font-size:11px!important}',
    ' body #mini{transform:scale(.82);transform-origin:top right}',
    ' body #chatDock{display:block!important;left:calc(8px + env(safe-area-inset-left))!important;right:auto!important;bottom:calc(112px + env(safe-area-inset-bottom))!important;top:auto!important;max-width:min(72vw,340px)!important;opacity:.94} /* v70.159 直式聊天收合列+輸入列可達,點標題展開 */',
    ' body #chatBox.open .cb-list{max-height:84px!important}',
    ' body #plusHint{bottom:calc(150px + env(safe-area-inset-bottom))!important}',
    '}',
    '@media (pointer:coarse) and (orientation:landscape) and (max-height:500px){',
    ' body .ma-btn{width:50px!important;height:50px!important}body .ma-btn.attack{width:58px!important;height:58px!important}',
    ' body #mvpRadar{width:118px!important;max-width:118px!important}',
    '}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'fix127CSS';
  st.textContent = css;
  document.head.appendChild(st);

  /* 聊天洗版限頻:連續重複訊息合併、列表上限30列 */
  function guardChat() {
    var list = document.querySelector('#chatBox .cb-list');
    if (!list || list.__fix127) return;
    list.__fix127 = true;
    new MutationObserver(function () {
      var rows = list.children;
      for (var i = rows.length - 1; i > 0; i--) {
        if (rows[i].textContent === rows[i - 1].textContent) rows[i].remove();
      }
      while (list.children.length > 30) list.firstChild.remove();
    }).observe(list, { childList: true });
  }
  guardChat();
  setInterval(guardChat, 3000);
})();
