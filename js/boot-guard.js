/* ================================================================== *
 *  BOOT-GUARD · 模組載入守衛與錯誤邊界（v48 結構整理）
 *  - 任何模組拋錯時，只記下來並在 F8 面板顯示，不讓整頁白屏
 *  - 開機後檢查關鍵模組是否就緒，缺哪個直接列出來
 * ================================================================== */
(function () {
  'use strict';
  if (window.__GUARD__) return;

  const LOG = [];
  const MODS = [
    ['__RO3__', '主場景'], ['__MOBDB__', '魔物資料'], ['__ROITEM__', '裝備背包'],
    ['__ROSTAT__', '數值'], ['__SKILLS__', '技能樹'], ['__JOB__', '轉職'],
    ['__CODEX__', '魔物圖鑑'], ['__SETBONUS__', '套裝'], ['__MERC__', '傭兵'],
    ['__QUEST__', '任務'], ['__SHOP__', '商店']
  ];

  function push(msg) {
    LOG.push('[' + new Date().toLocaleTimeString() + '] ' + msg);
    if (LOG.length > 60) LOG.shift();
  }

  window.addEventListener('error', (e) => {
    const m = e && e.message ? e.message : 'unknown';
    const src = e && e.filename ? e.filename.split('/').slice(-2).join('/') + ':' + e.lineno : '';
    push('ERR ' + m + ' @ ' + src);
    console.warn('[guard]', m, src);
  }, true);
  window.addEventListener('unhandledrejection', (e) => {
    const r = e && e.reason;
    push('REJ ' + ((r && r.message) || r));
  });

  function missing() {
    const out = [];
    MODS.forEach(([k, name]) => { if (!window[k]) out.push(name + '(' + k + ')'); });
    return out;
  }

  function panel() {
    let el = document.getElementById('guardPanel');
    if (!el) {
      el = document.createElement('div');
      el.id = 'guardPanel';
      el.style.cssText = 'position:fixed;z-index:99;right:10px;bottom:10px;width:min(420px,92vw);max-height:40vh;' +
        'overflow:auto;padding:8px 10px;border-radius:8px;background:rgba(8,14,24,.92);border:1px solid #4a6b8f;' +
        'color:#cfe4ff;font:11px/1.6 Consolas,monospace;display:none;white-space:pre-wrap';
      document.body.appendChild(el);
    }
    const miss = missing();
    el.textContent = '模組狀態：' + (miss.length ? '缺少 ' + miss.join('、') : '全部就緒') +
      '\n\n最近訊息：\n' + (LOG.slice(-20).join('\n') || '(無)') +
      '\n\nF8 開關此面板';
    el.style.display = el.style.display === 'block' ? 'none' : 'block';
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'F8') { e.preventDefault(); panel(); }
  }, true);

  window.__GUARD__ = { log: LOG, missing, panel, push };
  setTimeout(() => {
    const miss = missing();
    if (miss.length) {
      push('缺少模組：' + miss.join('、'));
      console.warn('[guard] missing modules:', miss);
    } else {
      push('全部模組就緒');
    }
  }, 6000);
})();
