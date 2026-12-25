/* FIXPACK v70.11：傳送殘留清除 + 世界地圖標籤浮層/節點重疊 + 等級上限文字 */
(function () {
  'use strict';
  if (window.__FIXPACK__) return;

  var css = [
    /* 世界地圖蓋過 NPC/寵物/血條標籤（原 z55 < 標籤 z87） */
    '#wmap{z-index:200 !important}',
    'body:has(#wmap.on) .plusTag,body:has(#wmap.on) #petTag,body:has(#wmap.on) .ubar,body:has(#wmap.on) .alert,body:has(#wmap.on) .elchip{display:none !important}',
    '#wmap .wm-canvas{overflow:visible !important}',
    '#wmap .wm-node{padding:4px 7px !important;max-width:104px;white-space:normal;line-height:1.1 !important}',
    '#wmap .wm-node b{font-size:11.5px !important;display:block}',
    '#wmap .wm-node i{display:none !important}',
    '#wmap .wm-node em{font-size:10px !important}',
    /* 節點重新排版避免重疊遮擋 */
    '#wmap .wm-node[data-map="lhz_dun03"]{top:9% !important;left:38% !important}',
    '#wmap .wm-node[data-map="c_tower4"]{top:9% !important;left:64% !important}',
    '#wmap .wm-node[data-map="abbey02"]{top:15% !important;left:16% !important}',
    '#wmap .wm-node[data-map="mag_dun02"]{top:22% !important;left:51% !important}',
    '#wmap .wm-node[data-map="gl_knt02"]{top:20% !important;left:80% !important}',
    '#wmap .wm-node[data-map="gef_fild07"]{top:34% !important;left:28% !important}',
    '#wmap .wm-node[data-map="ama_fild01"]{top:44% !important;left:11% !important}',
    '#wmap .wm-node[data-map="iz_dun03"]{top:40% !important;left:87% !important}',
    '#wmap .wm-node[data-map="prontera"]{top:52% !important;left:50% !important}',
    '#wmap .wm-node[data-map="pay_fild08"]{top:66% !important;left:22% !important}',
    '#wmap .wm-node[data-map="prt_fild08"]{top:72% !important;left:50% !important}',
    '#wmap .wm-node[data-map="moc_fild07"]{top:74% !important;left:70% !important}',
    '#wmap .wm-node[data-map="xmas_fild01"]{top:64% !important;left:89% !important}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'fixpackCss';
  style.textContent = css;
  document.head.appendChild(style);

  /* 等級上限文字 99→100（轉生 99 解鎖文字不動） */
  function fixLvText(root) {
    var scope = root || document;
    // 世界地圖節點/圖例
    scope.querySelectorAll('#wmap .wm-node em, #wmap .wm-legend .lg').forEach(function (el) {
      el.textContent = el.textContent
        .replace('Lv.1~99', 'Lv.1~100')
        .replace('Lv.85~99+', 'Lv.85~100')
        .replace('Lv.85~99', 'Lv.85~100');
    });
    // MVP 雷達 Lv.95~99 → Lv.95~100（只換含 95 的，避免動到轉生文字）
    scope.querySelectorAll('#mvpRadar *').forEach(function (el) {
      if (el.children.length === 0 && el.textContent &&
          el.textContent.indexOf('95~99') >= 0) {
        el.textContent = el.textContent.replace('95~99', '95~100');
      }
    });
    // 地圖資料 lv 上限同步（節點重建時直接顯示 100）
    try {
      var R = window.__RO3__;
      var WM = R && R.WORLD_MAPS;
      if (WM) Object.keys(WM).forEach(function (id) {
        var M = WM[id];
        if (M && M.lv && M.lv[1] === 99) M.lv[1] = 100;
      });
    } catch (e) {}
  }
  fixLvText();
  setInterval(fixLvText, 2000);

  function clearNumbers() {
    var R = window.__RO3__;
    if (!R || !R.G || !R.G.numbers) return 0;
    var n = R.G.numbers.length;
    R.G.numbers.forEach(function (x) {
      if (x && x.el && x.el.parentNode) x.el.parentNode.removeChild(x.el);
    });
    R.G.numbers.length = 0;
    return n;
  }

  function patch() {
    var R = window.__RO3__;
    if (!R || R.__fixpack) return false;
    if (typeof R.warpTo === 'function') {
      var ow = R.warpTo;
      R.warpTo = function (id, spawn) {
        clearNumbers();
        var r = ow.call(this, id, spawn);
        setTimeout(clearNumbers, 350);
        setTimeout(clearNumbers, 1000);
        return r;
      };
    }
    if (typeof R.buildZone === 'function') {
      var ob = R.buildZone;
      R.buildZone = function (id, opts) {
        clearNumbers();
        return ob.call(this, id, opts);
      };
    }
    R.__fixpack = true;
    return true;
  }
  if (!patch()) {
    var iv = setInterval(function () {
      if (patch()) clearInterval(iv); // __RO3__ 進世界才建立，長期守候
    }, 250);
  }

  window.__FIXPACK__ = { version: '70.11', clearNumbers: clearNumbers, fixLvText: fixLvText };
})();
