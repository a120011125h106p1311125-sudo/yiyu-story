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
  var VER = { novice:755, sword:726, thief:741, assassin:741, priest:741,
    mage:727, wizard:727, highwizard:741, acolyte:741, archbishop:741, cardinal:741,
    archer:728, hunter:741, sniper:728, assassincross:741, monk:728, champion:728,
    knight:729, lordknight:729 };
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
  // v70.47 南門怪物 idle/walk 先載（露芽蟲等本體必須出現，不要程序fallback）
  // v70.59 URL 與 visfix/mobart 登記(?v=722)對齊吃同一快取,
  // 舊 ?v=747 預載了另一份、進場仍冷載=既有存檔只剩名牌
  ['poring','mush','dewbug','mossling','worm'].forEach(function(k){
    load('assets/mob/'+k+'/idle0.webp?v=722', true);
    load('assets/mob/'+k+'/idle1.webp?v=722', false);
    load('assets/mob/'+k+'/walk0.webp?v=722', false);
  });
  // v70.59 整圖+守衛高優先預載（出生淡藍空白根因之一：整圖939KB
  // 進場後才載）；與 index preload 同 URL 吃同一快取
  load('assets/map/south_full.webp?v=759', true);
  load('assets/map/prontera_center_full.webp?v=759', true);
  load('assets/char/npc/guard2.webp?v=759', true);
  // 1) 目前職業立刻高優先預載（進遊戲前通常已載完）
  load('assets/char/' + cur + '_sheet.webp' + suffix(cur), true);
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

  window.__PRELOAD__ = { version: '70.59', currentJob: cur, done: done };
})();
