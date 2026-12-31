/* =========================================================================
   WEAPONFIX · 初心者多一把劍修復
   - 根因：職業精靈表（assets/char/*_sheet.webp）每幀本身已握武器，
     app.js paintWeapon() 本有防重疊判斷：__CHARNOW__.builtin !== 'none'
     時不疊第二把；但所有 __CHARNOW__ 賦值都寫 builtin:'none'，
     從未依職業精靈表設定，判斷永遠不成立，於是程序武器又疊一把。
   - 修法：職業精靈表啟用（__SHEET__.customArt）時，把 builtin 設為
     該職業武器種類；程序角色時還原 'none'（保留 overlay）。
   - 不改 app.js、不動數值，裝備欄與攻擊力照常。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__WEAPONFIX__) return;
  var STAFF_JOBS = { mage: 1, wizard: 1, highwizard: 1, acolyte: 1,
    priest: 1, archbishop: 1, cardinal: 1 };

  function tick() {
    var now = window.__CHARNOW__;
    if (!now) return 0;
    var sheet = window.__SHEET__;
    // v70.51 sheet.on 即職業表幀在用（customArt 旗標可能晚一拍），
    // 表內已握武器，一律停程序武器 overlay，不疊第二把
    // v70.54 武器浮空根因：sheet.on 晚一拍/切幀瞬間為 false 時程序武器被畫到
    // 程序身體錨點，與精靈表身體錯位浮空。只要職業已知（精靈表必握武器）
    // 就停程序武器 overlay，武器永遠是表內貼手那把。
    var jobKnown = (window.__JOB__ && window.__JOB__.ST && window.__JOB__.ST.key) || window.__SHEETJOB__;
    if (jobKnown || (sheet && (sheet.customArt || sheet.on))) {
      var job = (window.__JOB__ && window.__JOB__.ST && window.__JOB__.ST.key) ||
        window.__SHEETJOB__ || '';
      var want = STAFF_JOBS[job] ? 'staff' : 'sword';
      if (now.builtin !== want) {
        now.builtin = want;
        // 已快取的 doll 幀可能已畫入第二把武器，清快取重畫
        try { if (window.__DOLL__ && window.__DOLL__.refresh) window.__DOLL__.refresh(); } catch (e) {}
        return 1;
      }
    } else if (now.builtin && now.builtin !== 'none' && now.key === 'test') {
      now.builtin = 'none'; return 1;
    }
    return 0;
  }
  try { tick(); } catch (e) {}
  setInterval(function () { try { tick(); } catch (e) {} }, 250); // v70.54 縮短守衛間隔，切職/重建幀立刻停浮空武器

  window.__WEAPONFIX__ = { version: '70.60', tick: tick };
})();
