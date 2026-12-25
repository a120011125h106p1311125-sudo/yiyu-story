/* =========================================================================
   PETPLUS · 寵物捕捉與養成（v65.1）
   - 擊殺怪物有機率「馴服」，收入寵物欄（上限 8 隻）
   - 餵食升級：提升寵物攻擊、玩家掉落小幅加成
   - 出戰寵物會自動攻擊附近敵人（每 1.5 秒）
   - 存檔：roPet_v1
   ========================================================================= */
(function () {
  'use strict';
  if (window.__PETX__) return;

  const LS = 'roPet_v1';
  const MAXP = 8;
  const P = () => (window.__RO3__ ? window.__RO3__.player : null);
  const $ = (id) => document.getElementById(id);
  const num = (n) => (n | 0).toLocaleString('en-US');
  function toast(h, ms) {
    if (typeof window.__TOAST_FN__ === 'function') { try { return window.__TOAST_FN__(h, ms || 1700); } catch (e) {} }
  }
  function ls(d) { try { return JSON.parse(localStorage.getItem(LS) || 'null') || d; } catch (e) { return d; } }
  function save() { try { localStorage.setItem(LS, JSON.stringify(ST)); } catch (e) {} }

  const ST = ls({ v: 1, pets: [], act: -1, caught: 0, fed: 0 });

  function lvOf(p) { return p.lv || 1; }
  function atkOf(p) { var evo = Math.max(1, Math.min(3, (p && p.evo) | 0 || 1)); var em = evo === 3 ? 1.6 : evo === 2 ? 1.25 : 1; return Math.round((6 + lvOf(p) * 3.4) * (p.rare ? 1.6 : 1) * em); } /* v70.74 寵物進化倍率（storypet.js） */
  function expNeed(lv) { return 60 + lv * 40; }

  function css() {
    if (document.getElementById('egCss')) return;
    const s = document.createElement('style');
    s.id = 'egCss';
    s.textContent = `.eg{position:fixed;z-index:9997;display:none;flex-direction:column;border-radius:14px;overflow:hidden;
      background:linear-gradient(180deg,rgba(14,26,44,.985),rgba(9,16,28,.99));border:1px solid rgba(150,200,255,.3);
      box-shadow:0 22px 60px rgba(0,0,0,.62);color:#e6efff;font:500 13px/1.55 "Noto Sans TC",sans-serif}
      .eg.on{display:flex}.eg-h{display:flex;align-items:center;gap:8px;padding:11px 13px;
      background:linear-gradient(180deg,rgba(52,86,132,.55),rgba(24,40,64,.35));
      border-bottom:1px solid rgba(150,200,255,.22);font-weight:900}.eg-h em{font-style:normal;color:#ffd98a}
      .eg-h .eg-x{margin-left:auto;width:26px;height:26px;border-radius:7px;cursor:pointer;background:rgba(255,255,255,.07);
      border:1px solid rgba(160,200,255,.25);color:#d8e6ff;font-size:15px;line-height:1}
      .eg-b{padding:11px 13px;overflow:auto;max-height:min(62vh,470px)}
      .eg-row{display:flex;gap:9px;align-items:center;padding:9px 10px;margin-bottom:7px;border-radius:10px;
      background:rgba(255,255,255,.045);border:1px solid rgba(150,200,255,.16)}
      .eg-row b{color:#ffd98a}.eg-row .grow{flex:1;min-width:0}
      .eg-row small{display:block;color:#93a8c6;font-size:11.5px;font-weight:500}
      .eg-btn{padding:6px 12px;border-radius:8px;cursor:pointer;font-weight:800;font-size:12px;
      background:linear-gradient(180deg,#3f6ea8,#2b4d79);border:1px solid rgba(160,210,255,.42);color:#eaf4ff;white-space:nowrap}
      .eg-btn.gold{background:linear-gradient(180deg,#a5802e,#7a5c1c);border-color:rgba(255,215,130,.55);color:#fff4d2}
      .eg-btn.red{background:linear-gradient(180deg,#9c3c38,#6f2724);border-color:rgba(255,150,140,.5)}
      .eg-btn.off{opacity:.42;cursor:not-allowed}
      .eg-note{color:#93a8c6;font-size:11.5px;margin:2px 0 9px}
      .pet-av{width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;
      font-size:18px;background:radial-gradient(circle at 40% 35%,rgba(255,225,150,.35),rgba(60,90,140,.35));
      border:1px solid rgba(255,215,130,.35)}
      @media (max-width:620px){.eg{left:8px!important;right:8px!important;bottom:calc(12px + env(safe-area-inset-bottom))!important;
      top:auto!important;width:auto!important;transform:none!important}.eg-b{max-height:52vh}}`;
    document.head.appendChild(s);
  }

  function panel(id, title) {
    let el = $(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = 'eg';
      el.style.width = 'min(540px,94vw)';
      el.style.left = '50%';
      el.style.top = '50%';
      el.style.transform = 'translate(-50%,-50%)';
      document.body.appendChild(el);
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
    el.innerHTML = '<div class="eg-h"><em>' + title + '</em><button class="eg-x">×</button></div><div class="eg-b"></div>';
    el.querySelector('.eg-x').addEventListener('click', () => el.classList.remove('on'));
    return el;
  }

  const EMO = ['🐾', '🦊', '🐺', '🐦', '🦂', '🕷', '🐢', '🦇'];

  function paint() {
    css();
    ['egRep','egDif','egWB','colPanel'].forEach((id) => { const e = $(id); if (e) e.classList.remove('on'); });
    const el = panel('petPanel', '🐾 寵物・馴養所');
    const b = el.querySelector('.eg-b');
    const p = P();
    let h = '<div class="eg-row" style="background:rgba(255,215,130,.10);border-color:rgba(255,215,130,.35)">' +
      '<div class="grow"><b>已馴服 ' + ST.pets.length + ' / ' + MAXP + '</b>' +
      '<small>擊殺怪物有機會馴服；餵食可提升寵物等級與攻擊，出戰寵物會自動協戰</small></div></div>';
    if (!ST.pets.length) {
      h += '<div class="eg-note" style="padding:14px 4px">還沒有寵物。到野外打怪，擊殺時有約 9% 機率馴服，' +
        '稀有怪（精英）機率更高。</div>';
    }
    ST.pets.forEach((pt, i) => {
      const on = ST.act === i;
      const need = expNeed(lvOf(pt));
      h += '<div class="eg-row"><div class="pet-av">' + (pt.emo || '🐾') + '</div>' +
        '<div class="grow"><b>' + pt.cn + (pt.rare ? ' <span style="color:#ff9ad0">★稀有</span>' : '') + '</b>' +
        '<small>Lv.' + lvOf(pt) + '　攻擊 ' + atkOf(pt) + '　經驗 ' + (pt.exp | 0) + '/' + need +
        (on ? '　<span style="color:#8fe0a8">出戰中</span>' : '') + '</small></div>' +
        '<button class="eg-btn ' + (on ? 'off' : '') + '" data-act="go" data-i="' + i + '">' + (on ? '休息' : '出戰') + '</button>' +
        '<button class="eg-btn gold" data-act="feed" data-i="' + i + '">餵食 ' + (60 + lvOf(pt) * 40) + 'z</button>' +
        '<button class="eg-btn red" data-act="free" data-i="' + i + '">放生</button></div>';
    });
    h += '<div class="eg-note">提示：出戰寵物每 1.5 秒對附近敵人造成傷害，等級越高傷害越高。</div>';
    b.innerHTML = h;

    b.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = +btn.dataset.i, pt = ST.pets[i];
        if (!pt) return;
        const act = btn.dataset.act;
        if (act === 'go') {
          ST.act = (ST.act === i) ? -1 : i;
          save();
          toast(ST.act === i ? ('<b>' + pt.cn + '</b> 出戰！') : ('<b>' + pt.cn + '</b> 休息'), 1400);
          paint();
        } else if (act === 'feed') {
          if (!p) return;
          const c = 60 + lvOf(pt) * 40;
          if ((p.gold | 0) < c) { toast('金幣不足（需要 ' + c + ' z）'); return; }
          p.gold -= c; const g = $('uiGold'); if (g) g.textContent = p.gold;
          ST.fed = (ST.fed | 0) + 1;
          pt.exp = (pt.exp | 0) + Math.round(expNeed(lvOf(pt)) * 0.55);
          while (pt.exp >= expNeed(lvOf(pt)) && lvOf(pt) < 40) {
            pt.exp -= expNeed(lvOf(pt)); pt.lv = lvOf(pt) + 1;
            toast('<b>' + pt.cn + '</b> 升到 Lv.' + pt.lv + '！', 1600);
          }
          save();
          paint();
          if (window.__SAVE__) window.__SAVE__.auto(400);
        } else if (act === 'free') {
          ST.pets.splice(i, 1);
          if (ST.act === i) ST.act = -1;
          else if (ST.act > i) ST.act -= 1;
          save(); paint();
          toast('已放生 ' + pt.cn, 1200);
        }
      });
    });
    document.querySelectorAll('.eg.on').forEach((x) => { if (x !== el) x.classList.remove('on'); });
    el.classList.add('on');
  }

  /* ---- 捕捉 ---- */
  function onKill(m) {
    if (!m || !m.type) return;
    if (ST.pets.length >= MAXP) return;
    const DB = window.__MOBDB__;
    const d = DB && DB.get ? DB.get(m.type) : null;
    const cn = (d && d.cn) || m.type;
    const rare = !!(m.def && m.def.elite);
    // 同種同稀有度只收一隻，避免整欄重複
    if (ST.pets.some((x) => x.key === m.type && (x.rare ? 1 : 0) === (rare ? 1 : 0))) return;
    const p = Math.min(0.40, (rare ? 0.12 : 0.085) + Math.min(0.08, ST.caught * 0.005));
    if (Math.random() > p) return;
    const dup = ST.pets.filter((x) => x.key === m.type).length;
    ST.pets.push({
      key: m.type, cn: cn + (dup ? ' ②' : ''), lv: 1, exp: 0, rare: rare ? 1 : 0,
      emo: EMO[ST.pets.length % EMO.length], at: Date.now()
    });
    ST.caught = (ST.caught | 0) + 1;
    if (ST.act < 0) ST.act = ST.pets.length - 1;
    save();
    toast('<b style="color:#8fe0a8">馴服成功！</b> ' + cn + (rare ? '（稀有）' : '') + '　已收入寵物欄', 2400);
    if (window.__AUDIO__ && window.__AUDIO__.ding) { try { window.__AUDIO__.ding(); } catch (e) {} }
  }

  /* ---- 出戰寵物協戰 ---- */
  let tick = 0;
  function battle() {
    const i = ST.act, pt = ST.pets[i];
    if (!pt) return;
    const R = window.__RO3__, p = P();
    if (!R || !p || p.dead) return;
    const ms = R.G && R.G.monsters;
    if (!ms) return;
    let best = null, bd = 8.4;
    for (let k = 0; k < ms.length; k++) {
      const m = ms[k];
      if (m.dead) continue;
      const d = Math.hypot(m.pos.x - p.pos.x, m.pos.z - p.pos.z);
      if (d < bd) { bd = d; best = m; }
    }
    if (!best) return;
    const dmg = Math.round(atkOf(pt) * (0.85 + Math.random() * 0.4));
    try { R.hitMonster(best, dmg, { magic: true, kb: 0.3 }); } catch (e) {}
    try {
      const v = p.pos.clone(); v.set(best.pos.x, 2.2, best.pos.z);
      R.spawnNumber(v, dmg, 'pet');
    } catch (e) {}
    tick++;
    if (tick % 12 === 0) { pt.exp = (pt.exp | 0) + 6; if (pt.exp >= expNeed(lvOf(pt)) && lvOf(pt) < 40) { pt.exp = 0; pt.lv = lvOf(pt) + 1; save(); } }
  }

  window.__PETX__ = {
    ready: true, ver: 'v65.1', open: paint, onKill: onKill,
    list: () => ST.pets.slice(), active: () => ST.pets[ST.act] || null,
    state: ST, atk: (i) => atkOf(ST.pets[i] || { lv: 1 })
  };
  setTimeout(() => { setInterval(battle, 1500); }, 4000);
})();
