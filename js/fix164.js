/* v70.164 存檔健檢/錯誤收集/補驗清單(早載) */
(function () {
  'use strict';
  var errs = [];
  function push(e) {
    errs.push(e);
    if (errs.length > 20) errs.splice(0, errs.length - 20);
  }
  window.addEventListener('error', function (ev) {
    push({ at: Date.now(), msg: String(ev.message || ev.type || 'error'),
      src: String(ev.filename || ''), line: ev.lineno || 0 });
  });
  window.addEventListener('unhandledrejection', function (ev) {
    push({ at: Date.now(), msg: 'promise: ' + String(ev.reason && ev.reason.message || ev.reason || ''),
      src: '', line: 0 });
  });
  window.__ERRLOG164__ = function () { return errs.slice(); };
  window.__SAVECHECK164__ = function () {
    var keys = [], total = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        var v = localStorage.getItem(k) || '';
        keys.push({ key: k, bytes: v.length });
        total += v.length;
      }
    } catch (e) { return { error: String(e && e.message || e), keys: [], total: 0 }; }
    keys.sort(function (a, b) { return b.bytes - a.bytes; });
    return { count: keys.length, total: total, keys: keys };
  };
  window.__VERIFY164__ = [
    'HP未滿用紅藥水回血(讀__LASTUSE162__.healed)',
    '中央到南門切圖回程',
    '野外戰鬥全流程(打怪受擊掉落撿取)',
    '死亡懲罰與重生點',
    '匯入貼上存檔碼',
    '直式聊天展開打字送出'
  ];
})();
