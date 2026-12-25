/* ================================================================== *
 *  SETBONUS · 套裝加成（裝備成長曲線後段）
 *  - 依實際穿戴的裝備件數計算套裝效果
 *  - 面板：Alt+G 或右下「套」按鈕
 *  - 只做數值加成，不改動裝備本身，存檔沿用裝備存檔
 * ================================================================== */
(function () {
  'use strict';
  if (window.__SETBONUS__) return;

  const SETS = [
    {
      id: 'shadow', name: '影子套裝', col: '#7d6bd8',
      ids: ['shHead', 'shArmor', 'shWeapon', 'shShield', 'shCloak', 'shBoots', 'shAcc1', 'shAcc2'],
      tiers: [
        { n: 2, txt: 'DEF +10%', s: { defPct: 0.10 } },
        { n: 4, txt: 'ATK / MATK +8%、MaxHP +6%', s: { atkPct: 0.08, matkPct: 0.08, hpPct: 0.06 } },
        { n: 6, txt: '爆擊 +4%', s: { crit: 0.04 } },
        { n: 8, txt: 'ATK / MATK +10%、MaxHP +8%', s: { atkPct: 0.10, matkPct: 0.10, hpPct: 0.08 } }
      ]
    },
    {
      id: 'chrono', name: '時空套裝', col: '#b06bd8',
      ids: ['chronoStaff', 'chronoCloak'],
      tiers: [
        { n: 2, txt: 'MATK +12%、詠唱時間 -10%', s: { matkPct: 0.12, castMul: 0.9 } }
      ]
    },
    {
      id: 'novice', name: '初心者套裝', col: '#6b9ad8',
      ids: ['cap', 'armor', 'sword', 'woodshield', 'boots', 'cloak'],
      tiers: [
        { n: 2, txt: 'DEF +5', s: { def: 5 } },
        { n: 4, txt: 'MaxHP +8%', s: { hpPct: 0.08 } },
        { n: 6, txt: 'ATK +6%', s: { atkPct: 0.06 } }
      ]
    },
    {
      id: 'costume', name: '節慶服飾', col: '#d88a6b',
      ids: ['cosCat', 'cosUniform', 'cosWand', 'cosUmbrella', 'cosWing', 'cosSlipper', 'cosClover', 'cosClock'],
      tiers: [
        { n: 2, txt: 'MaxSP +5%', s: { spPct: 0.05 } },
        { n: 4, txt: 'MaxHP +5%', s: { hpPct: 0.05 } },
        { n: 6, txt: '爆擊 +2%', s: { crit: 0.02 } }
      ]
    }
  ];

  const ITEMS = () => (window.__ROITEM__ && window.__ROITEM__.ITEMS) || null;
  const WORN = () => (window.__ROITEM__ && window.__ROITEM__.WORN) || null;

  /* 目前穿在身上的所有裝備 id（含服飾分頁） */
  function wornIds() {
    const W = WORN();
    const out = {};
    if (!W) return out;
    Object.keys(W).forEach((tab) => {
      const m = W[tab] || {};
      Object.keys(m).forEach((slot) => { if (m[slot]) out[m[slot]] = 1; });
    });
    return out;
  }

  function progress() {
    const worn = wornIds();
    return SETS.map((set) => {
      let c = 0;
      set.ids.forEach((id) => { if (worn[id]) c++; });
      const active = set.tiers.filter((t) => c >= t.n);
      return { id: set.id, name: set.name, col: set.col, have: c, total: set.ids.length, tiers: set.tiers, active };
    });
  }

  /* 給 __ROSTAT__.derived() 用的加成；沒有套裝就回 null，避免多算 */
  function stats() {
    const list = progress();
    let any = false;
    const o = { atkPct: 0, matkPct: 0, defPct: 0, hpPct: 0, spPct: 0, crit: 0, def: 0, castMul: 1 };
    list.forEach((s) => {
      s.active.forEach((t) => {
        any = true;
        const v = t.s;
        if (v.atkPct) o.atkPct += v.atkPct;
        if (v.matkPct) o.matkPct += v.matkPct;
        if (v.defPct) o.defPct += v.defPct;
        if (v.hpPct) o.hpPct += v.hpPct;
        if (v.spPct) o.spPct += v.spPct;
        if (v.crit) o.crit += v.crit;
        if (v.def) o.def += v.def;
        if (v.castMul) o.castMul *= v.castMul;
      });
    });
    if (!any) return null;
    return o;
  }

  /* ---------------- 面板 ---------------- */
  let root = null, bodyEl = null, openS = false;

  function css() {
    if (document.getElementById('setbCSS')) return;
    const st = document.createElement('style');
    st.id = 'setbCSS';
    st.textContent = `
    #setBtn{position:fixed;left:60px;bottom:160px;z-index:29;width:40px;height:40px;border-radius:50%;
      border:1px solid rgba(190,170,240,.6);background:rgba(20,16,40,.68);color:#e6dcff;font-size:15px;
      cursor:pointer;backdrop-filter:blur(4px)}
    #setBtn:hover{background:rgba(48,36,86,.86)}
    #setPanel{position:fixed;z-index:70;right:16px;top:50%;width:min(330px,92vw);max-height:min(560px,82vh);
      transform:translateY(-50%) scale(.96);opacity:0;pointer-events:none;display:flex;flex-direction:column;
      background:linear-gradient(180deg,#241c3a,#171128);border:1px solid #5b4a8e;border-radius:10px;
      box-shadow:0 18px 50px rgba(0,0,0,.6);color:#e8e0ff;font-family:"Microsoft YaHei",sans-serif;
      transition:opacity .16s ease,transform .16s ease;overflow:hidden}
    #setPanel.on{opacity:1;pointer-events:auto;transform:translateY(-50%) scale(1)}
    #setPanel .st-head{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid #4a3d73;
      background:linear-gradient(180deg,#332855,#241c3a)}
    #setPanel .st-head b{font-size:13.5px;letter-spacing:.1em;color:#e9d9ff}
    #setPanel .st-x{margin-left:auto;width:24px;height:24px;border:1px solid #6b5a9e;border-radius:5px;
      background:rgba(255,255,255,.06);color:#dcd0ff;cursor:pointer;line-height:1}
    #setPanel .st-body{overflow:auto;padding:10px 12px 14px}
    #setPanel .st-set{margin-bottom:12px;border-bottom:1px dashed #403460;padding-bottom:9px}
    #setPanel .st-set h5{margin:0 0 4px;font-size:12.5px;font-weight:600;display:flex;align-items:center;gap:6px}
    #setPanel .st-set h5 i{width:8px;height:8px;border-radius:2px;display:inline-block;transform:rotate(45deg)}
    #setPanel .st-set h5 em{margin-left:auto;font-style:normal;font-size:11px;color:#a99cd0;font-variant-numeric:tabular-nums}
    #setPanel .st-tier{font-size:11px;line-height:1.7;color:#8d80b3}
    #setPanel .st-tier.on{color:#ffe08a}
    #setPanel .st-tier b{color:#c9b8ff;font-weight:600;margin-right:4px}
    #setPanel .st-tier.on b{color:#ffe08a}
    #setPanel .st-foot{padding:6px 12px;border-top:1px solid #4a3d73;font-size:10.5px;color:#9a8dc0;background:#1d1733}
    @media (max-width:620px){
      #setBtn{left:60px;bottom:174px;width:34px;height:34px;font-size:13px}
      #setPanel{right:8px;width:76vw}
    }`;
    document.head.appendChild(st);
  }

  function build() {
    root = document.createElement('div');
    root.id = 'setPanel';
    root.innerHTML = '<div class="st-head"><b>套裝加成</b><button class="st-x">×</button></div>' +
      '<div class="st-body"></div>' +
      '<div class="st-foot">穿上同套裝的裝備即自動生效 · Alt+G</div>';
    document.body.appendChild(root);
    bodyEl = root.querySelector('.st-body');
    root.querySelector('.st-x').addEventListener('click', close);
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  function render() {
    if (!bodyEl) return;
    const list = progress();
    bodyEl.innerHTML = list.map((s) => {
      const tiers = s.tiers.map((t) => {
        const on = s.have >= t.n;
        return '<div class="st-tier' + (on ? ' on' : '') + '"><b>' + t.n + ' 件</b>' + t.txt + '</div>';
      }).join('');
      return '<div class="st-set"><h5><i style="background:' + s.col + '"></i>' + s.name +
        '<em>' + s.have + ' / ' + s.total + '</em></h5>' + tiers + '</div>';
    }).join('');
  }

  function open() {
    css(); paintBtn();
    if (!root) build();
    openS = true; root.classList.add('on'); render();
  }
  function close() { openS = false; if (root) root.classList.remove('on'); }
  function toggle() { if (openS) close(); else open(); }

  function paintBtn() {
    if (document.getElementById('setBtn')) return;
    const b = document.createElement('button');
    b.id = 'setBtn';
    b.title = '套裝加成（Alt+G）';
    b.textContent = '套';
    document.body.appendChild(b);
    b.addEventListener('click', toggle);
    window.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'g' || e.key === 'G' || e.code === 'KeyG')) {
        e.preventDefault(); e.stopPropagation(); toggle();
      }
    }, true);
  }

  /* 換裝後若面板開著就跟著更新 */
  let lastSig = '';
  function watch() {
    const sig = JSON.stringify(progress().map((s) => s.have));
    if (sig !== lastSig) {
      lastSig = sig;
      if (openS) render();
    }
  }

  window.__SETBONUS__ = { stats, progress, open, close, toggle, render, sets: SETS };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { css(); paintBtn(); });
  } else { css(); paintBtn(); }
  setInterval(watch, 900);
})();
