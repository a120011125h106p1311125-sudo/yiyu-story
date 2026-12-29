/* =========================================================================
   GUILDTRADE · 公會擴充＋拍賣＋交易（v70.75 新增、v70.76 修 NPC 拍賣品 undefined，獨立模組）
   盤點（已有不重做）：
   - guild.js 已有本地公會（名稱/更名、等級依委託數、成員你＋波利、
     經驗加成套 gainExp、roGuild_v1）。缺：徽章選色、NPC 成員、
     捐獻/貢獻、公會任務、退出/解散/創建/加入。本模組補缺口，
     只在 guild.js buffPct 加一行讀解散旗標（解散後加成停用）。
   - shop.js 已有雜貨商人買賣（售價表、出售 40%、聲望折扣）。
     拍賣與玩家交易不存在，本模組補。
   模擬界線（誠實說明）：單機網頁遊戲無多人後端，公會成員、
   拍賣競標者、交易對象皆為本機 NPC 模擬，不假裝真連線；
   所有金幣/物品異動走既有 API（player.gold / __ROITEM__ 背包 /
   __SHOP__.price 參考價），狀態存 yiyuGuildTrade_v1，不動三槽存檔。
   防複製：上架即移出背包、成交/流標/取消只能領取或退回一次
   （state 機 active→sold/expired/cancelled→claimed，claimed 後鎖死）。
   經濟：上架費 5%（最低 5z）、成交手續費 10%、定價上限參考價 x5；
   捐獻每日貢獻上限、擺攤每日營業額上限，防膨脹。
   入口：☰ 選單「公會・拍賣・交易」＋ Alt+T；面板 pointer-events:auto。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__GTRADE__) return;
  var LS = 'yiyuGuildTrade_v1';
  var LIST_FEE_PCT = 0.05, SALE_FEE_PCT = 0.10, PRICE_CAP_X = 5;
  var AUCTION_MS = 15 * 60 * 1000; /* 上架 15 分鐘 */
  var DONATE_DAY_CAP = 100;        /* 每日捐獻貢獻上限 */
  var STALL_DAY_CAP = 10000;       /* 擺攤每日營業額上限 z */
  var CREATE_COST = 1000;
  var EMBLEMS = [
    { id: 'blue', name: '星藍', css: 'radial-gradient(circle at 40% 30%,#3d6a9c,#1a2f4e)' },
    { id: 'gold', name: '鎏金', css: 'radial-gradient(circle at 40% 30%,#a5802e,#4e3a1a)' },
    { id: 'rose', name: '緋紅', css: 'radial-gradient(circle at 40% 30%,#9c3d5a,#4e1a2c)' },
    { id: 'jade', name: '翡翠', css: 'radial-gradient(circle at 40% 30%,#3d9c6e,#1a4e34)' },
    { id: 'violet', name: '紫晶', css: 'radial-gradient(circle at 40% 30%,#6e3d9c,#341a4e)' }
  ];
  var NPC_GUILDS = [
    { name: '晨星騎士團', emblem: 'gold', lv: 8, note: '普隆德拉老牌冒險團' },
    { name: '楓林守望者', emblem: 'jade', lv: 6, note: '斐揚獵人與服事的家' },
    { name: '齒輪工坊會', emblem: 'violet', lv: 10, note: '艾爾帕蘭工匠聯盟' }
  ];
  var NPC_MEMBERS = [
    { name: '艾莉亞', job: '祭司', base: 420 }, { name: '凱恩', job: '騎士', base: 380 },
    { name: '小滿', job: '獵人', base: 300 }, { name: '羅文', job: '巫師', base: 260 },
    { name: '波利', job: '吉祥物', base: 999 }
  ];
  var MILESTONES = [
    { at: 100, gold: 500, item: 'redPot', n: 5 },
    { at: 300, gold: 1500, item: 'bluePot', n: 5 },
    { at: 600, gold: 4000, item: 'flyWing', n: 5 }
  ];
  var S = {
    disbanded: false, emblem: 'blue', contrib: 0,
    day: '', donateToday: 0, guildKill: 0, guildTaskClaimed: false,
    milestones: {}, listings: [], npcBought: {}, ordersDone: {}, stallToday: 0, seq: 1
  };
  var root = null, entryBtn = null, tab = 'guild', confirmKey = '';

  /* ---- 純邏輯（可獨立驗算） ---- */
  function listFee(ask) { return Math.max(5, Math.ceil(ask * LIST_FEE_PCT)); }
  function saleNet(bid) { return Math.max(0, bid - Math.ceil(bid * SALE_FEE_PCT)); }
  function priceOk(ask, ref) { return ask >= 10 && ask <= Math.max(50, ref * PRICE_CAP_X); }
  /* NPC 每分鐘出價機率：定價越接近參考價越容易成交 */
  function bidChance(ask, ref) {
    if (ref <= 0) return 0.05;
    var r = ask / ref;
    if (r <= 1.2) return 0.45;
    if (r <= 2) return 0.25;
    if (r <= 3) return 0.12;
    return 0.04;
  }
  function bidAmount(ask, rnd) { return Math.max(10, Math.round(ask * (0.9 + rnd * 0.25))); }
  function donateContrib(gold, alreadyToday) {
    var want = Math.floor(gold / 10);
    return Math.max(0, Math.min(want, DONATE_DAY_CAP - alreadyToday));
  }
  function stallPrice(ref) { return Math.max(1, Math.floor(ref * 0.6)); }
  function orderPrice(ref) { return Math.max(1, Math.floor(ref * 1.4)); }
  window.__GT_CORE__ = {
    listFee: listFee, saleNet: saleNet, priceOk: priceOk, bidChance: bidChance,
    bidAmount: bidAmount, donateContrib: donateContrib, stallPrice: stallPrice,
    orderPrice: orderPrice, AUCTION_MS: AUCTION_MS
  };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (d && typeof d === 'object') {
        S.disbanded = !!d.disbanded;
        S.emblem = String(d.emblem || 'blue');
        S.contrib = Math.max(0, d.contrib | 0);
        S.day = String(d.day || '');
        S.donateToday = Math.max(0, d.donateToday | 0);
        S.guildKill = Math.max(0, d.guildKill | 0);
        S.guildTaskClaimed = !!d.guildTaskClaimed;
        S.milestones = (d.milestones && typeof d.milestones === 'object') ? d.milestones : {};
        S.listings = Array.isArray(d.listings) ? d.listings : [];
        S.npcBought = (d.npcBought && typeof d.npcBought === 'object') ? d.npcBought : {};
        S.ordersDone = (d.ordersDone && typeof d.ordersDone === 'object') ? d.ordersDone : {};
        S.stallToday = Math.max(0, d.stallToday | 0);
        S.seq = Math.max(1, d.seq | 0);
      }
    } catch (e) {}
    rollDay();
  }
  function rollDay() {
    var t = dayKey();
    if (S.day !== t) {
      S.day = t; S.donateToday = 0; S.guildKill = 0; S.guildTaskClaimed = false;
      S.npcBought = {}; S.ordersDone = {}; S.stallToday = 0; save();
    }
  }
  function toast(txt, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = txt; el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('on'); }, ms || 2600);
  }
  function player() { return window.__RO3__ && window.__RO3__.player; }
  function gold() { var p = player(); return p ? (p.gold | 0) : 0; }
  function payGold(n) {
    var p = player(); if (!p) return false;
    if (n < 0 && p.gold < -n) return false;
    p.gold += n;
    var el = document.getElementById('uiGold');
    if (el) el.textContent = p.gold;
    return true;
  }
  function items() { return window.__ROITEM__; }
  function itemName(id) {
    var I = items();
    var nm = (id && I && I.ITEMS && I.ITEMS[id]) ? I.ITEMS[id].name : '';
    return nm || (id ? String(id) : '未知物品'); /* v70.76 防禦：永不顯示 undefined */
  }
  function refPrice(id) {
    try { if (window.__SHOP__ && window.__SHOP__.price) return window.__SHOP__.price(id); } catch (e) {}
    return 100;
  }
  function invCount(id) {
    var I = items(); if (!I) return 0;
    var s = I.INV.find(function (x) { return x.id === id; });
    return s ? s.n : 0;
  }
  function takeItem(id, n) {
    var I = items(); if (!I) return false;
    var s = I.INV.find(function (x) { return x.id === id; });
    if (!s || s.n < n) return false;
    if (I.isWorn && I.isWorn(id) && s.n <= n) return false; /* 裝備中不可移出 */
    s.n -= n;
    if (s.n <= 0) I.INV.splice(I.INV.indexOf(s), 1);
    try { I.refresh(); } catch (e) {}
    return true;
  }
  function addItem(id, n) {
    var I = items(); if (!I || !I.ITEMS[id]) return false;
    var s = I.INV.find(function (x) { return x.id === id; });
    if (s) s.n += n; else I.INV.push({ id: id, n: n });
    try { I.refresh(); } catch (e) {}
    return true;
  }
  function autoSave() {
    if (window.__SAVE__ && window.__SAVE__.auto) { try { window.__SAVE__.auto(500); } catch (e) {} }
  }
  function guildName() {
    try { return (window.__GUILD__ && window.__GUILD__.name) || '星塵旅團'; } catch (e) { return '星塵旅團'; }
  }
  function setGuildName(name) {
    try {
      var g = JSON.parse(localStorage.getItem('roGuild_v1') || 'null') || {};
      g.name = String(name).slice(0, 12);
      if (!g.created) g.created = Date.now();
      localStorage.setItem('roGuild_v1', JSON.stringify(g));
    } catch (e) {}
    try { if (window.__GUILD__ && window.__GUILD__.refresh) window.__GUILD__.refresh(); } catch (e) {}
  }

  /* ---- 公會 ---- */
  function donate(amount) {
    if (S.disbanded) { toast('目前沒有公會，先創建或加入'); return false; }
    var c = donateContrib(amount, S.donateToday);
    if (c <= 0) { toast('今日捐獻貢獻已達上限 ' + DONATE_DAY_CAP); return false; }
    if (gold() < amount) { toast('金幣不足（需要 ' + amount + 'z）'); return false; }
    if (!payGold(-amount)) return false;
    S.contrib += c; S.donateToday += c;
    save(); autoSave();
    toast('捐獻 ' + amount + 'z，公會貢獻 +' + c + '（累計 ' + S.contrib + '）');
    paint();
    return true;
  }
  function claimGuildTask() {
    if (S.disbanded || S.guildTaskClaimed || S.guildKill < 20) return false;
    S.guildTaskClaimed = true; S.contrib += 30;
    payGold(200); addItem('redPot', 2);
    save(); autoSave();
    toast('<b>公會任務完成</b>　貢獻 +30、200z、紅色藥水 ×2', 3200);
    paint();
    return true;
  }
  function claimMilestone(at) {
    var m = MILESTONES.find(function (x) { return x.at === at; });
    if (!m || S.milestones[at] || S.contrib < at) return false;
    S.milestones[at] = 1;
    payGold(m.gold); addItem(m.item, m.n);
    save(); autoSave();
    toast('<b>貢獻里程碑 ' + at + '</b>　+' + m.gold + 'z、' + itemName(m.item) + ' ×' + m.n, 3200);
    paint();
    return true;
  }
  function disband() {
    S.disbanded = true; confirmKey = '';
    save();
    toast('已退出／解散公會，經驗加成停用。可創建新公會或加入 NPC 公會。', 3400);
    paint();
  }
  function createGuild(name, emblem) {
    name = String(name || '').trim().slice(0, 12);
    if (!name) { toast('請輸入公會名稱'); return false; }
    if (gold() < CREATE_COST) { toast('創建公會需要 ' + CREATE_COST + 'z'); return false; }
    if (!payGold(-CREATE_COST)) return false;
    S.disbanded = false; S.emblem = emblem || 'blue';
    setGuildName(name);
    save(); autoSave();
    toast('<b>公會「' + name + '」創建成功</b>　-' + CREATE_COST + 'z', 3200);
    paint();
    return true;
  }
  function joinGuild(i) {
    var g = NPC_GUILDS[i]; if (!g) return false;
    S.disbanded = false; S.emblem = g.emblem;
    setGuildName(g.name);
    save(); autoSave();
    toast('<b>已加入「' + g.name + '」</b>（NPC 公會模擬）', 3200);
    paint();
    return true;
  }

  /* ---- 拍賣 ---- */
  function listItem(id, qty, ask) {
    qty = Math.max(1, qty | 0); ask = ask | 0;
    var ref = refPrice(id) * qty;
    if (!priceOk(ask, ref)) {
      toast('定價需在 10z ～ 參考價 x' + PRICE_CAP_X + '（' + Math.max(50, ref * PRICE_CAP_X) + 'z）之間');
      return false;
    }
    var fee = listFee(ask);
    if (gold() < fee) { toast('金幣不足付上架費 ' + fee + 'z'); return false; }
    if (!takeItem(id, qty)) { toast('背包數量不足或裝備中，無法上架'); return false; }
    if (!payGold(-fee)) { addItem(id, qty); return false; } /* 失敗退回，不複製不遺失 */
    S.listings.push({
      id: 'L' + (S.seq++), item: id, qty: qty, ask: ask, fee: fee,
      state: 'active', bid: 0, bidder: '', endsAt: Date.now() + AUCTION_MS, lastTick: Date.now()
    });
    save(); autoSave();
    toast('<b>已上架</b> ' + itemName(id) + ' ×' + qty + '，起標 ' + ask + 'z（上架費 ' + fee + 'z，15 分鐘）', 3400);
    paint();
    return true;
  }
  var BIDDERS = ['晨星騎士團・艾莉亞', '楓林守望者・小滿', '齒輪工坊會・羅文', '路過的商人', '普隆德拉收藏家'];
  function tickAuctions() {
    var now = Date.now(), changed = false;
    S.listings.forEach(function (L) {
      if (L.state !== 'active') return;
      /* 每滿 1 分鐘擲一次 NPC 出價（離線期間補擲，上限 15 次） */
      var mins = Math.floor((now - L.lastTick) / 60000);
      if (mins > 0) {
        var ref = refPrice(L.item) * L.qty;
        for (var i = 0; i < Math.min(mins, 15); i++) {
          if (Math.random() < bidChance(L.ask, ref)) {
            var b = bidAmount(L.ask, Math.random());
            if (b > L.bid) { L.bid = b; L.bidder = BIDDERS[Math.floor(Math.random() * BIDDERS.length)]; }
          }
        }
        L.lastTick += mins * 60000;
        changed = true;
      }
      if (now >= L.endsAt) {
        L.state = (L.bid >= Math.floor(L.ask * 0.9)) ? 'sold' : 'expired';
        changed = true;
        toast(L.state === 'sold'
          ? '<b>拍賣成交</b> ' + itemName(L.item) + ' ×' + L.qty + '，得標 ' + L.bid + 'z，請到拍賣頁領取'
          : '<b>拍賣流標</b> ' + itemName(L.item) + ' ×' + L.qty + '，請到拍賣頁領回', 3600);
      }
    });
    if (changed) { save(); if (root && root.classList.contains('on') && tab === 'auction') paint(); }
  }
  function claimListing(id) {
    var L = S.listings.find(function (x) { return x.id === id; });
    if (!L || (L.state !== 'sold' && L.state !== 'expired')) return false; /* 只有成交/流標可領，防下架後重領複製 */
    var st = L.state;
    L.state = 'claimed'; /* 先鎖死再發放，防重領/複製 */
    save();
    if (st === 'sold') {
      var net = saleNet(L.bid);
      payGold(net);
      toast('<b>拍賣結算</b> 得標 ' + L.bid + 'z，手續費 ' + (L.bid - net) + 'z，入帳 ' + net + 'z', 3400);
    } else {
      addItem(L.item, L.qty);
      toast('已領回 ' + itemName(L.item) + ' ×' + L.qty + '（上架費不退）');
    }
    autoSave(); paint();
    return true;
  }
  function cancelListing(id) {
    var L = S.listings.find(function (x) { return x.id === id; });
    if (!L || L.state !== 'active') return false;
    L.state = 'claimed'; /* 下架即退回並鎖死，不再經 claim 退第二次 */
    save();
    addItem(L.item, L.qty);
    autoSave();
    toast('已下架並退回 ' + itemName(L.item) + ' ×' + L.qty + '（上架費不退）');
    paint();
    return true;
  }
  /* NPC 每日拍賣品（買方）：日期種子決定，限購 1 次 */
  var NPC_STOCK = ['redPot', 'bluePot', 'flyWing', 'yfruit', 'ring', 'cloak', 'boots', 'cap'];
  function seedOf(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  }
  function npcListings() {
    var seed = seedOf(dayKey() + 'auction'), out = [], used = {};
    for (var i = 0; i < 3; i++) {
      var idx = ((seed >>> (i * 5)) % NPC_STOCK.length + NPC_STOCK.length) % NPC_STOCK.length; /* v70.76: >> 有號位移會負索引取到 undefined，改 >>> */
      while (used[idx]) idx = (idx + 1) % NPC_STOCK.length;
      used[idx] = 1;
      var id = NPC_STOCK[idx];
      var qty = id === 'redPot' || id === 'bluePot' ? 5 : id === 'flyWing' ? 3 : 1;
      var price = Math.max(10, Math.floor(refPrice(id) * qty * 0.85));
      out.push({ key: 'n' + i, item: id, qty: qty, price: price });
    }
    return out;
  }
  function buyNpc(key) {
    var o = npcListings().find(function (x) { return x.key === key; });
    if (!o || S.npcBought[key]) return false;
    if (gold() < o.price) { toast('金幣不足（需要 ' + o.price + 'z）'); return false; }
    if (!payGold(-o.price)) return false;
    S.npcBought[key] = 1;
    addItem(o.item, o.qty);
    save(); autoSave();
    toast('<b>得標</b> ' + itemName(o.item) + ' ×' + o.qty + '　-' + o.price + 'z');
    paint();
    return true;
  }

  /* ---- 交易 ---- */
  var ORDER_POOL = ['redPot', 'bluePot', 'flyWing', 'apple', 'yfruit', 'ring', 'cap'];
  function dailyOrders() {
    var seed = seedOf(dayKey() + 'orders'), out = [], used = {};
    var who = ['商隊隊長', '卡普拉職員', '鐵匠學徒'];
    for (var i = 0; i < 3; i++) {
      var idx = ((seed >>> (i * 4)) % ORDER_POOL.length + ORDER_POOL.length) % ORDER_POOL.length; /* v70.76 同上 */
      while (used[idx]) idx = (idx + 1) % ORDER_POOL.length;
      used[idx] = 1;
      var id = ORDER_POOL[idx];
      var qty = 3 + ((seed >>> (i * 3)) % 5); /* v70.76 同上，避免負數量 */
      out.push({ key: 'o' + i, who: who[i], item: id, qty: qty, unit: orderPrice(refPrice(id)) });
    }
    return out;
  }
  function fulfillOrder(key) {
    var o = dailyOrders().find(function (x) { return x.key === key; });
    if (!o || S.ordersDone[key]) return false;
    if (invCount(o.item) < o.qty) { toast('背包 ' + itemName(o.item) + ' 不足（需要 ×' + o.qty + '）'); return false; }
    if (!takeItem(o.item, o.qty)) { toast('裝備中物品不可交易'); return false; }
    S.ordersDone[key] = 1;
    payGold(o.unit * o.qty);
    save(); autoSave();
    toast('<b>交易完成</b> ' + itemName(o.item) + ' ×' + o.qty + '　+' + (o.unit * o.qty) + 'z', 3200);
    paint();
    return true;
  }
  function stallSell(id, qty) {
    qty = Math.max(1, qty | 0);
    var total = stallPrice(refPrice(id)) * qty;
    if (S.stallToday + total > STALL_DAY_CAP) {
      toast('今日擺攤營業額將超過上限 ' + STALL_DAY_CAP + 'z（已售 ' + S.stallToday + 'z）');
      return false;
    }
    if (!takeItem(id, qty)) { toast('背包數量不足或裝備中'); return false; }
    S.stallToday += total;
    payGold(total);
    save(); autoSave();
    toast('<b>擺攤售出</b> ' + itemName(id) + ' ×' + qty + '　+' + total + 'z（參考價 60%，優於商店回收 40%）', 3200);
    paint();
    return true;
  }

  /* ---- UI ---- */
  function css() {
    if (document.getElementById('gtCSS')) return;
    var s = document.createElement('style');
    s.id = 'gtCSS';
    s.textContent =
      '#gtPanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9998;' +
      'width:min(580px,94vw);max-height:84vh;display:none;flex-direction:column;border-radius:14px;overflow:hidden;' +
      'background:linear-gradient(180deg,rgba(16,26,44,.985),rgba(9,16,28,.99));border:1px solid rgba(225,190,110,.45);' +
      'box-shadow:0 22px 60px rgba(0,0,0,.62);color:#e6efff;font:500 13px/1.55 "Noto Sans TC",sans-serif;pointer-events:auto}' +
      '#gtPanel.on{display:flex}' +
      '#gtPanel .gt-h{display:flex;align-items:center;gap:8px;padding:11px 13px;font-weight:900;' +
      'background:linear-gradient(180deg,rgba(120,90,40,.5),rgba(40,32,18,.35));border-bottom:1px solid rgba(225,190,110,.3)}' +
      '#gtPanel .gt-x{margin-left:auto;width:26px;height:26px;border-radius:7px;cursor:pointer;' +
      'background:rgba(255,255,255,.07);border:1px solid rgba(160,200,255,.25);color:#d8e6ff;font-size:15px;line-height:1}' +
      '#gtPanel .gt-tabs{display:flex;gap:6px;padding:10px 13px 0}' +
      '#gtPanel .gt-tabs button{flex:1;padding:7px;border-radius:8px 8px 0 0;cursor:pointer;font-weight:800;font-size:12.5px;' +
      'background:rgba(255,255,255,.05);border:1px solid rgba(150,200,255,.2);color:#bcd2ea}' +
      '#gtPanel .gt-tabs button.on{background:rgba(120,90,40,.45);color:#ffe9b0;border-color:rgba(225,190,110,.55)}' +
      '#gtPanel .gt-b{padding:11px 13px;overflow:auto}' +
      '#gtPanel .gt-sec{font-size:11px;letter-spacing:2px;color:#c9a45c;margin:8px 0 8px}' +
      '#gtPanel .gt-row{display:flex;gap:9px;align-items:center;padding:9px 10px;margin-bottom:7px;border-radius:10px;' +
      'background:rgba(255,255,255,.045);border:1px solid rgba(150,200,255,.16)}' +
      '#gtPanel .gt-row b{color:#ffd98a}' +
      '#gtPanel .gt-row small{display:block;color:#93a8c6;font-size:11.5px}' +
      '#gtPanel .grow{flex:1;min-width:0}' +
      '#gtPanel .gt-btn{padding:6px 12px;border-radius:8px;cursor:pointer;font-weight:800;font-size:12px;' +
      'background:linear-gradient(180deg,#a5802e,#7a5c1c);border:1px solid rgba(255,215,130,.55);color:#fff4d2;white-space:nowrap}' +
      '#gtPanel .gt-btn.off{opacity:.42;cursor:not-allowed}' +
      '#gtPanel .gt-btn.warn{background:linear-gradient(180deg,#8e3a2e,#6e2a1c)}' +
      '#gtPanel select,#gtPanel input{background:rgba(8,16,28,.85);color:#eaf4ff;border:1px solid rgba(140,180,220,.35);' +
      'border-radius:7px;padding:6px 8px;font:12.5px "Noto Sans TC",sans-serif}' +
      '#gtPanel .gt-emblem{width:52px;height:52px;border-radius:12px;display:flex;align-items:center;justify-content:center;' +
      'font-size:24px;border:1px solid rgba(200,170,110,.55);flex:0 0 52px}' +
      '#gtPanel .gt-sw{display:inline-block;width:22px;height:22px;border-radius:6px;cursor:pointer;margin-right:6px;' +
      'border:2px solid transparent;vertical-align:middle}' +
      '#gtPanel .gt-sw.on{border-color:#ffe9b0}';
    document.head.appendChild(s);
  }
  function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function emblemCss(id) {
    var e = EMBLEMS.find(function (x) { return x.id === id; });
    return e ? e.css : EMBLEMS[0].css;
  }
  function invOptions() {
    var I = items(); if (!I) return '';
    return I.INV.filter(function (s) { return s.n > 0 && I.ITEMS[s.id]; })
      .map(function (s) {
        return '<option value="' + s.id + '">' + esc(itemName(s.id)) + ' ×' + s.n +
          '（參考 ' + refPrice(s.id) + 'z）</option>';
      }).join('');
  }
  function guildHtml() {
    var h = '';
    if (S.disbanded) {
      h += '<div class="gt-row"><div class="grow"><b>目前沒有公會</b>' +
        '<small>經驗加成停用中。創建自己的公會（' + CREATE_COST + 'z）或加入 NPC 公會（模擬成員）。</small></div></div>';
      h += '<div class="gt-sec">創建公會</div><div class="gt-row"><div class="grow">' +
        '<input id="gtNewName" maxlength="12" placeholder="公會名稱（最多 12 字）" style="width:60%">' +
        '<div style="margin-top:8px">徽章：' + EMBLEMS.map(function (e) {
          return '<span class="gt-sw' + (S.emblem === e.id ? ' on' : '') + '" data-emblem="' + e.id +
            '" title="' + e.name + '" style="background:' + e.css + '"></span>';
        }).join('') + '</div></div>' +
        '<button class="gt-btn" data-act="create">創建 ' + CREATE_COST + 'z</button></div>';
      h += '<div class="gt-sec">加入 NPC 公會</div>' + NPC_GUILDS.map(function (g, i) {
        return '<div class="gt-row"><div class="gt-emblem" style="background:' + emblemCss(g.emblem) + '">✦</div>' +
          '<div class="grow"><b>' + g.name + '</b>　Lv.' + g.lv + '<small>' + g.note + '</small></div>' +
          '<button class="gt-btn" data-join="' + i + '">加入</button></div>';
      }).join('');
      return h;
    }
    var lv = (window.__GUILD__ && window.__GUILD__.level) || 1;
    var buff = (window.__GUILD__ && window.__GUILD__.buff) || 0;
    h += '<div class="gt-row"><div class="gt-emblem" style="background:' + emblemCss(S.emblem) + '">✦</div>' +
      '<div class="grow"><b>' + esc(guildName()) + '</b>　Lv.' + lv +
      '<small>公會祝福：經驗 +' + buff + '%　我的貢獻 ' + S.contrib + '　金幣 ' + gold() + 'z</small>' +
      '<div style="margin-top:6px">徽章：' + EMBLEMS.map(function (e) {
        return '<span class="gt-sw' + (S.emblem === e.id ? ' on' : '') + '" data-emblem="' + e.id +
          '" title="' + e.name + '" style="background:' + e.css + '"></span>';
      }).join('') + '</div></div></div>';
    h += '<div class="gt-sec">成員（NPC 模擬）</div>' + NPC_MEMBERS.map(function (m) {
      return '<div class="gt-row"><div class="grow"><b>' + m.name + '</b>　' + m.job +
        '<small>貢獻 ' + (m.base + lv * 10) + '</small></div></div>';
    }).join('') +
      '<div class="gt-row"><div class="grow"><b>你</b><small>貢獻 ' + S.contrib + '</small></div></div>';
    h += '<div class="gt-sec">捐獻（10z = 1 貢獻，每日上限 ' + DONATE_DAY_CAP + '，今日已 ' + S.donateToday + '）</div>' +
      '<div class="gt-row"><div class="grow">捐獻金幣提升貢獻，解鎖里程碑獎勵</div>' +
      [100, 500, 1000].map(function (a) {
        return '<button class="gt-btn" data-donate="' + a + '">' + a + 'z</button>';
      }).join('') + '</div>';
    h += '<div class="gt-sec">公會任務（每日）</div><div class="gt-row"><div class="grow">' +
      '<b>討伐魔物 20 隻</b>　' + Math.min(S.guildKill, 20) + ' / 20' +
      '<small>獎勵：貢獻 +30、200z、紅色藥水 ×2</small></div>' +
      (S.guildTaskClaimed ? '<button class="gt-btn off">已領取</button>'
        : '<button class="gt-btn' + (S.guildKill >= 20 ? '' : ' off') + '" data-act="gtask">領取</button>') + '</div>';
    h += '<div class="gt-sec">貢獻里程碑</div>' + MILESTONES.map(function (m) {
      var done = !!S.milestones[m.at], can = !done && S.contrib >= m.at;
      return '<div class="gt-row"><div class="grow"><b>貢獻 ' + m.at + '</b>' +
        '<small>' + m.gold + 'z、' + itemName(m.item) + ' ×' + m.n + '</small></div>' +
        (done ? '<button class="gt-btn off">已領取</button>'
          : '<button class="gt-btn' + (can ? '' : ' off') + '" data-mile="' + m.at + '">領取</button>') + '</div>';
    }).join('');
    h += '<div class="gt-row"><div class="grow"><small>退出／解散後經驗加成停用，貢獻保留；可再創建或加入其他公會。</small></div>' +
      '<button class="gt-btn warn" data-act="disband">' +
      (confirmKey === 'disband' ? '確定退出／解散？' : '退出／解散') + '</button></div>';
    return h;
  }
  function auctionHtml() {
    var h = '<div class="gt-sec">NPC 拍賣品（每日更新，每件限購 1 次）</div>' +
      npcListings().map(function (o) {
        var bought = !!S.npcBought[o.key];
        return '<div class="gt-row"><div class="grow"><b>' + esc(itemName(o.item)) + ' ×' + o.qty + '</b>' +
          '<small>一口價 ' + o.price + 'z（參考價 85%）</small></div>' +
          (bought ? '<button class="gt-btn off">已得標</button>'
            : '<button class="gt-btn" data-npcbuy="' + o.key + '">得標 ' + o.price + 'z</button>') + '</div>';
      }).join('');
    h += '<div class="gt-sec">上架拍賣（上架費 5% 最低 5z、成交手續費 10%、15 分鐘、定價上限參考價 x' + PRICE_CAP_X + '）</div>' +
      '<div class="gt-row"><div class="grow"><select id="gtListItem" style="width:100%">' + invOptions() + '</select>' +
      '<div style="margin-top:7px">數量 <input id="gtListQty" type="number" value="1" min="1" style="width:64px"> ' +
      '起標價 <input id="gtListAsk" type="number" placeholder="z" style="width:96px"> z</div>' +
      '<small>上架即移出背包；NPC 競標者每分鐘出價，定價接近參考價較易成交。流標可領回（上架費不退）。</small></div>' +
      '<button class="gt-btn" data-act="list">上架</button></div>';
    var mine = S.listings.filter(function (L) { return L.state !== 'claimed'; });
    h += '<div class="gt-sec">我的上架</div>' + (mine.length ? mine.map(function (L) {
      var left = Math.max(0, Math.ceil((L.endsAt - Date.now()) / 60000));
      var st = L.state === 'active' ? '競標中（剩約 ' + left + ' 分）'
        : L.state === 'sold' ? '已成交' : L.state === 'expired' ? '已流標' : '已下架';
      var btn = L.state === 'active'
        ? '<button class="gt-btn warn" data-cancel="' + L.id + '">下架退回</button>'
        : '<button class="gt-btn" data-claim="' + L.id + '">' +
          (L.state === 'sold' ? '領取 ' + saleNet(L.bid) + 'z' : '領回物品') + '</button>';
      return '<div class="gt-row"><div class="grow"><b>' + esc(itemName(L.item)) + ' ×' + L.qty + '</b>　' + st +
        '<small>起標 ' + L.ask + 'z' + (L.bid ? '　目前出價 ' + L.bid + 'z（' + esc(L.bidder) + '）' : '　尚無出價') +
        '</small></div>' + btn + '</div>';
    }).join('') : '<div class="gt-row"><div class="grow">尚無上架物品</div></div>');
    return h;
  }
  function tradeHtml() {
    var h = '<div class="gt-sec">收購訂單（每日更新，參考價 140% 收購，每單一次）</div>' +
      dailyOrders().map(function (o) {
        var done = !!S.ordersDone[o.key];
        var have = invCount(o.item);
        return '<div class="gt-row"><div class="grow"><b>' + o.who + '</b> 收購 ' + esc(itemName(o.item)) +
          ' ×' + o.qty + '<small>單價 ' + o.unit + 'z，合計 ' + (o.unit * o.qty) + 'z　背包持有 ×' + have + '</small></div>' +
          (done ? '<button class="gt-btn off">已完成</button>'
            : '<button class="gt-btn' + (have >= o.qty ? '' : ' off') + '" data-order="' + o.key + '">交付</button>') + '</div>';
      }).join('');
    h += '<div class="gt-sec">擺攤出售（參考價 60%，優於商店回收 40%；每日營業額上限 ' + STALL_DAY_CAP +
      'z，今日已售 ' + S.stallToday + 'z）</div>' +
      '<div class="gt-row"><div class="grow"><select id="gtStallItem" style="width:100%">' + invOptions() + '</select>' +
      '<div style="margin-top:7px">數量 <input id="gtStallQty" type="number" value="1" min="1" style="width:64px"></div></div>' +
      '<button class="gt-btn" data-act="stall">出售</button></div>';
    h += '<div class="gt-row"><small>交易對象為 NPC 模擬（單機無多人後端）；裝備中物品不可交易，金幣不會變負數。</small></div>';
    return h;
  }
  function paint() {
    css(); rollDay(); tickAuctions();
    if (!root) {
      root = document.createElement('div');
      root.id = 'gtPanel';
      root.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      document.body.appendChild(root);
    }
    var tabs = [['guild', '🏰 公會'], ['auction', '🔨 拍賣'], ['trade', '🤝 交易']];
    var h = '<div class="gt-h">🏰 公會・拍賣・交易<button class="gt-x">×</button></div>' +
      '<div class="gt-tabs">' + tabs.map(function (t) {
        return '<button data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
      }).join('') + '</div><div class="gt-b">' +
      (tab === 'guild' ? guildHtml() : tab === 'auction' ? auctionHtml() : tradeHtml()) + '</div>';
    root.innerHTML = h;
    root.querySelector('.gt-x').addEventListener('click', function () {
      root.classList.remove('on'); confirmKey = '';
    });
    root.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { tab = b.dataset.tab; confirmKey = ''; paint(); });
    });
    root.querySelectorAll('[data-emblem]').forEach(function (el) {
      el.addEventListener('click', function () { S.emblem = el.dataset.emblem; save(); paint(); });
    });
    root.querySelectorAll('[data-donate]').forEach(function (b) {
      b.addEventListener('click', function () { donate(+b.dataset.donate); });
    });
    root.querySelectorAll('[data-mile]').forEach(function (b) {
      b.addEventListener('click', function () { claimMilestone(+b.dataset.mile); });
    });
    root.querySelectorAll('[data-join]').forEach(function (b) {
      b.addEventListener('click', function () { joinGuild(+b.dataset.join); });
    });
    root.querySelectorAll('[data-npcbuy]').forEach(function (b) {
      b.addEventListener('click', function () { buyNpc(b.dataset.npcbuy); });
    });
    root.querySelectorAll('[data-claim]').forEach(function (b) {
      b.addEventListener('click', function () { claimListing(b.dataset.claim); });
    });
    root.querySelectorAll('[data-cancel]').forEach(function (b) {
      b.addEventListener('click', function () { cancelListing(b.dataset.cancel); });
    });
    root.querySelectorAll('[data-order]').forEach(function (b) {
      b.addEventListener('click', function () { fulfillOrder(b.dataset.order); });
    });
    root.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.dataset.act;
        if (act === 'gtask') claimGuildTask();
        else if (act === 'disband') {
          if (confirmKey !== 'disband') { confirmKey = 'disband'; paint(); return; }
          disband();
        } else if (act === 'create') {
          var inp = root.querySelector('#gtNewName');
          createGuild(inp ? inp.value : '', S.emblem);
        } else if (act === 'list') {
          var sel = root.querySelector('#gtListItem');
          var qty = root.querySelector('#gtListQty');
          var ask = root.querySelector('#gtListAsk');
          if (!sel || !sel.value) { toast('背包沒有可上架的物品'); return; }
          listItem(sel.value, qty ? +qty.value : 1, ask ? +ask.value : 0);
        } else if (act === 'stall') {
          var s2 = root.querySelector('#gtStallItem');
          var q2 = root.querySelector('#gtStallQty');
          if (!s2 || !s2.value) { toast('背包沒有可出售的物品'); return; }
          var total = stallPrice(refPrice(s2.value)) * Math.max(1, q2 ? +q2.value : 1);
          if (total > 5000 && confirmKey !== 'stall') {
            confirmKey = 'stall';
            toast('大額交易 ' + total + 'z，再按一次出售確認', 3000);
            return;
          }
          confirmKey = '';
          stallSell(s2.value, q2 ? +q2.value : 1);
        }
      });
    });
  }
  function open() { paint(); root.classList.add('on'); }
  function bindMenu() {
    var menu = document.getElementById('metaMenu');
    if (menu && !entryBtn) {
      entryBtn = document.createElement('button');
      entryBtn.id = 'gtEntry';
      entryBtn.innerHTML = (window.__UIICON__ ? window.__UIICON__('guild', '🏰') : '<i>🏰</i>') + '公會・拍賣・交易';
      entryBtn.addEventListener('click', function (e) {
        e.stopPropagation(); menu.classList.remove('on'); open();
      });
      menu.appendChild(entryBtn);
    }
  }
  function hookKill() {
    var SV = window.__SAVE__;
    if (!SV || !SV.onKill) return false;
    if (SV.__gtHooked) return true;
    var orig = SV.onKill;
    SV.onKill = function (m) {
      try {
        rollDay();
        if (!S.disbanded && !S.guildTaskClaimed && S.guildKill < 20) { S.guildKill += 1; save(); }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
    SV.__gtHooked = true;
    return true;
  }
  window.addEventListener('keydown', function (e) {
    var t128=e.target; if(t128&&(t128.tagName==='INPUT'||t128.tagName==='TEXTAREA'||t128.isContentEditable)) return; if (e.altKey && e.code === 'KeyT') { e.preventDefault(); open(); }
  });

  load();
  function install() {
    if (!window.__RO3__ || !hookKill()) { setTimeout(install, 600); return; }
    css();
    setInterval(function () { bindMenu(); tickAuctions(); }, 30000);
    bindMenu(); tickAuctions();
  }
  window.__GTRADE__ = {
    open: open, state: S, donate: donate, listItem: listItem,
    claimListing: claimListing, cancelListing: cancelListing,
    fulfillOrder: fulfillOrder, stallSell: stallSell,
    snap: function () {
      return {
        disbanded: S.disbanded, contrib: S.contrib, guildKill: S.guildKill,
        listings: S.listings.map(function (L) { return L.state; }),
        stallToday: S.stallToday
      };
    }
  };
  setTimeout(install, 1000);
})();
