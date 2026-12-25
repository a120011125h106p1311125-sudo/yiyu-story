/* ================================================================== *
 *  BOUNTY · 懸賞所 v56.2（每日／每張地圖 3 件討伐懸賞 ＋ 懸賞幣兌換）
 *  - 依當前地圖的原生怪物表自動生成 3 件懸賞（不用另備美術）
 *  - 星級 ★1~★3 依怪物強度決定，星越高金幣／經驗／懸賞幣越多
 *  - 進度即時累計（擊殺掛鉤由 app.js 呼叫 __BOUNTY__.onKill）
 *  - 領取後拿金幣＋經驗＋懸賞幣；懸賞幣可在同一面板兌換道具
 *  - 換日或換地圖自動刷新任務，但已領的懸賞幣不會消失
 *  - 對外：window.__BOUNTY__ {open, close, toggle, tasks, state, coins, redeem, onKill, reset}
 * ================================================================== */
(function () {
  'use strict';
  if (window.__BOUNTY__) return;

  var KEY = 'roBounty_v1';
  var COIN_KEY = 'roBountyCoin_v1';
  var card = null, chip = null, open = false, lastZone = '', spinT = 0, showTable = false;

  var SHOP = [
    { id: 'redPot', n: 5, cost: 2, limit: 5, name: '紅色藥水 ×5' },
    { id: 'bluePot', n: 3, cost: 2, limit: 3, name: '藍色藥水 ×3' },
    { id: 'flyWing', n: 5, cost: 3, limit: 4, name: '蒼蠅翅膀 ×5' },
    { id: 'bossBox', n: 1, cost: 12, limit: 1, name: '稀有裝備箱 ×1' }
  ];
  var BOX_POOL = ['cosCat', 'cosUniform', 'cosWand', 'cosUmbrella', 'cosWing', 'cosSlipper',
    'cosClover', 'cosClock', 'devilWings', 'crown', 'bunnyBag', 'chronoCloak'];

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }
  function coins() {
    try { return parseInt(localStorage.getItem(COIN_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }
  function setCoins(n) {
    try { localStorage.setItem(COIN_KEY, String(Math.max(0, n | 0))); } catch (e) {}
  }

  var REP_KEY = 'roGuildRep_v1';
  function rep() { try { return parseInt(localStorage.getItem(REP_KEY) || '0', 10) || 0; } catch (e) { return 0; } }
  function addRep(n) { try { localStorage.setItem(REP_KEY, String(Math.max(0, rep() + (n | 0)))); } catch (e) {} }

  var BUY_KEY = 'roBountyBuy_v1';
  function buys() {
    var b = null;
    try { b = JSON.parse(localStorage.getItem(BUY_KEY) || 'null'); } catch (e) { b = null; }
    if (!b || b.d !== today() || !b.n) b = { d: today(), n: {} };
    return b;
  }
  function bought(i) { return buys().n[i] || 0; }
  function addBuy(i) {
    var b = buys();
    b.n[i] = (b.n[i] || 0) + 1;
    try { localStorage.setItem(BUY_KEY, JSON.stringify(b)); } catch (e) {}
  }

  function db() { return window.__MOBDB__ || null; }
  var MAPMVP = {
    pay_fild08: 'mvp_moonlight', xmas_fild01: 'mvp_stormy', mag_dun02: 'mvp_ifrit',
    gl_knt02: 'mvp_lord', abbey02: 'mvp_bishop', c_tower4: 'mvp_chronos'
  };

  function bossOf(zid) {
    var mk = MAPMVP[zid];
    if (mk) {
      var mm = db() && db().get(mk);
      if (mm) return { k: mk, need: 1, hp: mm.hp || 6000, mvp: 1 };
    }
    var ks = [];
    try {
      var t = (db() && db().spawnsOf) ? db().spawnsOf(zid) : [];
      ks = t.map(function (s) { return s && s[0]; }).filter(Boolean);
    } catch (e) {}
    var i, m;
    for (i = 0; i < ks.length; i++) if (/^mvp_/.test(ks[i])) return { k: ks[i], need: 1, hp: 0, mvp: 1 };
    for (i = 0; i < ks.length; i++) {
      m = db().get(ks[i]);
      if (m && (m.kind === 'mvp' || m.kind === 'boss')) return { k: ks[i], need: 1, hp: m.hp || 1000, mvp: 1 };
    }
    var best = null, bestHp = -1;
    ks.forEach(function (k) {
      var d = db().get(k);
      if (d && (d.hp || 0) > bestHp) { bestHp = d.hp || 0; best = k; }
    });
    if (best) return { k: best, need: 3, hp: bestHp > 0 ? bestHp : 200, mvp: 0 };
    return null;
  }
  function zone() {
    try { return window.__RO3__ && window.__RO3__.ZONE; } catch (e) { return null; }
  }

  function say(txt) {
    try {
      var el = document.getElementById('bountySay');
      if (!el) {
        el = document.createElement('div');
        el.id = 'bountySay';
        el.style.cssText = 'position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:6000;' +
          'padding:7px 16px;border-radius:9px;background:rgba(18,14,8,.93);border:1px solid #c9a04a;' +
          'color:#f7e0a9;font:600 13px/1.5 "Noto Sans TC","Segoe UI",system-ui,sans-serif;' +
          'box-shadow:0 6px 18px rgba(0,0,0,.45);pointer-events:none;transition:opacity .3s';
        document.body.appendChild(el);
      }
      el.textContent = txt;
      el.style.opacity = '1';
      clearTimeout(say._t);
      say._t = setTimeout(function () { el.style.opacity = '0'; }, 2400);
    } catch (e) {}
  }

  function rawSpawns(z) {
    var out = [];
    try {
      if (z && z.spawns && z.spawns.length) {
        z.spawns.forEach(function (s) { if (s && s[0]) out.push({ k: s[0], w: Array.isArray(s) ? 1 : (s[1] || 1) }); });
      }
    } catch (e) {}
    if (!out.length && db()) {
      try {
        var t = db().spawnsOf(z && z.id);
        t.forEach(function (s) { if (s && s[0]) out.push({ k: s[0], w: Array.isArray(s) ? 1 : (s[1] || 1) }); });
      } catch (e) {}
    }
    return out;
  }
  function nameOf(k) {
    try {
      var m = db() && db().get(k);
      if (m && m.full) return m.full;
      if (m && m.cn) return m.cn;
      if (m && m.name) return m.name;
      if (m && m.id) return m.id;
    } catch (e) {}
    return k;
  }
  function infoOf(k) {
    try {
      var m = db() && db().get(k);
      if (!m) return '';
      var tr = (db().traitsOf && db().traitsOf(k)) || null;
      var el = tr && tr.elCn ? tr.elCn + '屬性' : '';
      var rc = tr && typeof tr.raceCn === 'string' ? tr.raceCn : '';
      return (el || '') + (rc ? ' · ' + rc : '') + (m.lv ? ' · Lv.' + m.lv : '') + (m.hp ? ' · HP ' + m.hp : '');
    } catch (e) { return ''; }
  }
  function starOf(k) {
    try {
      var m = (db() && db().get(k)) || {};
      var hp = m.hp || 100, lv = m.lv || 1;
      if (hp >= 2500 || lv >= 45) return 3;
      if (hp >= 800 || lv >= 25) return 2;
      return 1;
    } catch (e) { return 1; }
  }

  function gen(z) {
    var pool = rawSpawns(z);
    var seen = {}, list = [];
    pool.sort(function (a, b) { return (b.w || 1) - (a.w || 1); });
    pool.forEach(function (s) { if (!seen[s.k]) { seen[s.k] = 1; list.push(s.k); } });
    if (!list.length) list = ['poring', 'rock', 'willow'];
    var picked = list.slice(0, 3);
    var tasks = picked.map(function (k, i) {
      var st = starOf(k);
      var base = i === 0 ? 8 : i === 1 ? 12 : 15;
      var need = Math.max(5, Math.round(base * (1 - (st - 1) * 0.25)) + Math.floor(Math.random() * 4));
      var mul = st === 3 ? 2.1 : st === 2 ? 1.5 : 1;
      return {
        k: k, need: need, p: 0, claimed: 0, star: st,
        gold: Math.round((520 + need * 50) * mul),
        exp: Math.round((820 + need * 110) * mul),
        coin: st
      };
    });
    var bz = bossOf((z && z.id) || '');
    var chain = null;
    if (bz) {
      var hp = bz.hp || 300;
      chain = {
        k: bz.k, p: 0, need: bz.need || 1, claimed: 0, mvp: bz.mvp ? 1 : 0,
        coin: bz.mvp ? 6 : 4,
        gold: Math.round(1200 + hp * 2.2),
        exp: Math.round(1800 + hp * 3.2)
      };
    }
    return { d: today(), z: (z && z.id) || '', t: tasks, bonus: 0, chain: chain };
  }

  function ensure() {
    var z = zone();
    if (!z) return null;
    var s = load();
    if (!s || s.d !== today() || s.z !== z.id || !s.t || !s.t.length) {
      s = gen(z);
      save(s);
    }
    lastZone = z.id;
    return s;
  }

  function onKill(m) {
    var s = ensure();
    if (!s || !m) return;
    var k = (m.def && m.def.id) || m.type || m.mobKey;
    if (!k) return;
    var hit = false;
    s.t.forEach(function (t) {
      if (t.k !== k || t.claimed || t.p >= t.need) return;
      t.p = Math.min(t.need, t.p + 1);
      hit = true;
      if (t.p >= t.need) say('懸賞達成：' + nameOf(t.k) + '（按 K 領取）');
    });
    if (s.chain && !s.chain.claimed && s.chain.k === k && s.chain.p < s.chain.need) {
      s.chain.p = Math.min(s.chain.need, s.chain.p + 1);
      hit = true;
      if (s.chain.p >= s.chain.need) say('懸賞首領已擊破：' + nameOf(k) + '（按 K 領取）');
    }
    if (hit) { save(s); paint(); }
  }

  function refreshGoldText() {
    try {
      var p = window.__RO3__ && window.__RO3__.player;
      var g = document.getElementById('uiGold');
      if (g && p) g.textContent = p.gold || 0;
    } catch (e) {}
  }

  function claim(i) {
    var s = ensure();
    if (!s || !s.t[i]) return false;
    var t = s.t[i];
    if (t.claimed || t.p < t.need) return false;
    t.claimed = 1;
    save(s);
    try {
      var p = window.__RO3__ && window.__RO3__.player;
      if (p) p.gold = (p.gold || 0) + t.gold;
      if (window.__SAVE__ && window.__SAVE__.gainExp) window.__SAVE__.gainExp(t.exp);
    } catch (e) {}
    refreshGoldText();
    setCoins(coins() + (t.coin || 1));
    var all = s.t.every(function (x) { return x.claimed; });
    if (all && !s.bonus) {
      s.bonus = 1; save(s);
      setCoins(coins() + 2);
      say('懸賞全清！額外 +2 懸賞幣');
    } else {
      say('懸賞完成：+' + t.gold + ' 金 · +' + t.exp + ' 經驗 · +' + (t.coin || 1) + ' 懸賞幣');
    }
    paint();
    return true;
  }

  function claimChain() {
    var s = ensure();
    if (!s || !s.chain) return false;
    var c = s.chain;
    if (c.claimed) return false;
    if (s.t.some(function (t) { return !t.claimed; })) { say('先領完全部 3 件懸賞，才能結算首領'); return false; }
    if (c.p < c.need) { say('尚未擊破懸賞首領'); return false; }
    c.claimed = 1; save(s);
    try {
      var p = window.__RO3__ && window.__RO3__.player;
      if (p) p.gold = (p.gold || 0) + c.gold;
      if (window.__SAVE__ && window.__SAVE__.gainExp) window.__SAVE__.gainExp(c.exp);
    } catch (e) {}
    refreshGoldText();
    setCoins(coins() + c.coin);
    addRep(1);
    var gotBox = Math.random() < 0.25;
    var boxName = gotBox ? openBox() : '';
    say('懸賞首領結算：+' + c.gold + ' 金 · +' + c.exp + ' 經驗 · +' + c.coin + ' 幣 · 公會威望 +1' +
      (gotBox ? ' · 稀有裝備箱開出：' + boxName + '！' : ' · 這次沒出稀有箱'));
    paint();
    return true;
  }

  function openBox() {
    var pool = BOX_POOL;
    try {
      if (window.__ROITEM__ && window.__ROITEM__.ITEMS) {
        pool = BOX_POOL.filter(function (id) { return !!window.__ROITEM__.ITEMS[id]; });
      }
    } catch (e) {}
    var pick = pool[Math.floor(Math.random() * pool.length)] || 'redPot';
    giveItem(pick, 1);
    var nm = '道具';
    try { nm = (window.__ROITEM__.ITEMS[pick] && window.__ROITEM__.ITEMS[pick].name) || pick; } catch (e) {}
    return nm;
  }

  function giveItem(id, n) {
    try {
      var I = window.__ROITEM__;
      if (!I || !I.INV) return false;
      var s = I.INV.find(function (x) { return x.id === id; });
      if (s) s.n += n; else I.INV.push({ id: id, n: n });
      if (I.refresh) I.refresh();
      return true;
    } catch (e) { return false; }
  }

  function redeem(idx) {
    var it = SHOP[idx];
    if (!it) return false;
    if (coins() < it.cost) { say('懸賞幣不足（需要 ' + it.cost + ' 枚）'); return false; }
    if (it.limit && bought(idx) >= it.limit) { say('今日已換完（上限 ' + it.limit + ' 次）'); return false; }
    setCoins(coins() - it.cost);
    addBuy(idx);
    if (it.id === 'bossBox') {
      say('寶箱開出：' + openBox());
    } else {
      giveItem(it.id, it.n);
      say('兌換成功：' + it.name);
    }
    paint();
    return true;
  }

  function mk() {
    if (chip) return;
    chip = document.createElement('button');
    chip.id = 'bountyChip';
    chip.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9;display:flex;' +
      'align-items:center;gap:6px;padding:7px 12px;border-radius:9px;border:1px solid #d8b46a;cursor:pointer;' +
      'background:linear-gradient(180deg,rgba(48,34,18,.94),rgba(28,20,12,.96));color:#f6dfae;' +
      'font:600 12px/1 "Noto Sans TC","Segoe UI",system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35)';
    chip.innerHTML = '<span style="font-size:13px">📜</span><b id="bountyChipT">懸賞</b>';
    document.body.appendChild(chip);
    chip.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });

    card = document.createElement('div');
    card.id = 'bountyCard';
    card.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;width:346px;' +
      'max-height:78vh;overflow:auto;display:none;background:linear-gradient(180deg,rgba(26,20,12,.97),rgba(16,12,8,.98));' +
      'border:1px solid #c9a04a;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.5);color:#f2e4c8;' +
      'font:12px/1.55 "Noto Sans TC","Segoe UI",system-ui,sans-serif';
    document.body.appendChild(card);
    // v57.7：點面板外面、或按 Esc 也能關（之前只能靠點上面那顆懸賞 chip，很容易卡住）
    document.addEventListener('click', function (e) {
      if (!open) return;
      if (card && card.contains(e.target)) return;
      if (chip && chip.contains(e.target)) return;
      close();
    }, false);
    document.addEventListener('keydown', function (e) {
      if (open && (e.key === 'Escape' || e.key === 'Esc')) close();
    }, false);
  }

  function stars(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += i < n ? '★' : '☆';
    return s;
  }

  function paint() {
    mk();
    var s = ensure();
    if (!s) return;
    var done = s.t.filter(function (t) { return t.p >= t.need; }).length;
    var ct = document.getElementById('bountyChipT');
    if (ct) ct.textContent = '懸賞 ' + done + '/3 · ' + coins() + '幣';
    if (!open) return;

    var h = '<div style="position:sticky;top:0;z-index:2;padding:9px 12px;border-bottom:1px solid rgba(201,160,74,.35);' +
      'display:flex;align-items:center;gap:8px;justify-content:space-between;' +
      'background:linear-gradient(180deg,rgba(46,34,18,.99),rgba(30,22,12,.96))">' +
      '<b style="color:#f7e0a9;letter-spacing:.5px">懸賞所 · ' + (zone() ? (zone().cn || zone().id) : '') + '</b>' +
      '<span style="opacity:.8;margin-left:auto">達成 ' + done + '/3</span>' +
      '<button data-close="1" title="關閉 (Esc)" style="cursor:pointer;width:24px;height:24px;line-height:1;' +
      'padding:0;border-radius:6px;border:1px solid rgba(201,160,74,.55);background:rgba(255,255,255,.06);' +
      'color:#f0d9a8;font-size:14px;font-weight:700">✕</button></div>';

    h += '<div style="padding:8px 10px 2px">';
    s.t.forEach(function (t, i) {
      var pct = Math.min(100, Math.round((t.p / t.need) * 100));
      var full = t.p >= t.need;
      h += '<div style="margin:6px 0 9px;padding:7px 8px;border-radius:8px;background:rgba(255,255,255,.045);' +
        'border:1px solid rgba(201,160,74,' + (full ? '.5' : '.18') + ')">' +
        '<div style="display:flex;justify-content:space-between;gap:6px;align-items:baseline">' +
        '<b style="color:' + (t.claimed ? '#8d8371' : '#f6e6c4') + '">' + nameOf(t.k) + '</b>' +
        '<span style="color:#f0c96a;font-size:11px">' + stars(t.star || 1) + '</span>' +
        '<span style="opacity:.7">' + Math.min(t.p, t.need) + ' / ' + t.need + '</span></div>' +
        '<div style="opacity:.55;font-size:11px;margin:1px 0 5px">' + infoOf(t.k) + '</div>' +
        '<div style="height:5px;border-radius:3px;background:rgba(0,0,0,.45);overflow:hidden">' +
        '<i style="display:block;height:100%;width:' + pct + '%;background:linear-gradient(90deg,#c9a04a,#f6d78d)"></i></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">' +
        '<span style="opacity:.72;white-space:nowrap">' + t.gold + ' 金 · ' + t.exp + ' 經驗 · ' + (t.coin || 1) + ' 幣</span>' +
        (t.claimed
          ? '<span style="color:#8d8371">已領取</span>'
          : (full
            ? '<button data-claim="' + i + '" style="cursor:pointer;padding:3px 12px;border-radius:6px;border:1px solid #d8b46a;' +
              'background:linear-gradient(#f6d78d,#e0b562);color:#3b2a08;font-weight:700;font-size:11px">領取</button>'
            : '<span style="opacity:.45">討伐中…</span>')) +
        '</div></div>';
    });

    if (s.chain) {
      var c = s.chain;
      var locked = s.t.some(function (t) { return !t.claimed; });
      var ready = !locked && c.p >= c.need && !c.claimed;
      h += '<div style="margin:8px 0 2px;padding:8px 9px;border-radius:9px;' +
        'background:linear-gradient(180deg,rgba(150,60,40,.30),rgba(80,30,20,.22));' +
        'border:1px solid rgba(230,140,90,' + (ready ? '.75' : '.35') + ')">' +
        '<div style="display:flex;justify-content:space-between;align-items:baseline">' +
        '<b style="color:#ffcf9a">☠ ' + (c.mvp ? '懸賞首領 · MVP' : '懸賞首領 · 精英') + '</b>' +
        '<span style="font-size:11px;color:#ffb27a">' + (c.claimed ? '已結算' : (locked ? '🔒 先領完 3 件' : (c.p >= c.need ? '可領取' : '前往討伐'))) + '</span></div>' +
        '<div style="margin:2px 0 4px;color:#ffe6cf">' + nameOf(c.k) +
        ' <span style="opacity:.7;font-size:11px">' + Math.min(c.p, c.need) + ' / ' + c.need + '</span></div>' +
        '<div style="opacity:.6;font-size:11px">' + infoOf(c.k) + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">' +
        '<span style="opacity:.75;white-space:nowrap">' + c.gold + ' 金 · ' + c.exp + ' 經驗 · ' + c.coin + ' 幣 · 威望+1</span>' +
        (c.claimed ? '<span style="color:#8d8371">已領取</span>'
          : (ready ? '<button data-chain="1" style="cursor:pointer;padding:3px 12px;border-radius:6px;border:1px solid #ffb27a;' +
            'background:linear-gradient(#ffcf9a,#e08a52);color:#3b1808;font-weight:700;font-size:11px">結算</button>'
            : '<span style="opacity:.45">未解鎖</span>')) +
        '</div></div>';
    }

    h += '<div style="margin:10px 0 4px;padding-top:8px;border-top:1px dashed rgba(201,160,74,.3);' +
      'display:flex;justify-content:space-between;align-items:center">' +
      '<b style="color:#f7e0a9">懸賞幣兌換</b><span style="color:#f0c96a">🪙 ' + coins() + '</span></div>';
    var c = coins();
    SHOP.forEach(function (it, i) {
      var ok = c >= it.cost && !(it.limit && bought(i) >= it.limit);
      h += '<div style="display:flex;justify-content:space-between;align-items:center;margin:5px 0;' +
        'padding:5px 8px;border-radius:7px;background:rgba(255,255,255,.035)">' +
        '<span style="white-space:nowrap;' + (ok ? '' : 'opacity:.5') + '">' + it.name +
        ' <span style="opacity:.5;font-size:10px">' + bought(i) + '/' + (it.limit || '∞') + '</span></span>' +
        '<button data-buy="' + i + '" ' + (ok ? '' : 'disabled ') + 'style="cursor:' + (ok ? 'pointer' : 'not-allowed') + ';' +
        'padding:2px 10px;border-radius:6px;border:1px solid ' + (ok ? '#d8b46a' : '#6b6152') + ';' +
        'background:' + (ok ? 'linear-gradient(#f6d78d,#e0b562)' : 'rgba(255,255,255,.06)') + ';' +
        'color:' + (ok ? '#3b2a08' : '#8d8371') + ';font-weight:700;font-size:11px">' + it.cost + ' 幣</button></div>';
    });
    h += '<div data-tbl="1" style="margin:8px 0 2px;padding:4px 8px;border-radius:7px;cursor:pointer;' +
      'background:rgba(255,255,255,.05);display:flex;justify-content:space-between;align-items:center">' +
      '<span style="color:#f0c96a">📋 各圖懸賞投放表</span><span style="opacity:.6">' + (showTable ? '收起 ▲' : '展開 ▼') + '</span></div>';
    if (showTable) {
      var zt = zoneTable();
      h += '<div style="max-height:172px;overflow:auto;border:1px dashed rgba(201,160,74,.28);border-radius:7px;padding:4px 6px">';
      if (!zt.length) h += '<div style="opacity:.5;padding:4px">載入中…</div>';
      zt.forEach(function (r) {
        var cur = r.id === ((zone() && zone().id) || '');
        h += '<div style="display:flex;justify-content:space-between;gap:6px;padding:3px 2px;' +
          'border-bottom:1px solid rgba(255,255,255,.05);' +
          (cur ? 'color:#ffe0a8;font-weight:700' : 'color:#d9cdb4') + '">' +
          '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (cur ? '▸ ' : '') + r.cn + '</span>' +
          '<span style="white-space:nowrap;opacity:.85">' + r.name + ' ' + r.lv + ' · ' + r.need + '殺' +
          (r.mvp ? ' · MVP' : '') + '</span></div>';
      });
      h += '</div>';
    }
    h += '<div style="opacity:.45;font-size:11px;margin:6px 0 4px">每日／每張地圖各 3 件，' +
      '三件全領多送 2 幣。懸賞幣永久累積，換地圖不會清空。</div></div>';

    card.innerHTML = h;
    var xb = card.querySelector('[data-close]');
    if (xb) xb.addEventListener('click', function (e) { e.stopPropagation(); close(); });
    card.querySelectorAll('[data-claim]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); claim(+b.getAttribute('data-claim')); });
    });
    card.querySelectorAll('[data-buy]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); redeem(+b.getAttribute('data-buy')); });
    });
    card.querySelectorAll('[data-chain]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); claimChain(); });
    });
    var tb = card.querySelector('[data-tbl]');
    if (tb) tb.addEventListener('click', function (e) {
      e.stopPropagation(); showTable = !showTable; paint();
      if (showTable) {
        var t2 = card.querySelector('[data-tbl]');
        if (t2 && t2.scrollIntoView) t2.scrollIntoView({ block: 'center' });
      }
    });
  }

  function toggle() { open = !open; mk(); card.style.display = open ? 'block' : 'none'; paint(); }
  function close() { open = false; if (card) card.style.display = 'none'; }

  /* ---- ① MVP 雷達：在最上方插入「懸賞首領」列 ---- */
  function radarRow() {
    var s = ensure();
    var radar = document.querySelector('#mvpRadar .mr-body');
    if (!s || !s.chain || !radar) return;
    var c = s.chain;
    var row = radar.querySelector('.mr-row[data-id="__bounty__"]');
    if (!row) {
      row = document.createElement('div');
      row.className = 'mr-row';
      row.setAttribute('data-id', '__bounty__');
      row.style.cssText = 'border-left:2px solid #e0663c;background:linear-gradient(90deg,rgba(180,60,40,.22),transparent)';
      row.innerHTML = '<span style="width:26px;text-align:center;font-size:15px">🎯</span>' +
        '<div class="mr-mid"><b style="color:#ffb27a"></b><i></i></div><span class="mr-st"></span>';
      row.addEventListener('click', function () { window.__BOUNTY__.open(); });
      radar.insertBefore(row, radar.firstChild);
    }
    row.querySelector('b').textContent = (c.mvp ? '懸賞首領 ' : '懸賞精英 ') + nameOf(c.k);
    row.querySelector('i').textContent = (infoOf(c.k).split(' · ')[0] || '') + ' · ' + Math.min(c.p, c.need) + '/' + c.need;
    var box = row.querySelector('.mr-st');
    if (c.claimed) { box.className = 'mr-st dead'; box.innerHTML = '已領取'; }
    else if (c.p >= c.need) { box.className = 'mr-st alive'; box.innerHTML = '<em></em>待結算'; }
    else { box.className = 'mr-st alive'; box.innerHTML = '<em></em>擊破中'; }
  }

  /* ---- ② 各圖懸賞投放表 ---- */
  function zoneTable() {
    var cur = (zone() && zone().id) || '';
    var list = [];
    try {
      var W = window.__WORLD2__;
      list = W && W.mapList ? W.mapList() : [];
    } catch (e) {}
    if (!list.length) list = [{ id: cur, cn: (zone() && zone().cn) || cur }];
    var rows = list.map(function (m) {
      var b = bossOf(m.id);
      if (!b) return null;
      var nm = nameOf(b.k);
      var inf = infoOf(b.k).split(' · ');
      return {
        id: m.id, cn: m.cn || m.id, name: nm, lv: inf[2] || '', el: inf[0] || '',
        need: b.need || 1, mvp: b.mvp
      };
    }).filter(Boolean);
    return rows;
  }

  function tick() {
    var z = zone();
    if (z && z.id && z.id !== lastZone) { ensure(); paint(); }
    radarRow();
    if (open && (spinT++ % 25) === 0) paint();
  }

  window.__BOUNTY__ = {
    open: function () { open = true; mk(); card.style.display = 'block'; paint(); },
    close: close, toggle: toggle,
    tasks: function () { var s = ensure(); return s ? s.t : []; },
    state: function () { return load(); },
    coins: coins,
    redeem: redeem,
    claimChain: claimChain,
    rep: rep,
    onKill: onKill,
    reset: function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      lastZone = ''; ensure(); paint(); return true;
    }
  };

  function boot() {
    mk();
    ensure();
    paint();
    setInterval(tick, 900);
    window.addEventListener('keydown', function (e) {
      if (e.key === 'k' || e.key === 'K') toggle();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
