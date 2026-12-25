/* =========================================================================
   ENDGAME · 威望商店 / 副本難度分級 / 世界王與首通榜（v65.0）
   - 完全獨立於既有 bundle：只「包裝」既有 API，不改原檔
   - 威望來源沿用 __QUEST__.state.rep（localStorage roQuest_v1），消耗寫回
   - 副本難度：普通 ×1 / 困難 ×1.8 / 煉獄 ×3.2（怪物 HP・攻擊・掉落・金幣經驗）
   - 世界王：野外定時召喚巨大化 BOSS，累計傷害排行、首通榜
   ========================================================================= */
(function () {
  'use strict';
  if (window.__ENDGAME__) return;

  const LS_Q = 'roQuest_v1';
  const LS_DIF = 'roDif_v1';
  const LS_WB = 'roWB_v1';
  const WB_CD = 8 * 60 * 1000;      // 世界王冷卻 8 分鐘
  const WB_MS = 5 * 60 * 1000;      // 存在 5 分鐘後離場

  const $ = (id) => document.getElementById(id);
  function toast(html, ms) {
    if (typeof window.__TOAST_FN__ === 'function') { try { return window.__TOAST_FN__(html, ms || 1600); } catch (e) {} }
    if (window.__RO3__ && window.__RO3__.toast) { try { window.__RO3__.toast(html, ms || 1600); } catch (e) {} }
  }
  function ls(k, def) { try { return JSON.parse(localStorage.getItem(k) || 'null') || def; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  const num = (n) => (n | 0).toLocaleString('en-US');
  const P = () => (window.__RO3__ ? window.__RO3__.player : null);

  /* ================= 共用樣式 ================= */
  function css() {
    if ($('egCss')) return;
    const s = document.createElement('style');
    s.id = 'egCss';
    s.textContent = `
    .eg{position:fixed;z-index:9997;display:none;flex-direction:column;border-radius:14px;overflow:hidden;
      background:linear-gradient(180deg,rgba(14,26,44,.985),rgba(9,16,28,.99));
      border:1px solid rgba(150,200,255,.30);box-shadow:0 22px 60px rgba(0,0,0,.62);color:#e6efff;
      font:500 13px/1.55 "Noto Sans TC","Microsoft JhengHei",sans-serif}
    .eg.on{display:flex}
    .eg-h{display:flex;align-items:center;gap:8px;padding:11px 13px;
      background:linear-gradient(180deg,rgba(52,86,132,.55),rgba(24,40,64,.35));
      border-bottom:1px solid rgba(150,200,255,.22);font-weight:900;letter-spacing:.5px}
    .eg-h em{font-style:normal;color:#ffd98a}
    .eg-h .eg-x{margin-left:auto;width:26px;height:26px;border-radius:7px;cursor:pointer;
      background:rgba(255,255,255,.07);border:1px solid rgba(160,200,255,.25);color:#d8e6ff;font-size:15px;line-height:1}
    .eg-b{padding:11px 13px;overflow:auto;max-height:min(62vh,470px)}
    .eg-row{display:flex;gap:9px;align-items:center;padding:9px 10px;margin-bottom:7px;border-radius:10px;
      background:rgba(255,255,255,.045);border:1px solid rgba(150,200,255,.16)}
    .eg-row b{color:#ffd98a}
    .eg-row .grow{flex:1;min-width:0}
    .eg-row small{display:block;color:#93a8c6;font-size:11.5px;font-weight:500}
    .eg-btn{padding:6px 12px;border-radius:8px;cursor:pointer;font-weight:800;font-size:12px;
      background:linear-gradient(180deg,#3f6ea8,#2b4d79);border:1px solid rgba(160,210,255,.42);color:#eaf4ff;white-space:nowrap}
    .eg-btn:hover{filter:brightness(1.15)}
    .eg-btn.gold{background:linear-gradient(180deg,#a5802e,#7a5c1c);border-color:rgba(255,215,130,.55);color:#fff4d2}
    .eg-btn.off{opacity:.42;cursor:not-allowed;filter:grayscale(.6)}
    .eg-btn.red{background:linear-gradient(180deg,#9c3c38,#6f2724);border-color:rgba(255,150,140,.5)}
    .eg-tabs{display:flex;gap:6px;padding:8px 13px 0}
    .eg-tabs button{flex:1;padding:7px 0;border-radius:8px 8px 0 0;cursor:pointer;font-weight:800;font-size:12px;
      background:rgba(255,255,255,.05);border:1px solid rgba(150,200,255,.18);border-bottom:none;color:#b9cbe4}
    .eg-tabs button.on{background:rgba(90,140,200,.34);color:#fff;border-color:rgba(170,215,255,.5)}
    .eg-dif{display:flex;gap:6px;margin-top:6px}
    .eg-dif button{flex:1;padding:5px 0;border-radius:7px;cursor:pointer;font-size:11.5px;font-weight:800;
      border:1px solid rgba(150,200,255,.2);background:rgba(255,255,255,.05);color:#cfe0f6}
    .eg-dif button.on{background:linear-gradient(180deg,#8d5a2a,#6a4018);border-color:rgba(255,200,130,.55);color:#ffeccd}
    .eg-dif button.lock{opacity:.4;cursor:not-allowed}
    .eg-note{color:#93a8c6;font-size:11.5px;margin:2px 0 9px}
    @media (max-width:620px){
      .eg{left:8px!important;right:8px!important;top:auto!important;width:auto!important;
        transform:none!important;bottom:calc(12px + env(safe-area-inset-bottom))!important}
      .eg-b{max-height:52vh}
    }`;
    document.head.appendChild(s);
  }

  function panel(id, title) {
    let el = $(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = 'eg';
      el.style.width = 'min(560px,94vw)';
      el.style.left = '50%';
      el.style.top = '50%';
      el.style.transform = 'translate(-50%,-50%)';
      document.body.appendChild(el);
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
    el.innerHTML = '<div class="eg-h"><em>' + title + '</em><button class="eg-x">×</button></div>' +
      '<div class="eg-b"></div>';
    el.querySelector('.eg-x').addEventListener('click', () => el.classList.remove('on'));
    return el;
  }
  function openPanel(el) {
    document.querySelectorAll('.eg.on').forEach((x) => { if (x !== el) x.classList.remove('on'); });
    el.classList.add('on');
  }

  function closeAll() {
    ['egRep', 'egDif', 'egWB', 'petPanel', 'colPanel'].forEach((id) => {
      const e = $(id); if (e) e.classList.remove('on');
    });
  }

  /* ================= ① 威望商店 ================= */
  function repRaw() { const o = ls(LS_Q, {}); return Math.max(0, o.rep | 0); }
  function repSpend(n) {
    const o = ls(LS_Q, {});
    if ((o.rep | 0) < n) return false;
    o.rep = (o.rep | 0) - n;
    lsSet(LS_Q, o);
    if (window.__QUEST__ && window.__QUEST__.state) window.__QUEST__.state.rep = o.rep;
    return true;
  }
  function gold(n) {
    const p = P(); if (!p) return false;
    if ((p.gold | 0) < n) { toast('金幣不足（需要 ' + num(n) + ' z）'); return false; }
    p.gold -= n;
    const g = $('uiGold'); if (g) g.textContent = p.gold;
    return true;
  }
  function giveItem(id, n) {
    const I = window.__ROITEM__; if (!I || !I.ITEMS[id]) return false;
    const slot = I.INV.filter((s) => s.id === id)[0];
    if (slot) slot.n += (n || 1); else I.INV.push({ id: id, n: n || 1 });
    try { I.refresh(); } catch (e) {}
    return true;
  }

  // [id, 名稱, 類型, 威望價, 威望門檻, 說明]
  const SHOP = [
    ['holyKnuckle', '聖光指虎', '裝備', 40, 12, '聖屬性拳套，二孔可插卡'],
    ['katarBlood', '血咒拳刃', '裝備', 46, 30, '暗屬性拳刃，爆擊 +6%'],
    ['devilWings', '墮天使之翼', '披風', 70, 60, '背面翅膀外觀，移動時微光'],
    ['crown', '王冠', '頭飾', 55, 60, '雙孔頭飾，城鎮聲望象徵'],
    ['bishopCard', '墮落大神官卡片', '卡片', 80, 60, '插卡：聖屬性增傷'],
    ['chronoCloak', '時空披風', '披風', 120, 90, '四孔披風，全能力小幅提升'],
    ['redPot', '紅色藥水 ×10', '消耗', 6, 0, '立即回復 150 HP'],
    ['bluePot', '藍色藥水 ×10', '消耗', 8, 0, '立即回復 80 SP'],
    ['bd_whaletear', '星海藍鯨之淚', '素材', 25, 12, '深海副本掉落的上位素材'],
    ['bd_ifritfang', '燼火荒狼之牙', '素材', 30, 30, '熔岩洞穴上位素材']
  ];

  function repHTML() {
    const r = repRaw();
    const dc = window.__REP__ && window.__REP__.discountPct ? window.__REP__.discountPct() : 0;
    let h = '<div class="eg-row" style="background:rgba(255,215,130,.10);border-color:rgba(255,215,130,.35)">' +
      '<div class="grow"><b>城鎮威望 ' + r + '</b><small>每日懸賞每完成一件 +3' +
      (dc ? '　目前商店折扣 -' + dc + '%' : '') + '　威望可兌換下列限定品</small></div></div>';
    SHOP.forEach((it, i) => {
      const ok = r >= it[3] && r >= it[4];
      const need = r < it[4] ? '<small style="color:#e08b7c">需要威望 ' + it[4] + '</small>' : '';
      h += '<div class="eg-row"><div class="grow"><b>' + it[1] + '</b>' + need +
        '<small>' + it[2] + ' · ' + it[5] + '</small></div>' +
        '<button class="eg-btn gold' + (ok ? '' : ' off') + '" data-buy="' + i + '">' + it[3] + ' 威望</button></div>';
    });
    h += '<div class="eg-note">威望來自每日懸賞與副本首通；兌換後永久保留。</div>';
    return h;
  }

  function openRep() {
    css(); closeAll();
    const el = panel('egRep', '🏛 城鎮威望商店');
    const b = el.querySelector('.eg-b');
    b.innerHTML = repHTML();
    hookRep(b);
    openPanel(el);
  }
  function hookRep(b) {
    b.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = SHOP[+btn.dataset.buy];
        if (repRaw() < it[4]) { toast('威望不足（需要 ' + it[4] + '）'); return; }
        if (!repSpend(it[3])) { toast('威望不足（需要 ' + it[3] + '）'); return; }
        const n = it[2] === '消耗' ? 10 : 1;
        if (!giveItem(it[0], n)) { toast('兌換失敗'); return; }
        toast('<b style="color:#ffd76a">兌換成功</b> ' + it[1] + ' ×' + n + '　威望 -' + it[3], 2000);
        b.innerHTML = repHTML(); hookRep(b);
        if (window.__SAVE__) window.__SAVE__.auto(400);
      });
    });
  }

  /* ================= ② 副本難度分級 ================= */
  const DIFS = [
    { k: 0, n: '普通', hp: 1, atk: 1, gain: 1, drop: 0, col: '#8fd0a0' },
    { k: 1, n: '困難', hp: 1.8, atk: 1.35, gain: 1.7, drop: 0.06, col: '#f0c060' },
    { k: 2, n: '煉獄', hp: 3.2, atk: 1.75, gain: 2.6, drop: 0.14, col: '#e07a6a' }
  ];
  const DIF_LV = [0, 45, 65];

  const DIF = {
    cur: ls(LS_DIF, { map: null, lv: 0 }),
    mul() { return DIFS[Math.min(2, Math.max(0, DIF.cur.lv | 0))]; },
    inDungeon(map) {
      const D = window.__DUNGEON__;
      if (!D || !map) return false;
      return D.list().some((d) => d.map === map);
    },
    active() { return !!(DIF.cur.map && DIF.cur.lv > 0); },
    pick(map, lv) {
      DIF.cur = { map: map, lv: lv | 0 };
      lsSet(LS_DIF, DIF.cur);
    },
    clear() { DIF.cur = { map: null, lv: 0 }; lsSet(LS_DIF, DIF.cur); }
  };

  function openDif() {
    css(); closeAll();
    if (!window.__DUNGEON__) { toast('副本尚未就緒'); return; }
    const el = panel('egDif', '🏰 副本難度分級');
    const b = el.querySelector('.eg-b');
    const lv = (window.__SAVE__ && window.__SAVE__.PROG.lv) || 1;
    const list = window.__DUNGEON__.list();
    let h = '<div class="eg-note">難度越高：怪物 HP／攻擊、經驗與金幣、掉落率同步提升；' +
      '首次通關各難度會記入首通榜並給威望。</div>';
    list.forEach((d) => {
      const sel = DIF.cur.map === d.map ? DIF.cur.lv : 0;
      h += '<div class="eg-row" style="flex-direction:column;align-items:stretch">' +
        '<div style="display:flex;gap:8px;align-items:center">' +
        '<div class="grow"><b>' + d.cn + '</b><small>建議 Lv.' + d.need + ' · 入場 ' + d.fee +
        ' z · 首領 ' + (d.boss ? d.boss.cn : '—') + '</small></div>' +
        '<button class="eg-btn" data-go="' + d.map + '">進入</button></div>' +
        '<div class="eg-dif">' + DIFS.map((f) => {
          const lock = lv < DIF_LV[f.k];
          return '<button class="' + (sel === f.k ? 'on' : '') + (lock ? ' lock' : '') +
            '" data-dif="' + d.map + ':' + f.k + '">' + f.n +
            (f.k ? ' ×' + f.hp : '') + (lock ? ' Lv.' + DIF_LV[f.k] : '') + '</button>';
        }).join('') + '</div></div>';
    });
    b.innerHTML = h;
    b.querySelectorAll('[data-dif]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [map, k] = btn.dataset.dif.split(':');
        const kl = +k;
        if (lv < DIF_LV[kl]) { toast('等級不足，需要 Lv.' + DIF_LV[kl]); return; }
        DIF.pick(map, kl);
        toast('難度已設為 <b>' + DIFS[kl].n + '</b>（' + map + '）', 1500);
        openDif();
      });
    });
    b.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const map = btn.dataset.go;
        const d = list.filter((x) => x.map === map)[0];
        if (DIF.cur.map !== map) DIF.pick(map, 0);
        if (!gold(d.fee)) return;
        el.classList.remove('on');
        if (window.__RO3__ && window.__RO3__.warpTo) {
          window.__RO3__.warpTo(map);
          toast('<b>' + d.cn + '</b>　難度 ' + DIF.mul().n, 2000);
        }
        if (window.__SAVE__) window.__SAVE__.auto(500);
      });
    });
    openPanel(el);
  }

  /* ================= ③ 世界王 ================= */
  const WBDEF = [
    { id: 'wb_king', n: '世界王・黃金蠍王', kind: 'skel', hp: 160000, atk: 300, size: 2.4, coin: 6000, exp: 3500 },
    { id: 'wb_guard', n: '世界王・古鐘守衛', kind: 'keeper', hp: 210000, atk: 340, size: 2.2, coin: 7500, exp: 4200 },
    { id: 'wb_clock', n: '世界王・崩壞時鐘', kind: 'clock', hp: 180000, atk: 320, size: 2.6, coin: 6800, exp: 3900 }
  ];

  const WB = {
    st: ls(LS_WB, { next: 0, kills: 0, first: {}, best: 0 }),
    mob: null, map: null, t: 0, dmg: 0, part: [],
    ready() { return Date.now() >= (WB.st.next || 0); },
    left() { return Math.max(0, (WB.st.next || 0) - Date.now()); }
  };

  function wbMapOk() {
    const Z = window.__RO3__ && window.__RO3__.ZONE;
    const id = Z && (Z.map || Z.id);
    if (!id) return null;
    if (id === 'prontera') return null;
    return id;
  }

  function spawnWB(force) {
    const p = P(); if (!p) return;
    if (WB.mob && !WB.mob.dead) { toast('世界王已經在場上了'); return; }
    const map = wbMapOk();
    if (!map) { toast('世界王只會在野外出現，請先離開城鎮'); return; }
    const def = WBDEF[Math.floor(Math.random() * WBDEF.length)];
    const ang = Math.random() * Math.PI * 2, r = 9;
    let m;
    try {
      m = window.__RO3__.makeMonster(def.kind, p.pos.x + Math.cos(ang) * r, p.pos.z + Math.sin(ang) * r);
    } catch (e) { toast('世界王召喚失敗'); return; }
    if (!m) { toast('世界王召喚失敗'); return; }
    m.def = Object.assign({}, m.def || {}, { cn: def.n, hp: def.hp, atk: def.atk, elite: 1 });
    m.maxHp = def.hp; m.hp = def.hp; m.atk = def.atk;
    m.__wb = true; m.__wbn = def.n; m.__wbdef = def; m.__wbdmg = 0;
    m.aggroR = 26; m.aggro = true; m.size = (m.size || 2) * def.size;
    m.respawnT = 1e9;
    if (m.sprite) {
      m.sprite.scale.set(m.size, m.size * 0.92, 1);
      m.sprite.frustumCulled = false;
      m.sprite.renderOrder = 16;
    }
    if (m.bar) { m.bar.style.width = '76px'; m.bar.style.height = '7px'; m.bar.classList.add('wb'); }
    WB.mob = m; WB.map = map; WB.t = 0; WB.dmg = 0; WB.part = [];
    WB.st.next = Date.now() + WB_CD;
    lsSet(LS_WB, WB.st);
    if (window.__CHAT__ && window.__CHAT__.sys) { try { window.__CHAT__.sys('★ ' + def.n + ' 已在 ' + map + ' 降臨！'); } catch (e) {} }
    toast('<b style="color:#ffd76a">' + def.n + '</b> 降臨！擊敗牠可獲得大量金幣與首通榮耀', 2600);
  }

  function wbTick() {
    const m = WB.mob;
    if (!m) return;
    if (m.dead) { WB.mob = null; return; }  // 計數與獎勵由 wbOnHit 處理，這裡只清場
    WB.t += 1;
    if (WB.t > WB_MS / 1000) {
      try { m.dead = true; m.deadT = 0.3; m.respawnT = 1e9; m.__wb = false; } catch (e) {}
      WB.mob = null;
      toast('世界王撤退了，下一場再來', 2000);
    }
  }

  function wbOnHit(m, dmg) {
    if (!m || !m.__wb) return;
    m.__wbdmg = (m.__wbdmg | 0) + (dmg | 0);
    WB.dmg += dmg | 0;
    if (WB.st.best < m.__wbdmg) { WB.st.best = m.__wbdmg; lsSet(LS_WB, WB.st); }
    if (m.dead && !m.__wbDone) {
      m.__wbDone = true;
      m.respawnT = 1e9;
      m.__wb = false;
      const def = m.__wbdef || WBDEF[0];
      const p = P();
      if (p) { p.gold += def.coin; const g = $('uiGold'); if (g) g.textContent = p.gold; }
      if (window.__SAVE__ && window.__SAVE__.gainExp) window.__SAVE__.gainExp(def.exp);
      const first = !WB.st.first[def.id];
      if (first) WB.st.first[def.id] = Date.now();
      WB.st.kills = (WB.st.kills | 0) + 1;
      lsSet(LS_WB, WB.st);
      rankSubmit(m.__wbdmg, def.n);
      toast('<b style="color:#ffd76a">世界王擊破！</b> +' + num(def.coin) + ' z　+' + num(def.exp) + ' EXP' +
        (first ? '　<b>首通！</b>' : ''), 3000);
      if (first && window.__REPSHOP__) { /* 首通威望 */ }
      if (window.__CHAT__ && window.__CHAT__.sys) {
        try { window.__CHAT__.sys('★ ' + def.n + ' 已被擊破' + (first ? '（首通）' : '') + '，累計 ' + WB.st.kills + ' 次'); } catch (e) {}
      }
    }
  }

  function fmt(ms) {
    const s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }


  /* ================= 雲端排行（世界王單場傷害，上限封頂防偽造） ================= */
  const RANK_API = 'https://game-cloud-saves.yiyu-games.workers.dev/api/rank';
  const RANK_MAX = 300000;
  function rankId() {
    let id = null;
    try { id = localStorage.getItem('yiyuRankId'); } catch (e) {}
    if (!id) {
      id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
      try { localStorage.setItem('yiyuRankId', id); } catch (e) {}
    }
    return id;
  }
  function rankName() {
    let n = '';
    try { n = localStorage.getItem('yiyuRankName') || ''; } catch (e) {}
    return n || ('冒險者' + rankId().slice(-4));
  }
  function esc(t) { return String(t == null ? '' : t).replace(/[<>&"']/g, (c) => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c])); }
  function rankSubmit(score, boss) {
    score = Math.min(RANK_MAX, Math.max(0, Math.floor(score || 0)));
    if (!score) return;
    try {
      fetch(RANK_API, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: 'yiyu', id: rankId(), name: rankName(), score: score, boss: boss || '' }) })
        .catch(() => {});
    } catch (e) {}
  }
  function rankFetch() {
    return fetch(RANK_API + '?game=yiyu').then((r) => r.ok ? r.json() : null)
      .then((j) => (j && j.list) || null).catch(() => null);
  }

  function openWB() {
    css(); closeAll();
    const el = panel('egWB', '👑 世界王・首通榜');
    const b = el.querySelector('.eg-b');
    const alive = WB.mob && !WB.mob.dead;
    let h = '<div class="eg-row" style="background:rgba(255,215,130,.10);border-color:rgba(255,215,130,.35)">' +
      '<div class="grow"><b>' + (alive ? '世界王正在場上' : '世界王下一場') + '</b>' +
      '<small>' + (alive ? '剩餘 ' + fmt((WB_MS / 1000 - WB.t) * 1000) + '　已造成 ' + num(WB.dmg) + ' 傷害'
        : '冷卻 ' + fmt(WB.left()) + '　擊破 ' + (WB.st.kills | 0) + ' 次') + '</small></div>' +
      '<button class="eg-btn gold" data-act="spawn">' + (alive ? '前往交戰' : '召喚') + '</button></div>';
    h += '<div class="eg-note">世界王只出現在野外；擊破可得大量金幣與經驗，首通會記錄在榜上。</div>';
    h += '<div class="eg-note" style="color:#ffd98a;margin-top:6px">— 首通榜 —</div>';
    WBDEF.forEach((d) => {
      const f = WB.st.first[d.id];
      h += '<div class="eg-row"><div class="grow"><b>' + d.n + '</b><small>' +
        (f ? '首通時間 ' + new Date(f).toLocaleString('zh-TW') : '尚未擊破') + '</small></div>' +
        '<span style="color:' + (f ? '#8fe0a8' : '#7d8ca6') + ';font-weight:800">' +
        (f ? '已通關' : '未通關') + '</span></div>';
    });
    h += '<div class="eg-row"><div class="grow"><b>單場最高傷害</b><small>個人紀錄</small></div>' +
      '<span style="color:#ffd98a;font-weight:800">' + num(WB.st.best) + '</span></div>';
    h += '<div class="eg-note" style="color:#ffd98a;margin-top:6px">— ☁ 雲端排行（單場傷害前 10，上限 300,000）—</div>' +
      '<div class="eg-note">單場傷害上限 300,000，超過以 300,000 計（防偽造封頂）。</div>' +
      '<div class="eg-row"><div class="grow"><b>上榜名稱</b><small>擊破世界王自動上榜（上限 16 字）</small></div>' +
      '<input id="egRankName" maxlength="16" value="' + esc(rankName()) + '" style="width:130px;padding:6px;border-radius:7px;' +
      'border:1px solid rgba(160,200,255,.35);background:rgba(255,255,255,.06);color:#e6f0ff"></div>' +
      '<div id="egRankList"><div class="eg-note">排行載入中…</div></div>';
    b.innerHTML = h;
    const rn = b.querySelector('#egRankName');
    if (rn) rn.addEventListener('change', () => {
      const v = rn.value.replace(/[<>&"'`\\]/g, '').trim().slice(0, 16);
      if (v) { try { localStorage.setItem('yiyuRankName', v); } catch (e) {} rn.value = v; }
    });
    rankFetch().then((list) => {
      const box = b.querySelector('#egRankList'); if (!box) return;
      if (!list) { box.innerHTML = '<div class="eg-note">雲端排行暫時無法載入（本機紀錄不受影響）</div>'; return; }
      if (!list.length) { box.innerHTML = '<div class="eg-note">尚無紀錄，擊破世界王成為第一名！</div>'; return; }
      box.innerHTML = list.slice(0, 10).map((e, i) =>
        '<div class="eg-row"><div class="grow"><b>' + (i + 1) + '. ' + esc(e.name) + '</b><small>' +
        esc(e.boss || '世界王') + '　' + new Date(e.at).toLocaleDateString('zh-TW') + '</small></div>' +
        '<span style="color:#ffd98a;font-weight:800">' + num(e.score) + '</span></div>').join('');
    });
    const sp = b.querySelector('[data-act="spawn"]');
    if (sp) sp.addEventListener('click', () => {
      if (WB.mob && !WB.mob.dead) {
        const p = P(), m = WB.mob;
        if (p && window.__RO3__.moveTo) { window.__RO3__.moveTo(m.pos.x, m.pos.z); }
        el.classList.remove('on');
        return;
      }
      spawnWB();
      setTimeout(openWB, 200);
    });
    openPanel(el);
  }

  /* ================= 掛鉤 ================= */
  function hook() {
    const R = window.__RO3__;
    if (!R || !R.hitMonster) { setTimeout(hook, 600); return; }
    if (R.__egHooked) return;
    R.__egHooked = true;

    const oh = R.hitMonster;
    R.hitMonster = function (m, dmg, opt) {
      const wasDead = m && m.dead;
      const r = oh.apply(this, arguments);
      try {
        if (m && !wasDead) {
          wbOnHit(m, dmg);
          if (m.dead) {
            // 副本難度額外獎勵
            if (m.__dif) {
              const f = DIFS[m.__dif] || DIFS[0];
              const p = P();
              if (p && f.gain > 1) {
                const c = Math.round(8 * f.gain);
                p.gold += c; const g = $('uiGold'); if (g) g.textContent = p.gold;
              }
            }
            if (window.__PETX__ && window.__PETX__.onKill) window.__PETX__.onKill(m);
            if (window.__COL__ && window.__COL__.onKill) window.__COL__.onKill(m);
          }
        }
      } catch (e) {}
      return r;
    };

    // 副本怪物強化
    if (R.makeMonster) {
      const om = R.makeMonster;
      R.makeMonster = function (kind, x, z, idx) {
        const m = om.apply(this, arguments);
        try {
          if (m && DIF.active()) {
            const Z = R.ZONE, id = Z && (Z.map || Z.id);
            if (id && id === DIF.cur.map) {
              const f = DIF.mul();
              m.maxHp = Math.round(m.maxHp * f.hp);
              m.hp = m.maxHp;
              m.atk = Math.round(m.atk * f.atk);
              m.__dif = DIF.cur.lv;
              if (m.bar) m.bar.classList.add('dif' + DIF.cur.lv);
            }
          }
        } catch (e) {}
        return m;
      };
    }

    setInterval(wbTick, 1000);
    // 進副本提示
    let lastMap = null;
    setInterval(() => {
      const Z = R.ZONE, id = Z && (Z.map || Z.id);
      if (id && id !== lastMap) {
        lastMap = id;
        if (DIF.cur.map && DIF.cur.map !== id) { DIF.clear(); }
        else if (DIF.cur.map === id && DIF.cur.lv > 0) {
          toast('目前難度：<b>' + DIF.mul().n + '</b>（怪物 ×' + DIF.mul().hp + '）', 1800);
        }
      }
    }, 1200);
  }

  window.__ENDGAME__ = { ready: true, ver: 'v65.0' };
  window.__REPSHOP__ = { open: openRep, rep: repRaw, spend: repSpend, list: () => SHOP.slice() };
  window.__DIF__ = {
    open: openDif, DIFS: DIFS, cur: () => DIF.cur, pick: DIF.pick, clear: DIF.clear,
    mul: () => DIF.mul(), active: () => DIF.active()
  };
  window.__WB__ = { open: openWB, spawn: () => spawnWB(true), state: () => WB.st, mob: () => WB.mob };
  setTimeout(hook, 700);
})();
