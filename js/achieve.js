/* =========================================================================
   ACHIEVE · 成就／統計／魔物圖鑑（獨立模組）
   - 成就 14 項，可領取金幣與道具
   - 魔物圖鑑：依實際擊殺解鎖（名稱／等級／HP／出沒地圖／掉落）
   - 進度存 localStorage：roAch_v1（角色存檔會一併備份）
   ========================================================================= */
(function () {
  'use strict';
  if (window.__ACH__) return;
  const LS = 'roAch_v1';
  const S = { v: 2, unlocked: {}, claimed: {}, kills: 0, boss: 0, quests: 0, goldMax: 0, maps: {}, playSec: 0, mobKills: {} };

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (!d) return;
      S.unlocked = d.unlocked || {};
      S.claimed = d.claimed || {};
      S.kills = d.kills | 0; S.boss = d.boss | 0; S.quests = d.quests | 0;
      S.goldMax = d.goldMax | 0; S.maps = d.maps || {}; S.playSec = d.playSec | 0;
      S.mobKills = d.mobKills || {};
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }

  const LIST = [
    { id: 'k1', n: '初次狩獵', d: '擊殺 1 隻魔物', need: 1, get: () => S.kills, rw: { gold: 200 } },
    { id: 'k30', n: '見習獵人', d: '擊殺 30 隻魔物', need: 30, get: () => S.kills, rw: { gold: 800, item: 'redPot', n: 3 } },
    { id: 'k300', n: '老練獵人', d: '擊殺 300 隻魔物', need: 300, get: () => S.kills, rw: { gold: 3000, item: 'bluePot', n: 3 } },
    { id: 'k1000', n: '千斬', d: '擊殺 1000 隻魔物', need: 1000, get: () => S.kills, rw: { gold: 8000, item: 'bossCard', n: 1 } },
    { id: 'b1', n: '首領討伐', d: '擊敗 1 隻 MVP 首領', need: 1, get: () => S.boss, rw: { gold: 1500, item: 'flyWing', n: 5 } },
    { id: 'b10', n: '首領終結者', d: '擊敗 10 隻 MVP 首領', need: 10, get: () => S.boss, rw: { gold: 6000, item: 'crown', n: 1 } },
    { id: 'q1', n: '首份委託', d: '完成 1 件委託', need: 1, get: () => S.quests, rw: { gold: 300 } },
    { id: 'q8', n: '任務達人', d: '完成 8 件委託', need: 8, get: () => S.quests, rw: { gold: 2500, item: 'ring', n: 1 } },
    { id: 'g5k', n: '小富翁', d: '持有 5,000 金幣', need: 5000, get: () => S.goldMax, rw: { gold: 500, item: 'apple', n: 2 } },
    { id: 'g50k', n: '大富翁', d: '持有 50,000 金幣', need: 50000, get: () => S.goldMax, rw: { gold: 5000 } },
    { id: 'm6', n: '旅行者', d: '踏足 6 張地圖', need: 6, get: () => Object.keys(S.maps).length, rw: { gold: 800, item: 'flyWing', n: 3 } },
    { id: 'm18', n: '全境踏破', d: '踏足全部 18 張地圖', need: 18, get: () => Object.keys(S.maps).length, rw: { gold: 5000, item: 'devilWings', n: 1 } },
    { id: 't30', n: '堅持不懈', d: '累積遊玩 30 分鐘', need: 1800, get: () => S.playSec, rw: { gold: 600 } },
    { id: 't120', n: '冒險者之路', d: '累積遊玩 2 小時', need: 7200, get: () => S.playSec, rw: { gold: 3000, item: 'boots', n: 1 } }
  ];
  const AMAP = {};
  LIST.forEach((a) => { AMAP[a.id] = a; });

  function toast(t) {
    if (window.__TOAST_FN__) { window.__TOAST_FN__(t, 2400); return; }
    if (typeof window.toast === 'function') { window.toast(t, 2400); return; }
    if (window.__CHAT__) window.__CHAT__.push(t, 'quest');
  }
  function push(t, k) { if (window.__CHAT__) window.__CHAT__.push(t, k || 'quest'); }
  const NAMEFB = { redPot: '紅色藥水', bluePot: '藍色藥水', apple: '蘋果', flyWing: '蒼蠅翅膀', boots: '皮靴',
    ring: '初心者戒指', crown: '王冠', devilWings: '小惡魔翅膀髮飾', bossCard: '時空之主卡片', cardSkel: '邪骸浪人卡片' };
  function itemName(id) {
    try {
      const it = window.__ROITEM__ && window.__ROITEM__.ITEMS[id];
      if (it) return it.name || it.cn || id;
    } catch (e) {}
    return NAMEFB[id] || '神秘道具';
  }
  function itemExists(id) {
    try { return !!(window.__ROITEM__ && window.__ROITEM__.ITEMS && window.__ROITEM__.ITEMS[id]); } catch (e) { return false; }
  }
  function mapCn(id) {
    try { return (window.__RO3__.WORLD_MAPS[id] || {}).cn || id; } catch (e) { return id; }
  }

  function unlock(a) {
    if (S.unlocked[a.id]) return;
    S.unlocked[a.id] = 1;
    save();
    toast('🏆 <b>成就解鎖</b>　' + a.n + '（可領獎勵）');
    push('🏆 成就解鎖：' + a.n + '，記得到成就面板領取', 'quest');
  }
  function check() {
    let n = 0;
    LIST.forEach((a) => {
      if (S.unlocked[a.id]) return;
      if ((a.get() | 0) >= a.need) { unlock(a); n++; }
    });
    return n;
  }
  function claim(id) {
    const a = AMAP[id];
    if (!a || !S.unlocked[id] || S.claimed[id]) return false;
    S.claimed[id] = 1;
    const rw = a.rw || {};
    const P = window.__RO3__ && window.__RO3__.player;
    if (rw.gold && P) {
      P.gold += rw.gold;
      const el = document.getElementById('uiGold');
      if (el) el.textContent = P.gold;
    }
    if (rw.item && rw.n) {
      const I = window.__ROITEM__;
      if (I && I.ITEMS && I.ITEMS[rw.item]) {
        const slot = I.INV.find((x) => x.id === rw.item);
        if (slot) slot.n += rw.n; else I.INV.push({ id: rw.item, n: rw.n });
        try { I.refresh(); } catch (e) {}
      } else if (P) {
        P.gold += 500 * rw.n;
        const el = document.getElementById('uiGold');
        if (el) el.textContent = P.gold;
        if (window.__CHAT__) window.__CHAT__.push('道具未取得，已折算為 ' + 500 * rw.n + ' 金幣', 'sys');
      }
    }
    save();
    const txt = [rw.gold ? rw.gold + ' 金幣' : '', rw.item ? itemName(rw.item) + ' ×' + rw.n : ''].filter(Boolean).join('、');
    toast('🎁 已領取「' + a.n + '」獎勵：' + txt);
    push('🎁 成就獎勵：' + a.n + '（' + txt + '）', 'loot');
    if (panel) render();
    return true;
  }

  /* ---------------- 事件掛鉤 ---------------- */
  function isBoss(m) {
    if (!m) return false;
    const d = m.def || {};
    return !!(m.boss || m.mvp || d.boss || d.mvp || d.rank === 'mvp' || (m.mobKey && /^mvp_/.test(m.mobKey)));
  }
  function keyOf(m) {
    if (!m) return null;
    return m.mobKey || (m.def && (m.def.id || m.def.key)) || m.type || null;
  }
  function nameOf(m) {
    const d = (m && (m.def || m.mobDef)) || {};
    return d.name || d.cn || keyOf(m) || '魔物';
  }
  function hookSave() {
    const SA = window.__SAVE__;
    if (!SA || SA.__achHooked) return !!SA;
    SA.__achHooked = true;
    const ok = SA.onKill;
    SA.onKill = function (m) {
      S.kills++;
      if (isBoss(m)) S.boss++;
      const k = keyOf(m);
      if (k) S.mobKills[k] = (S.mobKills[k] | 0) + 1;
      const p = window.__RO3__ && window.__RO3__.player;
      if (p && p.gold > S.goldMax) S.goldMax = p.gold;
      save();
      push('擊倒 ' + nameOf(m), isBoss(m) ? 'boss' : 'kill');
      check();
      return ok ? ok.apply(this, arguments) : undefined;
    };
    if (SA.onBossKill && !SA.__achBoss) {
      SA.__achBoss = 1;
      const ob = SA.onBossKill;
      SA.onBossKill = function () { S.boss++; save(); check(); return ob ? ob.apply(this, arguments) : undefined; };
    }
    return true;
  }

  /* ---------------- 面板 ---------------- */
  let panel = null, btn = null, tab = 'ach';
  function css() {
    if (document.getElementById('achCSS')) return;
    const st = document.createElement('style');
    st.id = 'achCSS';
    st.textContent = `
      #achBtn.cb-tool{position:static;width:20px;height:20px;border-radius:5px;font-size:11px;padding:0;line-height:1;
        border:1px solid rgba(225,190,110,.5);background:rgba(46,38,22,.75);color:#ffe9b0;cursor:pointer}
      #achBtn.cb-tool:hover{filter:brightness(1.25)}
      #achPanel{position:fixed;inset:0;z-index:170;display:none;align-items:center;justify-content:center;
        background:rgba(4,10,18,.62);backdrop-filter:blur(3px);font-family:"Microsoft YaHei",sans-serif}
      #achPanel.on{display:flex}
      #achPanel .ap-shell{width:min(600px,94vw);max-height:84vh;display:flex;flex-direction:column;
        background:linear-gradient(180deg,#16243a,#0c1522);border:1px solid rgba(225,190,110,.6);
        border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.6);color:#eaf2ff;overflow:hidden}
      #achPanel .ap-head{display:flex;align-items:center;gap:10px;padding:11px 15px;border-bottom:1px solid rgba(225,190,110,.22);
        background:linear-gradient(90deg,rgba(200,160,70,.18),rgba(30,52,80,.12))}
      #achPanel .ap-head b{flex:1;font-size:15px;letter-spacing:2px;color:#ffe9b0}
      #achPanel .ap-head i{font-style:normal;font-size:11px;color:#9db3cc}
      #achPanel .ap-x{background:none;border:0;color:#cfe0f4;font-size:20px;line-height:1;cursor:pointer}
      #achPanel .ap-tabs{display:flex;gap:6px;padding:8px 14px 0}
      #achPanel .ap-tab{font-size:12px;padding:6px 14px;border-radius:8px 8px 0 0;cursor:pointer;
        border:1px solid rgba(120,160,210,.22);border-bottom:0;background:rgba(20,34,52,.6);color:#9fb6d0}
      #achPanel .ap-tab.on{background:rgba(46,70,100,.9);color:#ffe9b0;border-color:rgba(225,190,110,.5)}
      #achPanel .ap-body{flex:1;overflow:auto;padding:10px 15px 16px}
      #achPanel .ap-sum{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px}
      #achPanel .ap-chip{font-size:11px;padding:4px 9px;border-radius:999px;background:rgba(40,60,86,.7);
        border:1px solid rgba(140,180,220,.3);color:#cfe0f4}
      #achPanel .ap-row{display:flex;align-items:center;gap:9px;padding:7px 0;border-bottom:1px dashed rgba(150,180,220,.13)}
      #achPanel .ap-ic{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;
        font-size:12px;background:rgba(60,60,60,.6);color:#7f8fa3;border:1px solid rgba(150,180,220,.25);flex:none}
      #achPanel .ap-row.ok .ap-ic{background:radial-gradient(circle at 40% 35%,#6b5320,#2a1f0a);color:#ffe08a;
        border-color:rgba(225,190,110,.8)}
      #achPanel .ap-tx{flex:1;min-width:0}
      #achPanel .ap-n{font-size:13px;font-weight:700;color:#e8f2ff}
      #achPanel .ap-row.ok .ap-n{color:#ffe9b0}
      #achPanel .ap-d{font-size:11px;color:#94a9c2;margin-top:2px}
      #achPanel .ap-rw{font-size:11px;color:#ffd98a;margin-top:3px}
      #achPanel .ap-bar{height:3px;margin-top:5px;background:rgba(0,0,0,.4);border-radius:3px;overflow:hidden}
      #achPanel .ap-bar i{display:block;height:100%;background:linear-gradient(90deg,#7dd7a0,#ffe08a)}
      #achPanel .ap-p{font-size:11px;color:#9fb6d0;min-width:56px;text-align:right;flex:none}
      #achPanel .ap-get{flex:none;font-size:11px;padding:4px 10px;border-radius:7px;cursor:pointer;
        border:1px solid rgba(255,210,110,.65);background:rgba(120,85,30,.6);color:#ffe9b0}
      #achPanel .ap-get:hover{background:rgba(160,115,40,.75)}
      #achPanel .ap-get[disabled]{opacity:.45;cursor:default;border-color:rgba(150,180,220,.25);
        background:rgba(40,60,86,.5);color:#9fb6d0}
      #achPanel .ap-card{display:flex;align-items:center;gap:9px;padding:7px 0;border-bottom:1px dashed rgba(150,180,220,.13)}
      #achPanel .ap-card.lock{opacity:.55}
      #achPanel .ap-mn{font-size:13px;font-weight:700;color:#e8f2ff}
      #achPanel .ap-mk{font-size:11px;color:#94a9c2;margin-top:2px}
      #achPanel .ap-mc{font-size:11px;color:#ffd98a;min-width:58px;text-align:right;flex:none}
      @media (max-width:820px), (pointer:coarse){#achBtn.cb-tool{width:26px;height:26px;font-size:13px;border-radius:7px}}
    `;
    document.head.appendChild(st);
  }
  function fmt(sec) {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return h ? h + ' 小時 ' + m + ' 分' : m + ' 分';
  }

  function build() {
    css();
    if (!btn) {
      const tools = window.__CHAT__ && window.__CHAT__.tools;
      btn = document.createElement('button');
      btn.id = 'achBtn';
      btn.title = '成就與圖鑑（J）';
      if (tools) { btn.className = 'cb-tool'; tools.appendChild(btn); }
      else {
        btn.style.cssText = 'position:fixed;left:60px;bottom:64px;z-index:96;width:40px;height:40px;border-radius:50%;' +
          'border:1px solid rgba(225,190,110,.55);background:rgba(14,24,38,.86);color:#ffe9b0;font-size:16px;cursor:pointer';
        document.body.appendChild(btn);
      }
      btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
    }
    if (panel) return;
    panel = document.createElement('div');
    panel.id = 'achPanel';
    panel.innerHTML =
      '<div class="ap-shell">' +
      '<div class="ap-head"><b>冒險檔案</b><i id="apCount"></i><button class="ap-x" aria-label="關閉">×</button></div>' +
      '<div class="ap-tabs"><div class="ap-tab on" data-tab="ach">成就與統計</div>' +
      '<div class="ap-tab" data-tab="mob">魔物圖鑑</div></div>' +
      '<div class="ap-body" id="apBody"></div></div>';
    document.body.appendChild(panel);
    panel.querySelector('.ap-x').addEventListener('click', close);
    panel.querySelectorAll('.ap-tab').forEach((t) => {
      t.addEventListener('click', () => { tab = t.dataset.tab; syncTabs(); render(); });
    });
    panel.querySelector('#apBody').addEventListener('click', (e) => {
      const b = e.target.closest('.ap-get');
      if (b && !b.disabled) claim(b.dataset.id);
    });
    panel.addEventListener('pointerdown', (e) => { if (e.target === panel) close(); });
  }
  function syncTabs() {
    if (!panel) return;
    panel.querySelectorAll('.ap-tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === tab));
  }

  function render() {
    const body = document.getElementById('apBody');
    if (!body) return;
    syncTabs();
    if (tab === 'mob') { renderMob(body); return; }
    const done = Object.keys(S.unlocked).length;
    document.getElementById('apCount').textContent = '成就 ' + done + ' / ' + LIST.length;
    const sum = '<div class="ap-sum"><span class="ap-chip">擊殺 ' + S.kills + '</span>' +
      '<span class="ap-chip">首領 ' + S.boss + '</span>' +
      '<span class="ap-chip">委託 ' + S.quests + '</span>' +
      '<span class="ap-chip">地圖 ' + Object.keys(S.maps).length + ' / 18</span>' +
      '<span class="ap-chip">金幣峰值 ' + S.goldMax + '</span>' +
      '<span class="ap-chip">遊玩 ' + fmt(S.playSec) + '</span></div>';
    const rows = LIST.map((a) => {
      const v = a.get() | 0, ok = !!S.unlocked[a.id], got = !!S.claimed[a.id];
      const pct = Math.min(100, Math.round((v / a.need) * 100));
      const rw = [];
      if (a.rw.gold) rw.push(a.rw.gold + ' 金幣');
      if (a.rw.item) rw.push(itemName(a.rw.item) + ' ×' + a.rw.n);
      const btnHtml = ok
        ? '<button class="ap-get" data-id="' + a.id + '"' + (got ? ' disabled' : '') + '>' + (got ? '已領取' : '領取') + '</button>'
        : '<span class="ap-p">' + Math.min(v, a.need) + ' / ' + a.need + '</span>';
      return '<div class="ap-row' + (ok ? ' ok' : '') + '"><div class="ap-ic">' + (ok ? '★' : '☆') + '</div>' +
        '<div class="ap-tx"><div class="ap-n">' + a.n + '</div><div class="ap-d">' + a.d + '</div>' +
        (rw.length ? '<div class="ap-rw">獎勵：' + rw.join('、') + '</div>' : '') +
        '<div class="ap-bar"><i style="width:' + pct + '%"></i></div></div>' + btnHtml + '</div>';
    }).join('');
    body.innerHTML = sum + rows;
  }

  function renderMob(body) {
    const DB = window.__MOBDB__;
    let keys = [];
    try { keys = DB ? DB.keys() : []; } catch (e) { keys = []; }
    const total = keys.length;
    const found = keys.filter((k) => (S.mobKills[k] | 0) > 0).length;
    document.getElementById('apCount').textContent = '圖鑑 ' + found + ' / ' + total;
    if (!total) { body.innerHTML = '<div style="padding:20px;color:#9db3cc">魔物資料尚未載入</div>'; return; }
    const list = keys.map((k) => ({ k, d: DB.get(k) || {} })).sort((a, b) => (a.d.lv | 0) - (b.d.lv | 0));
    const rows = list.map(({ k, d }) => {
      const n = S.mobKills[k] | 0;
      if (!n) {
        return '<div class="ap-card lock"><div class="ap-tx"><div class="ap-mn">？？？</div>' +
          '<div class="ap-mk">尚未遭遇</div></div><div class="ap-mc">—</div></div>';
      }
      let drops = '';
      try {
        const di = DB.dropInfo(k) || [];
        drops = di.map((x) => itemName(x.item) + (x.chance < 1 ? ' ' + Math.round(x.chance * 100) + '%' : ' ×' + x.count)).join('、');
      } catch (e) {}
      let maps = '';
      try { maps = (DB.mapsOf(k) || []).map(mapCn).slice(0, 3).join('、'); } catch (e) {}
      return '<div class="ap-card"><div class="ap-tx"><div class="ap-mn">' + (d.cn || k) +
        '　<span style="font-size:10px;color:#8ea6c0">Lv.' + (d.lv || '?') + '　HP ' + (d.hp || '?') + '</span></div>' +
        '<div class="ap-mk">' + (maps ? '出沒：' + maps : '出沒：—') + '</div>' +
        (drops ? '<div class="ap-mk" style="color:#9fe0b8">掉落：' + drops + '</div>' : '') +
        '</div><div class="ap-mc">×' + n + '</div></div>';
    }).join('');
    const head = '<div class="ap-sum"><span class="ap-chip">已記錄 ' + found + ' / ' + total + '</span>' +
      '<span class="ap-chip">圖鑑擊殺 ' + keys.reduce((a, k) => a + (S.mobKills[k] | 0), 0) + '</span></div>';
    body.innerHTML = head + rows;
  }

  function open() { build(); render(); panel.classList.add('on'); }
  function close() { if (panel) panel.classList.remove('on'); }
  function toggle() { if (panel && panel.classList.contains('on')) close(); else open(); }

  /* ---------------- 循環統計 ---------------- */
  let lastQuest = 0, lastAt = Date.now();
  function tick() {
    const P = window.__RO3__ && window.__RO3__.player;
    const Z = window.__RO3__ && window.__RO3__.ZONE;
    if (P && P.gold > S.goldMax) S.goldMax = P.gold;
    if (Z && Z.id && !S.maps[Z.id]) S.maps[Z.id] = 1;
    try {
      const st = window.__QUEST__ && window.__QUEST__.state;
      if (st && st.done) {
        const n = Object.keys(st.done).reduce((a, k) => a + (st.done[k] | 0), 0);
        if (n > lastQuest) { S.quests += (n - lastQuest); lastQuest = n; check(); }
      }
    } catch (e) {}
    const now = Date.now();
    if (document.visibilityState === 'visible') S.playSec += Math.min(5, (now - lastAt) / 1000);
    lastAt = now;
    const got = check();
    save();
    if (panel && panel.classList.contains('on') && (got || Math.random() < 0.15)) render();
  }

  function install() {
    if (!window.__RO3__ || !window.__SAVE__) { setTimeout(install, 700); return; }
    load();
    hookSave();
    try {
      const st = window.__QUEST__ && window.__QUEST__.state;
      if (st && st.done) lastQuest = Object.keys(st.done).reduce((a, k) => a + (st.done[k] | 0), 0);
    } catch (e) {}
    build();
    check();
    setInterval(tick, 1000);
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'j' || e.key === 'J') { e.preventDefault(); toggle(); }
      else if (e.key === 'Escape') close();
    });
    window.__ACH__.ready = true;
  }

  window.__ACH__ = {
    ready: false, list: LIST, state: S,
    open, close, toggle, render, claim,
    get tab() { return tab; },
    setTab(t) { tab = t === 'mob' ? 'mob' : 'ach'; if (panel) render(); },
    snap() { return JSON.parse(JSON.stringify(S)); },
    restore(d) {
      if (!d) return;
      S.unlocked = d.unlocked || {}; S.claimed = d.claimed || {}; S.kills = d.kills | 0; S.boss = d.boss | 0;
      S.quests = d.quests | 0; S.goldMax = d.goldMax | 0; S.maps = d.maps || {}; S.playSec = d.playSec | 0;
      S.mobKills = d.mobKills || {};
      save(); if (panel) render();
    }
  };
  setTimeout(install, 900);
})();
