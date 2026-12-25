/* ================================================================== *
 *  CODEX · 魔物圖鑑（擊殺計數 / 里程碑獎勵 / 掉落查詢）
 *  依賴：window.__MOBDB__（怪物表）、window.__RO3__（場景與玩家）
 *  不侵入存檔主流程，獨立存 localStorage: roCodex_v1
 * ================================================================== */
(function () {
  'use strict';
  if (window.__CODEX__) return;

  const KEY = 'roCodex_v1';
  const S = { v: 1, k: {}, gm: {} };

  /* 擊殺里程碑：每種魔物獨立計算 */
  const MS = [
    { n: 10, kind: 'coin' },
    { n: 50, kind: 'pt', v: 1 },
    { n: 200, kind: 'pt', v: 2 }
  ];
  /* 圖鑑進度里程碑：已登錄種類數 */
  const GM = [
    { n: 10, kind: 'pt', v: 1 },
    { n: 25, kind: 'coin', v: 5000 },
    { n: 40, kind: 'pt', v: 2 }
  ];

  const R3 = () => window.__RO3__ || null;
  const PL = () => { const r = R3(); return r && r.player; };
  const DB = () => window.__MOBDB__ || null;

  /* ---------------- 存檔 ---------------- */
  let saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
      if (window.__SAVE__ && window.__SAVE__.auto) window.__SAVE__.auto(400);
    }, 400);
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && d.k) { S.k = d.k; S.gm = d.gm || {}; }
    } catch (e) {}
  }

  function entry(k) { return S.k[k] || null; }
  function kills(k) { const e = S.k[k]; return e ? e.n : 0; }
  function unlocked(k) { return kills(k) > 0; }
  function counts() {
    const all = DB() ? DB().keys() : [];
    let u = 0;
    all.forEach((k) => { if (unlocked(k)) u++; });
    return { u, total: all.length };
  }

  /* ---------------- 掉落加成（每 5 種 +1%，上限 +20%） ---------------- */
  function luckPct() {
    const c = counts();
    return Math.min(20, Math.floor(c.u / 5));
  }

  /* ---------------- 提示 ---------------- */
  let tEl = null, tT = 0;
  function say(html, ms) {
    if (!tEl) tEl = document.getElementById('toast');
    if (!tEl) { if (typeof window.toast === 'function') window.toast(html, ms); return; }
    tEl.innerHTML = html;
    tEl.classList.add('on');
    clearTimeout(tT);
    tT = setTimeout(() => tEl.classList.remove('on'), ms || 1800);
  }

  /* ---------------- 獎勵 ---------------- */
  function award(kind, v, why) {
    if (kind === 'coin') {
      const p = PL();
      if (p) {
        p.gold += v;
        const el = document.getElementById('uiGold');
        if (el) el.textContent = p.gold;
      }
      if (window.__SFX__ && __SFX__.coin) __SFX__.coin();
      say(why + '　金幣 <b>+' + v + '</b>', 2000);
    } else if (kind === 'pt') {
      if (window.__SKILLS__ && __SKILLS__.onLevelUp) __SKILLS__.onLevelUp(v);
      if (window.__SFX__ && __SFX__.level) __SFX__.level();
      say(why + '　技能點 <b>+' + v + '</b>（Alt+S）', 2200);
    }
  }

  function checkGlobal() {
    const c = counts();
    for (let i = 0; i < GM.length; i++) {
      const g = GM[i];
      if (S.gm['g' + i]) continue;
      if (c.u < g.n) continue;
      S.gm['g' + i] = 1;
      award(g.kind, g.kind === 'coin' ? g.v : g.v, '圖鑑登錄 ' + g.n + ' 種');
    }
  }

  /* ---------------- 擊殺鉤子 ---------------- */
  function onKill(m) {
    if (!m || !m.def) return;
    const k = m.def.id || m.type;
    if (!k) return;
    let e = S.k[k];
    const first = !e;
    if (!e) e = S.k[k] = { n: 0, f: Date.now(), ms: 0 };
    e.n++;
    const lv = m.def.lv || 1;

    for (let i = 0; i < MS.length; i++) {
      const bit = 1 << i;
      const ms = MS[i];
      if (e.n < ms.n || (e.ms & bit)) continue;
      e.ms |= bit;
      if (ms.kind === 'coin') award('coin', 150 + lv * 30, '圖鑑 ' + (m.def.cn || k) + ' 擊殺 ' + ms.n);
      else award('pt', ms.v, '圖鑑 ' + (m.def.cn || k) + ' 擊殺 ' + ms.n);
    }

    if (first) {
      if (window.__SFX__ && __SFX__.quest) __SFX__.quest();
      say('新圖鑑　<b>' + (m.def.cn || k) + '</b>　Lv.' + lv + '（Alt+B）', 1800);
    }
    checkGlobal();
    save();
    if (S.open && gridEl) renderGrid();
  }

  /* ---------------- 魔物小圖 ---------------- */
  const POR = {};
  const RANK_CN = { mvp: 'MVP', boss: '首領', mini: '小王' };

  function cleanupTemp(m) {
    try {
      const r3 = R3();
      const grp = r3 && r3.ZONE && r3.ZONE.group;
      if (m.sprite) { if (grp) grp.remove(m.sprite); if (m.sprite.material) m.sprite.material.dispose(); }
      if (m.shadow) { if (grp) grp.remove(m.shadow); }
      if (m.flash) { if (grp) grp.remove(m.flash); if (m.flash.material) m.flash.material.dispose(); }
      if (m.bar && m.bar.parentNode) m.bar.parentNode.removeChild(m.bar);
      if (m.alert && m.alert.parentNode) m.alert.parentNode.removeChild(m.alert);
      const G = r3 && r3.G;
      if (G && G.monsters) {
        const i = G.monsters.indexOf(m);
        if (i >= 0) G.monsters.splice(i, 1);
      }
      /* 讓 __MOBS__ 的 TRACK 自動剔除，避免每幀更新已移除的精靈 */
      m.dead = true;
      m.sprite = null; m.flash = null; m.shadow = null;
    } catch (e) {}
  }

  function portrait(kind) {
    if (POR[kind]) return POR[kind];
    let url = null;
    try {
      const r3 = R3();
      if (r3 && r3.makeMonster) {
        const m = r3.makeMonster(kind, 0, 0, -1);
        const im = m && m.sprite && m.sprite.material && m.sprite.material.map && m.sprite.material.map.image;
        if (im && im.width) {
          /* 先把原圖畫到暫存畫布，掃出不透明範圍，再把主體放大填滿縮圖 */
          const sw = im.width, sh = im.height;
          const tmp = document.createElement('canvas');
          tmp.width = sw; tmp.height = sh;
          const tg = tmp.getContext('2d');
          tg.drawImage(im, 0, 0);
          let x0 = sw, y0 = sh, x1 = -1, y1 = -1;
          try {
            const px = tg.getImageData(0, 0, sw, sh).data;
            for (let y = 0; y < sh; y++) {
              for (let x = 0; x < sw; x++) {
                if (px[(y * sw + x) * 4 + 3] > 12) {
                  if (x < x0) x0 = x;
                  if (x > x1) x1 = x;
                  if (y < y0) y0 = y;
                  if (y > y1) y1 = y;
                }
              }
            }
          } catch (e) {}
          if (x1 < 0) { x0 = 0; y0 = 0; x1 = sw - 1; y1 = sh - 1; }
          const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
          const W = 128, H = 128, pad = 8;
          const c = document.createElement('canvas');
          c.width = W; c.height = H;
          const g = c.getContext('2d');
          g.imageSmoothingEnabled = true;
          g.imageSmoothingQuality = 'high';
          const sc = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh);
          const dw = Math.max(1, bw * sc), dh = Math.max(1, bh * sc);
          g.drawImage(tmp, x0, y0, bw, bh, (W - dw) / 2, H - pad - dh, dw, dh);
          url = c.toDataURL('image/png');
        }
        cleanupTemp(m);
      }
    } catch (e) { url = null; }
    if (!url) url = '';
    POR[kind] = url;
    return url;
  }

  /* ---------------- UI ---------------- */
  let root = null, gridEl = null, infoEl = null, progEl = null, tabEl = null;
  let filter = 'all';
  let sel = null;

  const ITEM_CN = { coin: '金幣', apple: '蘋果', card: '卡片' };

  function css() {
    if (document.getElementById('codexCSS')) return;
    const st = document.createElement('style');
    st.id = 'codexCSS';
    st.textContent = `
    #codexBtn{position:fixed;left:60px;bottom:208px;z-index:29;width:40px;height:40px;border-radius:50%;
      border:1px solid rgba(150,190,240,.6);background:rgba(12,26,44,.66);color:#dceaff;font-size:16px;
      cursor:pointer;backdrop-filter:blur(4px)}
    #codexBtn:hover{background:rgba(34,66,104,.85)}
    #codex{position:fixed;z-index:8600;left:50%;top:50%;width:min(760px,94vw);height:min(560px,84vh);
      transform:translate(-50%,-50%) scale(.96);opacity:0;pointer-events:none;display:flex;flex-direction:column;
      background:linear-gradient(180deg,#fdfbf3,#efe7d6);border:1px solid #b9a889;border-radius:10px;
      box-shadow:0 18px 60px rgba(0,0,0,.55);color:#4a3a22;font-family:"Microsoft YaHei",sans-serif;
      transition:opacity .16s ease,transform .16s ease;overflow:hidden}
    #codex.on{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}
    #codex .cx-head{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid #cdbb98;
      background:linear-gradient(180deg,#fffdf6,#efe6d2)}
    #codex .cx-head b{font-size:15px;letter-spacing:.08em;color:#7a4d12}
    #codex .cx-prog{font-size:11.5px;color:#8a7350;font-variant-numeric:tabular-nums}
    #codex .cx-x{margin-left:auto;width:26px;height:26px;border:1px solid #a98f63;border-radius:5px;
      background:linear-gradient(#fdfbf3,#e6dbc4);color:#6b4a1c;cursor:pointer;font-size:14px;line-height:1}
    #codex .cx-bar{height:4px;background:#ded0b4}
    #codex .cx-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#c89a3c,#f0d487);transition:width .3s}
    #codex .cx-tabs{display:flex;gap:6px;padding:8px 12px 6px;flex-wrap:wrap}
    #codex .cx-tabs button{font:11.5px/1 "Microsoft YaHei",sans-serif;padding:6px 11px;border-radius:20px;
      border:1px solid #bda882;background:#fffdf6;color:#7a5b2e;cursor:pointer}
    #codex .cx-tabs button.on{background:#8a5a1e;border-color:#8a5a1e;color:#fff6de}
    #codex .cx-body{flex:1;display:flex;min-height:0}
    #codex .cx-grid{flex:1;overflow:auto;padding:6px 10px 12px;display:grid;
      grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:6px;align-content:start}
    #codex .cx-cell{border:1px solid #c8b48e;border-radius:7px;background:#fffdf7;padding:4px 2px 3px;
      cursor:pointer;text-align:center;position:relative;overflow:hidden;height:98px;
      display:flex;flex-direction:column;align-items:center}
    #codex .cx-cell.sel{border-color:#b8862c;box-shadow:0 0 0 2px rgba(184,134,44,.28)}
    #codex .cx-cell.off{background:#efe8d9;border-style:dashed}
    #codex .cx-cell .th{width:100%;height:64px;display:flex;align-items:flex-end;justify-content:center}
    #codex .cx-cell img{width:64px;height:64px;object-fit:contain;image-rendering:auto}
    #codex .cx-cell .nm{display:block;width:100%;font-size:10px;line-height:13px;color:#59401d;margin-top:2px;
      white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #codex .cx-cell.off .nm{color:#a4967c}
    #codex .cx-cell .lv{position:absolute;left:3px;top:2px;font-size:9px;color:#8a6b3b}
    #codex .cx-cell .st{position:absolute;right:2px;top:2px;font-size:8.5px;color:#c08a1e;letter-spacing:-1px}
    #codex .cx-cell .ql{width:64px;height:64px;line-height:60px;font-size:28px;color:#cbb894;text-align:center;
      font-weight:600}
    #codex .cx-info{width:250px;border-left:1px solid #d6c6a6;padding:10px 12px;overflow:auto;background:#fffdf6}
    #codex .cx-info .cx-pic{height:84px;display:flex;align-items:flex-end;justify-content:center;
      background:radial-gradient(ellipse at 50% 78%,rgba(190,170,130,.22),transparent 68%);margin-bottom:2px}
    #codex .cx-info .cx-pic img{height:84px;width:auto;max-width:100%;object-fit:contain}
    #codex .cx-info h4{margin:0 0 6px;font-size:14px;color:#7a4d12}
    #codex .cx-info .row{display:flex;justify-content:space-between;font-size:11.5px;padding:2px 0;
      border-bottom:1px dotted #e3d7bd;color:#5c4726}
    #codex .cx-info .row b{font-variant-numeric:tabular-nums;color:#3f2d12}
    #codex .cx-info .tx{font-size:11px;color:#8a7350;margin:8px 0 4px}
    #codex .cx-info .dr{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px}
    #codex .cx-info .dr span{font-size:10.5px;padding:2px 7px;border-radius:20px;background:#f0e6cf;
      border:1px solid #d8c6a1;color:#6d5127}
    #codex .cx-foot{padding:6px 12px;border-top:1px solid #d6c6a6;font-size:10.5px;color:#8a7350;background:#f6efdf}
    @media (max-width:620px){
      #codex{width:96vw;height:86vh}
      #codex .cx-info{width:132px;padding:8px}
      #codex .cx-info .row{font-size:10px}
      #codexBtn{left:60px;bottom:222px;width:34px;height:34px;font-size:14px}
    }`;
    document.head.appendChild(st);
  }

  function build() {
    root = document.createElement('div');
    root.id = 'codex';
    root.innerHTML =
      '<div class="cx-head"><b>魔物圖鑑</b><span class="cx-prog">0 / 0</span>' +
      '<button class="cx-x" title="關閉">×</button></div>' +
      '<div class="cx-bar"><i></i></div>' +
      '<div class="cx-tabs">' +
      '<button data-f="all" class="on">全部</button>' +
      '<button data-f="on">已登錄</button>' +
      '<button data-f="off">未登錄</button>' +
      '<button data-f="boss">首領</button></div>' +
      '<div class="cx-body"><div class="cx-grid"></div><div class="cx-info"></div></div>' +
      '<div class="cx-foot">擊殺魔物即登錄 · 每 5 種登錄永久 +1% 掉落率（上限 +20%）· 單種 10/50/200 擊殺另有獎勵 · Alt+B</div>';
    document.body.appendChild(root);
    gridEl = root.querySelector('.cx-grid');
    infoEl = root.querySelector('.cx-info');
    progEl = root.querySelector('.cx-prog');
    tabEl = root.querySelector('.cx-tabs');

    root.querySelector('.cx-x').addEventListener('click', close);
    tabEl.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      filter = b.dataset.f;
      tabEl.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      renderGrid();
    });
    gridEl.addEventListener('click', (e) => {
      const c = e.target.closest('.cx-cell');
      if (!c) return;
      sel = c.dataset.k;
      renderGrid();
    });
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  function paintBtn() {
    if (document.getElementById('codexBtn')) return;
    const b = document.createElement('button');
    b.id = 'codexBtn';
    b.title = '魔物圖鑑（Alt+B）';
    b.textContent = '◎';
    document.body.appendChild(b);
    b.addEventListener('click', toggle);
    window.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'b' || e.key === 'B' || e.code === 'KeyB')) {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }
    }, true);
  }

  function stars(n) {
    if (n >= 200) return '★★★★';
    if (n >= 50) return '★★★★'.slice(0, 3);
    if (n >= 10) return '★★';
    if (n >= 1) return '★';
    return '';
  }

  function renderInfo(k) {
    const d = DB() && DB().get(k);
    if (!d) { infoEl.innerHTML = ''; return; }
    const e = S.k[k];
    const n = e ? e.n : 0;
    if (!n) {
      infoEl.innerHTML =
        '<h4>？？？</h4>' +
        '<div class="row"><span>狀態</span><b>未登錄</b></div>' +
        '<div class="tx">在野外擊殺牠，即可登錄圖鑑並查看完整情報。</div>';
      return;
    }
    const drops = (window.__MOBDROP__ && __MOBDROP__.info) ? __MOBDROP__.info(k) : [];
    const dr = drops.map((x) => {
      const nm = ITEM_CN[x.item] || x.item;
      return '<span>' + nm + (x.chance >= 1 ? ' ×' + x.count : ' ' + Math.round(x.chance * 100) + '%') + '</span>';
    }).join('');
    const maps = (d.maps || []).join('、') || '—';
    const msTxt = MS.map((ms, i) => {
      const got = !!(e.ms & (1 << i));
      const label = ms.n + '　' + (ms.kind === 'coin' ? '金幣' : '技能點+' + ms.v);
      return '<span' + (got ? ' style="background:#e8f0dd;border-color:#b7cb96;color:#4a6b2a"' : '') + '>' +
        (got ? '✔ ' : '') + label + '</span>';
    }).join('');
    const purl = portrait(k);
    infoEl.innerHTML =
      '<div class="cx-pic">' + (purl ? '<img src="' + purl + '" alt="">' : '') + '</div>' +
      '<h4>' + (d.cn || k) + '</h4>' +
      '<div class="row"><span>階級</span><b>' + (RANK_CN[d.rank] || '普通') + '</b></div>' +
      '<div class="row"><span>等級</span><b>Lv.' + (d.lv || 0) + '</b></div>' +
      elRow(k) +
      '<div class="row"><span>HP</span><b>' + (d.hp || 0) + '</b></div>' +
      '<div class="row"><span>攻擊</span><b>' + (d.atk || 0) + '</b></div>' +
      '<div class="row"><span>擊殺數</span><b>' + n + ' ' + stars(n) + '</b></div>' +
      '<div class="row"><span>出沒</span><b style="font-size:10.5px">' + maps + '</b></div>' +
      '<div class="tx">掉落</div><div class="dr">' + (dr || '<span>—</span>') + '</div>' +
      '<div class="tx">擊殺里程碑</div><div class="dr">' + msTxt + '</div>' +
      '<div class="tx" style="margin-top:10px">全圖鑑進度</div>' +
      '<div class="tx" style="margin:0">已登錄 ' + counts().u + ' / ' + counts().total + ' 種（10 / 25 / 40 種另有獎勵）</div>';
  }

  /* v50：屬性／種族（給圖鑑詳情用） */
  function elRow(k) {
    const db = DB();
    const t = db && db.traitsOf ? db.traitsOf(k) : null;
    if (!t) return '';
    const c = (db.ELEM && db.ELEM[t.el] && db.ELEM[t.el].color) || '#d5dbe6';
    return '<div class="row"><span>屬性</span><b style="color:' + c + '">' + t.elCn + '屬性</b></div>' +
      '<div class="row"><span>種族</span><b>' + t.raceCn + '</b></div>';
  }

  function renderGrid() {
    if (!gridEl) return;
    const db = DB();
    if (!db) { gridEl.innerHTML = '<div style="padding:20px;font-size:12px">資料載入中…</div>'; return; }
    const keys = db.keys().slice().sort((a, b) => {
      const A = db.get(a) || {}, B = db.get(b) || {};
      return (A.lv || 0) - (B.lv || 0);
    });
    const c = counts();
    progEl.textContent = '已登錄 ' + c.u + ' / ' + c.total + '　掉落 +' + luckPct() + '%';
    const bar = root.querySelector('.cx-bar i');
    if (bar) bar.style.width = (c.total ? (c.u / c.total * 100) : 0) + '%';

    const list = keys.filter((k) => {
      const d = db.get(k) || {};
      const on = unlocked(k);
      if (filter === 'on') return on;
      if (filter === 'off') return !on;
      if (filter === 'boss') return d.rank === 'mvp' || d.rank === 'boss';
      return true;
    });

    if (!list.length) { gridEl.innerHTML = '<div style="padding:20px;font-size:12px;color:#8a7350">這分類還沒有魔物。</div>'; return; }
    if (!sel || list.indexOf(sel) < 0) sel = list[0];

    const html = list.map((k) => {
      const d = db.get(k) || {};
      const on = unlocked(k);
      const n = kills(k);
      const url = on ? portrait(k) : '';
      const art = on
        ? (url ? '<div class="th"><img src="' + url + '" alt=""></div>'
              : '<div class="th"><div class="ql">' + (d.rank === 'mvp' ? '☠' : '●') + '</div></div>')
        : '<div class="th"><div class="ql">？</div></div>';
      return '<div class="cx-cell' + (on ? '' : ' off') + (k === sel ? ' sel' : '') + '" data-k="' + k + '" title="' + (d.cn || k) + '">' +
        '<span class="lv">' + (d.lv || '') + '</span>' +
        '<span class="st">' + stars(n) + '</span>' +
        art + '<span class="nm">' + (on ? (d.cn || k) : '未登錄') + '</span></div>';
    }).join('');
    gridEl.innerHTML = html;
    renderInfo(sel);
  }

  function open() {
    css();
    paintBtn();
    if (!root) build();
    S.open = true;
    root.classList.add('on');
    sel = sel || null;
    renderGrid();
  }
  function close() { S.open = false; if (root) root.classList.remove('on'); }
  function toggle() { if (S.open) close(); else open(); }

  /* ---------------- 啟動 ---------------- */
  function boot() {
    load();
    css();
    paintBtn();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => { paintBtn(); });
    }
  }

  window.__DROPLUCK__ = { pct: luckPct, count: () => counts().u };

  window.__CODEX__ = {
    open, close, toggle, onKill, render: renderGrid, portrait,
    kills, unlocked, counts, snap: () => JSON.parse(JSON.stringify(S)),
    restore(o) {
      if (!o || !o.k) return;
      S.k = o.k; S.gm = o.gm || {};
      if (S.open) renderGrid();
    },
    MS, GM
  };

  boot();
})();
