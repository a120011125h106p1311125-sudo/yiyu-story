/* =========================================================================
   TITLE · 稱號系統（v64.0）
   - 稱號由成就解鎖，一次只能佩戴一個
   - 效果：擊殺額外金幣、額外經驗%（以怪物等級換算）
   - 佩戴後在畫面下方顯示稱號牌，並即時生效
   - 進度存 localStorage：roTitle_v1（角色存檔會一併備份）
   ========================================================================= */
(function () {
  'use strict';
  if (window.__TITLE__) return;

  const LS = 'roTitle_v1';
  const S = { v: 1, on: '', own: {} };

  /* 稱號表：from = 對應成就 id（null＝初始就有） */
  const LIST = [
    { id: 'rookie', n: '初出茅廬', from: null, coin: 0, exp: 0, d: '剛踏上旅途的冒險者，還沒有什麼名號。' },
    { id: 'k1', n: '獵人見習', from: 'k1', coin: 1, exp: 0.02, d: '第一次把劍尖對準魔物並活了下來。' },
    { id: 'k30', n: '草原獵手', from: 'k30', coin: 2, exp: 0.03, d: '三十隻魔物的經驗，讓腳步變得穩了。' },
    { id: 'k300', n: '老練獵人', from: 'k300', coin: 3, exp: 0.05, d: '三百場戰鬥磨出來的老手。' },
    { id: 'k1000', n: '千斬', from: 'k1000', coin: 5, exp: 0.08, d: '一千次收割，名字本身就是威脅。' },
    { id: 'b1', n: '首領討伐者', from: 'b1', coin: 4, exp: 0.05, d: 'MVP 的屍體是你最有力的推薦信。' },
    { id: 'b10', n: '首領終結者', from: 'b10', coin: 7, exp: 0.09, d: '十隻首領，聽說牠們開始迴避你。' },
    { id: 'q1', n: '受託者', from: 'q1', coin: 2, exp: 0.02, d: '第一次把別人的麻煩變成自己的報酬。' },
    { id: 'q8', n: '任務達人', from: 'q8', coin: 4, exp: 0.05, d: '委託板上的名字，大家都認得了。' },
    { id: 'g5k', n: '小富翁', from: 'g5k', coin: 3, exp: 0.03, d: '口袋裡總有幾個 z 在響。' },
    { id: 'g50k', n: '大富翁', from: 'g50k', coin: 6, exp: 0.06, d: '商人都想跟你做生意。' },
    { id: 'm6', n: '旅行者', from: 'm6', coin: 2, exp: 0.04, d: '走過六張地圖，鞋底很薄。' },
    { id: 'm18', n: '全境踏破', from: 'm18', coin: 8, exp: 0.10, d: '這片大陸沒有你沒踩過的地。' },
    { id: 't30', n: '堅持不懈', from: 't30', coin: 3, exp: 0.03, d: '半小時的堅持，換來一個名號。' },
    { id: 't120', n: '冒險者之路', from: 't120', coin: 6, exp: 0.07, d: '兩小時的旅程，故事才剛開始。' }
  ];
  const MAP = {};
  LIST.forEach((t) => { MAP[t.id] = t; });

  let panel = null, chip = null, hooked = false, baseOnKill = null, baseRoll = null;

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (!d) return;
      S.on = d.on || '';
      S.own = d.own || {};
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }

  function toast(t) {
    if (window.__TOAST_FN__) { window.__TOAST_FN__(t, 2200); return; }
    if (window.__CHAT__) window.__CHAT__.push(t, 'quest');
  }

  function achUnlocked(id) {
    try {
      const a = window.__ACH__ && window.__ACH__.state;
      return !!(a && a.unlocked && a.unlocked[id]);
    } catch (e) { return false; }
  }

  /* 重新比對成就 → 解鎖稱號 */
  function sync(silent) {
    let got = 0;
    LIST.forEach((t) => {
      if (t.from && !S.own[t.id] && achUnlocked(t.from)) {
        S.own[t.id] = 1; got++;
        if (!silent) toast('🏅 解鎖稱號：<b>' + t.n + '</b>（按 T 佩戴）');
      }
    });
    if (!S.own.rookie) S.own.rookie = 1;
    if (got) { save(); if (panel && panel.classList.contains('on')) render(); }
    return got;
  }

  function cur() { return MAP[S.on] || null; }

  /* ---- 效果：擊殺額外金幣 / 額外經驗 ---- */
  function hook() {
    if (hooked || !window.__SAVE__) return;
    hooked = true;
    baseOnKill = window.__SAVE__.onKill;
    window.__SAVE__.onKill = function (m) {
      try { baseOnKill.call(this, m); } catch (e) {}
      const t = cur();
      if (!t) return;
      try {
        const p = window.__RO3__ && window.__RO3__.player;
        if (t.coin > 0 && p) p.gold += t.coin;
        if (t.exp > 0) {
          const lv = (m && m.def && m.def.lv) || 1;
          const add = Math.max(1, Math.round(lv * t.exp * 4));
          if (window.__SAVE__.gainExp) window.__SAVE__.gainExp(add);
        }
      } catch (e) {}
    };
    if (window.__MOBDROP__ && window.__MOBDROP__.roll && !baseRoll) {
      baseRoll = window.__MOBDROP__.roll;
      window.__MOBDROP__.roll = function (m) {
        const a = baseRoll.call(this, m) || [];
        const t = cur();
        if (t && t.coin > 0 && Math.random() < t.coin * 0.04) a.push('coin');
        return a;
      };
    }
  }

  /* ---- 名牌 ---- */
  function paintChip() {
    if (!chip) return;
    const t = cur();
    chip.textContent = t ? '「' + t.n + '」' : '';
    chip.classList.toggle('on', !!t);
  }

  /* ---- 面板 ---- */
  function build() {
    const css = document.createElement('style');
    css.textContent = `
    #titleChip{position:fixed;left:50%;transform:translateX(-50%) translateY(6px);
      bottom:calc(96px + env(safe-area-inset-bottom));z-index:26;padding:4px 12px;border-radius:99px;
      font-size:12px;font-weight:800;letter-spacing:.5px;color:#ffe9b0;
      background:linear-gradient(180deg,rgba(30,22,10,.86),rgba(14,10,4,.92));
      border:1px solid rgba(226,190,110,.55);box-shadow:0 4px 14px rgba(0,0,0,.45);
      opacity:0;pointer-events:none;transition:opacity .25s}
    #titleChip.on{opacity:1}
    #titlePanel{position:fixed;inset:0;z-index:9998;display:none;align-items:center;justify-content:center;
      background:rgba(4,9,16,.55);backdrop-filter:blur(3px)}
    #titlePanel.on{display:flex}
    #titlePanel .tp-shell{width:min(560px,94vw);max-height:min(76vh,620px);display:flex;flex-direction:column;
      border-radius:14px;overflow:hidden;background:linear-gradient(180deg,#12233a,#0b1728);
      border:1px solid rgba(150,190,240,.5);box-shadow:0 24px 60px rgba(0,0,0,.6);color:#e6f0ff}
    #titlePanel .tp-hd{display:flex;align-items:center;gap:8px;padding:12px 14px;font-weight:900;
      background:linear-gradient(180deg,rgba(225,190,110,.18),rgba(225,190,110,.04));
      border-bottom:1px solid rgba(225,190,110,.35);font-size:14px}
    #titlePanel .tp-hd span{margin-left:auto;font-size:11px;font-weight:700;color:#a9c6e6}
    #titlePanel .tp-hd button{width:26px;height:26px;border-radius:8px;border:1px solid rgba(150,190,240,.5);
      background:rgba(10,20,34,.8);color:#dceaff;cursor:pointer;font-size:14px;line-height:1}
    #titlePanel .tp-list{overflow:auto;padding:8px 10px 12px;display:flex;flex-direction:column;gap:7px}
    #titlePanel .tp-row{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:10px;
      background:rgba(255,255,255,.03);border:1px solid rgba(150,190,240,.18)}
    #titlePanel .tp-row.lock{opacity:.42;filter:saturate(.4)}
    #titlePanel .tp-row.on{border-color:rgba(226,190,110,.75);background:rgba(226,190,110,.10)}
    #titlePanel .tp-nm{font-size:13px;font-weight:800;color:#ffe9b0}
    #titlePanel .tp-d{font-size:11px;color:#9fb6cf;margin-top:2px;line-height:1.45}
    #titlePanel .tp-ef{font-size:11px;color:#8fe0b0;margin-top:3px}
    #titlePanel .tp-btn{margin-left:auto;flex:0 0 auto;padding:5px 12px;border-radius:8px;font-size:12px;
      font-weight:800;border:1px solid rgba(150,190,240,.5);background:rgba(20,40,64,.9);color:#dceaff;cursor:pointer}
    #titlePanel .tp-btn.on{border-color:rgba(226,190,110,.8);color:#1a1206;background:linear-gradient(#f0d494,#d8b062)}
    #titlePanel .tp-foot{padding:8px 14px 11px;font-size:11px;color:#88a2bd;border-top:1px solid rgba(150,190,240,.18)}
    @media (max-width:560px){
      #titlePanel .tp-shell{max-height:82vh}
      #titlePanel .tp-nm{font-size:12px}
      #titlePanel .tp-d{font-size:10px}
      #titleChip{bottom:calc(120px + env(safe-area-inset-bottom));font-size:11px}
    }`;
    document.head.appendChild(css);

    chip = document.createElement('div');
    chip.id = 'titleChip';
    chip.addEventListener('click', () => open());
    document.body.appendChild(chip);

    panel = document.createElement('div');
    panel.id = 'titlePanel';
    panel.innerHTML =
      '<div class="tp-shell">' +
      '  <div class="tp-hd">🏅 稱號　<span></span><button class="tp-x">×</button></div>' +
      '  <div class="tp-list"></div>' +
      '  <div class="tp-foot">稱號由成就解鎖 · 一次只能佩戴一個 · 效果即時生效（按 T 開關）</div>' +
      '</div>';
    document.body.appendChild(panel);
    panel.querySelector('.tp-x').addEventListener('click', close);
    panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
    panel.querySelector('.tp-list').addEventListener('click', (e) => {
      const b = e.target.closest('.tp-btn');
      if (!b || b.disabled) return;
      const id = b.dataset.id;
      if (S.on === id) { S.on = ''; toast('已卸下稱號'); }
      else { S.on = id; toast('🏅 佩戴稱號：<b>' + MAP[id].n + '</b>'); }
      save(); render(); paintChip();
      if (window.__SAVE__) window.__SAVE__.auto(300);
    });
    render();
  }

  function render() {
    if (!panel) return;
    sync(true);
    const own = LIST.filter((t) => S.own[t.id]);
    const lock = LIST.filter((t) => !S.own[t.id]);
    const row = (t) => {
      const on = S.on === t.id;
      const ok = !!S.own[t.id];
      const ef = [];
      if (t.coin > 0) ef.push('擊殺 +' + t.coin + ' z');
      if (t.exp > 0) ef.push('經驗 +' + Math.round(t.exp * 100) + '%');
      return '<div class="tp-row' + (on ? ' on' : '') + (ok ? '' : ' lock') + '">' +
        '<div><div class="tp-nm">' + (on ? '★ ' : '') + t.n + '</div>' +
        '<div class="tp-d">' + t.d + '</div>' +
        (ok && ef.length ? '<div class="tp-ef">' + ef.join('　·　') + '</div>' : '') +
        '</div>' +
        '<button class="tp-btn' + (on ? ' on' : '') + '" data-id="' + t.id + '"' + (ok ? '' : ' disabled') + '>' +
        (on ? '卸下' : ok ? '佩戴' : '未解鎖') + '</button></div>';
    };
    panel.querySelector('.tp-list').innerHTML =
      (own.length ? own.map(row).join('') : '') +
      (lock.length ? '<div style="font-size:11px;color:#7d95ae;padding:6px 4px 2px">未解鎖（去累積成就）</div>' + lock.map(row).join('') : '');
    const t = cur();
    panel.querySelector('.tp-hd span').textContent = t ? '目前：' + t.n : '目前：無';
    paintChip();
  }

  function open() { if (!panel) build(); render(); panel.classList.add('on'); }
  function close() { if (panel) panel.classList.remove('on'); }
  function toggle() {
    if (!panel) build();
    if (panel.classList.contains('on')) close(); else open();
  }

  function install() {
    if (!window.__RO3__ || !window.__SAVE__) { setTimeout(install, 600); return; }
    load();
    build();
    hook();
    sync(true);
    paintChip();
    setInterval(() => { sync(false); paintChip(); }, 2000);
    window.addEventListener('keydown', (e) => {
      var t128=e.target; if(t128&&(t128.tagName==='INPUT'||t128.tagName==='TEXTAREA'||t128.isContentEditable)) return; if (e.altKey || e.ctrlKey || e.metaKey) {
        if (e.altKey && (e.key === 't' || e.key === 'T')) { e.preventDefault(); toggle(); }
        return;
      }
      const tg = e.target;
      if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
      if (e.key === 't' || e.key === 'T') { e.preventDefault(); toggle(); }
      else if (e.key === 'Escape') close();
    });
    window.__TITLE__ = {
      ready: true, list: LIST, state: S,
      open, close, toggle, sync, render,
      get on() { return S.on; },
      get name() { const t = cur(); return t ? t.n : ''; },
      equip(id) { if (MAP[id] && S.own[id]) { S.on = id; save(); render(); } },
      snap() { return { on: S.on, own: S.own }; },
      restore(d) { if (!d) return; S.on = d.on || ''; S.own = d.own || {}; save(); render(); }
    };
  }

  window.__TITLE__ = window.__TITLE__ || { ready: false };
  setTimeout(install, 800);
})();
