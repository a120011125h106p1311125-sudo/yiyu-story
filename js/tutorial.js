/* =========================================================================
   TUTORIAL · 新手引導補強（v70.70，獨立模組）
   - 既有 guide.js（worldplus 內）已含：移動→委託板→打怪→回報→自由冒險
   - 本模組只補缺口，不重做：
     1. 既有高等角色不被引導打擾（Lv>10 且引導未完成 → 自動略過）
     2. 南門先打教學怪：guide 移動步後接管，擊退 3 隻綠芽史萊姆
        （__CODEX__.kills 增量偵測）再交回 guide 進中央委託板接 q1
     3. 引導完成後、Lv≤10 補三張提示：背包/拾取、轉職、存檔
     4. 操作說明面板「重看新手引導」入口
   - 狀態存 localStorage：yiyuTutorial_v1（不動 roSave_v1 三槽格式）
   ========================================================================= */
(function () {
  'use strict';
  if (window.__TUTORIAL__) return;
  var LS = 'yiyuTutorial_v1';
  var S = { step: 0, done: false, pre: false, base: null };
  var MAXLV = 10, PRE_NEED = 3, PRE_MOB = 'green_slime';
  var bar = null, started = false, replaying = false;

  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (d && typeof d.step === 'number') S = { step: Math.max(0, Math.min(2, d.step)), done: !!d.done, pre: !!d.pre, base: (typeof d.base === 'number' ? d.base : null) };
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

  function guideStep() {
    try { return window.__GUIDE__.snap().step; } catch (e) { return 0; }
  }
  function mobKills() {
    try { return window.__CODEX__ ? window.__CODEX__.kills(PRE_MOB) : null; }
    catch (e) { return null; }
  }
  function q1Accepted() {
    try { return !!(window.__QUEST__ && (window.__QUEST__.state.accepted.q1 || window.__QUEST__.state.done.q1)); }
    catch (e) { return false; }
  }
  // 前置教學怪適用：低等、引導未完成、尚未接 q1（guide 步 ≤1）
  function preApplies() {
    return !S.pre && (lv() <= MAXLV || replaying) && !guideDone() && guideStep() <= 1 && !q1Accepted();
  }
  function preProgress() {
    var k = mobKills();
    if (k === null || S.base === null) return 0;
    return Math.max(0, Math.min(PRE_NEED, k - S.base));
  }
  function finishPre() {
    S.pre = true; save();
    if (bar) bar.classList.remove('on');
    // 交回 guide：重繪委託板步（步數不變）
    if (window.__GUIDE__ && window.__GUIDE__.show) window.__GUIDE__.show();
  }
  function paintPre() {
    if (!bar) ui();
    var n = preProgress();
    bar.querySelector('.tb-head b').textContent = '南門教學：先打教學怪';
    bar.querySelector('.tb-head i').textContent = '新手引導';
    bar.querySelector('.tb-body').innerHTML =
      '你出生在<b>普隆德拉南門</b>。先左鍵點怪、自動走近普攻，擊退 <b>' + PRE_NEED +
      ' 隻綠芽史萊姆</b>（' + n + ' / ' + PRE_NEED + '），再往北進中央委託板接第一個委託。';
    bar.querySelector('.tb-main').textContent = '擊退綠芽史萊姆 ' + n + ' / ' + PRE_NEED;
    bar.classList.add('on');
    // 接管期間藏 guide 卡，避免兩卡重疊；guide 步數不動
    var g = document.getElementById('guideBar');
    if (g) g.classList.remove('on');
    document.body.classList.remove('guide-on');
  }

  var TIPS = [
    { t: '背包與掉落', d: '普通掉落自動撿進背包，裝備/卡片留在地面，靠近看名稱、點標籤撿。按 <b>點按</b> 開背包，點裝備穿上、雙擊卡片可鑲嵌。' },
    { t: '轉職', d: 'Job Lv.10 後可一轉：右下 <b>轉職神殿</b> 選職業，<b>點按</b> 看技能樹並配點。' },
    { t: '存檔', d: '遊戲會<b>自動存檔</b>（升級／換裝／每 15 秒）。主城找<b>卡普拉</b>可存檔、傳送與開倉庫（點按開啟）。' }
  ];

  function css() {
    if (document.getElementById('tutCSS')) return;
    var st = document.createElement('style');
    st.id = 'tutCSS';
    st.textContent =
      '#hud .panel{pointer-events:auto}' + /* v70.70 說明面板按鈕可點（#hud none 穿透修復保底） */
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
    if (preApplies()) { paintPre(); return; }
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
    bar.querySelector('.tb-skip').addEventListener('click', function () { if (preApplies()) { finishPre(); return; } S.done = true; save(); paint(); });
    bar.querySelector('.tb-main').addEventListener('click', function () {
      if (preApplies()) { paintPre(); return; }
      if (S.step >= TIPS.length - 1) { S.done = true; } else { S.step += 1; }
      save(); paint();
    });
    paint();
  }

  function replay() {
    S = { step: 0, done: false, pre: false, base: null }; replaying = true; save();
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
    // 既有高等角色：引導與提示都不打擾
    if (lv() > MAXLV && !replaying && !guideDone()) {
      if (window.__GUIDE__ && window.__GUIDE__.skip) window.__GUIDE__.skip();
      S.done = true; S.pre = true; save(); paint(); return;
    }
    if (lv() > MAXLV && !replaying) { S.done = true; S.pre = true; save(); paint(); return; }
    // 前置：南門先打教學怪（guide 移動步 step0 走完、進委託板步 step1 時接管）
    if (preApplies() && guideStep() === 1) {
      var k = mobKills();
      if (k === null) { finishPre(); return; } // 偵測不可用不卡死，直接交回 guide
      if (S.base === null) {
        S.base = k; save();
        if (k >= PRE_NEED) { finishPre(); return; } // 已打過不強制
      }
      if (preProgress() >= PRE_NEED) { finishPre(); return; }
      paintPre(); return;
    }
    // 交回 guide 後，委託板步文案補路線（往北進中央）
    if (S.pre && !guideDone() && guideStep() === 1) {
      var gb = document.querySelector('#guideBar .gb-body');
      if (gb && gb.textContent.indexOf('往北') < 0) {
        gb.innerHTML += ' 你在南門：<b>往北</b>進普隆德拉中央接委託，接完再回南門草原打怪。';
      }
    }
    if (S.done) return;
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
    snap: function () { return { step: S.step, done: !!S.done, pre: !!S.pre, base: S.base, preProgress: preProgress(), started: started }; }
  };
  setTimeout(install, 900);
})();
