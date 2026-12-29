/* =========================================================================
   PRELOAD · v70.2 職業精靈圖預載（修「進遊戲職業晚出現、卡原圖」）
   - 根因：職業精靈表（assets/char/*_sheet.webp，每張約 700KB）
     進世界才開始載入，載入前先顯示程序角色，載完才換上。
   - 修法：大廳階段就預載。先從存檔找出目前職業優先載入並 decode，
     其餘職業表閒置時逐張背景預載（不佔首屏、不搶頻寬）。
   - 只暖瀏覽器快取，不改 app.js 邏輯與數值。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__PRELOAD__) return;

  var JOBS = ['novice', 'sword', 'mage', 'archer', 'acolyte', 'thief',
    'knight', 'wizard', 'hunter', 'priest', 'assassin', 'monk',
    'lordknight', 'highwizard', 'sniper', 'archbishop', 'assassincross',
    'champion', 'cardinal'];
  var done = {};
  // 重生職業表 cache-bust（與 index data-src 一致）
  var VER = { novice:764, sword:764, thief:764, assassin:764, priest:764,
    mage:764, wizard:764, highwizard:764, acolyte:764, archbishop:764, cardinal:764,
    archer:764, hunter:764, sniper:764, assassincross:764, monk:764, champion:764,
    knight:764, lordknight:764 };
  function suffix(j) { return VER[j] ? '?v=' + VER[j] : ''; }

  function load(src, prio) {
    if (done[src]) return done[src];
    var img = new Image();
    if (prio && 'fetchPriority' in img) img.fetchPriority = 'high';
    img.decoding = 'async';
    done[src] = new Promise(function (res) {
      img.onload = function () {
        if (img.decode) img.decode().then(res, res); else res();
      };
      img.onerror = function () { res(); };
    });
    img.src = src;
    return done[src];
  }

  function currentJob() {
    try {
      var raw = '';
      ['roSave_v1', 'roSlot', 'roActive'].forEach(function (k) {
        try { raw += ' ' + (localStorage.getItem(k) || ''); } catch (e) {}
      });
      // 長名稱先比對，避免 knight 誤中 lordknight
      var sorted = JOBS.slice().sort(function (a, b) { return b.length - a.length; });
      for (var i = 0; i < sorted.length; i++) {
        if (raw.indexOf(sorted[i]) >= 0) return sorted[i];
      }
    } catch (e) {}
    return 'novice';
  }

  var cur = currentJob();
  // v70.60 三槽職業表都預載：大廳三台座冷進本體、任一槽進場不冷載
  // (舊版只載目前職業，其餘槽大廳只剩光環)。
  function slotJobs() {
    var out = [];
    try {
      for (var n = 1; n <= 3; n++) {
        var d = JSON.parse(localStorage.getItem('roSlot' + n) || 'null');
        if (!d || !d.keys) continue;
        var jb = JSON.parse(d.keys.roJob_v1 || 'null');
        if (jb && jb.key && JOBS.indexOf(jb.key) >= 0 && out.indexOf(jb.key) < 0) out.push(jb.key);
      }
    } catch (e) {}
    return out;
  }
  // v70.47 南門怪物 idle/walk 先載（露芽蟲等本體必須出現，不要程序fallback）
  // v70.60 URL 與 visfix/mobart 登記(?v=722)對齊吃同一快取,
  // 舊 ?v=747 預載了另一份、進場仍冷載=既有存檔只剩名牌
  // v70.60 南門近距怪種 idle/walk 全幀高優先(與 mobart 登記 ?v=722
  // 同 URL)：冷進場切幀不落到未載幀；寵物 poring 同批。
  ['poring','mush','dewbug','mossling','worm'].forEach(function(k){
    ['idle0','idle1','idle2','idle3','walk0','walk1','walk2','walk3'].forEach(function(f,i){
      load('assets/mob/'+k+'/'+f+'.webp?v=722', i<2);
    });
  });
  // v70.60 整圖+守衛高優先預載（出生淡藍空白根因之一：整圖939KB
  // 進場後才載）；與 index preload 同 URL 吃同一快取
  // v70.138 中央保底本體小衍生高優先預載(與central/npc.js同URL ?v=848吃同一快取,合計約0.61MB,進中央前就緒)
  ['kafra','smith','woman','merchant','man','woman2','elaine','woman3','boy','man2','elder','elder2','girl','guard','guard2','valkyrie'].forEach(function(n){
    load('assets/char/npc/smallfb/' + n + '.webp?v=848', true);
  });
  load('assets/map/south_full_sharp.webp?v=812', true); // v70.124 與3D同URL吃快取(舊south_full預載錯圖)
  load('assets/char/npc/guard2.webp?v=812', true);
  load('assets/char/npc/guard2-b.webp?v=812', false);
  load('assets/map/routea/grass_asym_seamless_sharp.webp?v=812', true);
  load('assets/map/routea/brick_asym_seamless_sharp.webp?v=812', true);
  load('assets/prop/town/city-gate.webp?v=812', false);
  load('assets/prop/town/city-wall.webp?v=812', false);
  // v70.124 相鄰圖預熱:南門閒置時低優先預載中央建築貼圖,切中央只剩解碼
  setTimeout(function(){
    ['wall_plaster_hq','roof_hq','wood_hq','stone_hq'].forEach(function(n){
      load('assets/map/routea/'+n+'.webp?v=812', false);
    });
  }, 6000);
  // 1) 目前職業+三槽職業立刻高優先預載（進遊戲前通常已載完）
  load('assets/char/' + cur + '_sheet.webp' + suffix(cur), true);
  slotJobs().forEach(function (j) { load('assets/char/' + j + '_sheet.webp' + suffix(j), true); });
  // 2) 其餘職業閒置逐張預載
  var rest = JOBS.filter(function (j) { return j !== cur; });
  function idleNext() {
    if (!rest.length) return;
    var j = rest.shift();
    load('assets/char/' + j + '_sheet.webp' + suffix(j), false).then(function () {
      if (window.requestIdleCallback) requestIdleCallback(idleNext, { timeout: 3000 });
      else setTimeout(idleNext, 400);
    });
  }
  setTimeout(idleNext, 20000); // v70.47 其他職業延遲20s，不搶南門怪物/地圖載入

  window.__PRELOAD__ = { version: '70.136', currentJob: cur, slotJobs: slotJobs, done: done, load: load };
})();
