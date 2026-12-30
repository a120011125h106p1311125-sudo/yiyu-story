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
  window.__SNAPSHOT175__ = function () {
    function safe(fn) { try { return fn(); } catch (e) { return { error: String(e && e.message || e) }; } }
    var sc = safe(function () { return window.__SAVECHECK164__(); });
    return {
      version: window.__VERSION__ || null,
      at: new Date().toISOString(),
      errors: safe(function () { return window.__ERRLOG164__(); }),
      save: sc && !sc.error ? { count: sc.count, total: sc.total } : sc,
      lastUse: window.__LASTUSE162__ || null,
      state: safe(function () { return window.__STATE158__ ? window.__STATE158__() : null; }),
      poll: safe(function () { return window.__POLL160__ ? window.__POLL160__() : null; }),
      verify: window.__VERIFY164__
    };
  };
})();

/* v70.187 切圖預載：閒置時預載各圖地面整圖，切圖少等 */
(function(){try{var list=['assets/map/geffen_full.webp','assets/map/south_full_sharp.webp','assets/map/town_grass.webp','assets/map/forest.webp','assets/map/sand.webp','assets/map/snow.webp','assets/map/sea.webp','assets/map/lava.webp','assets/map/kunlun.webp','assets/map/juno.webp','assets/map/starfall.webp'];var run=function(){list.forEach(function(u,i){setTimeout(function(){var im=new Image();im.decoding='async';im.src=u+'?v=887';},i*400);});};if(window.requestIdleCallback)requestIdleCallback(run,{timeout:8000});else setTimeout(run,6000);}catch(e){}})();
