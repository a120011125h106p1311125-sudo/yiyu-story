/* =========================================================================
   GUIDE · 新手引導 2.0（獨立模組）
   - 移動 → 接委託 → 打怪 → 回板領獎 → 自由冒險
   - 進度存 localStorage：roGuide_v1
   ========================================================================= */
(function () {
  'use strict';
  if (window.__GUIDE__) return;
  const LS = 'roGuide_v1';
  let S = { step: 0, done: false };
  let bar = null, ready = false;

  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (d && typeof d.step === 'number') S = { step: Math.max(0, Math.min(5, d.step)), done: !!d.done };
    } catch (e) {}
  }
  function q1() { return window.__QUEST__ && window.__QUEST__.list.find((q) => q.id === 'q1'); }
  function q1n() {
    try { return (window.__QUEST__.state.accepted.q1 || {}).n || 0; } catch (e) { return 0; }
  }
  function q1done() {
    try { return !!window.__QUEST__.state.done.q1; } catch (e) { return false; }
  }

  const STEPS = [
    { t: '冒險開始', d: '用 <b>WASD／方向鍵</b> 移動，按住 <b>Shift</b> 加速。', b: '開始冒險', act: () => go(1) },
    { t: '接受第一個委託', d: '到普隆德拉中央的 <b>委託板</b>，接下「草原的綠色訪客」。你在南門：<b>往北</b>進普隆德拉中央接委託，接完再回南門草原打怪。（v70.69 前置教學怪由 tutorial.js 接管：南門先擊退 3 隻綠芽史萊姆再進此步）', b: '打開委託板', act: () => { if (window.__QUEST__) window.__QUEST__.open(); } },
    { t: '接下委託', d: '在委託板選擇 <b>接受並前往</b>，系統會自動帶你到南門草原。', b: '', act: null },
    { t: '擊退綠芽史萊姆', d: '在南門草原擊退 <b>10 隻</b> 綠芽史萊姆。', b: '前往目標', act: () => { const q = q1(); if (q && window.__QUEST__) { window.__QUEST__.goQuest(q); window.__QUEST__.close(); } } },
    { t: '回報委託', d: '回到普隆德拉 <b>委託板</b>，領取經驗、金幣與獎勵。', b: '回委託板', act: () => { const q = q1(); if (q && window.__QUEST__) { window.__QUEST__.goQuest(q); window.__QUEST__.close(); } } },
    { t: '自由冒險', d: '你已學會基本循環：接委託 → 出城打怪 → 回板領獎。', b: '完成', act: () => finish() }
  ];

  function go(n) {
    if (S.done) return;
    S.step = Math.max(0, Math.min(5, n));
    save(); paint();
  }
  function finish() { S.done = true; S.step = 5; save(); paint(); }

  function css() {
    if (document.getElementById('guideCSS')) return;
    const st = document.createElement('style');
    st.id = 'guideCSS';
    st.textContent = `
      #guideBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom));z-index:120;
        width:min(420px,52vw);display:none;background:linear-gradient(180deg,rgba(18,32,52,.96),rgba(10,18,30,.96));
        border:1px solid rgba(225,190,110,.55);border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.45);
        color:#eaf2ff;font-family:"Microsoft YaHei",sans-serif;overflow:hidden}
      #guideBar.on{display:block}
      .gb-head{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(225,190,110,.18)}
      .gb-head b{flex:1;font-size:12px;letter-spacing:1.4px;color:#ffe9b0}
      .gb-head i{font-style:normal;font-size:10px;color:#8fa6c2}
      .gb-skip{background:none;border:0;color:#8fa6c2;font-size:11px;cursor:pointer}
      .gb-body{padding:9px 13px 11px;font-size:12px;line-height:1.6;color:#cdddf0}
      .gb-body b{color:#ffe2a0}
      .gb-foot{display:flex;gap:8px;padding:0 13px 11px}
      .gb-btn{flex:1;padding:8px;border-radius:7px;border:1px solid rgba(225,190,110,.65);
        background:linear-gradient(180deg,#3a2c14,#241a0c);color:#ffe9b0;font:700 12px "Microsoft YaHei",sans-serif;cursor:pointer}
      .gb-btn.ghost{background:rgba(30,48,72,.7);border-color:rgba(140,180,220,.35);color:#cfe0f4}
      @media (max-width:820px), (pointer:coarse) {
        #guideBar{left:50%;transform:translateX(-50%);bottom:calc(360px + env(safe-area-inset-bottom));width:min(300px,86vw)}
        body.guide-on #questTrack, body.guide-on #mvpRadar, body.guide-on #petChip, body.guide-on #guildBtn{display:none!important}
      }
    `;
    document.head.appendChild(st);
  }

  function paint() {
    if (!bar) return;
    if (S.done) { bar.classList.remove('on'); document.body.classList.remove('guide-on'); return; }
    const s = STEPS[S.step];
    bar.querySelector('.gb-head b').textContent = s.t;
    bar.querySelector('.gb-head i').textContent = 'STEP ' + (S.step + 1) + ' / 6';
    bar.querySelector('.gb-body').innerHTML = s.d;
    const btn = bar.querySelector('.gb-main');
    if (s.b) { btn.textContent = s.b; btn.style.display = 'block'; } else btn.style.display = 'none';
    bar.classList.add('on'); document.body.classList.add('guide-on');
  }

  function ui() {
    if (bar) return;
    css();
    bar = document.createElement('div');
    bar.id = 'guideBar';
    bar.innerHTML = '<div class="gb-head"><b></b><i></i><button class="gb-skip">跳過</button></div>' +
      '<div class="gb-body"></div><div class="gb-foot"><button class="gb-btn gb-main"></button></div>';
    document.body.appendChild(bar);
    bar.querySelector('.gb-skip').addEventListener('click', () => { S.done = true; save(); paint(); });
    bar.querySelector('.gb-main').addEventListener('click', () => {
      const s = STEPS[S.step];
      if (s && s.act) s.act();
    });
    paint();
  }

  function tick() {
    if (!ready || S.done) return;
    // 玩家已接受 q1 → 進入打怪步
    if ((S.step === 1 || S.step === 2) && window.__QUEST__ && window.__QUEST__.state.accepted.q1) go(3);
    // 已打滿 3 隻 → 進入回報步
    if (S.step === 3 && q1n() >= ((q1() && q1().need) || 10)) go(4);
    // 已領獎 → 完成
    if (S.step === 4 && window.__QUEST__ && !window.__QUEST__.state.accepted.q1 && q1done()) finish();
  }

  function install() {
    if (!window.__RO3__ || !window.__QUEST__) { setTimeout(install, 600); return; }
    load(); ui(); ready = true;
    setInterval(tick, 800);
    window.__GUIDE__.ready = true;
    window.__GUIDE__.state = S;
  }

  window.__GUIDE__ = {
    ready: false, show: () => { S.done = false; if (S.step === 5) S.step = 0; save(); ui(); paint(); },
    skip: () => { S.done = true; save(); paint(); },
    reset: () => { S.step = 0; S.done = false; save(); ui(); paint(); },
    snap() { return { step: S.step, done: !!S.done }; },
    restore(d) {
      if (!d) return;
      S.step = Math.max(0, Math.min(5, d.step | 0));
      S.done = !!d.done;
      save(); ui(); paint();
    },
    state: S
  };
  setTimeout(install, 800);
})();
