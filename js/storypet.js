/* =========================================================================
   STORYPET · 外傳章劇情鏈＋寵物進化（v70.74 新增、v70.75 改名外傳章，獨立模組）
   盤點：quests.js 已有 q1-q8 單步委託（標示第1-8章、Lv1-70、委託板
   接取/交付、roQuest_v1），不重做。本模組補「多步劇情鏈」外傳章：
   接續第二章 q2（森林裡的哥布林）完成＋Lv.25 解鎖，6 步依序推進
   （對話/討伐/探索），目標怪皆為現有地圖既有出怪，不新增美術。
   寵物：pet.js 波利跟隨撿取、petplus.js 捕捉/餵食升級（上限 Lv.40）/
   出戰協戰已存在、無進化；本模組補二階/三階進化（條件/確認/加成/
   外觀染色與稱號），進化階存寵物物件 evo 欄（roPet_v1 相容，
   舊寵物無 evo 欄視為一階），攻擊倍率由 petplus atkOf 讀 evo。
   狀態存 yiyuStory3_v1（不動三槽）；獎勵走既有 API
   （player.gold / __SAVE__.gainExp / __ROITEM__ 背包）。
   入口：☰ 選單「外傳章・寵物進化」＋ Alt+M（v70.76 按鈕名與面板「外傳章・齒輪碎片」一致）；面板 pointer-events:auto。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__STORY3__) return;
  var LS = 'yiyuStory3_v1';
  var GATE_LV = 25;
  /* 外傳章 6 步；獎勵對照 q3（480exp/650z）~q4（900/1100）同帶不膨脹，
     全章合計 4150 EXP / 4650z / 藍水2 / 紅水4 / 翅膀2 */
  var STEPS = [
    { id: 's1', type: 'visit', map: 'prontera', title: '商隊的求援',
      desc: '吉芬森林平靜後，普隆德拉商隊捎來消息：往夢羅克的商路被晶石封死。回普隆德拉中央聽取詳情。',
      exp: 150, gold: 200 },
    { id: 's2', type: 'kill', map: 'moc_fild07', target: 'crystalbeast', need: 12, title: '晶石封路',
      desc: '夢羅克沙漠的晶棘沙獸在商路上築起晶牆。擊碎 12 隻，替駱駝隊開路。',
      exp: 400, gold: 500, item: 'bluePot', n: 2 },
    { id: 's3', type: 'kill', map: 'moc_fild07', target: 'sand_hyena', need: 10, title: '沙暴鬣狗群',
      desc: '晶牆倒塌驚動了沙暴鬣狗群，牠們正圍獵落單的商隊駱駝。擊退 10 隻。',
      exp: 550, gold: 650 },
    { id: 's4', type: 'visit', map: 'gef_fild07', title: '森林的回聲',
      desc: '沙獸身上的晶石帶著時鐘塔的齒輪紋路。先回吉芬魔法森林，向老樹確認異變的源頭。',
      exp: 250, gold: 300 },
    { id: 's5', type: 'kill', map: 'c_tower4', target: 'clock', need: 12, title: '齒輪異響',
      desc: '源頭在艾爾帕蘭時鐘塔：失控的鐘怪把齒輪碎片散向各地。擊退 12 隻鐘怪。',
      exp: 800, gold: 900, item: 'redPot', n: 4 },
    { id: 's6', type: 'kill', map: 'pay_fild08', target: 'eldertreant', need: 3, title: '楓林的守護者',
      desc: '最後一塊齒輪碎片落在斐揚楓林，苔木樹人被碎片力量激怒。安撫 3 隻，取回碎片，外傳章完結。',
      exp: 2000, gold: 2100, item: 'flyWing', n: 2 }
  ];
  /* 寵物進化：二階 Lv.10＋主人 Lv.25＋2000z，攻擊 x1.25；
     三階 Lv.25＋主人 Lv.50＋8000z，攻擊 x1.6（對照餵食成本與
     Lv.40 攻擊約 142，三階約 227，不壓過玩家本體） */
  var EVO = [
    null,
    { stage: 2, name: '二階', petLv: 10, ownerLv: 25, gold: 2000, mult: 1.25, mark: ' ✦', tint: 0xbfe8ff },
    { stage: 3, name: '三階', petLv: 25, ownerLv: 50, gold: 8000, mult: 1.6, mark: ' ✦✦', tint: 0xffe2a8 }
  ];
  var S = { step: 0, n: 0, done: false, claimed: {} };
  var root = null, entryBtn = null, trackEl = null, confirmIdx = -1;

  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (d && typeof d === 'object') {
        S.step = Math.max(0, Math.min(STEPS.length, d.step | 0));
        S.n = Math.max(0, d.n | 0);
        S.done = !!d.done || S.step >= STEPS.length;
        S.claimed = (d.claimed && typeof d.claimed === 'object') ? d.claimed : {};
      }
    } catch (e) {}
  }
  function toast(txt, ms) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = txt; el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('on'); }, ms || 2600);
  }
  function player() { return window.__RO3__ && window.__RO3__.player; }
  function zoneId() { return window.__RO3__ && window.__RO3__.ZONE && window.__RO3__.ZONE.id; }
  function lv() { return (window.__SAVE__ && window.__SAVE__.PROG && window.__SAVE__.PROG.lv) || 1; }
  function q2Done() {
    var q = window.__QUEST__;
    return !!(q && q.state && q.state.done && q.state.done.q2);
  }
  function unlocked() { return q2Done() && lv() >= GATE_LV; }
  function cur() { return S.done ? null : STEPS[S.step] || null; }
  function mobName(key) {
    try { var d = window.__MOBDB__ && window.__MOBDB__.get(key); return (d && d.cn) || key; }
    catch (e) { return key; }
  }
  function mapName(id) {
    if (id === 'prontera') return '普隆德拉中央';
    try { return window.__RO3__.WORLD_MAPS[id].cn || id; } catch (e) { return id; }
  }
  function addItem(id, n) {
    var I = window.__ROITEM__;
    if (!I || !I.ITEMS[id]) return false;
    var s = I.INV.find(function (x) { return x.id === id; });
    if (s) s.n += n; else I.INV.push({ id: id, n: n });
    try { I.refresh(); } catch (e) {}
    return true;
  }
  function payGold(n) {
    var p = player(); if (!p) return;
    p.gold += n;
    var el = document.getElementById('uiGold');
    if (el) el.textContent = p.gold;
  }

  /* ---- 章節推進：完成一步自動領獎（claimed 防重領）、進下一步 ---- */
  function completeStep() {
    var st = cur(); if (!st) return;
    if (!S.claimed[st.id]) {
      S.claimed[st.id] = 1;
      if (window.__SAVE__ && window.__SAVE__.gainExp) window.__SAVE__.gainExp(st.exp || 0);
      payGold(st.gold || 0);
      if (st.item) addItem(st.item, st.n || 1);
    }
    S.step += 1; S.n = 0;
    if (S.step >= STEPS.length) {
      S.done = true;
      toast('<b>外傳章完成！</b> 齒輪碎片回收完畢　+' + st.exp + ' EXP　+' + st.gold + 'z', 3400);
    } else {
      toast('<b>外傳章・' + st.title + ' 完成</b>　+' + st.exp + ' EXP　+' + st.gold + 'z<br>下一步：' + STEPS[S.step].title, 3000);
    }
    save(); paintTrack(); if (root && root.classList.contains('on')) paint();
    if (window.__SAVE__ && window.__SAVE__.auto) { try { window.__SAVE__.auto(500); } catch (e) {} }
  }
  function onKill(m) {
    if (!m || S.done || !unlocked()) return;
    var st = cur();
    if (!st || st.type !== 'kill') return;
    var key = m.mobKey || (m.def && m.def.key) || m.type || '';
    if (key !== st.target || zoneId() !== st.map) return;
    S.n += 1;
    if (S.n >= st.need) { completeStep(); return; }
    if (S.n === 1 || S.n === Math.floor(st.need / 2) || S.n === st.need - 1)
      toast('外傳章・' + st.title + '　' + S.n + ' / ' + st.need);
    save(); paintTrack();
  }
  function tickVisit() {
    if (S.done || !unlocked()) return;
    var st = cur();
    if (st && st.type === 'visit' && zoneId() === st.map) completeStep();
  }
  function hookKill() {
    var SV = window.__SAVE__;
    if (!SV || !SV.onKill) return false;
    if (SV.__story3Hooked) return true;
    var orig = SV.onKill;
    SV.onKill = function (m) { try { onKill(m); } catch (e) {} return orig.apply(this, arguments); };
    SV.__story3Hooked = true;
    return true;
  }

  /* ---- 寵物進化 ---- */
  function pets() {
    var x = window.__PETX__;
    return (x && x.state && Array.isArray(x.state.pets)) ? x.state.pets : [];
  }
  function evoOf(pt) { return Math.max(1, Math.min(3, (pt && pt.evo) | 0 || 1)); }
  function nextEvo(pt) { var e = evoOf(pt); return e >= 3 ? null : EVO[e]; }
  function evoCheck(pt) {
    var nx = nextEvo(pt); if (!nx) return { ok: false, why: '已是最高階' };
    var p = player();
    if ((pt.lv || 1) < nx.petLv) return { ok: false, why: '寵物需 Lv.' + nx.petLv + '（目前 Lv.' + (pt.lv || 1) + '）' };
    if (lv() < nx.ownerLv) return { ok: false, why: '主人需 Lv.' + nx.ownerLv + '（目前 Lv.' + lv() + '）' };
    if (!p || (p.gold | 0) < nx.gold) return { ok: false, why: '需要 ' + nx.gold + 'z' };
    return { ok: true, nx: nx };
  }
  function evolve(i) {
    var list = pets(), pt = list[i];
    if (!pt) return false;
    var chk = evoCheck(pt);
    if (!chk.ok) { toast('無法進化：' + chk.why); return false; }
    var nx = chk.nx, p = player();
    p.gold -= nx.gold;
    var el = document.getElementById('uiGold'); if (el) el.textContent = p.gold;
    if (!pt.evoBase) pt.evoBase = String(pt.cn || '').replace(/ ✦+$/, '');
    pt.evo = nx.stage;
    pt.cn = pt.evoBase + nx.mark;
    /* 存回 petplus 的 roPet_v1（同一份 state 物件，只補 evo/evoBase/cn） */
    try { localStorage.setItem('roPet_v1', JSON.stringify(window.__PETX__.state)); } catch (e) {}
    confirmIdx = -1;
    toast('<b style="color:#ffe2a8">✨ 進化成功！</b> ' + pt.cn + '（' + nx.name + '，攻擊 x' + nx.mult + '）', 3200);
    applyPetLook();
    paint();
    if (window.__SAVE__ && window.__SAVE__.auto) { try { window.__SAVE__.auto(500); } catch (e) {} }
    return true;
  }
  /* 跟隨波利外觀：依出戰寵物階級染色＋名牌稱號（顯示層，不改圖檔） */
  function applyPetLook() {
    try {
      var act = window.__PETX__ && window.__PETX__.active && window.__PETX__.active();
      var stage = act ? evoOf(act) : 1;
      var spr = window.__PET__ && window.__PET__.sprite && window.__PET__.sprite();
      if (spr && spr.material && spr.material.color)
        spr.material.color.setHex(stage >= 3 ? EVO[2].tint : stage === 2 ? EVO[1].tint : 0xffffff);
      var tag = document.getElementById('petTag');
      if (tag) tag.textContent = '波利' + (stage >= 3 ? EVO[2].mark : stage === 2 ? EVO[1].mark : '');
    } catch (e) {}
  }

  /* ---- UI ---- */
  function css() {
    if (document.getElementById('story3CSS')) return;
    var s = document.createElement('style');
    s.id = 'story3CSS';
    s.textContent =
      '#story3Panel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9998;' +
      'width:min(560px,94vw);max-height:82vh;display:none;flex-direction:column;border-radius:14px;overflow:hidden;' +
      'background:linear-gradient(180deg,rgba(16,26,44,.985),rgba(9,16,28,.99));border:1px solid rgba(225,190,110,.45);' +
      'box-shadow:0 22px 60px rgba(0,0,0,.62);color:#e6efff;font:500 13px/1.55 "Noto Sans TC",sans-serif;pointer-events:auto}' +
      '#story3Panel.on{display:flex}' +
      '#story3Panel .sp-h{display:flex;align-items:center;gap:8px;padding:11px 13px;font-weight:900;' +
      'background:linear-gradient(180deg,rgba(120,90,40,.5),rgba(40,32,18,.35));border-bottom:1px solid rgba(225,190,110,.3)}' +
      '#story3Panel .sp-x{margin-left:auto;width:26px;height:26px;border-radius:7px;cursor:pointer;' +
      'background:rgba(255,255,255,.07);border:1px solid rgba(160,200,255,.25);color:#d8e6ff;font-size:15px;line-height:1}' +
      '#story3Panel .sp-b{padding:11px 13px;overflow:auto}' +
      '#story3Panel .sp-sec{font-size:11px;letter-spacing:2px;color:#c9a45c;margin:6px 0 8px}' +
      '#story3Panel .sp-row{display:flex;gap:9px;align-items:center;padding:9px 10px;margin-bottom:7px;border-radius:10px;' +
      'background:rgba(255,255,255,.045);border:1px solid rgba(150,200,255,.16)}' +
      '#story3Panel .sp-row.cur{border-color:rgba(255,210,110,.65)}' +
      '#story3Panel .sp-row.done{opacity:.55}' +
      '#story3Panel .sp-row b{color:#ffd98a}' +
      '#story3Panel .sp-row small{display:block;color:#93a8c6;font-size:11.5px}' +
      '#story3Panel .grow{flex:1;min-width:0}' +
      '#story3Panel .sp-btn{padding:6px 12px;border-radius:8px;cursor:pointer;font-weight:800;font-size:12px;' +
      'background:linear-gradient(180deg,#a5802e,#7a5c1c);border:1px solid rgba(255,215,130,.55);color:#fff4d2;white-space:nowrap}' +
      '#story3Panel .sp-btn.off{opacity:.42;cursor:not-allowed}' +
      '#story3Track{position:fixed;left:14px;bottom:172px;z-index:85;width:236px;display:none;cursor:pointer;' +
      'background:linear-gradient(180deg,rgba(28,22,12,.93),rgba(16,14,8,.88));border:1px solid rgba(225,190,110,.45);' +
      'border-left:3px solid #d7a94c;border-radius:8px;padding:8px 10px 9px;color:#fff3d2;' +
      'box-shadow:0 8px 24px rgba(0,0,0,.35);font-family:"Microsoft YaHei",sans-serif;pointer-events:auto}' +
      '#story3Track.on{display:block}' +
      '#story3Track .st-k{font-size:9px;letter-spacing:2px;color:#c9a45c}' +
      '#story3Track .st-t{font-size:12px;font-weight:700;margin:2px 0 3px}' +
      '#story3Track .st-o{font-size:11px;color:#d8c9a8}' +
      '@media (max-width:820px){#story3Track{left:8px;bottom:204px;width:198px}}';
    document.head.appendChild(s);
  }
  function paintTrack() {
    if (!trackEl) return;
    var st = cur();
    if (!st || !unlocked() || window.__LOBBY_ON__) { trackEl.classList.remove('on'); return; }
    var obj = st.type === 'kill'
      ? mapName(st.map) + '　' + mobName(st.target) + ' ' + Math.min(S.n, st.need) + '/' + st.need
      : '前往 ' + mapName(st.map);
    trackEl.innerHTML = '<div class="st-k">外傳章 ' + (S.step + 1) + '/' + STEPS.length + '</div>' +
      '<div class="st-t">' + st.title + '</div><div class="st-o">' + obj + '</div>';
    trackEl.classList.add('on');
  }
  function paint() {
    css();
    if (!root) {
      root = document.createElement('div');
      root.id = 'story3Panel';
      root.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      document.body.appendChild(root);
    }
    var h = '<div class="sp-h">📖 外傳章・齒輪碎片<button class="sp-x">×</button></div><div class="sp-b">';
    if (!unlocked() && !S.done) {
      h += '<div class="sp-row"><div class="grow"><b>尚未解鎖</b><small>完成第二章委託「森林裡的哥布林」（委託板）且 Lv.' +
        GATE_LV + ' 後開啟。目前：第二章' + (q2Done() ? '已完成' : '未完成') + '、Lv.' + lv() + '</small></div></div>';
    }
    STEPS.forEach(function (st, i) {
      var cls = S.done || i < S.step ? 'done' : i === S.step ? 'cur' : '';
      var state = S.done || i < S.step ? '已完成' : i === S.step ? '進行中' : '未開啟';
      var obj = st.type === 'kill'
        ? mapName(st.map) + ' 討伐 ' + mobName(st.target) + ' ×' + st.need + (i === S.step ? '（' + Math.min(S.n, st.need) + '/' + st.need + '）' : '')
        : '前往 ' + mapName(st.map);
      h += '<div class="sp-row ' + cls + '"><div class="grow"><b>' + (i + 1) + '. ' + st.title + '</b>　<small style="display:inline">' + state + '</small>' +
        '<small>' + st.desc + '</small><small>' + obj + '　獎勵 ' + st.exp + ' EXP / ' + st.gold + 'z' +
        (st.item ? ' / ' + ((window.__ROITEM__ && window.__ROITEM__.ITEMS[st.item]) ? window.__ROITEM__.ITEMS[st.item].name : st.item) + ' ×' + st.n : '') + '</small></div>' +
        (i === S.step && unlocked() ? '<button class="sp-btn" data-go="' + st.map + '">前往</button>' : '') + '</div>';
    });
    h += '<div class="sp-sec">🐾 寵物進化</div>';
    var list = pets();
    if (!list.length) h += '<div class="sp-row"><div class="grow">還沒有寵物<small>擊殺怪物有機會馴服（寵物欄），餵食升級後可在此進化。</small></div></div>';
    list.forEach(function (pt, i) {
      var stage = evoOf(pt), nx = nextEvo(pt), chk = evoCheck(pt);
      var atk = window.__PETX__ && window.__PETX__.atk ? window.__PETX__.atk(i) : '-';
      h += '<div class="sp-row"><div class="grow"><b>' + pt.cn + '</b>　' + (stage === 1 ? '一階' : stage === 2 ? '二階' : '三階') +
        '<small>Lv.' + (pt.lv || 1) + '　攻擊 ' + atk + (nx ? '　下一階：' + nx.name + '（寵物 Lv.' + nx.petLv + '＋主人 Lv.' + nx.ownerLv + '＋' + nx.gold + 'z，攻擊 x' + nx.mult + '）' : '　已是最高階') + '</small></div>' +
        (nx ? '<button class="sp-btn' + (chk.ok ? '' : ' off') + '" data-evo="' + i + '">' +
          (confirmIdx === i ? '確定進化？不可逆' : '進化 ' + nx.gold + 'z') + '</button>' : '') + '</div>';
      if (nx && !chk.ok) h += '<div class="sp-row" style="padding:4px 10px"><small>' + chk.why + '</small></div>';
    });
    h += '<div class="sp-row"><small>進化不可逆；出戰寵物進化後跟隨外觀染色、名牌加 ✦ 稱號，協戰攻擊依倍率提升。</small></div>';
    h += '</div>';
    root.innerHTML = h;
    root.querySelector('.sp-x').addEventListener('click', function () { root.classList.remove('on'); confirmIdx = -1; });
    root.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () {
        var R = window.__RO3__;
        if (R && R.warpTo && zoneId() !== b.dataset.go) R.warpTo(b.dataset.go);
        root.classList.remove('on');
      });
    });
    root.querySelectorAll('[data-evo]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.evo;
        if (confirmIdx !== i) { confirmIdx = i; paint(); return; }
        evolve(i);
      });
    });
  }
  function open() { paint(); root.classList.add('on'); }
  function bindMenu() {
    var menu = document.getElementById('metaMenu');
    if (menu && !entryBtn) {
      entryBtn = document.createElement('button');
      entryBtn.id = 'story3Entry';
      entryBtn.innerHTML = (window.__UIICON__ ? window.__UIICON__('story', '📖') : '<i>📖</i>') + '外傳章・寵物進化';
      entryBtn.addEventListener('click', function (e) {
        e.stopPropagation(); menu.classList.remove('on'); open();
      });
      menu.appendChild(entryBtn);
    }
  }
  window.addEventListener('keydown', function (e) {
    var t128=e.target; if(t128&&(t128.tagName==='INPUT'||t128.tagName==='TEXTAREA'||t128.isContentEditable)) return; if (e.altKey && e.code === 'KeyM') { e.preventDefault(); open(); }
  });

  load();
  function install() {
    if (!window.__RO3__ || !hookKill()) { setTimeout(install, 600); return; }
    css();
    trackEl = document.createElement('div');
    trackEl.id = 'story3Track';
    trackEl.addEventListener('click', open);
    document.body.appendChild(trackEl);
    setInterval(function () { bindMenu(); tickVisit(); paintTrack(); applyPetLook(); }, 800);
    bindMenu(); paintTrack();
  }
  window.__STORY3__ = {
    steps: STEPS, evo: EVO, state: S, open: open, unlocked: unlocked,
    snap: function () {
      return { step: S.step, n: S.n, done: S.done, unlocked: unlocked(), cur: cur() && cur().id };
    }
  };
  setTimeout(install, 1000);
})();
