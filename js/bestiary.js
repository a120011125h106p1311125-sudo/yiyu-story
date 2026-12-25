/* ================================================================== *
 *  BESTIARY · 魔物資料表／掉落查詢 v51
 *  - 一頁看完：名稱、等級、屬性、種族、HP、經驗、出沒地圖、掉落物與機率
 *  - 兩種檢視：依魔物 / 依素材；可搜尋、可依地圖與屬性篩選
 *  - 開啟：Alt+B 或左側「鑑」按鈕
 * ================================================================== */
(function () {
  'use strict';
  if (window.__BESTIARY__) return;

  const ITEM_CN = { coin: '金幣', apple: '蘋果', card: '卡片' };
  const MAP_CN = {
    prontera: '普隆德拉城', prt_fild08: '普隆德拉南門', pay_fild08: '斐揚森林',
    gef_fild07: '吉芬魔法森林', ama_fild01: '甲米蘭海岸', moc_fild07: '夢羅克沙漠',
    xmas_fild01: '聖誕村雪原', mag_dun02: '熔岩洞穴', iz_dun03: '海底神殿',
    gl_knt02: '劍士之城遺跡', abbey02: '修道院地下', lhz_dun03: '生體研究所',
    c_tower4: '鐘塔四樓'
  };
  const mapCn = (m) => {
    if (MAP_CN[m]) return MAP_CN[m];
    try {
      const W = (R3() && R3().WORLD_MAPS) || window.__WORLD_MAPS__;
      if (W && W[m] && W[m].cn) return W[m].cn;
    } catch (e) {}
    return m;
  };

  let root = null, bodyEl = null, openS = false, view = 'mob', q = '', fmap = 'all', fel = 'all';

  const DB = () => window.__MOBDB__ || null;
  const R3 = () => window.__RO3__ || null;

  function traits(k) {
    try { const d = DB(); if (d && d.traitsOf) return d.traitsOf(k); } catch (e) {}
    return null;
  }
  function pic(k) {
    try {
      if (window.__CODEX__ && window.__CODEX__.portrait) return window.__CODEX__.portrait(k);
    } catch (e) {}
    return '';
  }

  function rows() {
    const d = DB();
    if (!d) return [];
    const out = d.keys().map((k) => {
      const t = d.get(k) || {};
      const tr = traits(k) || {};
      const drops = (d.dropInfo ? d.dropInfo(k) : []).map((x) => ({
        cn: ITEM_CN[x.item] || x.item,
        txt: x.count > 1 ? ('×' + x.count) : (Math.round(x.chance * 100) + '%'),
        pct: x.chance
      }));
      return {
        k, cn: t.cn || k, lv: t.lv || 1, hp: t.hp || 0, exp: t.exp || 0,
        el: tr.el || 'neutral', elCn: tr.elCn || '無',
        race: tr.race || 'human', raceCn: tr.raceCn || '人型',
        maps: t.maps || [], drops, rank: t.rank || 'normal'
      };
    });
    out.sort((a, b) => a.lv - b.lv || a.cn.localeCompare(b.cn));
    return out;
  }

  function elColor(el) {
    try { const E = DB().ELEM; if (E && E[el]) return E[el].color; } catch (e) {}
    return '#d5dbe6';
  }

  function filtered(list) {
    const s = q.trim();
    return list.filter((r) => {
      if (fmap !== 'all' && r.maps.indexOf(fmap) < 0) return false;
      if (fel !== 'all' && r.el !== fel) return false;
      if (!s) return true;
      return r.cn.indexOf(s) >= 0 || r.k.indexOf(s) >= 0 ||
        r.raceCn.indexOf(s) >= 0 || r.elCn.indexOf(s) >= 0 ||
        r.maps.some((m) => mapCn(m).indexOf(s) >= 0) ||
        r.drops.some((d) => d.cn.indexOf(s) >= 0);
    });
  }

  function mapChips(list) {
    const ms = {};
    list.forEach((r) => r.maps.forEach((m) => { ms[m] = (ms[m] || 0) + 1; }));
    const keys = Object.keys(ms).sort((a, b) => ms[b] - ms[a]);
    return '<button class="bp-chip' + (fmap === 'all' ? ' on' : '') + '" data-map="all">全部地圖</button>' +
      keys.map((m) => '<button class="bp-chip' + (fmap === m ? ' on' : '') + '" data-map="' + m + '">' +
        mapCn(m) + ' <i>' + ms[m] + '</i></button>').join('');
  }
  function elChips() {
    const E = DB().ELEM || {};
    const keys = ['all'].concat(Object.keys(E));
    return keys.map((k) => '<button class="bp-chip' + (fel === k ? ' on' : '') + '" data-el="' + k + '"' +
      (k === 'all' ? '' : ' style="--c:' + (E[k] && E[k].color) + '"') + '>' +
      (k === 'all' ? '全部屬性' : E[k].cn) + '</button>').join('');
  }

  function renderMob(list) {
    const shown = filtered(list);
    if (!shown.length) return '<div class="bp-empty">沒有符合條件的魔物。</div>';
    return '<table class="bp-t"><thead><tr>' +
      '<th class="c-pic"></th><th>魔物</th><th class="c-lv">Lv</th><th>屬性</th><th>種族</th>' +
      '<th class="c-num">HP</th><th class="c-num">經驗</th><th>出沒</th><th>掉落</th>' +
      '</tr></thead><tbody>' + shown.map((r) => {
        const p = pic(r.k);
        return '<tr data-k="' + r.k + '">' +
          '<td class="c-pic">' + (p ? '<img src="' + p + '" alt="">' : '<i class="bp-noart"></i>') + '</td>' +
          '<td><b>' + r.cn + '</b>' + (r.rank === 'mvp' ? '<em class="bp-mvp">MVP</em>' : r.rank === 'boss' ? '<em class="bp-mvp">BOSS</em>' : '') + '</td>' +
          '<td class="c-lv">' + r.lv + '</td>' +
          '<td><i class="bp-el" style="color:' + elColor(r.el) + ';border-color:' + elColor(r.el) + '">' + r.elCn + '</i></td>' +
          '<td class="c-race">' + r.raceCn + '</td>' +
          '<td class="c-num">' + r.hp.toLocaleString() + '</td>' +
          '<td class="c-num">' + r.exp + '</td>' +
          '<td class="c-map">' + (r.maps.map(mapCn).join('、') || '—') + '</td>' +
          '<td class="c-drop">' + (r.drops.map((d) => '<span>' + d.cn + ' ' + d.txt + '</span>').join('') || '—') + '</td>' +
          '</tr>';
      }).join('') + '</tbody></table>' +
      '<div class="bp-foot">顯示 ' + shown.length + ' / ' + list.length + ' 種</div>';
  }

  function renderItem(list) {
    const groups = {};
    list.forEach((r) => r.drops.forEach((d) => {
      (groups[d.cn] = groups[d.cn] || []).push({ cn: r.cn, lv: r.lv, txt: d.txt, pct: d.pct, maps: r.maps, k: r.k });
    }));
    const names = Object.keys(groups);
    if (!names.length) return '<div class="bp-empty">沒有資料。</div>';
    return names.map((n) => {
      const g = groups[n].sort((a, b) => b.pct - a.pct);
      return '<div class="bp-grp"><h5>' + n + '<em>' + g.length + ' 種魔物</em></h5><div class="bp-grp-b">' +
        g.map((x) => '<span class="bp-drop" data-k="' + x.k + '"><b>' + x.cn + '</b><i>Lv' + x.lv + '　' + x.txt + '</i></span>').join('') +
        '</div></div>';
    }).join('') + renderBossDrops();
  }

  /* ---------------- 副本指南 ---------------- */
  const EL_CN = { neutral: '無屬性', fire: '火', water: '水', wind: '風', earth: '地', holy: '聖', dark: '暗' };
  const RACE_CN = { human: '人型', animal: '動物', insect: '昆蟲', plant: '植物', undead: '不死',
    demon: '惡魔', formless: '無形', dragon: '龍族' };

  function renderBossDrops() {
    const D = window.__DUNGEON__;
    if (!D) return '';
    const list = D.list();
    return '<div class="bp-grp"><h5>副本 BOSS 專屬掉落<em>擊殺守關 BOSS 隨機噴出</em></h5><div class="bp-grp-b">' +
      list.map((d) => {
        const it = D.items[d.drop.id];
        return '<span class="bp-drop"><b style="color:' + (it.rarity === 'mythic' ? '#b5462f' : '#8a5a1a') + '">' +
          it.icon + ' ' + it.name + '</b><i>' + d.cn + ' BOSS · ' + Math.round(d.drop.p * 100) + '%</i></span>';
      }).join('') + '</div></div>';
  }

  function renderDg() {
    const D = window.__DUNGEON__;
    if (!D) return '<div class="bp-empty">副本資料載入中…</div>';
    return D.list().map((d) => {
      const b = d.boss, it = D.items[d.drop.id];
      /* MVP 只有三隻有現成美術表，其餘用屬性色字徽代替，不硬塞空白圖 */
      let p = '';
      if (b.kind === 'mvp') {
        try { p = (window.__MOBS__ && window.__MOBS__.avatarUrl) ? (window.__MOBS__.avatarUrl(b.mvp) || '') : ''; } catch (e) {}
      } else {
        p = pic(b.db);
      }
      const ph = '<i class="bp-dg-ph" style="--c:' + elColor(b.el) + '">' + b.cn.split('・').pop().charAt(0) + '</i>';
      const kills = D.kills(d.map);
      return '<div class="bp-dg">' +
        '<div class="bp-dg-h"><b>' + d.cn + '</b><em>入場 Lv.' + d.need + '　' + d.fee + 'z</em>' +
        '<span class="bp-dg-k">已討伐 ' + kills + '</span></div>' +
        '<p class="bp-dg-i">' + d.intro + '</p>' +
        '<div class="bp-dg-b">' + (p ? '<img src="' + p + '" alt="">' : ph) +
        '<div><b>' + b.cn + '</b><span>Lv.' + b.lv + '　' + (EL_CN[b.el] || b.el) + '屬性　' +
        (RACE_CN[b.race] || b.race) + '　HP ' + b.hp.toLocaleString() + '</span></div></div>' +
        '<div class="bp-dg-d"><span class="bp-dg-chip" style="border-color:' + (it.rarity === 'mythic' ? '#b5462f' : '#b98428') + '">' +
        '專屬 ' + it.icon + ' ' + it.name + '　' + Math.round(d.drop.p * 100) + '%</span>' +
        (d.coin ? '<span class="bp-dg-chip">金幣 +' + d.coin + 'z</span>' : '<span class="bp-dg-chip">MVP 卡片／神話裝備</span>') +
        '</div><div class="bp-dg-t">攻略：' + d.tip + '</div></div>';
    }).join('') + '<div class="bp-foot">共 6 個副本・專屬裝備 15% 掉落・擊殺後重生</div>';
  }

  function render() {
    const list = rows();
    const total = list.length;
    const noart = list.filter((r) => !pic(r.k)).length;
    const isDg = view === 'dg';
    bodyEl.innerHTML =
      '<div class="bp-bar">' +
      '<div class="bp-tabs"><button data-v="mob"' + (view === 'mob' ? ' class="on"' : '') + '>依魔物</button>' +
      '<button data-v="item"' + (view === 'item' ? ' class="on"' : '') + '>依素材</button>' +
      '<button data-v="dg"' + (isDg ? ' class="on"' : '') + '>依副本</button></div>' +
      (isDg ? '<span class="bp-cnt" style="margin-left:auto">6 個副本・守關 BOSS 與專屬掉落</span>' :
        '<input id="bpQ" placeholder="搜尋魔物／種族／屬性／地圖／掉落物" value="' + q.replace(/"/g, '&quot;') + '">' +
        '<span class="bp-cnt">' + total + ' 種・缺圖 ' + noart + '</span>') + '</div>' +
      (isDg ? '' : '<div class="bp-chips">' + mapChips(list) + '</div>' +
        '<div class="bp-chips">' + elChips() + '</div>') +
      '<div class="bp-wrap' + (isDg ? ' bp-wrap-dg' : '') + '">' +
      (isDg ? renderDg() : view === 'mob' ? renderMob(list) : renderItem(filtered(list))) + '</div>';
  }

  function css() {
    if (document.getElementById('bpCSS')) return;
    const st = document.createElement('style');
    st.id = 'bpCSS';
    st.textContent = `
    #bestiBtn{position:fixed;left:14px;bottom:208px;z-index:29;width:40px;height:40px;border-radius:50%;
      border:1px solid rgba(150,190,240,.6);background:rgba(12,26,44,.66);color:#dceaff;font-size:15px;
      cursor:pointer;backdrop-filter:blur(4px)}
    #bestiBtn:hover{background:rgba(34,66,104,.85)}
    #besti{position:fixed;z-index:8600;left:50%;top:50%;width:min(900px,96vw);height:min(620px,88vh);
      transform:translate(-50%,-50%) scale(.97);opacity:0;pointer-events:none;display:flex;flex-direction:column;
      background:linear-gradient(180deg,#fbf8f1,#e9e2d2);border:1px solid #b29a6d;border-radius:10px;
      box-shadow:0 18px 50px rgba(0,0,0,.55);color:#3d3423;font-family:"Microsoft YaHei",sans-serif;
      transition:opacity .16s ease,transform .16s ease;overflow:hidden}
    #besti.on{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}
    #besti .bp-head{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid #c9b48c;
      background:linear-gradient(180deg,#fffdf8,#efe7d6)}
    #besti .bp-head b{font-size:13.5px;letter-spacing:.1em;color:#7a5a20}
    #besti .bp-head span{font-size:10.5px;color:#8b7a58}
    #besti .bp-x{margin-left:auto;width:24px;height:24px;border:1px solid #b9a377;border-radius:5px;
      background:#fff;color:#6a5327;cursor:pointer;line-height:1}
    #besti .bp-body{flex:1;min-height:0;display:flex;flex-direction:column;padding:8px 10px 6px}
    #besti .bp-bar{display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap}
    #besti .bp-tabs{display:flex;gap:4px;flex:none}
    #besti .bp-tabs button{white-space:nowrap;flex:none}
    #besti .bp-tabs button{border:1px solid #b9a377;background:#fff;color:#6a5327;border-radius:5px;
      padding:3px 9px;font:600 11px/1.3 inherit;cursor:pointer}
    #besti .bp-tabs button.on{background:#3d3423;color:#f6edd8;border-color:#3d3423}
    #besti #bpQ{flex:1;min-width:0;border:1px solid #c2ad84;border-radius:5px;padding:4px 8px;
      font:11.5px/1.4 inherit;color:#3d3423;background:#fffdf8}
    #besti .bp-cnt{font-size:10.5px;color:#8b7a58;flex:none}
    #besti .bp-chips{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:5px}
    #besti .bp-chip{border:1px solid #c2ad84;background:#fffdf8;color:#6a5327;border-radius:999px;
      padding:2px 8px;font:11px/1.5 inherit;cursor:pointer;--c:#888}
    #besti .bp-chip i{font-style:normal;color:#a2916c;font-size:9.5px}
    #besti .bp-chip.on{background:#7a5a20;color:#fff8e8;border-color:#7a5a20}
    #besti .bp-chip[data-el]{border-left:4px solid var(--c)}
    #besti .bp-wrap{flex:1;min-height:0;overflow:auto;border:1px solid #d6c6a4;border-radius:7px;background:#fffdf8}
    #besti table.bp-t{width:100%;border-collapse:collapse;font-size:11.5px}
    #besti table.bp-t th{position:sticky;top:0;z-index:2;background:#efe6d2;color:#6a5327;text-align:left;
      font-weight:700;font-size:10.5px;padding:5px 6px;border-bottom:1px solid #cdbb95;white-space:nowrap}
    #besti table.bp-t td{padding:4px 6px;border-bottom:1px dashed #e6dbc1;vertical-align:middle}
    #besti table.bp-t tr:hover td{background:#fbf5e6}
    #besti .c-pic{width:34px}
    #besti .c-pic img{width:30px;height:30px;object-fit:contain;display:block}
    #besti .c-lv{width:36px;text-align:right;color:#8b7a58}
    #besti .c-num{text-align:right;width:62px;font-variant-numeric:tabular-nums}
    #besti .c-race{width:52px;color:#6a5327}
    #besti .c-map{max-width:140px;color:#7c6a48;font-size:10.5px}
    #besti .c-drop span{display:inline-block;margin-right:6px;font-size:10.5px;color:#5c4a26}
    #besti .bp-el{font-style:normal;border:1px solid;border-radius:4px;padding:0 4px;font-size:10.5px;display:inline-block}
    #besti .bp-mvp{font-style:normal;margin-left:4px;background:#b5462f;color:#fff;border-radius:3px;
      padding:0 3px;font-size:9px;vertical-align:middle}
    #besti .bp-noart{display:block;width:28px;height:28px;border:1px dashed #c2ad84;border-radius:4px}
    #besti .bp-foot{padding:5px 8px;font-size:10px;color:#8b7a58;border-top:1px solid #e6dbc1;background:#f7f0e0}
    #besti .bp-empty{padding:22px;text-align:center;color:#8b7a58;font-size:11.5px}
    #besti .bp-grp{border-bottom:1px solid #e6dbc1;padding:6px 8px}
    #besti .bp-grp h5{margin:0 0 4px;font-size:12px;color:#5c4a26;display:flex;align-items:center;gap:6px}
    #besti .bp-grp h5 em{margin-left:auto;font-style:normal;font-size:10px;color:#8b7a58}
    #besti .bp-grp-b{display:flex;flex-wrap:wrap;gap:5px}
    #besti .bp-drop{border:1px solid #d6c6a4;border-radius:5px;background:#fff;padding:2px 6px;font-size:10.5px;
      display:flex;gap:5px;align-items:baseline}
    #besti .bp-drop i{font-style:normal;color:#8b7a58;font-size:10px}
    #besti .bp-wrap-dg{background:#f7f1e3;padding:6px}
    #besti .bp-dg{border:1px solid #d6c6a4;border-radius:8px;background:#fffdf8;margin-bottom:8px;padding:8px 10px}
    #besti .bp-dg-h{display:flex;align-items:baseline;gap:8px;border-bottom:1px dashed #e6dbc1;padding-bottom:5px}
    #besti .bp-dg-h b{font-size:13px;color:#5a4113;letter-spacing:.06em}
    #besti .bp-dg-h em{font-style:normal;font-size:10.5px;color:#8b7a58}
    #besti .bp-dg-k{margin-left:auto;font-size:10.5px;color:#7a5a20;background:#f4e8cf;border-radius:999px;padding:1px 8px}
    #besti .bp-dg-i{margin:6px 0;font-size:11px;line-height:1.6;color:#6b5b3c}
    #besti .bp-dg-b{display:flex;align-items:center;gap:9px;background:#faf4e4;border-radius:6px;padding:6px 8px}
    #besti .bp-dg-b img{width:46px;height:46px;object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.2))}
    #besti .bp-dg-b b{display:block;font-size:12.5px;color:#8c2f22}
    #besti .bp-dg-b span{font-size:10.5px;color:#7c6a48}
    #besti .bp-dg-ph{width:46px;height:46px;flex:none;display:flex;align-items:center;justify-content:center;
      border-radius:9px;border:1px solid var(--c);color:var(--c);font-style:normal;font-size:20px;font-weight:700;
      background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.9),rgba(255,255,255,.35))}
    #besti .bp-dg-d{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
    #besti .bp-dg-chip{border:1px solid #b98428;border-radius:999px;padding:1px 8px;font-size:10.5px;color:#7a4d10;background:#fff8e6}
    #besti .bp-dg-t{margin-top:6px;font-size:10.5px;line-height:1.6;color:#7c6a48;border-left:3px solid #c9b48c;padding-left:7px}`;
    document.head.appendChild(st);
  }

  function build() {
    root = document.createElement('div');
    root.id = 'besti';
    root.innerHTML = '<div class="bp-head"><b>魔物資料表</b><span>屬性／種族／掉落一覽</span>' +
      '<button class="bp-x">×</button></div><div class="bp-body"></div>';
    document.body.appendChild(root);
    bodyEl = root.querySelector('.bp-body');
    root.querySelector('.bp-x').addEventListener('click', close);
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    bodyEl.addEventListener('click', (e) => {
      const chip = e.target.closest('.bp-chip');
      if (chip) {
        if (chip.dataset.map) fmap = chip.dataset.map;
        if (chip.dataset.el) fel = chip.dataset.el;
        render(); return;
      }
      const tab = e.target.closest('.bp-tabs button');
      if (tab) { view = tab.dataset.v; render(); return; }
      const drop = e.target.closest('.bp-drop');
      if (drop) { q = (DB().get(drop.dataset.k) || {}).cn || ''; view = 'mob'; render(); return; }
    });
    bodyEl.addEventListener('input', (e) => {
      if (e.target.id !== 'bpQ') return;
      q = e.target.value;
      const w = bodyEl.querySelector('.bp-wrap');
      if (!w) return;
      const list = rows();
      w.innerHTML = view === 'mob' ? renderMob(list) : renderItem(filtered(list));
    });
  }

  function open() {
    css(); paintBtn();
    if (!root) build();
    openS = true; root.classList.add('on'); render();
  }
  function close() { openS = false; if (root) root.classList.remove('on'); }
  function toggle() { if (openS) close(); else open(); }

  let btn = null;
  function paintBtn() {
    if (btn) return;
    btn = document.createElement('button');
    btn.id = 'bestiBtn';
    btn.title = '魔物資料表（Alt+B）';
    btn.textContent = '鑑';
    document.body.appendChild(btn);
    btn.addEventListener('click', toggle);
    window.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'b' || e.key === 'B' || e.code === 'KeyB')) {
        e.preventDefault(); e.stopPropagation(); toggle();
      }
    }, true);
  }

  window.__BESTIARY__ = { open, close, toggle, rows, view: (v) => { view = v; render(); } };

  function boot() { css(); paintBtn(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
