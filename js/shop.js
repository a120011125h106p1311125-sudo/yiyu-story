/* =========================================================================
   SHOP · 商店與經濟（獨立模組）
   - 普隆德拉雜貨商人：買藥水、翅膀、基礎裝備
   - 回收背包中的多餘道具；金幣有實際用途
   ========================================================================= */
(function () {
  'use strict';
  if (window.__SHOP__) return;

  const PRICE = {
    redPot: 25, bluePot: 40, flyWing: 80, apple: 12, yfruit: 260,
    cap: 260, armor: 1300, sword: 900, woodshield: 620, cloak: 480, boots: 380,
    ring: 220, shortSword: 500, crown: 4800, devilWings: 1600,
    chronoStaff: 9000, katarBlood: 6200, holyKnuckle: 6200,
    cosCat: 350, cosUniform: 400, cosUmbrella: 500, cosWing: 600, cosClover: 300
  };
  const STOCK = [
    'redPot', 'bluePot', 'flyWing', 'apple', 'yfruit',
    'cap', 'armor', 'sword', 'woodshield', 'cloak', 'boots', 'ring',
    'shortSword', 'crown', 'devilWings'
  ];

  let root = null, ready = false, tab = 'buy';

  function toast(txt) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = txt;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('on'), 1700);
  }
  function p() { return window.__RO3__ && window.__RO3__.player; }
  function I() { return window.__ROITEM__; }
  function goldEl() { return document.getElementById('uiGold'); }
  function syncGold() {
    const el = goldEl();
    if (el && p()) el.textContent = p().gold;
  }
  // v45.5：城鎮聲望折扣（每日委託累積）
  function repMul() {
    try { return 1 - (window.__REP__ ? window.__REP__.discount() : 0); } catch (e) { return 1; }
  }
  function rawPrice(id) {
    if (PRICE[id]) return PRICE[id];
    const it = I() && I().ITEMS[id];
    if (!it) return 100;
    if (it.rarity === 'mythic') return 8000;
    if (it.rarity === 'epic') return 3000;
    if (it.rarity === 'rare') return 1200;
    return 100;
  }
  function price(id) { return Math.max(1, Math.floor(rawPrice(id) * repMul())); }
  function sellPrice(id) { return Math.max(1, Math.floor(rawPrice(id) * 0.4)); }
  function addItem(id, n) {
    const inv = I().INV;
    const s = inv.find((x) => x.id === id);
    if (s) s.n += n; else inv.push({ id, n });
    I().refresh();
  }
  function canSell(id) {
    try { return !(I().isWorn && I().isWorn(id)); } catch (e) { return true; }
  }

  /* ---------------- CSS ---------------- */
  function css() {
    if (document.getElementById('shopCSS')) return;
    const st = document.createElement('style');
    st.id = 'shopCSS';
    st.textContent = `
      #shopPanel{position:fixed;inset:0;z-index:151;display:none;align-items:center;justify-content:center;
        background:rgba(4,10,18,.62);backdrop-filter:blur(3px);font-family:"Microsoft YaHei",sans-serif}
      #shopPanel.on{display:flex}
      .sp-shell{width:min(660px,94vw);max-height:84vh;display:flex;flex-direction:column;
        background:linear-gradient(180deg,#18253a,#0e1724);border:1px solid rgba(140,200,220,.45);
        border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.6);color:#eaf2ff;overflow:hidden}
      .sp-head{display:flex;align-items:center;gap:10px;padding:13px 16px;
        background:linear-gradient(90deg,rgba(60,150,180,.22),rgba(30,52,80,.2));
        border-bottom:1px solid rgba(140,200,220,.22)}
      .sp-head b{font-size:15px;letter-spacing:2px;color:#dff4ff;flex:1}
      .sp-head em{font-size:11px;color:#ffd98a;font-style:normal}
      .sp-x{width:26px;height:26px;border-radius:7px;border:1px solid rgba(180,205,235,.3);
        background:rgba(30,50,75,.5);color:#dbe9fb;font-size:16px;cursor:pointer}
      .sp-tabs{display:flex;gap:6px;padding:10px 14px 0}
      .sp-tabs button{border:1px solid rgba(150,190,235,.28);background:rgba(24,42,64,.6);
        color:#bcd2ea;border-radius:7px 7px 0 0;padding:6px 16px;font-size:12px;cursor:pointer}
      .sp-tabs button.on{background:rgba(50,90,125,.75);color:#fff;border-color:rgba(150,210,235,.6)}
      .sp-body{padding:12px 14px 16px;overflow:auto}
      .sp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
      .sp-row{display:flex;align-items:center;gap:9px;padding:8px 9px;border-radius:8px;
        border:1px solid rgba(120,165,210,.2);background:rgba(20,36,56,.7)}
      .sp-row .ic{width:34px;height:34px;display:grid;place-items:center;border-radius:7px;
        background:rgba(10,20,32,.7);font-size:19px;flex:0 0 34px}
      .sp-row .nm{flex:1;min-width:0}
      .sp-row .nm b{display:block;font-size:12px;color:#eef7ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .sp-row .nm i{font-style:normal;font-size:10px;color:#8fa7c0}
      .sp-row .pr{font-size:11px;color:#ffd98a;white-space:nowrap}
      .sp-row button{border:1px solid rgba(120,210,160,.4);background:rgba(35,90,65,.55);
        color:#c9f3d4;border-radius:6px;padding:4px 9px;font-size:11px;cursor:pointer;white-space:nowrap}
      .sp-row button.sell{border-color:rgba(235,160,120,.4);background:rgba(100,55,35,.5);color:#ffd9c7}
      .sp-row button:disabled{opacity:.45;cursor:not-allowed}
      .sp-empty{padding:28px;text-align:center;color:#98abc4;font-size:12px}
      .sp-note{font-size:11px;color:#8fa7c0;padding:10px 2px 0;line-height:1.6}
      .sp-gold{color:#ffd98a;font-weight:700}
      @media (max-width:820px), (pointer:coarse){.sp-grid{grid-template-columns:1fr}}
    `;
    document.head.appendChild(st);
  }

  function ui() {
    if (root) return;
    css();
    root = document.createElement('div');
    root.id = 'shopPanel';
    root.innerHTML =
      '<div class="sp-shell">' +
      '  <div class="sp-head"><b>雜貨商人 · GENERAL STORE</b><em class="sp-g"></em><button class="sp-x">×</button></div>' +
      '  <div class="sp-tabs"><button data-t="buy">購買</button><button data-t="sell">出售</button></div>' +
      '  <div class="sp-body"></div>' +
      '</div>';
    document.body.appendChild(root);
    root.querySelector('.sp-x').addEventListener('click', close);
    root.addEventListener('click', (e) => { if (e.target === root) close(); });
    root.querySelectorAll('.sp-tabs button').forEach((b) => {
      b.addEventListener('click', () => { tab = b.dataset.t; paint(); });
    });
  }

  function open() {
    if (!ready) { toast('商店載入中…'); return; }
    ui();
    tab = 'buy';
    root.classList.add('on');
    paint();
  }
  function close() { if (root) root.classList.remove('on'); }

  function paint() {
    if (!root) return;
    const inv = I().INV;
    root.querySelector('.sp-g').textContent = '金幣 ' + (p() ? p().gold : 0) + ' z';
    root.querySelectorAll('.sp-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    const body = root.querySelector('.sp-body');
    if (tab === 'buy') {
      body.innerHTML = '<div class="sp-grid">' + STOCK.map((id) => {
        const it = I().ITEMS[id] || {};
        const pr = price(id);
        const can = p() && p().gold >= pr;
        return '<div class="sp-row"><span class="ic">' + (it.icon || '❔') + '</span>' +
          '<span class="nm"><b>' + (it.name || id) + '</b><i>' + (it.type || '道具') + '</i></span>' +
          '<span class="pr">' + pr + ' z</span>' +
          '<button data-buy="' + id + '"' + (can ? '' : ' disabled') + '>購買</button></div>';
      }).join('') + '</div>' +
        '<div class="sp-note">藥水與翅膀會直接放進背包；裝備可到 Alt+E 背包中穿上。金幣可透過打怪、委託與出售道具取得。</div>';
      body.querySelectorAll('[data-buy]').forEach((b) => {
        b.addEventListener('click', () => buy(b.dataset.buy));
      });
    } else {
      const list = inv.filter((s) => s.n > 0 && I().ITEMS[s.id]);
      if (!list.length) body.innerHTML = '<div class="sp-empty">背包裡沒有可出售的道具。</div>';
      else body.innerHTML = '<div class="sp-grid">' + list.map((s) => {
        const it = I().ITEMS[s.id] || {};
        const can = canSell(s.id);
        return '<div class="sp-row"><span class="ic">' + (it.icon || '❔') + '</span>' +
          '<span class="nm"><b>' + (it.name || s.id) + (s.n > 1 ? ' ×' + s.n : '') + '</b>' +
          '<i>' + (can ? '可出售' : '裝備中・不可出售') + '</i></span>' +
          '<span class="pr">' + sellPrice(s.id) + ' z</span>' +
          '<button class="sell" data-sell="' + s.id + '"' + (can ? '' : ' disabled') + '>出售</button></div>';
      }).join('') + '</div>' +
        '<div class="sp-note">出售價格為商店售價的 40%。裝備中的物品需先脫下才能出售。</div>';
      body.querySelectorAll('[data-sell]').forEach((b) => {
        b.addEventListener('click', () => sell(b.dataset.sell));
      });
    }
  }

  function buy(id) {
    const P = p();
    const pr = price(id);
    if (!P || P.gold < pr) { toast('金幣不足（需要 ' + pr + ' z）'); return; }
    P.gold -= pr;
    addItem(id, 1);
    syncGold();
    try { if (window.__AUDIO__ && window.__AUDIO__.ding) window.__AUDIO__.ding(); } catch (e) {}
    toast('購買 <b>' + (I().ITEMS[id] ? I().ITEMS[id].name : id) + '</b>　-' + pr + ' z');
    if (window.__SAVE__ && window.__SAVE__.auto) window.__SAVE__.auto(500);
    paint();
  }

  function sell(id) {
    const P = p();
    const inv = I().INV;
    const s = inv.find((x) => x.id === id);
    if (!s || !canSell(id)) { toast('此物品正在裝備中，請先脫下'); return; }
    const pr = sellPrice(id);
    s.n -= 1;
    if (s.n <= 0) {
      const k = inv.indexOf(s);
      if (k >= 0) inv.splice(k, 1);
    }
    P.gold += pr;
    I().refresh();
    syncGold();
    toast('出售 <b>' + (I().ITEMS[id] ? I().ITEMS[id].name : id) + '</b>　+' + pr + ' z');
    if (window.__SAVE__ && window.__SAVE__.auto) window.__SAVE__.auto(500);
    paint();
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root && root.classList.contains('on')) close();
  }, true);

  function install() {
    if (!window.__RO3__ || !window.__ROITEM__) { setTimeout(install, 400); return; }
    ready = true;
    window.__SHOP__.ready = true;
  }

  window.__SHOP__ = {
    ready: false, open, close, buy, sell, price, stock: STOCK, list: PRICE,
    paint() { if (root && root.classList.contains('on')) paint(); }
  };
  setTimeout(install, 600);
})();
