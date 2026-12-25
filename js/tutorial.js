/* =========================================================================
   TUTORIAL · 新手引導補強（v70.68，獨立模組）
   - 既有 guide.js（worldplus 內）已含：移動→委託板→打怪→回報→自由冒險
   - 本模組只補缺口，不重做：
     1. 既有高等角色不被引導打擾（Lv>5 且引導未完成 → 自動略過）
     2. 引導完成後、低等級時補三張提示：背包/拾取、轉職、存檔
     3. 操作說明面板「重看新手引導」入口
   - 狀態存 localStorage：yiyuTutorial_v1（不動 roSave_v1 三槽格式）
   ========================================================================= */
(function () {
  'use strict';
  if (window.__TUTORIAL__) return;
  var LS = 'yiyuTutorial_v1';
  var S = { step: 0, done: false };
  var bar = null, started = false;

  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (d && typeof d.step === 'number') S = { step: Math.max(0, Math.min(2, d.step)), done: !!d.done };
    } catch (e) {}
  }
  function lv() {
    try { return (window.__SAVE__ && window.__SAVE__.PROG && window.__SAVE__.PROG.lv) || 1; }
    catch (e) { return 1; }
  }
  function guideDone() {
    try { return !!(window.__GUIDE__ && window.__GUIDE__.snap && window.__GUIDE__.snap().done); }
    catch (e) { return false; }
  }

  var TIPS = [
    { t: '背包與掉落', d: '怪物掉落會<b>自動拾取</b>進背包。按 <b>Alt+E</b> 開背包，點裝備穿上、雙擊卡片可鑲嵌。' },
    { t: '轉職', d: 'Job Lv.10 後可一轉：右下 <b>轉職神殿</b> 選職業，<b>Alt+S</b> 看技能樹並配點。' },
    { t: '存檔', d: '遊戲會<b>自動存檔</b>（升級／換裝／每 15 秒）。主城找<b>卡普拉</b>可存檔、傳送與開倉庫（Alt+W）。' }
  ];

  function css() {
    if (document.getElementById('tutCSS')) return;
    var st = document.createElement('style');
    st.id = 'tutCSS';
    st.textContent =
      '#tutBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom));z-index:119;' +
      'width:min(420px,52vw);display:none;background:linear-gradient(180deg,rgba(18,32,52,.96),rgba(10,18,30,.96));' +
      'border:1px solid rgba(225,190,110,.55);border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.45);' +
      'color:#eaf2ff;font-family:"Microsoft YaHei",sans-serif;overflow:hidden}' +
      '#tutBar.on{display:block}' +
      '.tb-head{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(225,190,110,.18)}' +
      '.tb-head b{flex:1;font-size:12px;letter-spacing:1.4px;color:#ffe9b0}' +
      '.tb-head i{font-style:normal;font-size:10px;color:#8fa6c2}' +
      '.tb-skip{background:none;border:0;color:#8fa6c2;font-size:11px;cursor:pointer}' +
      '.tb-body{padding:9px 13px 11px;font-size:12px;line-height:1.6;color:#cdddf0}.tb-body b{color:#ffe2a0}' +
      '.tb-foot{display:flex;gap:8px;padding:0 13px 11px}' +
      '.tb-btn{flex:1;padding:8px;border-radius:7px;border:1px solid rgba(225,190,110,.65);' +
      'background:linear-gradient(180deg,#3a2c14,#241a0c);color:#ffe9b0;font:700 12px "Microsoft YaHei",sans-serif;cursor:pointer}' +
      '@media (max-width:820px), (pointer:coarse){#tutBar{bottom:calc(360px + env(safe-area-inset-bottom));width:min(300px,86vw)}}';
    document.head.appendChild(st);
  }

  function paint() {
    if (!bar) return;
    if (S.done) { bar.classList.remove('on'); return; }
    var s = TIPS[S.step];
    bar.querySelector('.tb-head b').textContent = s.t;
    bar.querySelector('.tb-head i').textContent = '新手提示 ' + (S.step + 1) + ' / ' + TIPS.length;
    bar.querySelector('.tb-body').innerHTML = s.d;
    bar.querySelector('.tb-main').textContent = S.step >= TIPS.length - 1 ? '完成' : '知道了';
    bar.classList.add('on');
  }

  function ui() {
    if (bar) { paint(); return; }
    css();
    bar = document.createElement('div');
    bar.id = 'tutBar';
    bar.innerHTML = '<div class="tb-head"><b></b><i></i><button class="tb-skip">全部跳過</button></div>' +
      '<div class="tb-body"></div><div class="tb-foot"><button class="tb-btn tb-main"></button></div>';
    document.body.appendChild(bar);
    bar.querySelector('.tb-skip').addEventListener('click', function () { S.done = true; save(); paint(); });
    bar.querySelector('.tb-main').addEventListener('click', function () {
      if (S.step >= TIPS.length - 1) { S.done = true; } else { S.step += 1; }
      save(); paint();
    });
    paint();
  }

  function replay() {
    S = { step: 0, done: false }; save();
    if (window.__GUIDE__ && window.__GUIDE__.reset) window.__GUIDE__.reset();
    // 引導重跑期間先藏提示卡，引導完成後 tick 會再顯示
    if (bar) bar.classList.remove('on');
  }

  function bindReplay() {
    var b = document.getElementById('tutReplay');
    if (b && !b.dataset.tutBound) { b.dataset.tutBound = '1'; b.addEventListener('click', replay); }
  }

  function tick() {
    bindReplay();
    if (S.done) return;
    // 既有高等角色：引導與提示都不打擾
    if (lv() > 5 && !guideDone()) {
      if (window.__GUIDE__ && window.__GUIDE__.skip) window.__GUIDE__.skip();
      S.done = true; save(); paint(); return;
    }
    if (lv() > 5) { S.done = true; save(); paint(); return; }
    // 等既有引導走完（完成或跳過）才顯示補充提示，避免兩卡重疊
    if (guideDone()) ui();
  }

  function install() {
    if (!window.__GUIDE__ || !window.__RO3__) { setTimeout(install, 600); return; }
    load(); started = true;
    setInterval(tick, 900);
    tick();
  }

  window.__TUTORIAL__ = {
    replay: replay,
    snap: function () { return { step: S.step, done: !!S.done, started: started }; }
  };
  setTimeout(install, 900);
})();
