/* =========================================================================
   GUILD · 本地冒險團／公會（獨立模組）
   - 單機公會：名稱、等級、成員（你＋波利）、經驗加成
   - 公會等級依完成委託數提升，加成實際套用到 gainExp
   ========================================================================= */
(function () {
  'use strict';
  if (window.__GUILD__) return;

  const KEY = 'roGuild_v1';
  let g = null;
  let btn = null, panel = null, open = false;

  function load() {
    try {
      g = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch (e) { g = null; }
    if (!g || typeof g !== 'object') g = { name: '星塵旅團', created: Date.now(), notice: '一起把這片大陸走完。' };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) {} }
  function doneCount() {
    const s = window.__QUEST__ && window.__QUEST__.state;
    return s && s.done ? Object.keys(s.done).length : 0;
  }
  function level() {
    return Math.min(20, 1 + Math.floor(doneCount() / 2));
  }
  function rep() {
    try { return parseInt(localStorage.getItem('roGuildRep_v1') || '0', 10) || 0; } catch (e) { return 0; }
  }
  function buffPct() {
    try { var gt = JSON.parse(localStorage.getItem('yiyuGuildTrade_v1') || 'null'); if (gt && gt.disbanded) return 0; } catch (e) {}
    return Math.min(40, level() * 3 + Math.min(10, rep()));
  }

  function css() {
    if (document.getElementById('guildCSS')) return;
    const st = document.createElement('style');
    st.id = 'guildCSS';
    st.textContent = `
      #guildBtn{position:fixed;right:18px;bottom:312px;z-index:90;display:flex;align-items:center;gap:7px;
        background:rgba(12,24,40,.88);border:1px solid rgba(200,170,110,.55);border-radius:12px;
        padding:5px 11px;color:#ffe9b8;font:12px "Microsoft YaHei";cursor:pointer;
        box-shadow:0 6px 18px rgba(0,0,0,.3);user-select:none}
      #guildBtn b{color:#ffd77f}
      #guildPanel{position:fixed;inset:0;z-index:120;display:none;align-items:center;justify-content:center;
        background:rgba(4,10,18,.62);backdrop-filter:blur(3px)}
      #guildPanel.on{display:flex}
      .gp-card{width:min(460px,92vw);background:linear-gradient(180deg,#17243a,#0d1728);
        border:1px solid rgba(200,170,110,.42);border-radius:16px;padding:20px 22px;
        box-shadow:0 24px 70px rgba(0,0,0,.55);color:#e8f0ff;font:13px "Microsoft YaHei"}
      .gp-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
      .gp-top h3{margin:0;color:#ffe4a6;font-size:17px;letter-spacing:1px}
      .gp-x{border:0;background:transparent;color:#9fb4cf;font-size:20px;cursor:pointer}
      .gp-emblem{width:64px;height:64px;border-radius:14px;float:left;margin:0 14px 8px 0;
        display:flex;align-items:center;justify-content:center;font-size:28px;
        background:radial-gradient(circle at 40% 30%,#3d6a9c,#1a2f4e);border:1px solid rgba(200,170,110,.55)}
      .gp-name{font-size:16px;font-weight:800;color:#fff;margin:2px 0 5px}
      .gp-meta{color:#9fb8d6;font-size:12px;line-height:1.7}
      .gp-row{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid rgba(120,160,200,.12)}
      .gp-row span{color:#9fb4cf}.gp-row b{color:#eaf4ff}
      .gp-buff{margin:14px 0 6px;padding:10px 12px;border-radius:10px;background:rgba(90,160,220,.12);
        color:#bfe6ff;font-size:12px;line-height:1.6}
      .gp-input{width:100%;box-sizing:border-box;margin-top:8px;padding:9px 12px;border-radius:9px;
        border:1px solid rgba(140,180,220,.3);background:rgba(8,16,28,.8);color:#eaf4ff;font:13px "Microsoft YaHei"}
      .gp-actions{display:flex;gap:8px;margin-top:12px}
      .gp-btn{flex:1;padding:9px;border-radius:9px;border:1px solid rgba(225,190,110,.45);cursor:pointer;
        background:rgba(225,190,110,.14);color:#ffe2a0;font:700 13px "Microsoft YaHei"}
      .gp-btn:hover{background:rgba(225,190,110,.24)}
      .gp-note{margin-top:10px;color:#7f95ad;font-size:11px;line-height:1.7}
    `;
    document.head.appendChild(st);
  }

  function badge() {
    if (btn) return;
    btn = document.createElement('div');
    btn.id = 'guildBtn';
    btn.innerHTML = '公會 <b>' + g.name + '</b>';
    btn.addEventListener('click', () => show(!open));
    document.body.appendChild(btn);
  }

  function card() {
    if (panel) return;
    panel = document.createElement('div');
    panel.id = 'guildPanel';
    panel.innerHTML = `
      <div class="gp-card">
        <div class="gp-top"><h3>冒險團 · GUILD</h3><button class="gp-x" id="gpClose">✕</button></div>
        <div class="gp-emblem">✦</div>
        <div class="gp-name" id="gpName"></div>
        <div class="gp-meta" id="gpMeta"></div>
        <div class="gp-row"><span>公會等級</span><b id="gpLv"></b></div>
        <div class="gp-row"><span>成員</span><b id="gpMembers"></b></div>
        <div class="gp-row"><span>完成委託</span><b id="gpDone"></b></div>
        <div class="gp-row"><span>懸賞威望</span><b id="gpRep"></b></div>
        <div class="gp-buff" id="gpBuff"></div>
        <input class="gp-input" id="gpInput" maxlength="12" placeholder="輸入新公會名稱（最多 12 字）">
        <div class="gp-actions">
          <button class="gp-btn" id="gpRename">更改名稱</button>
          <button class="gp-btn" id="gpClose2">關閉</button>
        </div>
        <div class="gp-note">單機公會：目前成員為你與波利。公會等級隨完成委託提升，懸賞所每結算一隻懸賞首領 +1 威望（最多再 +10%），經驗加成直接套用到打怪與任務獎勵。</div>
      </div>`;
    document.body.appendChild(panel);
    panel.querySelector('#gpClose').onclick = () => show(false);
    panel.querySelector('#gpClose2').onclick = () => show(false);
    panel.querySelector('#gpRename').onclick = () => {
      const v = (panel.querySelector('#gpInput').value || '').trim();
      if (!v) { toast('請先輸入公會名稱'); return; }
      g.name = v.slice(0, 12); save(); refresh(); toast('公會已更名為 <b>' + g.name + '</b>');
    };
  }

  function toast(t) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = t; el.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 1500);
  }

  function refresh() {
    if (!panel) return;
    const lv = level();
    panel.querySelector('#gpName').textContent = g.name;
    panel.querySelector('#gpMeta').textContent = '創立於 ' + new Date(g.created).toLocaleDateString('zh-TW') + ' · 本地公會';
    panel.querySelector('#gpLv').textContent = 'Lv.' + lv;
    panel.querySelector('#gpMembers').textContent = '2 / 20（你、波利）';
    panel.querySelector('#gpDone').textContent = doneCount() + ' 件';
    var rp = rep();
    panel.querySelector('#gpRep').textContent = rp + '（經驗 +' + Math.min(10, rp) + '%）';
    panel.querySelector('#gpBuff').textContent = '公會祝福：擊殺與任務經驗 +' + buffPct() + '%。';
    if (btn) btn.innerHTML = '公會 <b>' + g.name + '</b>';
  }

  function show(on) {
    open = !!on;
    if (open) card();
    if (panel) panel.classList.toggle('on', open);
    if (open) refresh();
  }

  function hookExp() {
    if (!window.__SAVE__ || window.__SAVE__.__guildHooked) return;
    const S = window.__SAVE__;
    const orig = S.gainExp;
    if (typeof orig !== 'function') return;
    S.gainExp = function (n) {
      const mul = 1 + buffPct() / 100;
      return orig.call(this, Math.max(1, Math.round((+n || 0) * mul)));
    };
    S.__guildHooked = true;
  }

  function install() {
    if (!window.__QUEST__ || !window.__SAVE__) { setTimeout(install, 500); return; }
    load(); css(); badge(); hookExp(); refresh();
    window.__GUILD__ = {
      show, refresh, get name() { return g.name; }, get level() { return level(); },
      get buff() { return buffPct(); }, get rep() { return rep(); }, ready: true
    };
  }
  setTimeout(install, 1200);
})();
