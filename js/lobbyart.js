/* =========================================================================
   LOBBYART · v69 主菜單＋選角頁美術升級（AI 生圖，RO 風格）
   - 主菜單背景：普隆德拉廣場生圖（assets/ui/menu_bg.webp）
   - 選角背景：公會大廳生圖（assets/ui/char_bg.webp）
   - 面板：羊皮紙生圖材質＋金邊；Logo 加金翼徽章生圖
   - 只注入 CSS 覆寫與徽章圖，不改 app.js 邏輯與版面結構；
     程序化的太陽/雲朵/大廳窗光裝飾全部隱藏，改用生圖。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__LOBBYART__) return;
  var V = '?v=690';

  var css = [
    /* 主菜單背景 */
    '.lb-title{background:url("assets/ui/menu_bg.webp' + V + '") center/cover no-repeat !important}',
    '.lb-sun,.lb-rays,.lb-cloud{display:none !important}',
    /* 選角背景 */
    '.lb-char{background:url("assets/ui/char_bg.webp' + V + '") center/cover no-repeat !important}',
    '.lb-hall{display:none !important}',
    /* Logo */
    '.lb-logo-wrap{top:5% !important}',
    '.lb-emblem{display:block;width:clamp(64px,9vw,110px);margin:0 auto -6px;filter:drop-shadow(0 4px 10px rgba(60,40,0,.45))}',
    '.lb-logo{color:#fff7dd !important;text-shadow:0 2px 0 #b8862e,0 4px 14px rgba(40,70,140,.65),0 0 26px rgba(255,220,140,.55) !important}',
    '.lb-logo-sub{color:#fff !important;text-shadow:0 2px 8px rgba(30,60,120,.8) !important}',
    /* 面板：羊皮紙＋金邊 */
    '.lb-login,.lb-info,.lb-card{border:2px solid #c8a86a !important;border-radius:12px !important;',
    '  box-shadow:0 14px 40px rgba(30,40,80,.45),inset 0 0 0 2px rgba(255,248,220,.7) !important;overflow:hidden}',
    '.lb-login-body,.lb-info-body,.lb-card-body{background:url("assets/ui/parchment.webp' + V + '") center/cover !important}',
    '.lb-login-bar,.lb-info-bar,.lb-card-bar{background:linear-gradient(180deg,#3d5a9e,#2b4070) !important;color:#ffeec2 !important;',
    '  border-bottom:2px solid #c8a86a !important}',
    '.lb-login-bar em{color:#cfe0ff !important}',
    /* 按鈕：RO 藍金 */
    '.lb-btn{border:1.5px solid #a8843e !important;border-radius:9px !important;color:#3a2f14 !important;',
    '  background:linear-gradient(180deg,#fffbe9,#f3e3b4 55%,#e6cf92) !important;',
    '  box-shadow:inset 0 1px 0 #fff,0 3px 8px rgba(80,60,20,.35) !important;font-weight:700}',
    '.lb-btn:hover{background:linear-gradient(180deg,#ffffff,#ffefc2 55%,#f0d79c) !important;',
    '  box-shadow:inset 0 1px 0 #fff,0 0 0 2px rgba(255,214,130,.65),0 4px 12px rgba(80,60,20,.4) !important}',
    '.lb-btn.primary{color:#fff !important;border-color:#8a5f1d !important;',
    '  background:linear-gradient(180deg,#5b84d6,#3d63b8 55%,#2f4f96) !important;',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 4px 14px rgba(30,60,140,.5) !important}',
    '.lb-btn.primary:hover{background:linear-gradient(180deg,#6d96e4,#4a72c8 55%,#3860aa) !important}',
    '.lb-btn .en{opacity:.85}',
    /* 選角槽位與資訊 */
    '.lb-info-name{color:#4a3410 !important}',
    '.lb-info-job{color:#7a4fa0 !important}',
    '.lb-foot-note{color:#fff !important;text-shadow:0 1px 6px rgba(30,60,120,.85) !important}',
    '.lb-gear{background:rgba(43,64,112,.85) !important;color:#ffeec2 !important;border:1.5px solid #c8a86a !important}'
  ].join('\n');

  var style = document.createElement('style');
  style.id = 'lobbyArtCss';
  style.textContent = css;
  document.head.appendChild(style);

  /* Logo 徽章：等大廳 DOM 建好後插入 */
  function addEmblem() {
    var wrap = document.querySelector('.lb-logo-wrap');
    if (!wrap || wrap.querySelector('.lb-emblem')) return !!wrap;
    var img = document.createElement('img');
    img.className = 'lb-emblem';
    img.alt = '';
    img.src = 'assets/ui/emblem.webp' + V;
    wrap.insertBefore(img, wrap.firstChild);
    return true;
  }
  if (!addEmblem()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (addEmblem() || ++tries > 60) clearInterval(iv);
    }, 250);
  }

  /* 預抓背景，避免進大廳才等圖 */
  ['assets/ui/menu_bg.webp', 'assets/ui/char_bg.webp'].forEach(function (src) {
    var im = new Image();
    im.src = src + V;
  });

  window.__LOBBYART__ = { version: '69.0' };
})();
