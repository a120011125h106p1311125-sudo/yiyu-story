/* =========================================================================
   JOBSCALE · v70.8 職業模型大小正規化
   - 量測：19 職 idle 顯示高度皆 2.81~2.85（引擎 height=2.85 統一），
     但騎士/劍士/初心者/騎士領主是修長比例（頭小、身窄），
     與其他 Q 版大頭職業並排明顯小一號。
   - 修法：依職業放大精靈表幀的 scaleH/scaleW（不改圖、不改數值）。
     格內縮放角色會被引擎聯集框正規化抵消，故用幀 scale。
   - 輪詢 __JOB__.ST.key 與 __SHEET__.anim，換職/重建幀時重新套用，
     以 anim 物件身分標記避免重複放大。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__JOBSCALE__) return;

  var FACTOR = {
    // 19職業 v70.25-v70.29 全重生 Q版精緻圖，皆不再放大
  };

  function apply() {
    var job = window.__JOB__;
    var sheet = window.__SHEET__;
    if (!job || !job.ST || !sheet || !sheet.anim) return 0;
    var key = job.ST.key;
    var f = FACTOR[key] || 0.72; // v70.54 玩家2.85*0.72≈2.05世界單位（約110px級距，南門/中央同比例、鏡頭zoom統一1）
    // v70.51 不再以 anim 物件身分短路：app 分段建幀 fillSheetRoles 把
    // walk/attack/cast/hurt/dead 補進同一 anim 物件，舊版 appliedAnim
    // 相同就 return，後補幀全未縮（走路/攻擊時玩家變回2.85大隻）。
    // 改每輪掃描、只縮未標記幀（96幀成本可忽略）。
    var n = 0;
    Object.keys(sheet.anim).forEach(function (role) {
      var dirs = sheet.anim[role] || {};
      Object.keys(dirs).forEach(function (dir) {
        (dirs[dir] || []).forEach(function (fr) {
          if (!fr || fr.__jobscale) return;
          if (typeof fr.scaleH === 'number') fr.scaleH *= f;
          if (typeof fr.scaleW === 'number') fr.scaleW *= f;
          fr.__jobscale = f;
          n++;
        });
      });
    });
    return n;
  }

  setInterval(function () { try { apply(); } catch (e) {} }, 300);
  setTimeout(function () { try { apply(); } catch (e) {} }, 800);

  window.__JOBSCALE__ = { version: '70.56', FACTOR: FACTOR, apply: apply };
})();
