/* =========================================================================
   PERF · 自適應效能（獨立模組）
   - 每秒統計 FPS
   - 連續 5 秒 <30 且玩家未手動指定畫質時，自動降一階
   - __PERF__.stats() 回傳 FPS / draw calls / triangles / textures
   ========================================================================= */
(function () {
  'use strict';
  if (window.__PERF__) return;
  let frames = 0, last = performance.now(), fps = 60, low = 0, lastDrop = 0;
  let ready = false, sessionQ = null; // v70.96 自動降階只限本 session，不寫 localStorage 永久糊

  function quality() { return sessionQ || localStorage.getItem('roQual') || 'high'; }
  function stepDown() {
    const q = quality();
    if (q === 'high') return 'mid';
    if (q === 'mid') return 'low';
    return null;
  }

  function loop() {
    frames++;
    const now = performance.now();
    if (now - last >= 1000) {
      fps = Math.round((frames * 1000) / (now - last));
      frames = 0; last = now;
      window.__PERF__.fps = fps;
      if (fps < 30 && document.visibilityState === 'visible') low++; else low = 0;
      // 玩家手動設定過 roQual 就不自動降
      if (ready && low >= 5 && !localStorage.getItem('roQualUser') && now - lastDrop > 8000) {
        const next = stepDown();
        if (next) {
          sessionQ = next; window.__PERF__.quality = next;
          try { window.__RO3__.setQuality(next); } catch (e) {}
          if (window.__TOAST__) window.__TOAST__('效能偏低，已自動降到「' + ({ high: '高', mid: '中', low: '低' }[next]) + '」畫質');
          low = 0; lastDrop = now;
        }
      }
    }
    requestAnimationFrame(loop);
  }

  function install() {
    if (!window.__RO3__) { setTimeout(install, 600); return; }
    ready = true;
    // v70.96 舊版自動降階寫進 roQual 永久生效（沒手動選過卻一直低畫質糊），清掉還原高
    if (localStorage.getItem('roQual') && !localStorage.getItem('roQualUser')) localStorage.removeItem('roQual');
    try { window.__RO3__.setQuality(quality()); } catch (e) {}
    window.__PERF__.ready = true;
    requestAnimationFrame(loop);
  }

  window.__PERF__ = {
    ready: false, fps: 60, quality: quality(),
    stats() {
      const R = window.__RO3__ || {};
      let calls = 0, tris = 0, tex = 0;
      try {
        const info = R.renderer && R.renderer.info;
        if (info) { calls = info.render.calls; tris = info.render.triangles; tex = info.memory.textures; }
      } catch (e) {}
      return { fps: this.fps, dpr: R.renderer ? R.renderer.getPixelRatio() : 1, calls, triangles: tris,
        textures: tex, quality: quality(), lowStreak: low };
    },
    dump() {
      const s = this.stats();
      return 'FPS ' + s.fps + ' · DPR ' + s.dpr + ' · calls ' + s.calls + ' · tris ' + s.triangles + ' · tex ' + s.textures + ' · 畫質 ' + s.quality;
    }
  };
  setTimeout(install, 900);
})();
