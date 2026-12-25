/* =========================================================================
   QUEST · 任務與引導（獨立模組）
   - 六章主線 + 兩張重複委託
   - 擊殺計數、任務追蹤、目標金環、獎勵領取
   - 進度存 localStorage：roQuest_v1
   ========================================================================= */
(function () {
  'use strict';
  if (window.__QUEST__) return;

  const LS = 'roQuest_v1';
  const QUESTS = [
    { id: 'q1', ch: 1, title: '草原的綠色訪客', map: 'prt_fild08', target: 'green_slime', need: 10, lv: 1,
      exp: 120, gold: 150, item: 'redPot', n: 3,
      desc: '南門草原的綠芽史萊姆最近變多了。清理 10 隻，讓商隊能安全進城。' },
    { id: 'q2', ch: 2, title: '森林裡的哥布林', map: 'gef_fild07', target: 'goblin', need: 12, lv: 10,
      exp: 240, gold: 320, item: 'bluePot', n: 2,
      desc: '吉芬森林的哥布林在砍伐老樹。擊退 12 隻，保護森林邊界。' },
    { id: 'q3', ch: 3, title: '沙漠的晶石獸', map: 'moc_fild07', target: 'crystalbeast', need: 15, lv: 25,
      exp: 480, gold: 650, item: 'flyWing', n: 3,
      desc: '夢羅克沙漠的晶石獸阻斷了商路。擊碎 15 隻，讓駱駝隊通過。' },
    { id: 'q4', ch: 4, title: '鐘塔的齒輪聲', map: 'c_tower4', target: 'clock', need: 15, lv: 40,
      exp: 900, gold: 1100, item: 'redPot', n: 6,
      desc: '鐘塔四樓的齒輪守衛失控了。擊退 15 隻，讓鐘聲重新響起。' },
    { id: 'q5', ch: 5, title: '月夜下的樹妖', map: 'pay_fild08', target: 'mvp_moonlight', need: 1, lv: 55,
      exp: 2000, gold: 2600, item: 'crown', n: 1,
      desc: '斐揚楓林深處的月蝕樹妖甦醒。討伐牠，取回被奪走的月光。' },
    { id: 'q6', ch: 6, title: '時空之主的終章', map: 'c_tower4', target: 'mvp_chronos', need: 1, lv: 70,
      exp: 4200, gold: 6000, item: 'chronoStaff', n: 1,
      desc: '鐘塔頂端的時空裂縫再次張開。擊敗時空之主，結束這場輪迴。' },
    { id: 'q7', ch: 7, title: '冰原上的靈鹿', map: 'ama_fild01', target: 'frostdeer', need: 12, lv: 45,
      exp: 1500, gold: 1800, item: 'bluePot', n: 5,
      desc: '冰原的靈鹿被寒氣逼得離開棲地，開始衝撞旅人。安撫 12 隻，替商隊開路。' },
    { id: 'q8', ch: 8, title: '深淵晶龍的鱗光', map: 'abbey02', target: 'abyssdrake', need: 10, lv: 50,
      exp: 2400, gold: 2800, item: 'redPot', n: 8,
      desc: '修道院地下的深淵晶龍不斷增生。擊退 10 隻，阻止牠們爬上地面。' },
    { id: 'r1', title: '草原巡邏', map: 'prt_fild08', target: 'green_slime', need: 20, lv: 1,
      exp: 260, gold: 260, item: 'redPot', n: 2, repeat: true,
      desc: '可重複委託：清理 20 隻綠芽史萊姆，維持南門草原安全。' },
    { id: 'r2', title: '森林清掃', map: 'gef_fild07', target: 'goblin', need: 20, lv: 10,
      exp: 420, gold: 450, item: 'bluePot', n: 2, repeat: true,
      desc: '可重複委託：擊退 20 隻哥布林，讓伐木隊敢進森林。' }
  ];
  /* ---------------- 每日委託（v45.5） ----------------
     - 依日期輪換 3 件，擊殺自動計數（免接取），隔日自動重置
     - 完成累積「城鎮聲望」，商店永久折扣 */
  const DAILY_POOL = [
    { map: 'prt_fild08', target: 'green_slime', need: 12, lv: 1, exp: 150, gold: 170 },
    { map: 'gef_fild07', target: 'goblin', need: 12, lv: 10, exp: 280, gold: 340 },
    { map: 'moc_fild07', target: 'crystalbeast', need: 10, lv: 25, exp: 430, gold: 520 },
    { map: 'c_tower4', target: 'clock', need: 10, lv: 40, exp: 760, gold: 900 }
  ];
  function dayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function daySeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mobCn(key) {
    try {
      const d = window.__MOBDB__ && window.__MOBDB__.get(key);
      return (d && d.cn) || key;
    } catch (e) { return key; }
  }
  const DAILY = [];
  (function buildDaily() {
    const dk = dayKey();
    let seed = daySeed(dk);
    const pool = DAILY_POOL.slice();
    for (let i = 0; i < 3 && pool.length; i++) {
      seed = (seed * 1103515245 + 12345) >>> 0;
      const q = pool.splice(seed % pool.length, 1)[0];
      DAILY.push({
        id: 'dl' + i, daily: true, repeat: true, ch: 0,
        title: '每日委託 · 討伐 ' + mobCn(q.target),
        map: q.map, target: q.target, need: q.need, lv: q.lv,
        exp: q.exp, gold: q.gold,
        desc: '每日輪換委託：在' + q.map + ' 討伐 ' + q.need + ' 隻' + mobCn(q.target) +
          '。擊殺自動計數，隔日重置，完成可累積城鎮聲望。'
      });
    }
    DAILY.forEach((q) => QUESTS.push(q));
  })();

  const QMAP = {};
  QUESTS.forEach((q) => { QMAP[q.id] = q; });

  let ST = { v: 1, accepted: {}, done: {}, tracked: null, rep: 0, daily: null };
  let ready = false, root = null, trackEl = null, hookTries = 0;
  let ringPool = [], lastTrackPaint = 0, lastMilestone = {};

  /* ---------------- 小工具 ---------------- */
  function lsGet() {
    try {
      const d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (!d || typeof d !== 'object') return;
      ST.v = 1;
      ST.accepted = d.accepted && typeof d.accepted === 'object' ? d.accepted : {};
      ST.done = d.done && typeof d.done === 'object' ? d.done : {};
      ST.tracked = QMAP[d.tracked] ? d.tracked : null;
      ST.rep = d.rep | 0 || 0;
      ST.daily = (d.daily && typeof d.daily === 'object') ? d.daily : null;
      Object.keys(ST.accepted).forEach((id) => {
        if (!QMAP[id]) delete ST.accepted[id];
      });
      if (!ST.daily || ST.daily.day !== dayKey()) ST.daily = { day: dayKey(), n: {}, done: {} };
    } catch (e) {}
  }
  function lsSet() {
    try { localStorage.setItem(LS, JSON.stringify(ST)); } catch (e) {}
    try { if (window.__SAVE__ && window.__SAVE__.auto) window.__SAVE__.auto(500); } catch (e) {}
  }
  function toast(txt) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = txt;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('on'), 1800);
  }
  function p() { return window.__RO3__ && window.__RO3__.player; }
  function zone() { return window.__RO3__ && window.__RO3__.ZONE; }
  function lv() { return (window.__SAVE__ && window.__SAVE__.PROG && window.__SAVE__.PROG.lv) || 1; }
  function mobName(key) {
    try {
      const d = window.__MOBDB__ && window.__MOBDB__.get(key);
      return d && d.cn ? d.cn : key;
    } catch (e) { return key; }
  }
  function mapName(id) {
    try { return window.__RO3__.WORLD_MAPS[id].cn || id; } catch (e) { return id; }
  }
  function qstate(q) {
    if (q.daily) {
      if (ST.daily && ST.daily.done[q.id]) return 'done';
      const dn = (ST.daily && ST.daily.n[q.id]) || 0;
      return dn >= q.need ? 'ready' : 'active';
    }
    const a = ST.accepted[q.id];
    if (a) return a.n >= q.need ? 'ready' : 'active';
    if (!q.repeat && ST.done[q.id]) return 'done';
    return 'available';
  }
  function boardPos() {
    try {
      const n = window.__TOWNPLUS__ && window.__TOWNPLUS__.npcs().find((x) => x.id === 'questboard');
      if (n) return { x: n.x, z: n.z };
    } catch (e) {}
    return { x: -5.4, z: 12.0 };
  }
  function nearBoard() {
    const R = window.__RO3__, P = p();
    if (!R || !P || !zone() || zone().id !== 'prontera') return false;
    const b = boardPos();
    return Math.hypot(P.pos.x - b.x, P.pos.z - b.z) <= 9;
  }
  function goQuest(q) {
    const R = window.__RO3__, P = p();
    if (!R || !P || !q) return false;
    const st = qstate(q);
    if (st === 'ready') {
      if (nearBoard()) { toast('已在委託板旁，請直接領取獎勵'); return true; }
      if (zone() && zone().id !== 'prontera') R.warpTo('prontera');
      setTimeout(() => { R.moveTo(boardPos().x, boardPos().z); toast('前往普隆德拉委託板交付'); }, 900);
      return true;
    }
    if (!ST.accepted[q.id]) { accept(q); }
    if (zone() && zone().id !== q.map) R.warpTo(q.map);
    setTimeout(() => {
      let best = null, bd = 1e9;
      try {
        (R.G.monsters || []).forEach((m) => {
          if (m.dead) return;
          const key = m.mobKey || (m.def && m.def.key);
          if (key !== q.target) return;
          const d = Math.hypot(P.pos.x - m.pos.x, P.pos.z - m.pos.z);
          if (d < bd) { bd = d; best = m; }
        });
      } catch (e) {}
      if (best) { R.moveTo(best.pos.x, best.pos.z); toast('已導航至最近的 <b>' + mobName(q.target) + '</b>'); }
      else toast('已抵達 <b>' + mapName(q.map) + '</b>，開始尋找目標');
    }, 1000);
    return true;
  }
  function addItem(id, n) {
    const I = window.__ROITEM__;
    if (!I || !I.ITEMS[id]) return false;
    const s = I.INV.find((x) => x.id === id);
    if (s) s.n += n; else I.INV.push({ id, n });
    try { I.refresh(); } catch (e) {}
    return true;
  }
  function payGold(n) {
    const P = p();
    if (!P) return;
    P.gold += n;
    const el = document.getElementById('uiGold');
    if (el) el.textContent = P.gold;
  }

  /* ---------------- CSS ---------------- */
  function css() {
    if (document.getElementById('questCSS')) return;
    const st = document.createElement('style');
    st.id = 'questCSS';
    st.textContent = `
      #questPanel{position:fixed;inset:0;z-index:150;display:none;align-items:center;justify-content:center;
        background:rgba(4,10,18,.62);backdrop-filter:blur(3px);font-family:"Microsoft YaHei",sans-serif}
      #questPanel.on{display:flex}
      .qp-shell{width:min(640px,94vw);max-height:84vh;display:flex;flex-direction:column;
        background:linear-gradient(180deg,#16243a,#0d1623);border:1px solid rgba(225,190,110,.6);
        border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.6);color:#eaf2ff;overflow:hidden}
      .qp-head{display:flex;align-items:center;gap:10px;padding:13px 16px;
        background:linear-gradient(90deg,rgba(200,160,70,.22),rgba(30,52,80,.2));border-bottom:1px solid rgba(225,190,110,.22)}
      .qp-head b{font-size:15px;letter-spacing:2px;color:#ffe9b0;flex:1}
      .qp-head span{font-size:11px;color:#9fb2ca}
      .qp-x{width:26px;height:26px;border-radius:7px;border:1px solid rgba(180,205,235,.3);
        background:rgba(30,50,75,.5);color:#dbe9fb;font-size:16px;cursor:pointer}
      .qp-body{padding:12px 14px 6px;overflow:auto}
      .qp-empty{padding:30px 10px;text-align:center;color:#98abc4;font-size:13px}
      .qp-sec{font-size:10px;letter-spacing:2px;color:#9db4cf;padding:6px 2px 7px;border-bottom:1px solid rgba(120,160,200,.12);margin-bottom:8px}
      .qp-card{border:1px solid rgba(130,170,215,.2);border-radius:9px;margin-bottom:10px;
        background:rgba(22,38,58,.72);overflow:hidden}
      .qp-card.ready{border-color:rgba(255,210,110,.65);box-shadow:0 0 18px rgba(255,190,80,.08) inset}
      .qp-card.done{opacity:.6}
      .qp-top{display:flex;align-items:center;gap:8px;padding:10px 12px 4px}
      .qp-badge{font-size:10px;padding:2px 7px;border-radius:9px;border:1px solid rgba(150,190,240,.3);color:#a9c8e8}
      .qp-badge.ready{color:#ffe39a;border-color:rgba(255,210,110,.6);background:rgba(120,90,30,.25)}
      .qp-badge.active{color:#9fe3ad;border-color:rgba(110,220,150,.45)}
      .qp-badge.done{color:#9aa7b8}
      .qp-title{font-size:14px;font-weight:700;color:#f2f7ff;flex:1}
      .qp-ch{font-size:10px;color:#c8a860}
      .qp-desc{font-size:12px;line-height:1.65;color:#b6c7dc;padding:2px 12px 4px}
      .qp-meta{display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:#91a7c0;padding:0 12px 8px}
      .qp-meta b{color:#e6f0ff}
      .qp-bar{height:6px;background:rgba(10,18,30,.8);margin:0 12px 9px;border-radius:4px;overflow:hidden}
      .qp-bar i{display:block;height:100%;background:linear-gradient(90deg,#4fae7a,#9fe3ad);border-radius:4px}
      .qp-bar.ready i{background:linear-gradient(90deg,#d29a32,#ffe39a)}
      .qp-foot{display:flex;gap:8px;padding:0 12px 11px}
      .qp-btn{border:1px solid rgba(150,190,235,.35);background:rgba(40,70,105,.55);color:#dcecff;
        border-radius:6px;padding:5px 12px;font-size:12px;cursor:pointer}
      .qp-btn:hover{background:rgba(60,105,150,.65)}
      .qp-btn.main{border-color:rgba(255,210,110,.6);background:rgba(120,85,30,.55);color:#ffe9b0}
      .qp-btn.ghost{opacity:.75}
      .qp-reward{font-size:11px;color:#ffd98a;padding:0 12px 9px}
      #questTrack{position:fixed;left:14px;bottom:96px;z-index:85;width:236px;display:none;
        background:linear-gradient(180deg,rgba(16,28,44,.93),rgba(10,18,30,.88));
        border:1px solid rgba(225,190,110,.38);border-left:3px solid #d7a94c;border-radius:8px;
        padding:8px 10px 9px;color:#e9f2ff;box-shadow:0 8px 24px rgba(0,0,0,.35);
        font-family:"Microsoft YaHei",sans-serif;cursor:pointer}
      #questTrack.on{display:block}
      #questTrack .qt-k{font-size:9px;letter-spacing:2px;color:#c9a45c}
      #questTrack .qt-t{font-size:12px;font-weight:700;margin:2px 0 3px;color:#fff3d2}
      #questTrack .qt-o{font-size:11px;color:#b6c8dd}
      #questTrack .qt-b{height:4px;background:rgba(0,0,0,.35);border-radius:3px;margin-top:6px;overflow:hidden}
      #questTrack .qt-b i{display:block;height:100%;background:#7dd7a0}
      @media (max-width:820px), (pointer:coarse){
        #questTrack{left:8px;bottom:128px;width:198px}
      }
    `;
    document.head.appendChild(st);
  }

  /* ---------------- UI ---------------- */
  function ui() {
    if (root) return;
    css();
    root = document.createElement('div');
    root.id = 'questPanel';
    root.innerHTML =
      '<div class="qp-shell">' +
      '  <div class="qp-head"><b>委託板 · QUEST BOARD</b><span class="qp-lv"></span>' +
      '    <button class="qp-x" title="關閉">×</button></div>' +
      '  <div class="qp-body"></div>' +
      '</div>';
    document.body.appendChild(root);
    root.querySelector('.qp-x').addEventListener('click', close);
    root.addEventListener('click', (e) => { if (e.target === root) close(); });

    trackEl = document.createElement('div');
    trackEl.id = 'questTrack';
    trackEl.addEventListener('click', open);
    document.body.appendChild(trackEl);
  }

  function open() {
    if (!ready) { toast('任務系統載入中…'); return; }
    ui();
    root.classList.add('on');
    paint();
  }
  function close() { if (root) root.classList.remove('on'); }

  function card(q) {
    const st = qstate(q);
    const a = q.daily
      ? { n: (ST.daily && ST.daily.n[q.id]) || 0 }
      : (ST.accepted[q.id] || { n: 0 });
    const pct = Math.min(100, Math.round((a.n / q.need) * 100));
    const badge = q.daily
      ? (st === 'done' ? '已領取' : st === 'ready' ? '可領取' : '今日')
      : (st === 'ready' ? '可交付' : st === 'active' ? '進行中' : st === 'done' ? '已完成' : '可接受');
    const reward = '經驗 <b>' + q.exp + '</b>　金幣 <b>' + q.gold + 'z</b>' +
      (q.item ? '　' + (window.__ROITEM__ && window.__ROITEM__.ITEMS[q.item] ? window.__ROITEM__.ITEMS[q.item].name : q.item) + ' ×' + q.n : '');
    let btns = '';
    if (st === 'available') btns = '<button class="qp-btn main" data-act="acceptGo">接受並前往</button>' +
      '<button class="qp-btn" data-act="accept">只接受</button>';
    else if (st === 'active' && q.daily) btns =
      '<button class="qp-btn main" data-act="go">前往目標</button>' +
      '<button class="qp-btn" data-act="track">' + (ST.tracked === q.id ? '追蹤中' : '追蹤') + '</button>';
    else if (st === 'active') btns =
      '<button class="qp-btn main" data-act="go">前往目標</button>' +
      '<button class="qp-btn" data-act="track">' + (ST.tracked === q.id ? '追蹤中' : '追蹤') + '</button>' +
      '<button class="qp-btn ghost" data-act="drop">放棄</button>';
    else if (st === 'ready') btns =
      '<button class="qp-btn main" data-act="claim">領取獎勵</button>' +
      '<button class="qp-btn" data-act="go">回委託板</button>' +
      '<button class="qp-btn" data-act="track">' + (ST.tracked === q.id ? '追蹤中' : '追蹤') + '</button>';
    const lock = (q.lv && lv() < q.lv) ? '<span class="qp-badge" style="color:#ff9a9a;border-color:rgba(255,120,120,.45)">Lv.' + q.lv + ' 解鎖</span>' : '';
    return '<div class="qp-card ' + st + '" data-id="' + q.id + '">' +
      '<div class="qp-top"><span class="qp-badge ' + st + '">' + badge + '</span>' +
      '<span class="qp-title">' + q.title + '</span>' + (q.ch ? '<span class="qp-ch">第 ' + q.ch + ' 章</span>' : '') + lock + '</div>' +
      '<div class="qp-desc">' + q.desc + '</div>' +
      '<div class="qp-meta"><span>地點 <b>' + mapName(q.map) + '</b></span>' +
      '<span>目標 <b>' + mobName(q.target) + '</b> ×' + q.need + '</span>' +
      '<span>進度 <b>' + Math.min(a.n, q.need) + ' / ' + q.need + '</b></span></div>' +
      '<div class="qp-bar ' + st + '"><i style="width:' + pct + '%"></i></div>' +
      '<div class="qp-reward">獎勵：' + reward + '</div>' +
      '<div class="qp-foot">' + btns + '</div>' +
      '</div>';
  }

  function paint() {
    if (!root) return;
    const body = root.querySelector('.qp-body');
    root.querySelector('.qp-lv').textContent = 'Lv.' + lv() + '　城鎮聲望 ' + (ST.rep | 0) +
      (window.__REP__ && window.__REP__.discountPct() ? '（商店 -' + window.__REP__.discountPct() + '%）' : '');
    const active = QUESTS.filter((q) => qstate(q) === 'active' || qstate(q) === 'ready');
    const avail = QUESTS.filter((q) => qstate(q) === 'available');
    const done = QUESTS.filter((q) => qstate(q) === 'done');
    let html = '';
    if (!active.length && !avail.length) html = '<div class="qp-empty">目前沒有新的委託，冒險者。</div>';
    if (active.length) html += '<div class="qp-sec">進行中的委託</div>' + active.map(card).join('');
    if (avail.length) html += '<div class="qp-sec">可接受委託</div>' + avail.map(card).join('');
    if (done.length) html += '<div class="qp-sec">已完成</div>' + done.map(card).join('');
    body.innerHTML = html;
    body.querySelectorAll('button[data-act]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = b.closest('.qp-card').dataset.id;
        const q = QMAP[id];
        const act = b.dataset.act;
        if (!q) return;
        if (act === 'accept') accept(q);
        else if (act === 'acceptGo') { accept(q); goQuest(q); close(); }
        else if (act === 'go') { goQuest(q); close(); }
        else if (act === 'track') { ST.tracked = q.id; lsSet(); paint(); paintTrack(true); toast('已追蹤：' + q.title); }
        else if (act === 'drop') { delete ST.accepted[q.id]; if (ST.tracked === q.id) ST.tracked = null; lsSet(); paint(); paintTrack(true); }
        else if (act === 'claim') claim(q);
      });
    });
    paintTrack(true);
  }

  function accept(q) {
    if (lv() < (q.lv || 1)) { toast('需要 Lv.' + q.lv + ' 才能接受此委託'); return; }
    if (!ST.accepted[q.id]) ST.accepted[q.id] = { n: 0 };
    ST.tracked = q.id;
    lsSet(); paint(); paintTrack(true);
    toast('接受委託：<b>' + q.title + '</b>');
  }

  function claim(q) {
    if (q.daily) {
      if (!ST.daily || ST.daily.done[q.id] || (ST.daily.n[q.id] || 0) < q.need) return;
      if (!nearBoard()) { toast('請回普隆德拉委託板領取每日獎勵'); goQuest(q); return; }
      if (window.__SAVE__ && window.__SAVE__.gainExp) window.__SAVE__.gainExp(q.exp || 0);
      payGold(q.gold || 0);
      ST.daily.done[q.id] = 1;
      ST.rep = (ST.rep | 0) + 3;
      if (ST.tracked === q.id) ST.tracked = null;
      lsSet(); paint(); paintTrack(true);
      if (window.__SFX__) window.__SFX__.quest();
      const dsc = window.__REP__ ? window.__REP__.discountPct() : 0;
      toast('<b>每日委託完成！</b> 聲望 +3（目前 ' + (ST.rep | 0) + '）' +
        (dsc ? '　商店折扣 ' + dsc + '%' : '') + '　+' + q.gold + 'z');
      return;
    }
    const a = ST.accepted[q.id];
    if (!a || a.n < q.need) return;
    if (!nearBoard()) { toast('請回普隆德拉委託板領取獎勵'); goQuest(q); return; }
    if (window.__SAVE__ && window.__SAVE__.gainExp) window.__SAVE__.gainExp(q.exp || 0);
    payGold(q.gold || 0);
    if (q.item) addItem(q.item, q.n || 1);
    delete ST.accepted[q.id];
    if (q.repeat) { /* 可再次接取 */ }
    else { ST.done[q.id] = (ST.done[q.id] || 0) + 1; }
    if (ST.tracked === q.id) ST.tracked = null;
    lsSet(); paint(); paintTrack(true);
    toast('<b>委託完成！</b> ' + q.title + '　+' + q.exp + ' EXP　+' + q.gold + 'z');
  }

  function paintTrack(force) {
    if (!trackEl) return;
    const now = performance.now();
    if (!force && now - lastTrackPaint < 220) return;
    lastTrackPaint = now;
    const q = ST.tracked ? QMAP[ST.tracked] : null;
    let a = q ? ST.accepted[q.id] : null;
    if (q && q.daily) a = { n: (ST.daily && ST.daily.n[q.id]) || 0, dailyDone: !!(ST.daily && ST.daily.done[q.id]) };
    if (!q || !a) { trackEl.classList.remove('on'); return; }
    const n = Math.min(a.n, q.need);
    const pct = Math.round((n / q.need) * 100);
    trackEl.innerHTML =
      '<div class="qt-k">QUEST TRACKER</div>' +
      '<div class="qt-t">' + q.title + '</div>' +
      '<div class="qt-o">' + mapName(q.map) + '　' + mobName(q.target) + ' ' + n + '/' + q.need +
      (n >= q.need ? '　<b style="color:#ffe39a">可交付</b>' : '') + '</div>' +
      '<div class="qt-b"><i style="width:' + pct + '%"></i></div>';
    trackEl.classList.add('on');
  }

  /* ---------------- 擊殺鉤子 ---------------- */
  function onKill(m) {
    if (!m) return;
    const key = m.mobKey || (m.def && m.def.key) || (m.type || '');
    const zid = (zone() && zone().id) || '';
    let changed = false;
    Object.keys(ST.accepted).forEach((id) => {
      const q = QMAP[id];
      const a = ST.accepted[id];
      if (!q || !a || a.n >= q.need) return;
      if (q.map && zid !== q.map) return;
      if (key !== q.target) return;
      a.n += 1;
      changed = true;
      if (a.n >= q.need) {
        toast('委託目標完成：<b>' + q.title + '</b>　回委託板領取');
      } else if (a.n === 1 || a.n === Math.floor(q.need / 2) || a.n === q.need - 1) {
        toast(q.title + '　' + a.n + ' / ' + q.need);
      }
    });
    // v45.5：每日委託自動計數（不用接取，當天有效）
    if (ST.daily) {
      if (ST.daily.day !== dayKey()) ST.daily = { day: dayKey(), n: {}, done: {} };
      DAILY.forEach((q) => {
        if (ST.daily.done[q.id]) return;
        if (q.map && zid !== q.map) return;
        if (key !== q.target) return;
        const dn = ST.daily.n[q.id] || 0;
        if (dn >= q.need) return;
        ST.daily.n[q.id] = dn + 1;
        changed = true;
        if (dn + 1 >= q.need) toast('每日委託完成：<b>' + q.title + '</b>　回委託板領取');
      });
    }
    if (changed) { lsSet(); paintTrack(true); if (root && root.classList.contains('on')) paint(); }
  }

  function installHook() {
    const S = window.__SAVE__;
    if (!S || !S.onKill) return false;
    if (S.__questHooked) return true;
    const orig = S.onKill;
    S.onKill = function (m) {
      try { onKill(m); } catch (e) {}
      return orig.apply(this, arguments);
    };
    S.__questHooked = true;
    return true;
  }

  /* ---------------- 目標金環 ---------------- */
  function ringMesh() {
    const g = new THREE.RingGeometry(0.78, 1.12, 28);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
      color: 0xffd76a, transparent: true, opacity: 0.0, depthWrite: false,
      side: THREE.DoubleSide, depthTest: false
    }));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 14;
    m.visible = false;
    window.__RO3__.scene.add(m);
    return m;
  }
  function updateRings(t) {
    if (!ready || !window.__RO3__ || !window.__RO3__.scene) return;
    const q = ST.tracked ? QMAP[ST.tracked] : null;
    const R = window.__RO3__;
    const zid = zone() && zone().id;
    let list = [];
    if (q && zid === q.map) {
      list = (R.G.monsters || []).filter((m) => !m.dead && (m.mobKey || (m.def && m.def.key)) === q.target).slice(0, 10);
    }
    while (ringPool.length < 10) ringPool.push(ringMesh());
    ringPool.forEach((r, i) => {
      const m = list[i];
      if (!m) { r.visible = false; return; }
      r.visible = true;
      r.position.set(m.pos.x, (m.pos.y || 0) + 0.07, m.pos.z);
      r.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.07);
      r.material.opacity = 0.45 + Math.abs(Math.sin(t * 2.4 + i)) * 0.3;
    });
  }

  /* ---------------- 主迴圈 ---------------- */
  function frame(t) {
    requestAnimationFrame(frame);
    if (!ready) return;
    if (window.__LOBBY_ON__) { if (root) root.classList.remove('on'); if (trackEl) trackEl.classList.remove('on'); return; }
    paintTrack(false);
    updateRings(t / 1000);
  }

  function install() {
    if (!window.__RO3__ || !window.__ROITEM__ || !window.__SAVE__ || !window.__MOBDB__) {
      if (hookTries++ < 40) setTimeout(install, 400);
      return;
    }
    if (!installHook()) { if (hookTries++ < 40) setTimeout(install, 400); return; }
    ready = true;
    // 每日委託標題用中文名（__MOBDB__ 載入後才有人名/怪名表）
    DAILY.forEach((q) => {
      q.title = '每日委託 · 討伐 ' + mobName(q.target);
      q.desc = '每日輪換委託：在' + mapName(q.map) + ' 討伐 ' + q.need + ' 隻' + mobName(q.target) +
        '。擊殺自動計數，隔日重置，完成可累積城鎮聲望。';
    });
    ui();
    paintTrack(true);
    requestAnimationFrame(frame);
    window.__QUEST__.ready = true;
  }

  /* ---------------- 對外 ---------------- */
  // v45.5：城鎮聲望——每日委託每完成一件 +3，永久商店折扣
  window.__REP__ = {
    get: function () { return ST.rep | 0; },
    discountPct: function () {
      const r = ST.rep | 0;
      return r >= 60 ? 10 : r >= 30 ? 6 : r >= 12 ? 3 : 0;
    },
    discount: function () { return this.discountPct() / 100; }
  };

  window.__QUEST__ = {
    ready: false, list: QUESTS, state: ST, daily: DAILY,
    open, close, accept, claim,
    reset() {
      ST.v = 1; ST.accepted = {}; ST.done = {}; ST.tracked = null;
      try { localStorage.removeItem(LS); } catch (e) {}
      lsSet(); paint(); paintTrack(true);
    },
    qstate, mapName, mobName, goQuest, nearBoard, boardPos,
    snap() {
      return {
        accepted: JSON.parse(JSON.stringify(ST.accepted)),
        done: JSON.parse(JSON.stringify(ST.done)),
        tracked: ST.tracked
      };
    },
    restore(d) {
      if (!d) return;
      ST.accepted = JSON.parse(JSON.stringify(d.accepted || {}));
      ST.done = JSON.parse(JSON.stringify(d.done || {}));
      ST.tracked = d.tracked || null;
      lsSet(); paint(); paintTrack(true);
    }
  };

  lsGet();
  if (!ST.daily || ST.daily.day !== dayKey()) ST.daily = { day: dayKey(), n: {}, done: {} };
  setTimeout(install, 600);
})();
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
/* =========================================================================
   MOBILE · 手機虛擬搖桿（獨立模組）
   - 只在觸控裝置或窄螢幕顯示
   - 搖桿直接轉成 WASD 鍵盤事件，沿用原本移動、跑步與碰撞
   ========================================================================= */
(function () {
  'use strict';
  if (window.__MOBILE__) return;

  const KEYS = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd' };
  const state = { KeyW: false, KeyA: false, KeyS: false, KeyD: false };
  let base = null, knob = null, active = false, pid = null;

  function coarse() {
    return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || window.innerWidth <= 820;
  }
  function key(code, on) {
    if (state[code] === on) return;
    state[code] = on;
    try {
      window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', {
        key: KEYS[code], code, bubbles: true, cancelable: true
      }));
    } catch (e) {}
  }
  function releaseAll() { Object.keys(state).forEach((k) => key(k, false)); }

  function css() {
    if (document.getElementById('mobileCSS')) return;
    const st = document.createElement('style');
    st.id = 'mobileCSS';
    st.textContent = `
      #joyBase{position:fixed;left:20px;bottom:260px;z-index:92;width:116px;height:116px;border-radius:50%;
        background:radial-gradient(circle at 50% 50%,rgba(30,52,78,.72),rgba(10,18,30,.62));
        border:2px solid rgba(160,200,240,.34);box-shadow:0 8px 24px rgba(0,0,0,.35);
        touch-action:none;user-select:none;display:none}
      #joyBase.on{display:block}
      #joyKnob{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;
        background:radial-gradient(circle at 36% 30%,#dff3ff,#6196c8 62%,#315b85);
        border:2px solid rgba(235,248,255,.7);box-shadow:0 4px 14px rgba(0,0,0,.4);
        pointer-events:none}
      #joyBase::after{content:"移動";position:absolute;left:50%;bottom:-19px;transform:translateX(-50%);
        font:10px "Microsoft YaHei";color:rgba(220,238,255,.7);white-space:nowrap}
      @media (pointer:coarse) and (max-height:560px){#joyBase{bottom:230px;width:96px;height:96px}}
    `;
    document.head.appendChild(st);
  }

  function build() {
    css();
    base = document.createElement('div');
    base.id = 'joyBase';
    knob = document.createElement('div');
    knob.id = 'joyKnob';
    base.appendChild(knob);
    document.body.appendChild(base);
    base.addEventListener('pointerdown', down);
    base.addEventListener('pointermove', move);
    base.addEventListener('pointerup', up);
    base.addEventListener('pointercancel', up);
    base.addEventListener('lostpointercapture', up);
    base.addEventListener('touchstart', tstart, { passive: false });
    base.addEventListener('touchmove', tmove, { passive: false });
    base.addEventListener('touchend', tend, { passive: false });
    base.addEventListener('touchcancel', tend, { passive: false });
  }

  function center() {
    const r = base.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 - 22 };
  }
  function down(e) {
    if (e.button !== undefined && e.button !== 0) return;
    active = true;
    pid = e.pointerId;
    try { base.setPointerCapture(pid); } catch (err) {}
    moveAt(e.clientX, e.clientY);
    e.preventDefault(); e.stopPropagation();
  }
  function move(e) {
    if (!active || (pid !== null && e.pointerId !== pid)) return;
    moveAt(e.clientX, e.clientY);
    e.preventDefault(); e.stopPropagation();
  }
  function moveAt(cx, cy) {
    const c = center();
    let dx = cx - c.x, dy = cy - c.y;
    const d = Math.hypot(dx, dy);
    if (d > c.r) { dx = dx / d * c.r; dy = dy / d * c.r; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    const nx = dx / c.r, ny = dy / c.r;
    const dead = 0.18;
    // v43.7：搖桿除了四方向鍵，另外輸出類比量，走近走慢、推到底小跑都由它決定
    const J = window.__JOY__ || (window.__JOY__ = { on: false, x: 0, y: 0 });
    J.on = true; J.x = nx; J.y = ny;
    key('KeyA', nx < -dead);
    key('KeyD', nx > dead);
    key('KeyW', ny < -dead);
    key('KeyS', ny > dead);
  }
  function joyClear() {
    const J = window.__JOY__;
    if (J) { J.on = false; J.x = 0; J.y = 0; }
  }
  function up(e) {
    if (pid !== null && e && e.pointerId !== undefined && e.pointerId !== pid) return;
    active = false; pid = null;
    knob.style.transform = 'translate(0,0)';
    joyClear();
    releaseAll();
    if (e) { e.preventDefault(); e.stopPropagation(); }
  }
  function tstart(e) {
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    active = true; pid = null;
    moveAt(t.clientX, t.clientY);
    e.preventDefault(); e.stopPropagation();
  }
  function tmove(e) {
    if (!active) return;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    moveAt(t.clientX, t.clientY);
    e.preventDefault(); e.stopPropagation();
  }
  function tend(e) {
    active = false; pid = null;
    knob.style.transform = 'translate(0,0)';
    releaseAll();
    if (e) { e.preventDefault(); e.stopPropagation(); }
  }

  function loop() {
    requestAnimationFrame(loop);
    if (!base) return;
    const on = coarse() && !window.__LOBBY_ON__ && !window.__GPAUSE__;
    base.classList.toggle('on', !!on);
    if (!on && active) up();
  }

  window.addEventListener('blur', () => { if (active) up(); });
  build();
  requestAnimationFrame(loop);
  window.__MOBILE__ = { show: !!coarse(), release: releaseAll };
})();
/* =========================================================================
   MOVEFX · 移動細節（獨立模組）
   - 跑步時腳下揚塵；停下後自然消散
   - 不影響移動、不新增碰撞
   ========================================================================= */
(function () {
  'use strict';
  if (window.__MOVEFX__) return;

  let tex = null;
  let pool = [];
  let next = 0;
  let acc = 0;
  let last = performance.now();

  function dustTex() {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    grd.addColorStop(0, 'rgba(225,210,175,.55)');
    grd.addColorStop(.55, 'rgba(210,190,150,.28)');
    grd.addColorStop(1, 'rgba(200,180,140,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(32, 32, 30, 0, 6.28); g.fill();
    tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }

  function spawn(x, y, z, big) {
    const R = window.__RO3__;
    if (!R || !R.ZONE) return;
    let s = pool.find((p) => !p.life);
    if (!s) {
      s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: dustTex(), transparent: true, depthWrite: false, opacity: 0
      }));
      s.renderOrder = 6;
      pool.push(s);
    }
    if (!s.parent) R.ZONE.group.add(s);
    s.position.set(x + (Math.random() - 0.5) * 0.5, y + 0.04, z + (Math.random() - 0.5) * 0.3);
    const k = big ? 1.0 : 0.7;
    s.scale.set(k, k * 0.72, 1);
    s.material.opacity = 0.5;
    s.userData.life = big ? 0.65 : 0.5;
    s.userData.max = s.userData.life;
    s.userData.vy = 0.05;
    s.userData.vx = (Math.random() - 0.5) * 0.25;
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now;
    const R = window.__RO3__;
    if (!R || !R.player) return;

    pool.forEach((s) => {
      if (!s.userData.life) { s.visible = false; return; }
      s.visible = true;
      s.userData.life -= dt;
      const t = Math.max(0, s.userData.life / s.userData.max);
      s.material.opacity = 0.5 * t;
      s.position.y += s.userData.vy * dt;
      s.position.x += s.userData.vx * dt;
      const k = (0.7 + (1 - t) * 0.55) * (s.userData.max > 0.6 ? 1.35 : 1);
      s.scale.set(k, k * 0.72, 1);
      if (s.userData.life <= 0) { s.userData.life = 0; s.visible = false; }
    });

    if (window.__LOBBY_ON__ || window.__GPAUSE__) return;
    const p = R.player;
    if (!(p.running && p.actualMoved)) { acc = 0; return; }
    acc += dt;
    if (acc < 0.07) return;
    acc = 0;
    const back = p.sheetRole === 'walk' ? 0.35 : 0;
    spawn(p.pos.x, R.terrainY(p.pos.x, p.pos.z), p.pos.z - back, true);
    if (Math.random() < 0.5) spawn(p.pos.x, R.terrainY(p.pos.x, p.pos.z), p.pos.z - back, false);
  }

  function loop(now) { requestAnimationFrame(loop); try { tick(now); } catch (e) {} }

  function stash() {
    pool.forEach((s) => { s.userData.life = 0; if (s.parent) s.parent.remove(s); });
  }

  function install() {
    if (!window.__RO3__ || !THREE) { setTimeout(install, 500); return; }
    requestAnimationFrame(loop);
    window.__MOVEFX__ = { dust: spawn, clear: stash, ready: true };
  }
  setTimeout(install, 900);
})();
/* =========================================================================
   PET · 冒險搭檔（獨立模組）
   - 波利寵物跟隨、自動撿取 2 格內掉落物
   - P 鍵或右下角按鈕可召回／召喚
   ========================================================================= */
(function () {
  'use strict';
  if (window.__PET__) return;

  let pet = null;
  let tag = null;
  let chip = null;
  let on = true;
  let last = performance.now();
  let nextPick = 0;
  let bob = 0;

  try { on = localStorage.getItem('roPet_v1') !== '0'; } catch (e) {}

  function art() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.scale(2, 2);
    // 果凍身體
    const grd = g.createRadialGradient(58, 50, 8, 64, 64, 58);
    grd.addColorStop(0, '#b9f5a6');
    grd.addColorStop(.55, '#6fd06a');
    grd.addColorStop(1, '#3d9a45');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(64, 15);
    g.bezierCurveTo(102, 15, 118, 43, 114, 78);
    g.bezierCurveTo(110, 111, 86, 122, 64, 122);
    g.bezierCurveTo(42, 122, 18, 111, 14, 78);
    g.bezierCurveTo(10, 43, 26, 15, 64, 15);
    g.fill();
    // 高光
    g.fillStyle = 'rgba(235,255,225,.55)';
    g.beginPath(); g.ellipse(43, 42, 15, 11, -0.6, 0, 6.28); g.fill();
    g.fillStyle = 'rgba(235,255,225,.35)';
    g.beginPath(); g.ellipse(86, 39, 7, 5, -0.4, 0, 6.28); g.fill();
    // 眼睛
    g.fillStyle = '#1f2b1d';
    g.beginPath(); g.ellipse(46, 68, 8, 11, 0, 0, 6.28); g.fill();
    g.beginPath(); g.ellipse(82, 68, 8, 11, 0, 0, 6.28); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(43, 63, 3, 0, 6.28); g.fill();
    g.beginPath(); g.arc(79, 63, 3, 0, 6.28); g.fill();
    // 腮紅
    g.fillStyle = 'rgba(240,120,120,.55)';
    g.beginPath(); g.arc(32, 86, 6, 0, 6.28); g.fill();
    g.beginPath(); g.arc(96, 86, 6, 0, 6.28); g.fill();
    // 嘴
    g.strokeStyle = '#23402a'; g.lineWidth = 2;
    g.beginPath(); g.arc(64, 86, 10, 0.2, Math.PI - 0.2); g.stroke();
    // 底部陰影
    g.fillStyle = 'rgba(20,50,20,.18)';
    g.beginPath(); g.ellipse(64, 120, 24, 5, 0, 0, 6.28); g.fill();

    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }

  function ui() {
    if (document.getElementById('petCSS')) return;
    const st = document.createElement('style');
    st.id = 'petCSS';
    st.textContent = `
      #petChip{position:fixed;right:18px;bottom:262px;z-index:90;display:flex;align-items:center;gap:7px;
        background:rgba(12,24,40,.88);border:1px solid rgba(140,225,150,.5);border-radius:12px;
        padding:5px 10px;color:#d7ffd7;font:12px "Microsoft YaHei";cursor:pointer;
        box-shadow:0 6px 18px rgba(0,0,0,.3);user-select:none}
      #petChip.off{opacity:.5;border-color:rgba(120,150,120,.35);color:#9fb49f}
      #petChip b{color:#8dff95;font-size:12px}
      #petChip .dot{width:7px;height:7px;border-radius:50%;background:#7dff84;box-shadow:0 0 7px #7dff84}
      #petTag{position:fixed;z-index:87;transform:translate(-50%,-100%);pointer-events:none;
        background:rgba(12,24,40,.9);border:1px solid rgba(140,225,150,.55);border-radius:9px;
        padding:2px 8px;color:#d8ffd8;font:700 11px "Microsoft YaHei";white-space:nowrap;display:none}
    `;
    document.head.appendChild(st);

    chip = document.createElement('div');
    chip.id = 'petChip';
    chip.innerHTML = '<span class="dot"></span><b>波利</b><span>跟隨中</span>';
    document.body.appendChild(chip);
    chip.addEventListener('click', () => toggle());

    tag = document.createElement('div');
    tag.id = 'petTag';
    tag.textContent = '波利';
    document.body.appendChild(tag);
  }

  function toggle() {
    on = !on;
    try { localStorage.setItem('roPet_v1', on ? '1' : '0'); } catch (e) {}
    if (pet) pet.visible = on;
    if (!on && tag) tag.style.display = 'none';
    if (chip) {
      chip.classList.toggle('off', !on);
      chip.querySelector('span:last-child').textContent = on ? '跟隨中' : '已召回';
    }
    if (on && pet && window.__RO3__) {
      pet.position.set(window.__RO3__.player.pos.x + 1.2, window.__RO3__.terrainY(0, 0), window.__RO3__.player.pos.z + 0.6);
    }
  }

  function spawnPet() {
    const R = window.__RO3__;
    if (!R || pet) return;
    pet = new THREE.Sprite(new THREE.SpriteMaterial({ map: art(), transparent: true, depthWrite: false, depthTest: false }));
    pet.center.set(.5, 0);
    pet.scale.set(1.05, 1.05, 1);
    pet.renderOrder = 24;
    pet.visible = on;
    R.ZONE.group.add(pet);
    pet.position.set(R.player.pos.x + 1.3, R.terrainY(R.player.pos.x, R.player.pos.z), R.player.pos.z + 0.5);
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now;
    const R = window.__RO3__;
    if (!R || !R.ZONE) return;
    if (!pet) spawnPet();
    if (!pet) return;

    if (pet.parent !== R.ZONE.group) { R.ZONE.group.add(pet); }
    const paused = !!(window.__GPAUSE__ || window.__LOBBY_ON__);
    pet.visible = on && !paused;
    if (tag) tag.style.display = 'none';
    if (paused || !on) return;

    const p = R.player, pp = pet.position;
    const dx = p.pos.x + 1.15 - pp.x, dz = p.pos.z + 0.55 - pp.z;
    const d = Math.hypot(dx, dz);
    if (d > 7) { pp.x = p.pos.x + 1.15; pp.z = p.pos.z + 0.55; }
    else if (d > 0.05) {
      const k = Math.min(1, dt * (d > 2.5 ? 7.5 : 4.2));
      pp.x += dx * k; pp.z += dz * k;
    }
    bob += dt * 3.4;
    pp.y = R.terrainY(pp.x, pp.z) + Math.abs(Math.sin(bob)) * 0.1;
    const squash = 1 + Math.sin(bob * 2) * 0.035;
    pet.scale.set(1.05 * squash, 1.05 / squash, 1);

    // v70.57 螢幕空間名牌（同 pet.js/visfix）：底=內容頂上方6px、置中內容中心
    const s = R.toScreen(pp.x, pp.y, pp.z);
    const sx = R.toScreen(pp.x + 1, pp.y, pp.z);
    const pxPerUnit = Math.abs(sx.x - s.x);
    const petImg = pet.material && pet.material.map && pet.material.map.image;
    const isArt = !!(petImg && petImg.src);
    const topFrac = isArt ? 0.76 : 0.89;
    const cxFrac = isArt ? 0.539 : 0.5;
    const anchorY = pet.center ? pet.center.y : 0;
    const tagX = s.x + (cxFrac - 0.5) * Math.abs(pet.scale.x) * pxPerUnit;
    const tagY = s.y - (topFrac - anchorY) * Math.abs(pet.scale.y) * pxPerUnit - 6;
    if (tag && s.visible && pxPerUnit > 0 && tagX > -30 && tagX < innerWidth + 30 && tagY > 30) {
      tag.style.display = 'block';
      tag.style.left = tagX + 'px';
      tag.style.top = tagY + 'px';
    }

    // 自動撿取 2 格內掉落
    if (now > nextPick && window.__LOOT__ && R.G && R.G.loots) {
      nextPick = now + 900;
      const l = R.G.loots.find((it) => !it.taken && Math.hypot(it.x - pp.x, it.z - pp.z) < 2.0);
      if (l) {
        try {
          window.__LOOT__.pick(l);
          l.taken = true;
          if (l.sprite && l.sprite.parent) l.sprite.parent.remove(l.sprite);
        } catch (e) {}
      }
    }
  }

  function loop(now) { requestAnimationFrame(loop); try { tick(now); } catch (e) {} }

  function install() {
    if (!window.__RO3__ || !THREE) { setTimeout(install, 500); return; }
    ui();
    spawnPet();
    requestAnimationFrame(loop);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' && !e.ctrlKey && !e.metaKey && !e.altKey) toggle();
    });
    window.__PET__ = { toggle, get on() { return on; }, ready: true, sprite: () => pet };
  }
  setTimeout(install, 1000);
})();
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
  function buffPct() { return Math.min(40, level() * 3 + Math.min(10, rep())); }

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
/* =========================================================================
   GUIDE · 新手引導 2.0（獨立模組）
   - 移動 → 接委託 → 打怪 → 回板領獎 → 自由冒險
   - 進度存 localStorage：roGuide_v1
   ========================================================================= */
(function () {
  'use strict';
  if (window.__GUIDE__) return;
  const LS = 'roGuide_v1';
  let S = { step: 0, done: false };
  let bar = null, ready = false;

  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (d && typeof d.step === 'number') S = { step: Math.max(0, Math.min(5, d.step)), done: !!d.done };
    } catch (e) {}
  }
  function q1() { return window.__QUEST__ && window.__QUEST__.list.find((q) => q.id === 'q1'); }
  function q1n() {
    try { return (window.__QUEST__.state.accepted.q1 || {}).n || 0; } catch (e) { return 0; }
  }
  function q1done() {
    try { return !!window.__QUEST__.state.done.q1; } catch (e) { return false; }
  }

  const STEPS = [
    { t: '冒險開始', d: '用 <b>WASD／方向鍵</b> 移動，按住 <b>Shift</b> 加速。', b: '開始冒險', act: () => go(1) },
    { t: '接受第一個委託', d: '到普隆德拉中央的 <b>委託板</b>，接下「草原的綠色訪客」。', b: '打開委託板', act: () => { if (window.__QUEST__) window.__QUEST__.open(); } },
    { t: '接下委託', d: '在委託板選擇 <b>接受並前往</b>，系統會自動帶你到南門草原。', b: '', act: null },
    { t: '擊退綠芽史萊姆', d: '在南門草原擊退 <b>10 隻</b> 綠芽史萊姆。', b: '前往目標', act: () => { const q = q1(); if (q && window.__QUEST__) { window.__QUEST__.goQuest(q); window.__QUEST__.close(); } } },
    { t: '回報委託', d: '回到普隆德拉 <b>委託板</b>，領取經驗、金幣與獎勵。', b: '回委託板', act: () => { const q = q1(); if (q && window.__QUEST__) { window.__QUEST__.goQuest(q); window.__QUEST__.close(); } } },
    { t: '自由冒險', d: '你已學會基本循環：接委託 → 出城打怪 → 回板領獎。', b: '完成', act: () => finish() }
  ];

  function go(n) {
    if (S.done) return;
    S.step = Math.max(0, Math.min(5, n));
    save(); paint();
  }
  function finish() { S.done = true; S.step = 5; save(); paint(); }

  function css() {
    if (document.getElementById('guideCSS')) return;
    const st = document.createElement('style');
    st.id = 'guideCSS';
    st.textContent = `
      #guideBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom));z-index:120;
        width:min(420px,52vw);display:none;background:linear-gradient(180deg,rgba(18,32,52,.96),rgba(10,18,30,.96));
        border:1px solid rgba(225,190,110,.55);border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.45);
        color:#eaf2ff;font-family:"Microsoft YaHei",sans-serif;overflow:hidden}
      #guideBar.on{display:block}
      .gb-head{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid rgba(225,190,110,.18)}
      .gb-head b{flex:1;font-size:12px;letter-spacing:1.4px;color:#ffe9b0}
      .gb-head i{font-style:normal;font-size:10px;color:#8fa6c2}
      .gb-skip{background:none;border:0;color:#8fa6c2;font-size:11px;cursor:pointer}
      .gb-body{padding:9px 13px 11px;font-size:12px;line-height:1.6;color:#cdddf0}
      .gb-body b{color:#ffe2a0}
      .gb-foot{display:flex;gap:8px;padding:0 13px 11px}
      .gb-btn{flex:1;padding:8px;border-radius:7px;border:1px solid rgba(225,190,110,.65);
        background:linear-gradient(180deg,#3a2c14,#241a0c);color:#ffe9b0;font:700 12px "Microsoft YaHei",sans-serif;cursor:pointer}
      .gb-btn.ghost{background:rgba(30,48,72,.7);border-color:rgba(140,180,220,.35);color:#cfe0f4}
      @media (max-width:820px), (pointer:coarse) {
        #guideBar{left:50%;transform:translateX(-50%);bottom:calc(360px + env(safe-area-inset-bottom));width:min(300px,86vw)}
        body.guide-on #questTrack, body.guide-on #mvpRadar, body.guide-on #petChip, body.guide-on #guildBtn{display:none!important}
      }
    `;
    document.head.appendChild(st);
  }

  function paint() {
    if (!bar) return;
    if (S.done) { bar.classList.remove('on'); document.body.classList.remove('guide-on'); return; }
    const s = STEPS[S.step];
    bar.querySelector('.gb-head b').textContent = s.t;
    bar.querySelector('.gb-head i').textContent = 'STEP ' + (S.step + 1) + ' / 6';
    bar.querySelector('.gb-body').innerHTML = s.d;
    const btn = bar.querySelector('.gb-main');
    if (s.b) { btn.textContent = s.b; btn.style.display = 'block'; } else btn.style.display = 'none';
    bar.classList.add('on'); document.body.classList.add('guide-on');
  }

  function ui() {
    if (bar) return;
    css();
    bar = document.createElement('div');
    bar.id = 'guideBar';
    bar.innerHTML = '<div class="gb-head"><b></b><i></i><button class="gb-skip">跳過</button></div>' +
      '<div class="gb-body"></div><div class="gb-foot"><button class="gb-btn gb-main"></button></div>';
    document.body.appendChild(bar);
    bar.querySelector('.gb-skip').addEventListener('click', () => { S.done = true; save(); paint(); });
    bar.querySelector('.gb-main').addEventListener('click', () => {
      const s = STEPS[S.step];
      if (s && s.act) s.act();
    });
    paint();
  }

  function tick() {
    if (!ready || S.done) return;
    // 玩家已接受 q1 → 進入打怪步
    if ((S.step === 1 || S.step === 2) && window.__QUEST__ && window.__QUEST__.state.accepted.q1) go(3);
    // 已打滿 3 隻 → 進入回報步
    if (S.step === 3 && q1n() >= ((q1() && q1().need) || 10)) go(4);
    // 已領獎 → 完成
    if (S.step === 4 && window.__QUEST__ && !window.__QUEST__.state.accepted.q1 && q1done()) finish();
  }

  function install() {
    if (!window.__RO3__ || !window.__QUEST__) { setTimeout(install, 600); return; }
    load(); ui(); ready = true;
    setInterval(tick, 800);
    window.__GUIDE__.ready = true;
    window.__GUIDE__.state = S;
  }

  window.__GUIDE__ = {
    ready: false, show: () => { S.done = false; if (S.step === 5) S.step = 0; save(); ui(); paint(); },
    skip: () => { S.done = true; save(); paint(); },
    reset: () => { S.step = 0; S.done = false; save(); ui(); paint(); },
    snap() { return { step: S.step, done: !!S.done }; },
    restore(d) {
      if (!d) return;
      S.step = Math.max(0, Math.min(5, d.step | 0));
      S.done = !!d.done;
      save(); ui(); paint();
    },
    state: S
  };
  setTimeout(install, 800);
})();
/* =========================================================================
   MOBILEUX · 手機操作層（獨立模組）
   - 只在 pointer:coarse 或寬度 ≤820 啟用
   - 右下三大圓鈕：攻擊 / 紅水 / 藍水
   - 右上畫質 chip；安全區與 HUD 重排
   ========================================================================= */
(function () {
  'use strict';
  if (window.__MOBILEUX__) return;
  const coarse = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || innerWidth <= 820;
  const QNAME = { high: '高', mid: '中', low: '低' };
  let ready = false, enabled = false;

  function css() {
    if (document.getElementById('muxCSS')) return;
    const st = document.createElement('style');
    st.id = 'muxCSS';
    st.textContent = `
      #mobActions{position:fixed;right:calc(14px + env(safe-area-inset-right));bottom:calc(96px + env(safe-area-inset-bottom));
        z-index:135;display:none;flex-direction:column;gap:10px;align-items:flex-end;touch-action:none}
      #mobActions.on{display:flex}
      .ma-btn{width:62px;height:62px;border-radius:50%;border:2px solid rgba(225,190,110,.7);
        background:radial-gradient(circle at 35% 30%,rgba(80,110,150,.95),rgba(16,28,45,.92));
        color:#ffe9b0;font:700 12px "Microsoft YaHei",sans-serif;display:flex;flex-direction:column;
        align-items:center;justify-content:center;gap:2px;box-shadow:0 6px 18px rgba(0,0,0,.45);cursor:pointer;
        -webkit-user-select:none;user-select:none;touch-action:manipulation}
      .ma-btn:active{transform:scale(.94);filter:brightness(1.15)}
      .ma-btn b{font-size:17px;line-height:1}
      .ma-btn.attack{border-color:rgba(255,150,120,.85);background:radial-gradient(circle at 35% 30%,rgba(150,60,45,.95),rgba(45,18,14,.92))}
      .ma-btn.pot-red{border-color:rgba(255,120,120,.7)}
      .ma-btn.pot-blue{border-color:rgba(120,180,255,.7)}
      #qChip{position:fixed;right:calc(12px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));z-index:136;
        display:none;padding:7px 11px;border-radius:999px;border:1px solid rgba(225,190,110,.6);
        background:rgba(12,22,36,.86);color:#ffe9b0;font:700 12px "Microsoft YaHei",sans-serif;cursor:pointer}
      #qChip.on{display:block}
      @media (max-width:820px), (pointer:coarse) {
        #hotbar{top:calc(196px + env(safe-area-inset-top))!important;bottom:auto!important;transform:translateX(-50%) scale(.42)!important;transform-origin:top center}
        #lvchip{left:calc(10px + env(safe-area-inset-left))!important;right:auto!important;top:calc(158px + env(safe-area-inset-top))!important;transform:scale(.92);transform-origin:top left}
        #qChip{left:auto!important;right:calc(10px + env(safe-area-inset-right))!important;top:calc(158px + env(safe-area-inset-top))!important}
        #joyBase{bottom:calc(28px + env(safe-area-inset-bottom))!important}
        #questTrack{top:calc(96px + env(safe-area-inset-top))!important;bottom:auto!important;height:auto!important;
          max-height:112px;overflow:hidden;max-width:58vw}
        #petChip,#guildBtn{right:calc(84px + env(safe-area-inset-right))!important}
        #jobChip,#jobBtn{display:none!important}
        /* v45.0：左下三顆（背包／角色／技能）原本互相疊在一起，改成等距往上排 */
        #statBtn{left:calc(12px + env(safe-area-inset-left))!important;
          bottom:calc(126px + env(safe-area-inset-bottom))!important}
        #bagBtn{left:calc(12px + env(safe-area-inset-left))!important;
          bottom:calc(174px + env(safe-area-inset-bottom))!important}
        #skillBtn{left:calc(12px + env(safe-area-inset-left))!important;
          bottom:calc(222px + env(safe-area-inset-bottom))!important}
        #bestiBtn{left:calc(12px + env(safe-area-inset-left))!important;
          bottom:calc(270px + env(safe-area-inset-bottom))!important}
        #mercBtn{left:calc(12px + env(safe-area-inset-left))!important;
          bottom:calc(318px + env(safe-area-inset-bottom))!important}
        #achBtn,#audioBtn{left:calc(60px + env(safe-area-inset-left))!important;}
        #audioBtn{bottom:calc(174px + env(safe-area-inset-bottom))!important}
        #achBtn{bottom:calc(126px + env(safe-area-inset-bottom))!important}
        /* v44.9：⚙ 系統鈕原本壓在藍水按鈕底下，改移到攻擊鈕上方 */
        #sysBtn{right:calc(14px + env(safe-area-inset-right))!important;
          bottom:calc(314px + env(safe-area-inset-bottom))!important}
        #sysMenu{bottom:calc(356px + env(safe-area-inset-bottom))!important;
          right:calc(14px + env(safe-area-inset-right))!important}
        #saveTip{right:calc(14px + env(safe-area-inset-right))!important;
          bottom:calc(366px + env(safe-area-inset-bottom))!important}
        #plusHint{bottom:calc(248px + env(safe-area-inset-bottom))!important}
        #guideBar{bottom:calc(400px + env(safe-area-inset-bottom))!important}
      }
    `;
    document.head.appendChild(st);
  }

  function act(label) {
    if (label === 'attack') { try { window.__RO3__.attackNearest(); } catch (e) {} }
    else if (label === 'red') { try { window.__HOTBAR__.use(5); } catch (e) {} }
    else if (label === 'blue') { try { window.__HOTBAR__.use(6); } catch (e) {} }
  }

  function ui() {
    css();
    if (!document.getElementById('mobActions')) {
      const box = document.createElement('div');
      box.id = 'mobActions';
      box.innerHTML =
        '<button class="ma-btn attack" data-act="attack"><b>⚔</b>攻擊</button>' +
        '<button class="ma-btn pot-red" data-act="red"><b>🧪</b>紅水</button>' +
        '<button class="ma-btn pot-blue" data-act="blue"><b>💧</b>藍水</button>';
      document.body.appendChild(box);
      box.querySelectorAll('.ma-btn').forEach((b) => {
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
        b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); act(b.dataset.act); });
      });
    }
    if (!document.getElementById('qChip')) {
      const q = document.createElement('button');
      q.id = 'qChip';
      q.textContent = '畫質 高';
      document.body.appendChild(q);
      q.addEventListener('click', () => {
        const cur = localStorage.getItem('roQual') || 'high';
        const next = cur === 'high' ? 'mid' : cur === 'mid' ? 'low' : 'high';
        localStorage.setItem('roQual', next);
        localStorage.setItem('roQualUser', '1');
        try { window.__RO3__.setQuality(next); } catch (e) {}
        q.textContent = '畫質 ' + QNAME[next];
        if (window.__PERF__) window.__PERF__.quality = next;
      });
    }
    // 同步目前畫質
    const cur = localStorage.getItem('roQual') || 'high';
    const chip = document.getElementById('qChip');
    if (chip) chip.textContent = '畫質 ' + (QNAME[cur] || '高');
  }

  function isMobile() {
    return (window.matchMedia && matchMedia('(pointer:coarse)').matches) || innerWidth <= 820;
  }
  function adapt() {
    const box = document.getElementById('mobActions');
    const chip = document.getElementById('qChip');
    const on = isMobile();
    if (box) box.classList.toggle('on', on);
    if (chip) chip.classList.toggle('on', on);
    enabled = on;
    window.__MOBILEUX__.enabled = on;
  }
  function install() {
    if (!window.__RO3__) { setTimeout(install, 600); return; }
    ready = true;
    if (coarse) ui();
    adapt();
    try { window.__RO3__.setQuality(localStorage.getItem('roQual') || 'high'); } catch (e) {}
    window.__MOBILEUX__.ready = true;
    addEventListener('resize', adapt, { passive: true });
    if (window.matchMedia) {
      try { matchMedia('(pointer:coarse)').addEventListener('change', adapt); } catch (e) {}
    }
  }

  window.__MOBILEUX__ = {
    ready: false, enabled: false,
    get quality() { return localStorage.getItem('roQual') || 'high'; },
    setQuality(q) {
      localStorage.setItem('roQual', q);
      try { window.__RO3__.setQuality(q); } catch (e) {}
      const chip = document.getElementById('qChip');
      if (chip) chip.textContent = '畫質 ' + (QNAME[q] || '高');
    },
    cycle() { const cur = this.quality; this.setQuality(cur === 'high' ? 'mid' : cur === 'mid' ? 'low' : 'high'); }
  };
  setTimeout(install, 900);
})();
/* =========================================================================
   PERF · 自適應效能（獨立模組）
   - 每秒統計 FPS
   - 連續 5 秒 <30 且玩家未手動指定畫質時，自動降一階
   - __PERF__.stats() 回傳 FPS / draw calls / triangles / textures
   ========================================================================= */
(function () {
  'use strict';
  if (window.__PERF__) return;
  let frames = 0, last = performance.now(), fps = 60, low = 0, lastDrop = 0;
  let ready = false;

  function quality() { return localStorage.getItem('roQual') || 'high'; }
  function stepDown() {
    const q = quality();
    if (q === 'high') return 'mid';
    if (q === 'mid') return 'low';
    return null;
  }

  function loop() {
    frames++;
    const now = performance.now();
    if (now - last >= 1000) {
      fps = Math.round((frames * 1000) / (now - last));
      frames = 0; last = now;
      window.__PERF__.fps = fps;
      if (fps < 30 && document.visibilityState === 'visible') low++; else low = 0;
      // 玩家手動設定過 roQual 就不自動降
      if (ready && low >= 5 && !localStorage.getItem('roQualUser') && now - lastDrop > 8000) {
        const next = stepDown();
        if (next) {
          localStorage.setItem('roQual', next);
          try { window.__RO3__.setQuality(next); } catch (e) {}
          if (window.__MOBILEUX__ && window.__MOBILEUX__.setQuality) window.__MOBILEUX__.setQuality(next);
          if (window.__TOAST__) window.__TOAST__('效能偏低，已自動降到「' + ({ high: '高', mid: '中', low: '低' }[next]) + '」畫質');
          low = 0; lastDrop = now;
        }
      }
    }
    requestAnimationFrame(loop);
  }

  function install() {
    if (!window.__RO3__) { setTimeout(install, 600); return; }
    ready = true;
    try { window.__RO3__.setQuality(quality()); } catch (e) {}
    window.__PERF__.ready = true;
    requestAnimationFrame(loop);
  }

  window.__PERF__ = {
    ready: false, fps: 60, quality: quality(),
    stats() {
      const R = window.__RO3__ || {};
      let calls = 0, tris = 0, tex = 0;
      try {
        const info = R.renderer && R.renderer.info;
        if (info) { calls = info.render.calls; tris = info.render.triangles; tex = info.memory.textures; }
      } catch (e) {}
      return { fps: this.fps, dpr: R.renderer ? R.renderer.getPixelRatio() : 1, calls, triangles: tris,
        textures: tex, quality: quality(), lowStreak: low };
    },
    dump() {
      const s = this.stats();
      return 'FPS ' + s.fps + ' · DPR ' + s.dpr + ' · calls ' + s.calls + ' · tris ' + s.triangles + ' · tex ' + s.textures + ' · 畫質 ' + s.quality;
    }
  };
  setTimeout(install, 900);
})();
/* =========================================================================
   CHATLOG · 系統訊息流 + 系統工具列（獨立模組）
   - 底部中央細長訊息條（預設收合，只顯示最後一條），點擊展開最近 60 條
   - 工具列：🏆 成就、🔊 音量（由 achieve.js / audio.js 掛入）
   - 快捷鍵 L 收合
   ========================================================================= */
(function () {
  'use strict';
  if (window.__CHAT__) return;
  const MAX = 60;
  const LOG = [];
  let dock = null, box = null, listEl = null, toolsEl = null, tickEl = null;
  let folded = false, ready = false;
  const KB = 'roChatFold_v1';

  function css() {
    if (document.getElementById('chatCSS')) return;
    const st = document.createElement('style');
    st.id = 'chatCSS';
    st.textContent = `
      #chatDock{position:fixed;left:12px;transform:none;bottom:26px;width:min(300px,26vw);
        z-index:88;display:flex;flex-direction:column;align-items:stretch;font-family:"Microsoft YaHei",sans-serif;
        opacity:.66;transition:opacity .25s}
      #chatDock.dim{opacity:.42}
      #chatDock:hover,#chatDock.open{opacity:1}
      #chatBox{display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(12,22,36,.9),rgba(8,14,24,.94));
        border:1px solid rgba(120,160,210,.3);border-radius:9px;overflow:hidden;
        box-shadow:0 8px 24px rgba(0,0,0,.38);transition:max-height .16s}
      #chatBox .cb-head{display:flex;align-items:center;gap:5px;padding:3px 7px;cursor:pointer;
        background:rgba(255,255,255,.05);border-bottom:1px solid rgba(120,160,210,.14);min-height:24px}
      #chatBox .cb-head b{font-size:9px;letter-spacing:1.4px;color:#8fa6c2;font-weight:700;flex:none}
      #chatBox .cb-tick{flex:1;min-width:0;font-size:10.5px;color:#b9cbe0;white-space:nowrap;overflow:hidden;
        text-overflow:ellipsis;padding-left:4px}
      #chatBox .cb-tick.none{color:#5f748c}
      #chatBox .cb-tools{display:flex;align-items:center;gap:3px;flex:none}
      #chatBox .cb-tool{width:20px;height:20px;padding:0;line-height:1;border-radius:5px;cursor:pointer;
        border:1px solid rgba(140,180,220,.32);background:rgba(30,48,72,.7);color:#cfe0f4;font-size:11px}
      #chatBox .cb-tool:hover{filter:brightness(1.25)}
      #chatBox .cb-fold{font-style:normal;font-size:9px;color:#7f93a9;flex:none;padding:0 2px}
      #chatBox .cb-list{overflow-y:auto;padding:0 8px;max-height:0;scrollbar-width:thin}
      #chatBox.open .cb-list{max-height:148px;padding:5px 8px 6px}
      #chatBox .cb-list::-webkit-scrollbar{width:5px}
      #chatBox .cb-list::-webkit-scrollbar-thumb{background:rgba(140,180,220,.28);border-radius:3px}
      #chatBox .cb-l{font-size:11px;line-height:1.55;color:#b9cbe0;word-break:break-all}
      #chatBox .cb-l b{color:#ffe2a0;font-weight:700}
      #chatBox .cb-l.kill{color:#c8bce6}
      #chatBox .cb-l.boss{color:#ffb499}
      #chatBox .cb-l.loot{color:#9fe0b8}
      #chatBox .cb-l.quest{color:#9fd0ff}
      #chatBox .cb-l.sys{color:#8ba0b8}
      @media (max-width:820px), (pointer:coarse){
        #chatDock{left:8px;right:8px;width:auto;transform:none;bottom:auto;
          top:calc(116px + env(safe-area-inset-top))}
        #chatBox .cb-list{max-height:0;padding:0 9px}
        #chatBox.open .cb-list{max-height:96px;padding:5px 9px 6px}
        #chatBox .cb-tick{font-size:10px}
        #chatBox .cb-tool{width:26px;height:26px;font-size:13px;border-radius:7px}
        #chatBox .cb-head{min-height:28px;padding:3px 9px}
      }
    `;
    document.head.appendChild(st);
  }

  function paint(txt, kind) {
    if (!listEl) return;
    const d = document.createElement('div');
    d.className = 'cb-l ' + (kind || 'sys');
    d.innerHTML = txt;
    listEl.appendChild(d);
    while (listEl.children.length > MAX) listEl.removeChild(listEl.firstChild);
    listEl.scrollTop = listEl.scrollHeight;
  }
  function setTick(txt, kind) {
    if (!tickEl) return;
    tickEl.textContent = String(txt || '').replace(/<[^>]+>/g, '');
    tickEl.className = 'cb-tick ' + (kind || 'sys');
  }

  function build() {
    css();
    if (dock) return;
    dock = document.createElement('div');
    dock.id = 'chatDock';
    dock.innerHTML =
      '<div id="chatBox"><div class="cb-head"><b>訊息</b><span class="cb-tick none">—</span>' +
      '<span class="cb-tools"></span><i class="cb-fold">▲</i></div><div class="cb-list"></div></div>';
    document.body.appendChild(dock);
    box = dock.querySelector('#chatBox');
    listEl = dock.querySelector('.cb-list');
    toolsEl = dock.querySelector('.cb-tools');
    tickEl = dock.querySelector('.cb-tick');
    dock.querySelector('.cb-head').addEventListener('click', (e) => {
      if (e.target.closest('.cb-tool')) return;
      toggleFold();
    });
    try {
      const v = localStorage.getItem(KB);
      if (v === '1') { box.classList.add('open'); dock.querySelector('.cb-fold').textContent = '▼'; }
    } catch (e) {}
    LOG.slice(-MAX).forEach((m) => paint(m.t, m.k));
    if (LOG.length) setTick(LOG[LOG.length - 1].t, LOG[LOG.length - 1].k);
  }
  function toggleFold() {
    if (!box) return;
    const open = box.classList.toggle('open');
    dock.querySelector('.cb-fold').textContent = open ? '▼' : '▲';
    try { localStorage.setItem(KB, open ? '1' : '0'); } catch (e) {}
    if (open) listEl.scrollTop = listEl.scrollHeight;
  }

  function push(txt, kind) {
    const t = String(txt || '');
    if (!t) return;
    LOG.push({ t, k: kind || 'sys' });
    if (LOG.length > MAX) LOG.shift();
    paint(t, kind);
    setTick(t, kind);
    // v57.7：有新訊息亮 6 秒，之後自動變淡，不再一直擋住畫面
    try {
      if (dock) {
        dock.classList.remove('dim');
        clearTimeout(dock.__dimT);
        dock.__dimT = setTimeout(function () {
          if (dock && !(box && box.classList.contains('open'))) dock.classList.add('dim');
        }, 6000);
      }
    } catch (e) {}
  }

  /* ---------------- 事件掛鉤 ---------------- */
  function hookSave() {
    const SA = window.__SAVE__;
    if (!SA || SA.__chatHooked) return !!SA;
    SA.__chatHooked = true;
    const ge = SA.gainExp;
    SA.gainExp = function (n) {
      const before = (SA.PROG && SA.PROG.lv) || 1;
      const r = ge ? ge.apply(this, arguments) : undefined;
      const after = (SA.PROG && SA.PROG.lv) || 1;
      if (after > before) push('⭐ <b>等級提升</b>　Lv.' + before + ' → Lv.' + after, 'quest');
      return r;
    };
  }
  function hookToast() {
    const T = window.toast;
    if (typeof T !== 'function' || T.__chatWrapped) return;
    const w = function (html, ms) {
      try {
        const tmp = document.createElement('div');
        tmp.innerHTML = String(html || '');
        push((tmp.textContent || '').slice(0, 80), 'sys');
      } catch (e) {}
      return T.apply(this, arguments);
    };
    w.__chatWrapped = 1;
    window.toast = w;
  }
  let lastZone = '';
  function tick() {
    const R = window.__RO3__;
    if (!R) return;
    hookToast();
    const z = R.ZONE && R.ZONE.id;
    if (z && z !== lastZone) {
      if (lastZone) push('抵達 ' + (R.ZONE.name || z), 'sys');
      lastZone = z;
    }
  }

  function install() {
    if (!window.__RO3__ || !window.__SAVE__) { setTimeout(install, 700); return; }
    build();
    hookSave();
    push('歡迎回到奕語物語，祝你狩獵順利。', 'sys');
    setInterval(tick, 1200);
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'l' || e.key === 'L') { e.preventDefault(); toggleFold(); }
    });
    ready = true;
    window.__CHAT__.ready = true;
  }

  window.__CHAT__ = {
    ready: false, log: LOG, push, setTick,
    sys: (t) => push(t, 'sys'),
    clear() { LOG.length = 0; if (listEl) listEl.innerHTML = ''; if (tickEl) { tickEl.textContent = '—'; tickEl.className = 'cb-tick none'; } },
    toggle: toggleFold,
    open() { if (box && !box.classList.contains('open')) toggleFold(); },
    get tools() { return toolsEl; },
    get dock() { return dock; }
  };
  setTimeout(install, 850);
})();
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
﻿/* =========================================================================
   AUDIO · 音量控制（獨立模組）
   - BGM 音量滑桿（0–100）與靜音，存 localStorage：roVol_v1
   - 直接調整 __RO3__.BGM.master，換曲後自動重新套用
   ========================================================================= */
(function () {
  'use strict';
  if (window.__AUDIO__) return;
  const LS = 'roVol_v1';
  const S = { bgm: 70, sfx: 85, muted: false };
  let ready = false, panel = null, btn = null;

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (!d) return;
      S.bgm = Math.max(0, Math.min(100, d.bgm | 0));
      if (d.sfx !== undefined) S.sfx = Math.max(0, Math.min(100, d.sfx | 0));
      S.muted = !!d.muted;
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }

  function apply() {
    applySfx();
    const B = window.__RO3__ && window.__RO3__.BGM;
    if (!B || !B.master || !B.master.gain) return false;
    const g = S.muted ? 0.0001 : Math.max(0.0001, 0.34 * (S.bgm / 100));
    try {
      if (B.ctx) {
        const t = B.ctx.currentTime;
        B.master.gain.cancelScheduledValues(t);
        B.master.gain.setValueAtTime(g, t);
      }
      B.master.gain.value = g;
    } catch (e) { try { B.master.gain.value = g; } catch (e2) {} }
    if (B.muted !== S.muted) B.muted = S.muted;
    applySfx();
    return true;
  }
  // v46.0：音效音量（打擊／拾取／升級）
  function applySfx() {
    try {
      const F = window.__SFX__;
      const m = F && F.master && F.master();
      if (!m || !m.gain) return;
      const g = S.muted ? 0.0001 : Math.max(0.0001, 0.32 * (S.sfx / 100));
      m.gain.value = g;
    } catch (e) {}
  }
  function hookPlay() {
    const B = window.__RO3__ && window.__RO3__.BGM;
    if (!B || B.__volHooked) return !!B;
    B.__volHooked = 1;
    const p = B.play;
    B.play = function () {
      const r = p.apply(this, arguments);
      [80, 400, 900, 1500, 2400].forEach((ms) => setTimeout(apply, ms));
      return r;
    };
    return true;
  }

  function css() {
    if (document.getElementById('audCSS')) return;
    const st = document.createElement('style');
    st.id = 'audCSS';
    st.textContent = `
      #audBtn.cb-tool{position:static;width:20px;height:20px;border-radius:5px;font-size:11px;padding:0;line-height:1;
        border:1px solid rgba(140,180,220,.32);background:rgba(30,48,72,.7);color:#cfe0f4;cursor:pointer}
      #audBtn.cb-tool:hover{filter:brightness(1.25)}
      #audPanel{position:fixed;left:50%;transform:translateX(-50%);bottom:122px;z-index:97;width:222px;display:none;
        background:linear-gradient(180deg,#16243a,#0c1522);border:1px solid rgba(140,190,230,.45);
        border-radius:10px;padding:11px 12px;color:#e6f0fc;font-family:"Microsoft YaHei",sans-serif;
        box-shadow:0 12px 32px rgba(0,0,0,.5)}
      #audPanel.on{display:block}
      #audPanel .au-t{font-size:11px;letter-spacing:1.6px;color:#8fa6c2;margin-bottom:8px}
      #audPanel .au-row{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:12px}
      #audPanel input[type=range]{flex:1;height:4px;-webkit-appearance:none;appearance:none;
        background:linear-gradient(90deg,#7fb7e8,#2b4a6b);border-radius:3px;outline:none}
      #audPanel input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:13px;height:13px;
        border-radius:50%;background:#ffe9b0;border:1px solid #8a6a2a;cursor:pointer}
      #audPanel .au-v{min-width:30px;text-align:right;color:#ffe2a0;font-weight:700}
      #audPanel .au-m{width:100%;margin-top:2px;padding:6px;border-radius:7px;cursor:pointer;
        border:1px solid rgba(140,190,230,.5);background:rgba(30,48,72,.8);color:#cfe6ff;font-size:12px}
      @media (max-width:820px), (pointer:coarse){#audPanel{width:min(240px,86vw)}
        #audBtn.cb-tool{width:26px;height:26px;font-size:13px;border-radius:7px}}
    `;
    document.head.appendChild(st);
  }

  function render() {
    if (btn) btn.textContent = S.muted ? '🔇' : '🔊';
    if (!panel) return;
    const r = panel.querySelector('#auRange');
    const v = panel.querySelector('#auVal');
    const m = panel.querySelector('#auMute');
    if (r) r.value = S.bgm;
    if (v) v.textContent = S.bgm;
    const sr = panel.querySelector('#auRange2'), sv = panel.querySelector('#auVal2');
    if (sr) sr.value = S.sfx;
    if (sv) sv.textContent = S.sfx;
    if (m) m.textContent = S.muted ? '解除靜音' : '靜音';
  }

  function anchor() {
    if (!panel) return;
    const d = window.__CHAT__ && window.__CHAT__.dock;
    if (d && d.getBoundingClientRect) {
      const r = d.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.5) {
        panel.style.top = (r.bottom + 8) + 'px';
        panel.style.bottom = 'auto';
        return;
      }
      panel.style.top = '';
      panel.style.bottom = Math.max(120, window.innerHeight - r.top + 8) + 'px';
      return;
    }
    panel.style.top = '';
    panel.style.bottom = '122px';
  }
  function togglePanel() {
    if (!panel) return;
    const on = panel.classList.toggle('on');
    if (on) { anchor(); render(); }
  }

  function build() {
    css();
    if (!btn) {
      const tools = window.__CHAT__ && window.__CHAT__.tools;
      btn = document.createElement('button');
      btn.id = 'audBtn';
      btn.title = '音量（V）';
      if (tools) {
        btn.className = 'cb-tool';
        tools.appendChild(btn);
      } else {
        btn.style.cssText = 'position:fixed;left:60px;bottom:112px;z-index:96;width:40px;height:40px;' +
          'border-radius:50%;border:1px solid rgba(140,190,230,.5);background:rgba(14,24,38,.86);color:#cfe6ff;font-size:15px;cursor:pointer';
        document.body.appendChild(btn);
      }
      btn.addEventListener('click', (e) => { e.stopPropagation(); togglePanel(); });
    }
    if (panel) return;
    panel = document.createElement('div');
    panel.id = 'audPanel';
    panel.innerHTML = '<div class="au-t">音量設定</div>' +
      '<div class="au-row"><span>BGM</span><input id="auRange" type="range" min="0" max="100" step="5" value="' + S.bgm + '">' +
      '<span class="au-v" id="auVal">' + S.bgm + '</span></div>' +
      '<div class="au-row"><span>音效</span><input id="auRange2" type="range" min="0" max="100" step="5" value="' + S.sfx + '">' +
      '<span class="au-v" id="auVal2">' + S.sfx + '</span></div>' +
      '<button class="au-m" id="auMute">' + (S.muted ? '解除靜音' : '靜音') + '</button>';
    document.body.appendChild(panel);
    panel.querySelector('#auRange').addEventListener('input', (e) => {
      S.bgm = parseInt(e.target.value, 10) | 0;
      if (S.muted && S.bgm > 0) S.muted = false;
      save(); apply(); render();
    });
    panel.querySelector('#auRange2').addEventListener('input', (e) => {
      S.sfx = parseInt(e.target.value, 10) | 0;
      if (S.muted && S.sfx > 0) S.muted = false;
      save(); apply(); render();
    });
    panel.querySelector('#auMute').addEventListener('click', () => {
      S.muted = !S.muted; save(); apply(); render();
    });
    document.addEventListener('pointerdown', (e) => {
      if (!panel.classList.contains('on')) return;
      if (panel.contains(e.target) || (btn && btn.contains(e.target))) return;
      panel.classList.remove('on');
    }, true);
  }

  function install() {
    if (!window.__RO3__) { setTimeout(install, 700); return; }
    load(); build(); hookPlay(); apply(); render();
    setInterval(apply, 4000);
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'v' || e.key === 'V') { e.preventDefault(); togglePanel(); }
    });
    ready = true;
    window.__AUDIO__.ready = true;
  }

  window.__AUDIO__ = {
    ready: false, state: S,
    get volume() { return S.bgm; },
    set(v) { S.bgm = Math.max(0, Math.min(100, v | 0)); save(); apply(); render(); },
    setSfx(v) { S.sfx = Math.max(0, Math.min(100, v | 0)); save(); apply(); render(); },
    mute(b) { S.muted = b === undefined ? !S.muted : !!b; save(); apply(); render(); },
    apply
  };
  setTimeout(install, 950);
})();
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
      '<div class="cx-foot">擊殺魔物即登錄 · 單種 10 / 50 / 200 擊殺與全圖鑑進度都會給獎勵 · Alt+B</div>';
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
    progEl.textContent = '已登錄 ' + c.u + ' / ' + c.total;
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
/* ================================================================== *
 *  BOSS DROP · 副本守關 BOSS 專屬掉落表 v52
 *  - 6 個副本各自綁定一隻守關 BOSS（既有 BOSS／MVP，不新增美術）
 *  - 每隻 BOSS 一件專屬裝備（掉落率 15%），MVP 另有原有的卡片／神話裝備
 *  - 擊殺監聽：不依賴擊殺者身分，玩家、隊友、寵物打死都會計入
 *  - 對外：window.__DUNGEON__ {list, of, kills, items, award, reset, byBoss}
 * ================================================================== */
(function () {
  'use strict';
  if (window.__DUNGEON__) return;

  const SAVE_KEY = 'roBossKill_v1';

  /* ---------------- 專屬裝備 ---------------- */
  const ITEMS = {
    bd_whaletear: {
      rarity: 'epic', name: '海淵鯨淚', icon: '💧', type: '裝飾品', pos: '飾品',
      def: 0, weight: 4, lv: 40, jobs: '全職業',
      story: '凝在鯨鬚上的最後一滴海水，貼著肌膚能聽見深海的回音。',
      slots: [], add: { int: 3 }, flat: { mdef: 4, sp: 40 }
    },
    bd_ifritfang: {
      rarity: 'epic', name: '赤牙狼牙', icon: '🦷', type: '裝飾品', pos: '飾品',
      def: 0, weight: 4, lv: 55, jobs: '全職業',
      story: '燼火荒狼斷落的犬齒，握久了掌心會發燙。',
      slots: [], add: { str: 3 }, flat: { atk: 18, def: -2 }
    },
    bd_lordbone: {
      rarity: 'mythic', name: '噬月骨鎧', icon: '☠️', type: '鎧甲', pos: '鎧甲',
      def: 28, weight: 90, lv: 60, jobs: '全職業',
      story: '深淵骨龍的胸骨打磨而成，夜裡會透出幽紫的月紋。',
      slots: [null], flat: { hp: 180, def: 10 }
    },
    bd_bishoprobe: {
      rarity: 'epic', name: '聖痕披肩', icon: '🧥', type: '披肩', pos: '披肩',
      def: 6, weight: 26, lv: 60, jobs: '全職業',
      story: '悉潘墮落前披著的最後一件法衣，洗不掉上面的金色聖痕。',
      slots: [null], add: { agi: 1, int: 2 }, flat: { mdef: 12, sp: 30 }
    },
    bd_minohorn: {
      rarity: 'epic', name: '霜角戰靴', icon: '🥾', type: '鞋子', pos: '戰靴',
      def: 9, weight: 32, lv: 55, jobs: '全職業',
      story: '把霜角牛頭王的斷角鑲在鞋跟，踩過的地方會結一層薄霜。',
      slots: [], add: { vit: 2 }, flat: { hp: 140, def: 6 }
    },
    bd_chronoswatch: {
      rarity: 'mythic', name: '時空懷錶', icon: '⌛', type: '裝飾品', pos: '飾品',
      def: 0, weight: 3, lv: 70, jobs: '全職業',
      story: '指針永遠停在鐘塔停擺的那一秒，戴著它詠唱會快上一些。',
      slots: [null], add: { dex: 3 }, flat: { sp: 60 }
    }
  };

  /* ---------------- 六個副本 ---------------- */
  const LIST = [
    {
      map: 'iz_dun03', cn: '海底神殿', need: 1, fee: 60,
      intro: '沉在海底的舊神殿，海流會拖慢腳步，珊瑚間躲著成群的水棲魔物。',
      tip: '水系怪密集，風／地屬性技能有加成；鯨王的聖屬性對暗屬性攻擊有抗性。',
      boss: { db: 'star_whale', cn: '星海藍鯨', lv: 65, el: 'holy', race: 'animal', hp: 42000, kind: 'mob' },
      drop: { id: 'bd_whaletear', p: 0.10 }, coin: 80
    },
    {
      map: 'mag_dun02', cn: '熔岩洞穴', need: 40, fee: 140,
      intro: '岩壁裂縫不斷噴出火星，岩翼魔像在熱浪裡走動，深處是狼王的地盤。',
      tip: '火屬性主場，帶水屬性技能；狼王的範圍火柱會連續三波，看到紅圈先跑。',
      boss: { db: 'mvp_ifrit', cn: '燼火荒狼・赤牙', lv: 65, el: 'fire', race: 'demon', hp: 8200, kind: 'mvp', mvp: 'ifrit' },
      drop: { id: 'bd_ifritfang', p: 0.06 }, coin: 0
    },
    {
      map: 'gl_knt02', cn: '劍士之城遺跡', need: 45, fee: 150,
      intro: '倒塌的騎士團駐地，血腥騎士與晶翼蝙蝠在斷柱間遊蕩。',
      tip: '暗／不死系密集，聖屬性攻擊加成 1.5 倍；噬月的骨刺會貫穿直線，別站正後方。',
      boss: { db: 'mvp_lord', cn: '深淵骨龍・噬月', lv: 65, el: 'dark', race: 'dragon', hp: 7600, kind: 'mvp', mvp: 'lord' },
      drop: { id: 'bd_lordbone', p: 0.06 }, coin: 0
    },
    {
      map: 'abbey02', cn: '修道院地下', need: 50, fee: 160,
      intro: '祈禱聲早就停了，只剩報喪女妖在長廊裡迴盪。',
      tip: '神官詠唱神聖裁決時地面會亮白圈，兩秒內離開就不會被炸；帶暗屬性反而吃虧。',
      boss: { db: 'mvp_bishop', cn: '墮落大神官・悉潘', lv: 70, el: 'holy', race: 'human', hp: 9000, kind: 'mvp', mvp: 'bishop' },
      drop: { id: 'bd_bishoprobe', p: 0.06 }, coin: 0
    },
    {
      map: 'lhz_dun03', cn: '生體研究所', need: 60, fee: 180,
      intro: '綠色培養槽一個接一個亮著，裡面泡的東西有些還在動。',
      tip: '培養槽破損時會跑出增援，先清小怪再拉王；牛頭王的冰霜踐踏範圍很大。',
      boss: { db: 'frost_minotaur', cn: '霜角牛頭王', lv: 62, el: 'water', race: 'demon', hp: 38000, kind: 'mob' },
      drop: { id: 'bd_minohorn', p: 0.10 }, coin: 120
    },
    {
      map: 'c_tower4', cn: '鐘塔四樓', need: 70, fee: 200,
      intro: '齒輪卡在半圈不動，時間在這裡被剪掉了一小段。',
      tip: '時空之主會倒轉時間回復自身，把爆發集中在牠詠唱中斷後的硬直。',
      boss: { db: 'mvp_chronos', cn: '時空之主・克羅諾斯', lv: 70, el: 'neutral', race: 'formless', hp: 9000, kind: 'mvp', mvp: 'chronos' },
      drop: { id: 'bd_chronoswatch', p: 0.06 }, coin: 0
    }
  ];

  const BY_MAP = {}, BY_MOB = {}, BY_MVP = {};
  LIST.forEach((d) => {
    BY_MAP[d.map] = d;
    if (d.boss.kind === 'mvp') BY_MVP[d.boss.mvp] = d;
    else BY_MOB[d.boss.db] = d;
  });

  /* ---------------- 擊殺紀錄 ---------------- */
  let KILLS = {};
  try { KILLS = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) { KILLS = {}; }
  function saveKills() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(KILLS)); } catch (e) {} }

  /* ---------------- 道具注入 ---------------- */
  function ensureItems() {
    const I = window.__ROITEM__ && window.__ROITEM__.ITEMS;
    if (!I) return false;
    Object.keys(ITEMS).forEach((k) => { if (!I[k]) I[k] = ITEMS[k]; });
    return true;
  }

  /* window.toast 是 #toast 這個 DOM（不是函式），所以自帶一條橫幅＋寫進訊息列 */
  function css() {
    if (document.getElementById('bdCSS')) return;
    const st = document.createElement('style');
    st.id = 'bdCSS';
    st.textContent = `
    #bdBanner{position:fixed;left:50%;top:152px;transform:translate(-50%,-8px);z-index:8700;
      max-width:min(520px,92vw);padding:8px 15px;border-radius:10px;pointer-events:none;
      background:linear-gradient(180deg,rgba(38,22,10,.94),rgba(18,10,4,.94));
      border:1px solid rgba(255,196,88,.7);box-shadow:0 10px 30px rgba(0,0,0,.55),0 0 22px rgba(255,180,60,.25);
      color:#ffeccb;font:12.5px/1.65 "Microsoft YaHei",sans-serif;text-align:center;
      opacity:0;transition:opacity .22s ease,transform .22s ease}
    #bdBanner.on{opacity:1;transform:translate(-50%,0)}
    #bdBanner b{color:#ffd98a}`;
    document.head.appendChild(st);
  }
  let bdT = 0;
  function banner(html, ms) {
    css();
    let el = document.getElementById('bdBanner');
    if (!el) { el = document.createElement('div'); el.id = 'bdBanner'; document.body.appendChild(el); }
    el.innerHTML = html;
    requestAnimationFrame(() => el.classList.add('on'));
    clearTimeout(bdT);
    bdT = setTimeout(() => el.classList.remove('on'), ms || 3600);
  }
  function toast(html, ms) {
    banner(html, ms);
    try { if (window.__CHAT__ && window.__CHAT__.sys) window.__CHAT__.sys(html); } catch (e) {}
    try { if (typeof window.toast === 'function') window.toast(html, ms); } catch (e) {}
  }

  function give(id, n) {
    const R = window.__ROITEM__;
    if (!R || !R.INV) return false;
    ensureItems();
    const slot = R.INV.find((s) => s.id === id);
    if (slot) slot.n += (n || 1); else R.INV.push({ id: id, n: n || 1 });
    try { R.refresh && R.refresh(); } catch (e) {}
    return true;
  }

  const RC = { epic: '#f5a34a', mythic: '#ff6b6b' };

  /* ---------------- 掉落結算 ---------------- */
  function award(d, silent) {
    if (!d) return null;
    ensureItems();
    const item = ITEMS[d.drop.id];
    const hit = Math.random() < d.drop.p;
    let got = null;
    if (hit) { give(d.drop.id, 1); got = item; }
    if (d.coin) {
      const R3 = window.__RO3__;
      if (R3 && R3.player) { R3.player.gold = (R3.player.gold || 0) + d.coin; }
    }
    KILLS[d.map] = (KILLS[d.map] || 0) + 1;
    saveKills();
    if (!silent) {
      const head = '<b style="color:#ffe08a">【' + d.cn + '】守關 BOSS 討伐</b>　' + d.boss.cn;
      const tail = got
        ? '<br>獲得專屬裝備 <b style="color:' + (RC[got.rarity] || '#fff') + '">' + got.icon + ' ' + got.name + '</b>'
        : '<br><span style="color:#9fb2c8">這次沒有噴專屬裝備（15%）</span>';
      const coin = d.coin ? '<br><span style="color:#ffd479">+' + d.coin + 'z</span>' : '';
      toast(head + tail + coin, 3600);
    }
    return got;
  }

  /* ---------------- 擊殺監聽 ---------------- */
  let itemTick = 0;
  function scan() {
    /* 道具表可能是 DOMContentLoaded 後才掛上，或存檔載入時重建，這裡持續補回專屬裝備 */
    if (ensureItems() && (++itemTick % 40) === 1) {
      try { window.__ROITEM__.refresh && window.__ROITEM__.refresh(); } catch (e) {}
    }
    const R = window.__RO3__;
    if (!R || !R.G || !R.G.monsters) return;
    const list = R.G.monsters;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m || !m.dead || m.__bdDone) continue;
      let d = null;
      if (m.mvpId) d = BY_MVP[m.mvpId];
      if (!d && m.type && BY_MOB[m.type]) d = BY_MOB[m.type];
      if (!d) continue;
      m.__bdDone = true;
      award(d);
    }
  }

  function boot() {
    ensureItems();
    setInterval(scan, 600);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', ensureItems);
    }
  }

  window.__DUNGEON__ = {
    list: () => LIST,
    of: (map) => BY_MAP[map] || null,
    byBoss: (key) => BY_MVP[key] || BY_MOB[key] || null,
    items: ITEMS,
    ensure: ensureItems,
    kills: (map) => KILLS[map] || 0,
    award,
    debug: () => LIST.map((d) => ({ map: d.map, cn: d.cn, kills: KILLS[d.map] || 0, boss: d.boss.cn, drop: ITEMS[d.drop.id].name })),
    reset: () => { KILLS = {}; saveKills(); }
  };

  boot();
})();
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
/* ================================================================== *
 *  MERC · AI 隊友（組隊系統，單機版）v50
 *  - 劍士傭兵：貼身頂怪、重擊、幫主人吃仇恨
 *  - 祭司傭兵：聖屬性遠程、定期治療主人
 *  - 弓箭手傭兵：風屬性遠程輸出，會保持距離
 *  - 契約制：付金幣雇用 10 分鐘，離線時間照算；同時最多 2 名隊友
 *  - 面板：Alt+M 或左下「傭」按鈕；左側常駐隊伍列（HP / 剩餘時間）
 * ================================================================== */
(function () {
  'use strict';
  if (window.__MERC__) return;

  const KEY = 'roMerc_v2';
  const MAX = 2;
  const TYPES = {
    sword: {
      id: 'sword', name: '劍士傭兵', short: '劍傭', tint: 0xcfe4ff, cost: 1200, dur: 600,
      hp: 2600, atk: 130, range: 2.0, speed: 6.8, col: '#9fc6ff', el: 'neutral', role: 'tank',
      desc: '貼身纏住怪物、替主人吃仇恨，每 6 秒一次重斬（1.8 倍）。'
    },
    archer: {
      id: 'archer', name: '弓箭手傭兵', short: '弓傭', tint: 0xd8ffe0, cost: 1400, dur: 600,
      hp: 1800, atk: 155, range: 6.2, speed: 6.4, col: '#b6f0a8', el: 'wind', role: 'dps',
      desc: '風屬性遠程箭，會自己拉開距離；對水／地屬性怪穩定輸出。'
    },
    priest: {
      id: 'priest', name: '祭司傭兵', short: '祭傭', tint: 0xfff2c8, cost: 1600, dur: 600,
      hp: 1600, atk: 105, range: 7.0, speed: 6.2, col: '#ffe9a8', el: 'holy', role: 'healer',
      desc: '聖屬性聖光（剋不死／暗），每 7 秒替主人回復 10% 最大 HP。'
    }
  };

  /* ---- v51：隊友成長（擊殺升級）＋技能強化＋裝備 ---- */
  const PKEY = 'roMercProg_v1';
  const LV_CAP = 10, KILL_PER_LV = 8, SKILL_CAP = 5;
  const WEAPON = [
    { cost: 0, atk: 0, name: '素裝' },
    { cost: 600, atk: 14, name: '精鋼武器' },
    { cost: 1500, atk: 34, name: '名匠武器' }
  ];
  const ARMOR = [
    { cost: 0, hp: 0, name: '素裝' },
    { cost: 600, hp: 0.12, name: '鎖甲' },
    { cost: 1500, hp: 0.28, name: '名匠鎧甲' }
  ];
  const SKILL_META = {
    sword: { name: '重斬', max: SKILL_CAP, desc: (l) => '重斬機率 ' + Math.round((0.28 + 0.05 * l) * 100) + '%、倍率 ' + (1.8 + 0.12 * l).toFixed(2) + '×' },
    archer: { name: '精準射擊', max: SKILL_CAP, desc: (l) => '傷害 +' + Math.round((0.06 * l) * 100) + '%、爆擊率 ' + Math.round((0.10 + 0.05 * l) * 100) + '%' },
    priest: { name: '治療術', max: SKILL_CAP, desc: (l) => '每 ' + (7 - 0.3 * l).toFixed(1) + ' 秒回 ' + ((0.10 + 0.012 * l) * 100).toFixed(1) + '% HP' }
  };
  const skillCost = (l) => 500 + 400 * l;

  let prog = {};
  function loadProg() {
    try { const d = JSON.parse(localStorage.getItem(PKEY) || 'null'); if (d && typeof d === 'object') return d; } catch (e) {}
    return {};
  }
  function saveProg() { try { localStorage.setItem(PKEY, JSON.stringify(prog)); } catch (e) {} }
  function P(t) {
    if (!prog[t] || typeof prog[t] !== 'object') prog[t] = {};
    const o = prog[t];
    o.kills = Math.max(0, o.kills | 0); o.skill = Math.max(0, Math.min(SKILL_CAP, o.skill | 0));
    o.weapon = Math.max(0, Math.min(WEAPON.length - 1, o.weapon | 0));
    o.armor = Math.max(0, Math.min(ARMOR.length - 1, o.armor | 0));
    return o;
  }
  function lvOf(t) { return Math.min(LV_CAP, 1 + Math.floor(P(t).kills / KILL_PER_LV)); }
  function stats(t) {
    const T = TYPES[t], o = P(t), lv = lvOf(t);
    return {
      lv,
      hp: Math.round(T.hp * (1 + 0.08 * (lv - 1) + ARMOR[o.armor].hp)),
      atk: T.atk * (1 + 0.09 * (lv - 1)) + WEAPON[o.weapon].atk,
      range: T.range + (t === 'archer' ? 0.3 * o.weapon : 0),
      skill: o.skill, weapon: o.weapon, armor: o.armor, kills: o.kills
    };
  }

  const R3 = () => window.__RO3__ || null;
  const PL = () => { const r = R3(); return r && r.player; };
  const ZONE = () => { const r = R3(); return r && r.ZONE; };

  let squad = [];          /* [{type,endTs,pos,hp,sprite,...}] */
  let root = null, bodyEl = null, openS = false;
  let hudEl = null;
  let last = performance.now();
  let frames = 0;

  /* ---------------- 存檔 ---------------- */
  function save() {
    try {
      const arr = squad.map((a) => ({ type: a.type, endTs: a.endTs }));
      if (arr.length) localStorage.setItem(KEY, JSON.stringify(arr));
      else localStorage.removeItem(KEY);
    } catch (e) {}
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (Array.isArray(d)) return d.filter((x) => x && x.type && x.endTs > Date.now());
    } catch (e) {}
    return [];
  }

  /* ---------------- 建立 / 移除 ---------------- */
  function spawn(typeId, endTs, quiet) {
    const T = TYPES[typeId];
    const r3 = R3(), p = PL(), z = ZONE();
    if (!T || !r3 || !p || !z) return false;
    if (squad.length >= MAX) return false;
    const slot = squad.length;
    const a = {
      type: typeId, endTs: endTs || (Date.now() + T.dur * 1000), slot,
      pos: new THREE.Vector3(p.pos.x - (1.6 + slot), 0, p.pos.z + 1.2 + slot),
      hp: 1, maxHp: 1, atk: T.atk, range: T.range, cd: 1.2, healCd: 5, swing: 0, cast: 0, face: 1, hurt: 0,
      dir: 'down', role: 'idle', running: false
    };
    const ST = stats(typeId);
    a.maxHp = ST.hp; a.hp = Math.round(ST.hp * 0.85); a.atk = ST.atk; a.range = ST.range;
    a.pos.y = r3.terrainY(a.pos.x, a.pos.z);
    const sp = r3.allySprite(T.tint);
    a.actor = sp;
    z.group.add(sp.sprite);
    a.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: r3.TEX.shadow, transparent: true, depthWrite: false, opacity: 0.5 })
    );
    a.shadow.rotation.x = -Math.PI / 2;
    a.shadow.scale.set(1.5, 0.72, 1);
    a.shadow.renderOrder = 3;
    z.group.add(a.shadow);
    const tag = document.createElement('div');
    tag.className = 'merc-tag';
    tag.innerHTML = T.short;
    tag.style.cssText = 'position:fixed;z-index:18;pointer-events:none;font:10px/1.2 "Microsoft YaHei",sans-serif;' +
      'padding:1px 6px;border-radius:9px;white-space:nowrap;transform:translate(-50%,-100%);' +
      'background:rgba(12,26,44,.72);border:1px solid ' + T.col + ';color:' + T.col + ';text-shadow:0 1px 3px #000;display:none';
    document.body.appendChild(tag);
    a.tag = tag;
    squad.push(a);
    save();
    paintHud();
    if (openS) render();
    if (!quiet) say('<b>' + T.name + '</b> 加入隊伍（10 分鐘）', 1800);
    return true;
  }

  function despawnOne(a, quiet) {
    const i = squad.indexOf(a);
    if (i < 0) return;
    const z = ZONE();
    try {
      if (z && a.actor) z.group.remove(a.actor.sprite);
      if (z && a.shadow) z.group.remove(a.shadow);
    } catch (e) {}
    try { if (a.tag && a.tag.parentNode) a.tag.parentNode.removeChild(a.tag); } catch (e) {}
    squad.splice(i, 1);
    save();
    paintHud();
    if (openS) render();
    if (!quiet) say('<b>' + TYPES[a.type].name + '</b> 契約結束，離開隊伍', 1700);
  }
  function despawn(quiet) {
    squad.slice().forEach((a) => despawnOne(a, true));
    if (!quiet) say('已解散全部隊友', 1400);
  }

  /* ---------------- 僱用 / 解約 ---------------- */
  function hire(typeId) {
    const T = TYPES[typeId];
    const p = PL();
    if (!T || !p) return;
    if (squad.length >= MAX) { say('隊伍已滿（最多 ' + MAX + ' 名隊友）', 1600); return; }
    if (squad.some((a) => a.type === typeId)) { say('同一位隊友不能重複雇用', 1600); return; }
    if (p.gold < T.cost) { say('金幣不足，需要 <b>' + T.cost + '</b>', 1600); return; }
    p.gold -= T.cost;
    const el = document.getElementById('uiGold');
    if (el) el.textContent = p.gold;
    spawn(typeId);
    if (window.__SFX__) window.__SFX__.quest();
  }

  function dismiss(typeId) {
    if (!squad.length) { say('目前沒有隊友', 1200); return; }
    if (typeId) {
      const a = squad.filter((x) => x.type === typeId)[0];
      if (a) despawnOne(a, false);
      return;
    }
    despawn(false);
  }

  /* ---------------- 提示 ---------------- */
  let tEl = null, tT = 0;
  function say(html, ms) {
    if (!tEl) tEl = document.getElementById('toast');
    if (!tEl) return;
    tEl.innerHTML = html;
    tEl.classList.add('on');
    clearTimeout(tT);
    tT = setTimeout(() => tEl.classList.remove('on'), ms || 1600);
  }

  /* ---------------- 每幀 AI ---------------- */
  function pickTarget(a, p, r3) {
    let tgt = p.target;
    if (!tgt || tgt.dead) tgt = null;
    if (tgt) return tgt;
    let best = 1e9;
    const ms = r3.G.monsters;
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i];
      if (m.dead) continue;
      const d = Math.hypot(m.pos.x - a.pos.x, m.pos.z - a.pos.z);
      if (d > 10) continue;
      if (!m.aggro && d > 6) continue;
      const score = d - (m.aggro ? 1.5 : 0);
      if (score < best) { best = score; tgt = m; }
    }
    return tgt;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now;
    frames++;
    if (!squad.length) return;
    const r3 = R3(), p = PL(), z = ZONE();
    if (!r3 || !p || !z) return;

    for (let i = squad.length - 1; i >= 0; i--) {
      const a = squad[i];
      if (!a.actor) continue;
      if (Date.now() > a.endTs) { despawnOne(a, false); continue; }
      const T = TYPES[a.type];
      const spr = a.actor.sprite;
      if (spr.parent !== z.group) z.group.add(spr);

      a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.012 * dt);   /* 緩回血 */
      a.cd = Math.max(0, a.cd - dt);
      a.healCd = Math.max(0, a.healCd - dt);
      a.cast = Math.max(0, a.cast - dt);
      a.hurt = Math.max(0, a.hurt - dt);

      /* 主人死掉 → 退到主人身邊待機 */
      const tgt = p.dead ? null : pickTarget(a, p, r3);

      /* 治療型：主人血少就補 */
      if (a.type === 'priest' && a.healCd <= 0 && p.hp < p.maxHp * 0.82 && !p.dead) {
        a.healCd = 7 - 0.3 * P('priest').skill;
        a.cast = 0.45;
        const heal = Math.round(p.maxHp * (0.10 + 0.012 * P('priest').skill));
        p.hp = Math.min(p.maxHp, p.hp + heal);
        /* v53：RO3 沒有 spawnHeal，改用傷害數字層噴綠字（之前只有訊息列，畫面上看不到補血） */
        try {
          if (window.__POP__ && window.__POP__.spawn && window.THREE) {
            window.__POP__.spawn(new THREE.Vector3(p.pos.x, 2.3, p.pos.z), '+' + heal, 'magic', 0x8dffb0);
          }
        } catch (e) {}
        say('祭司傭兵治療　<b>+' + heal + '</b> HP', 1200);
      }

      /* 站位：坦在前、遠程在後，彼此錯開避免重疊 */
      const side = a.slot === 0 ? -1 : 1;
      const back = T.role === 'tank' ? 1.2 : -2.2;
      let wantX = p.pos.x + side * (1.5 + a.slot * 0.4);
      let wantZ = p.pos.z + back + a.slot * 0.5;
      let attacking = false;

      if (tgt) {
        const d = Math.hypot(tgt.pos.x - a.pos.x, tgt.pos.z - a.pos.z);
        const reach = a.range + 0.6;
        if (d > reach) {
          /* 追目標，但遠程保持在射程邊緣 */
          const keep = T.role === 'tank' ? 1.0 : Math.max(1.2, a.range - 1.4);
          const k = (d - keep) / d;
          wantX = a.pos.x + (tgt.pos.x - a.pos.x) * k;
          wantZ = a.pos.z + (tgt.pos.z - a.pos.z) * k;
        } else {
          attacking = true;
          if (a.cd <= 0) {
            const sk = P(a.type).skill;
            a.cd = a.type === 'sword' ? (1.15 - 0.05 * sk) : (a.type === 'archer' ? 1.3 : 1.5);
            a.swing = 0.28;
            if (a.type === 'priest') a.cast = 0.4;
            let mul;
            if (a.type === 'sword') mul = Math.random() < (0.28 + 0.05 * sk) ? (1.8 + 0.12 * sk) : 1.0;
            else mul = (1.0 + Math.random() * 0.2) * (1 + 0.06 * sk);
            const dmg = Math.round(a.atk * mul * (0.9 + Math.random() * 0.2));
            const col = a.type === 'priest' ? 0xfff0b0 : (a.type === 'archer' ? 0xb6f0a8 : 0xcfe4ff);
            try {
              r3.hitMonster(tgt, dmg, { crit: mul > 1.5, color: col, kb: a.type === 'sword' ? 0.6 : 0.3, el: T.el, merc: a.type });
            } catch (e) {}
          }
        }
      }

      /* 位移 */
      const dx = wantX - a.pos.x, dz = wantZ - a.pos.z;
      const dist = Math.hypot(dx, dz);
      let moving = false;
      if (dist > 0.35) {
        const sp = T.speed * (dist > 4 ? 1.2 : 1);
        const step = Math.min(dist, sp * dt);
        a.pos.x += (dx / dist) * step;
        a.pos.z += (dz / dist) * step;
        moving = true;
        a.face = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > Math.abs(dz) * 1.1) a.dir = dx > 0 ? 'right' : 'left';
        else a.dir = dz > 0 ? 'down' : 'up';
      } else if (attacking && tgt) {
        a.face = tgt.pos.x >= a.pos.x ? 1 : -1;
        if (Math.abs(tgt.pos.z - a.pos.z) > Math.abs(tgt.pos.x - a.pos.x) * 0.8) {
          a.dir = tgt.pos.z > a.pos.z ? 'down' : 'up';
        } else {
          a.dir = tgt.pos.x > a.pos.x ? 'right' : 'left';
        }
      }
      /* 卡太遠（被地形擋住）直接瞬移回來，避免隊友迷路 */
      const far = Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z);
      if (far > 20) {
        a.pos.x = p.pos.x + side * 1.6;
        a.pos.z = p.pos.z + 1.2;
        moving = false;
      }
      a.pos.y = r3.terrainY(a.pos.x, a.pos.z);

      /* 動畫 */
      a.swing = Math.max(0, a.swing - dt);
      let role = 'idle';
      if (a.swing > 0) role = 'attack';
      else if (a.cast > 0) role = 'cast';
      else if (moving) role = 'walk';
      const fps = role === 'walk' ? 9 : role === 'attack' ? 12 : 4;
      a.actor.set(role, a.dir, dt, fps);

      const bob = moving ? Math.abs(Math.sin(now / 120)) * 0.08 : Math.sin(now / 700) * 0.015;
      spr.position.set(a.pos.x, a.pos.y + bob, a.pos.z);
      spr.scale.x = Math.abs(spr.scale.x) * (a.face >= 0 ? 1 : -1);
      if (a.shadow) a.shadow.position.set(a.pos.x, a.pos.y + 0.02, a.pos.z);

      /* 名牌 */
      const tag = a.tag;
      if (tag) {
        const s = r3.toScreen(a.pos.x, a.pos.y + 2.9, a.pos.z);
        if (s && s.x !== undefined) {
          tag.style.display = 'block';
          tag.style.left = s.x + 'px';
          tag.style.top = s.y + 'px';
        } else tag.style.display = 'none';
      }
    }
    hudTick();
  }

  /* ---------------- 擊殺成長 ---------------- */
  function merckill(typeId) {
    if (!TYPES[typeId]) return;
    const o = P(typeId);
    const before = lvOf(typeId);
    o.kills += 1;
    const after = lvOf(typeId);
    saveProg();
    if (after > before) {
      const ST = stats(typeId);
      squad.filter((x) => x.type === typeId).forEach((x) => {
        const add = ST.hp - x.maxHp;
        x.maxHp = ST.hp; x.atk = ST.atk; x.range = ST.range;
        if (add > 0) x.hp = Math.min(x.maxHp, x.hp + add);
      });
      say('<b>' + TYPES[typeId].name + '</b> 升到 Lv.' + after + '（HP／攻擊提升）', 1700);
      if (window.__SFX__ && window.__SFX__.levelup) { try { window.__SFX__.levelup(); } catch (e) {} }
    }
    if (openS) render();
  }

  function upgradeSkill(t) {
    const p = PL(), o = P(t), meta = SKILL_META[t];
    if (!p || !meta) return;
    if (o.skill >= meta.max) { say(meta.name + ' 已滿級', 1300); return; }
    const cost = skillCost(o.skill);
    if (p.gold < cost) { say('金幣不足，需要 <b>' + cost + '</b>', 1500); return; }
    p.gold -= cost;
    const el = document.getElementById('uiGold'); if (el) el.textContent = p.gold;
    o.skill += 1; saveProg();
    squad.filter((x) => x.type === t).forEach((x) => { x.maxHp = stats(t).hp; });
    say('<b>' + meta.name + '</b> 升到 Lv.' + o.skill, 1400);
    if (window.__SFX__ && window.__SFX__.quest) { try { window.__SFX__.quest(); } catch (e) {} }
    render();
  }

  function buyGear(t, slot) {
    const p = PL(), o = P(t);
    const table = slot === 'weapon' ? WEAPON : ARMOR;
    const cur = slot === 'weapon' ? o.weapon : o.armor;
    if (!p) return;
    if (cur >= table.length - 1) { say('已是最高階裝備', 1300); return; }
    const nx = table[cur + 1];
    if (p.gold < nx.cost) { say('金幣不足，需要 <b>' + nx.cost + '</b>', 1500); return; }
    p.gold -= nx.cost;
    const el = document.getElementById('uiGold'); if (el) el.textContent = p.gold;
    if (slot === 'weapon') o.weapon += 1; else o.armor += 1;
    saveProg();
    squad.filter((x) => x.type === t).forEach((x) => {
      const ST = stats(t);
      x.maxHp = ST.hp; x.atk = ST.atk; x.range = ST.range;
      x.hp = Math.min(x.maxHp, x.hp + Math.round(ST.hp * 0.2));
    });
    say('<b>' + TYPES[t].name + '</b> 換上 ' + nx.name, 1400);
    if (window.__SFX__ && window.__SFX__.quest) { try { window.__SFX__.quest(); } catch (e) {} }
    render();
  }

  /* ---------------- 左側隊伍列 ---------------- */
  function paintHud() {
    if (!hudEl) return;
    if (!squad.length) { hudEl.style.display = 'none'; return; }
    hudEl.style.display = 'flex';
    hudEl.innerHTML = squad.map((a, i) => {
      const T = TYPES[a.type];
      const left = Math.max(0, Math.round((a.endTs - Date.now()) / 1000));
      const mm = Math.floor(left / 60), ss = left % 60;
      const pct = Math.max(0, Math.min(100, (a.hp / a.maxHp) * 100));
      return '<div class="mq-row" data-i="' + i + '">' +
        '<span class="mq-n" style="color:' + T.col + '">' + T.short + '</span>' +
        '<span class="mq-lv">L' + lvOf(a.type) + '</span>' +
        '<i class="mq-hp"><s style="width:' + pct.toFixed(0) + '%"></s></i>' +
        '<em class="mq-t">' + mm + ':' + (ss < 10 ? '0' : '') + ss + '</em>' +
        '</div>';
    }).join('');
  }
  let hudAcc = 0;
  function hudTick() {
    hudAcc += 1;
    if (hudAcc % 20) return;
    paintHud();
  }

  /* ---------------- 面板 ---------------- */
  function css() {
    if (document.getElementById('mercCSS')) return;
    const st = document.createElement('style');
    st.id = 'mercCSS';
    st.textContent = `
    #mercBtn{position:fixed;left:14px;bottom:256px;z-index:29;width:40px;height:40px;border-radius:50%;
      border:1px solid rgba(150,200,240,.6);background:rgba(10,24,40,.68);color:#cfe9ff;font-size:15px;
      cursor:pointer;backdrop-filter:blur(4px)}
    #mercBtn:hover{background:rgba(30,60,96,.85)}
    #mercHud{position:fixed;left:50%;top:74px;transform:translateX(-50%);z-index:28;display:none;
      gap:6px;padding:0;font:10.5px/1.3 "Microsoft YaHei",sans-serif}
    #mercHud .mq-row{display:flex;align-items:center;gap:5px;padding:3px 8px;border-radius:999px;
      background:rgba(8,20,34,.66);border:1px solid rgba(120,170,220,.35);backdrop-filter:blur(4px)}
    #mercHud .mq-n{font-weight:700;flex:none;letter-spacing:.5px}
    #mercHud .mq-hp{width:44px;height:5px;border-radius:3px;background:rgba(255,255,255,.16);overflow:hidden;display:block;flex:none}
    #mercHud .mq-hp s{display:block;height:100%;background:linear-gradient(90deg,#57d38c,#9ef0b8)}
    #mercHud .mq-t{font-style:normal;color:#9fb7cf;font-size:9.5px;flex:none}
    #mercHud .mq-lv{font-size:9px;color:#ffe6a8;flex:none}
    #mercPanel{position:fixed;z-index:8650;left:50%;top:50%;width:min(430px,94vw);max-height:82vh;
      transform:translate(-50%,-50%) scale(.96);opacity:0;pointer-events:none;display:flex;flex-direction:column;
      background:linear-gradient(180deg,#f7fbff,#dfe9f6);border:1px solid #8fa8c8;border-radius:10px;
      box-shadow:0 18px 50px rgba(0,0,0,.55);color:#20334c;font-family:"Microsoft YaHei",sans-serif;
      transition:opacity .16s ease,transform .16s ease;overflow:hidden}
    #mercPanel.on{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}
    #mercPanel .mc-head{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid #a8bcd6;
      background:linear-gradient(180deg,#fdfeff,#e2ecf9)}
    #mercPanel .mc-head b{font-size:13.5px;letter-spacing:.08em;color:#1d4b86}
    #mercPanel .mc-x{margin-left:auto;width:24px;height:24px;border:1px solid #94aac6;border-radius:5px;
      background:#fff;color:#3a5b82;cursor:pointer;line-height:1}
    #mercPanel .mc-body{padding:10px 12px 12px;overflow:auto}
    #mercPanel .mc-card{border:1px solid #b7c8dd;border-radius:8px;background:#fff;padding:9px 10px;margin-bottom:9px}
    #mercPanel .mc-card h5{margin:0 0 3px;font-size:12.5px;color:#17416f;display:flex;align-items:center;gap:6px}
    #mercPanel .mc-card h5 em{margin-left:auto;font-style:normal;font-size:11px;color:#7a8fa8}
    #mercPanel .mc-card p{margin:0 0 6px;font-size:11px;line-height:1.6;color:#5a6d84}
    #mercPanel .mc-card p.mc-st{margin:0 0 3px;color:#1d4b86;font-weight:600;font-size:11px}
    #mercPanel .mc-card p.mc-st2{margin:0 0 7px;color:#4a6580;font-size:10.5px;line-height:1.65}
    #mercPanel .mc-btns{display:flex;flex-wrap:wrap;gap:5px}
    #mercPanel .mc-btns button{margin:0}
    #mercPanel .mc-card button{border:1px solid #7f9ec4;border-radius:5px;padding:4px 10px;cursor:pointer;
      font:600 11px/1.3 inherit;color:#14375e;background:linear-gradient(#fdfeff,#dbe7f6)}
    #mercPanel .mc-card button:active{transform:translateY(1px)}
    #mercPanel .mc-now{font-size:11.5px;line-height:1.7;color:#31527a;background:#eef4fc;border:1px dashed #9fb6d2;
      border-radius:7px;padding:7px 9px;margin-bottom:10px}
    #mercPanel .mc-now b{color:#0f3f74}`;
    document.head.appendChild(st);
  }

  function render() {
    if (!bodyEl) return;
    const p = PL();
    const now = Date.now();
    let head = '<div class="mc-now">';
    if (squad.length) {
      head += '隊伍（' + squad.length + ' / ' + MAX + '）：<b>' +
        squad.map((a) => TYPES[a.type].name).join('、') + '</b><br>';
      head += squad.map((a) => {
        const left = Math.max(0, Math.round((a.endTs - now) / 1000));
        return TYPES[a.type].short + ' 契約剩 ' + Math.floor(left / 60) + ' 分 ' + (left % 60 < 10 ? '0' : '') + (left % 60) + ' 秒';
      }).join('　·　');
    } else {
      head += '目前沒有隊友。雇用後會跟著你戰鬥 10 分鐘（可同時帶 2 名）。';
    }
    head += '<br>持有金幣：<b>' + ((p && p.gold) || 0) + '</b></div>';

    const cards = Object.keys(TYPES).map((id) => {
      const T = TYPES[id];
      const ST = stats(id);
      const o = P(id);
      const meta = SKILL_META[id];
      const afford = p && p.gold >= T.cost;
      const owned = squad.some((a) => a.type === id);
      const full = squad.length >= MAX;
      const skMax = o.skill >= meta.max;
      const sCost = skillCost(o.skill);
      const wNext = WEAPON[Math.min(WEAPON.length - 1, o.weapon + 1)];
      const aNext = ARMOR[Math.min(ARMOR.length - 1, o.armor + 1)];
      const wMax = o.weapon >= WEAPON.length - 1, aMax = o.armor >= ARMOR.length - 1;
      return '<div class="mc-card"><h5>' + T.name +
        '<em style="color:' + T.col + '">Lv.' + ST.lv + '　' + T.cost + ' 金幣 / 10 分</em></h5>' +
        '<p>' + T.desc + '</p>' +
        '<p class="mc-st">HP ' + ST.hp + '　攻擊 ' + Math.round(ST.atk) + '　射程 ' + ST.range.toFixed(1) +
        '　擊殺 ' + ST.kills + '（再 ' + (KILL_PER_LV - (ST.kills % KILL_PER_LV)) + ' 隻升級）</p>' +
        '<p class="mc-st2">' + meta.name + ' Lv.' + o.skill + ' — ' + meta.desc(o.skill) + '<br>' +
        '武器　' + WEAPON[o.weapon].name + '　防具　' + ARMOR[o.armor].name + '</p>' +
        '<div class="mc-btns">' +
        '<button data-hire="' + id + '"' + (owned || full || !afford ? ' disabled style="opacity:.5"' : '') + '>' +
        (owned ? '已在隊伍' : full ? '隊伍已滿' : afford ? '雇用' : '金幣不足') + '</button>' +
        '<button data-sk="' + id + '"' + (skMax || (p && p.gold < sCost) ? ' disabled style="opacity:.5"' : '') + '>' +
        (skMax ? '技能滿級' : '技能 Lv.' + (o.skill + 1) + '（' + sCost + '）') + '</button>' +
        '<button data-gear="' + id + '|weapon"' + (wMax || (p && p.gold < wNext.cost) ? ' disabled style="opacity:.5"' : '') + '>' +
        (wMax ? '武器滿階' : '換武器（' + wNext.cost + '）') + '</button>' +
        '<button data-gear="' + id + '|armor"' + (aMax || (p && p.gold < aNext.cost) ? ' disabled style="opacity:.5"' : '') + '>' +
        (aMax ? '防具滿階' : '換防具（' + aNext.cost + '）') + '</button>' +
        (owned ? '<button data-fire="' + id + '">解約</button>' : '') +
        '</div></div>';
    }).join('');

    bodyEl.innerHTML = head + cards +
      '<div style="font-size:10.5px;color:#7a8fa8">契約時間照實際時間計算（離線也會走）。隊友的傷害吃屬性剋制，擊殺的經驗與掉落仍歸你。</div>';
  }

  function build() {
    root = document.createElement('div');
    root.id = 'mercPanel';
    root.innerHTML = '<div class="mc-head"><b>傭兵仲介所</b><button class="mc-x">×</button></div><div class="mc-body"></div>';
    document.body.appendChild(root);
    bodyEl = root.querySelector('.mc-body');
    root.querySelector('.mc-x').addEventListener('click', close);
    bodyEl.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.hire) hire(b.dataset.hire);
      else if (b.dataset.fire) dismiss(b.dataset.fire);
      else if (b.dataset.sk) upgradeSkill(b.dataset.sk);
      else if (b.dataset.gear) { const g = b.dataset.gear.split('|'); buyGear(g[0], g[1]); }
      render();
    });
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  function open() {
    css(); paintBtn();
    if (!root) build();
    openS = true; root.classList.add('on'); render();
  }
  function close() { openS = false; if (root) root.classList.remove('on'); }
  function toggle() { if (openS) close(); else open(); }

  function paintBtn() {
    if (!document.getElementById('mercHud')) {
      hudEl = document.createElement('div');
      hudEl.id = 'mercHud';
      document.body.appendChild(hudEl);
    } else hudEl = document.getElementById('mercHud');
    paintHud();
    if (document.getElementById('mercBtn')) return;
    const b = document.createElement('button');
    b.id = 'mercBtn';
    b.title = '傭兵仲介所（Alt+M）';
    b.textContent = '傭';
    document.body.appendChild(b);
    b.addEventListener('click', toggle);
    window.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'm' || e.key === 'M' || e.code === 'KeyM')) {
        e.preventDefault(); e.stopPropagation(); toggle();
      }
    }, true);
  }

  /* ---------------- 啟動 ---------------- */
  window.__MERC__ = {
    open, close, toggle, hire, dismiss,
    upgradeSkill, buyGear, onKill: merckill,
    stats: (t) => stats(t), prog: (t) => JSON.parse(JSON.stringify(P(t))),
    addKills: (t, n) => { const o = P(t); o.kills += n; saveProg(); if (openS) render(); },
    state: () => squad.map((a) => ({ type: a.type, endTs: a.endTs, left: Math.max(0, a.endTs - Date.now()) })),
    count: () => squad.length,
    debug: () => ({
      frames, n: squad.length,
      list: squad.map((a) => ({
        type: a.type, x: +a.pos.x.toFixed(2), z: +a.pos.z.toFixed(2),
        hp: Math.round(a.hp), cd: +a.cd.toFixed(2), dir: a.dir, role: a.role,
        atk: Math.round(a.atk), range: +a.range.toFixed(2),
        tgtD: (function () { const p = PL(); const t = p && p.target; return t ? +Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z).toFixed(2) : -1; })(),
        tgtHp: (function () { const p = PL(); const t = p && p.target; return t ? Math.round(t.hp) : -1; })()
      }))
    }),
    types: TYPES
  };

  function boot() {
    prog = loadProg();
    css(); paintBtn();
    load().slice(0, MAX).forEach((d) => spawn(d.type, d.endTs, true));
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 1400));
  else setTimeout(boot, 1400);
})();
/* =========================================================================
   UIPOLISH · v48.5 UI 整理（獨立模組）
   1. 左上「操作說明」面板可收合（記住狀態、小螢幕預設收合），不再整片壓在畫面上
   2. 面板限高＋內部滾動，短螢幕不會撞到底部快捷列
   3. 統一浮動面板的毛玻璃／描邊，降低遮擋感
   ========================================================================= */
(function () {
  'use strict';
  if (window.__UIPOLISH__) return;
  const LS = 'roPanelFold';

  function css() {
    if (document.getElementById('uipCSS')) return;
    const st = document.createElement('style');
    st.id = 'uipCSS';
    st.textContent = `
      /* 說明面板：可收合＋限高＋滾動 */
      #hud .panel{max-height:calc(100vh - 232px);overflow:auto;backdrop-filter:blur(6px);
        transition:max-height .18s ease,padding .18s ease}
      #hud .panel::-webkit-scrollbar{width:6px}
      #hud .panel::-webkit-scrollbar-thumb{background:rgba(225,190,110,.35);border-radius:3px}
      #hud .panel h1{position:sticky;top:0;z-index:2;background:linear-gradient(180deg,rgba(18,32,52,.98),rgba(18,32,52,.88));
        display:flex;align-items:center;gap:8px}
      #hud .panel h1 .pf-tog{margin-left:auto;flex:0 0 auto;border:1px solid rgba(225,190,110,.45);
        background:rgba(60,46,20,.7);color:#ffe9b0;font:700 11px/1 "Microsoft YaHei",sans-serif;
        border-radius:7px;padding:4px 8px;cursor:pointer;letter-spacing:.5px}
      #hud .panel h1 .pf-tog:hover{background:rgba(90,68,26,.85)}
      #hud .panel.folded{max-height:none;overflow:hidden}
      #hud .panel.folded .row{display:none}
      #hud .panel.folded h1{border-bottom:0}
      #hud .panel.folded{margin-bottom:0}

      /* 小螢幕：名牌與提示不要壓到快捷列 */
      @media (max-height:700px){
        #hud .panel{max-height:calc(100vh - 190px);font-size:11px}
        #hud .panel .row{padding:3px 0}
      }

      /* ===== v54：寬螢幕／平板橫向排版 =====
         1. 說明面板標題不換行（之前 1024 寬標題折成兩行，金幣列被擠到卡片外面）
         2. 收合時連金幣列一起收，卡片才會真的變矮
         3. MVP 雷達限高可滾動，右下寵物／公會提示改貼底部，不再壓在雷達上
         4. 聊天列與冒險指引改成同一水平帶，互不重疊 */
      @media (min-width:821px){
        #hud .panel{width:286px}
        #hud .panel h1{white-space:nowrap;font-size:12.5px}
        #hud .panel h1 .pf-tog{padding:3px 7px;font-size:10px;letter-spacing:0}
        #hud .panel.folded .foot{display:none}
        #mvpRadar{max-height:calc(100vh - 330px);overflow-y:auto;overscroll-behavior:contain}
        #mvpRadar::-webkit-scrollbar{width:6px}
        #mvpRadar::-webkit-scrollbar-thumb{background:rgba(225,190,110,.4);border-radius:3px}
        #petChip{right:16px;bottom:100px}
        #guildBtn{right:16px;bottom:146px}
        #chatDock{left:12px;transform:none;bottom:26px;width:min(300px,26vw)}
        body.guide-on #chatDock{left:12px;width:min(270px,24vw)}
        #guideBar{bottom:96px;left:50%;transform:translateX(-50%);width:min(420px,50vw)}
      }
      @media (min-width:821px) and (max-height:720px){
        #mvpRadar{max-height:calc(100vh - 268px)}
        #petChip{right:16px;bottom:90px}
        #guildBtn{right:16px;bottom:134px}
        #chatDock{bottom:26px}
      }
    `;
    document.head.appendChild(st);
  }

  function foldState(on) {
    try { localStorage.setItem(LS, on ? '1' : '0'); } catch (e) {}
  }
  function readState() {
    try { const v = localStorage.getItem(LS); return v === null ? null : v === '1'; } catch (e) { return null; }
  }

  let panelEl = null, togEl = null, folded = false;

  function apply(on) {
    folded = !!on;
    if (!panelEl) return;
    panelEl.classList.toggle('folded', folded);
    if (togEl) togEl.textContent = folded ? '展開 ▾' : '收合 ▴';
  }

  function toggle() {
    apply(!folded);
    foldState(folded);
  }

  /* v54：寬螢幕右側有「轉職神殿」按鈕，公會／寵物提示原本固定 bottom 值會直接壓在上面。
     改成量測轉職按鈕的實際位置，把它們疊在按鈕上方。 */
  let stackTimer = 0;
  function stackRightChips() {
    if (window.innerWidth < 821) return;
    const anchor = document.getElementById('jobChip') || document.getElementById('jobBtn');
    const g = document.getElementById('guildBtn');
    const p = document.getElementById('petChip');
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    if (!r.height) return;
    let bottom = Math.round(window.innerHeight - r.top + 8);
    [g, p].forEach((el) => {
      if (!el || el.style.display === 'none') return;
      el.style.right = '16px';
      el.style.bottom = bottom + 'px';
      bottom += Math.round(el.offsetHeight || 26) + 8;
    });
  }
  function fitPanel() {
    const panel = document.querySelector('#hud .panel');
    if (!panel) return;
    if (window.innerWidth < 821) { panel.style.maxHeight = ''; return; }
    const gb = document.getElementById('guideBar');
    const on = gb && gb.classList.contains('on');
    if (!on) { panel.style.maxHeight = ''; return; }
    const pt = panel.getBoundingClientRect().top;
    const gt = gb.getBoundingClientRect().top;
    panel.style.maxHeight = Math.max(150, Math.round(gt - pt - 14)) + 'px';
  }

  function watchChips() {
    clearInterval(stackTimer);
    stackTimer = setInterval(() => { stackRightChips(); fitPanel(); }, 1500);
    window.addEventListener('resize', () => setTimeout(stackRightChips, 120));
    setTimeout(() => { stackRightChips(); fitPanel(); }, 800);
    setTimeout(() => { stackRightChips(); fitPanel(); }, 2600);
  }

  function install() {
    panelEl = document.querySelector('#hud .panel');
    if (!panelEl) { setTimeout(install, 500); return; }
    css();
    const h1 = panelEl.querySelector('h1');
    if (h1 && !h1.querySelector('.pf-tog')) {
      togEl = document.createElement('button');
      togEl.className = 'pf-tog';
      togEl.type = 'button';
      togEl.textContent = '收合 ▴';
      h1.appendChild(togEl);
      togEl.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
      h1.style.cursor = 'pointer';
      h1.addEventListener('click', (e) => { if (e.target === togEl) return; toggle(); });
    }
    // 預設：使用者選過就照他的；沒選過則小螢幕先收起來，桌面保持展開
    watchChips();
    const saved = readState();
    const small = window.innerHeight < 780 || window.innerWidth < 1000;
    apply(saved === null ? small : saved);
    window.addEventListener('resize', () => {
      if (!panelEl) return;
      // 只有使用者沒手動設定時，才跟著視窗大小自動切
      if (readState() !== null) return;
      apply(window.innerHeight < 780 || window.innerWidth < 1000);
    });
    window.__UIPOLISH__.ready = true;
  }

  window.__UIPOLISH__ = {
    ready: false,
    fold: (on) => { apply(on === undefined ? true : on); foldState(folded); },
    isFolded: () => folded
  };
  setTimeout(install, 900);
})();
/* ================================================================== *
 *  BOOT-GUARD · 模組載入守衛與錯誤邊界（v48 結構整理）
 *  - 任何模組拋錯時，只記下來並在 F8 面板顯示，不讓整頁白屏
 *  - 開機後檢查關鍵模組是否就緒，缺哪個直接列出來
 * ================================================================== */
(function () {
  'use strict';
  if (window.__GUARD__) return;

  const LOG = [];
  const MODS = [
    ['__RO3__', '主場景'], ['__MOBDB__', '魔物資料'], ['__ROITEM__', '裝備背包'],
    ['__ROSTAT__', '數值'], ['__SKILLS__', '技能樹'], ['__JOB__', '轉職'],
    ['__CODEX__', '魔物圖鑑'], ['__SETBONUS__', '套裝'], ['__MERC__', '傭兵'],
    ['__QUEST__', '任務'], ['__SHOP__', '商店']
  ];

  function push(msg) {
    LOG.push('[' + new Date().toLocaleTimeString() + '] ' + msg);
    if (LOG.length > 60) LOG.shift();
  }

  window.addEventListener('error', (e) => {
    const m = e && e.message ? e.message : 'unknown';
    const src = e && e.filename ? e.filename.split('/').slice(-2).join('/') + ':' + e.lineno : '';
    push('ERR ' + m + ' @ ' + src);
    console.warn('[guard]', m, src);
  }, true);
  window.addEventListener('unhandledrejection', (e) => {
    const r = e && e.reason;
    push('REJ ' + ((r && r.message) || r));
  });

  function missing() {
    const out = [];
    MODS.forEach(([k, name]) => { if (!window[k]) out.push(name + '(' + k + ')'); });
    return out;
  }

  function panel() {
    let el = document.getElementById('guardPanel');
    if (!el) {
      el = document.createElement('div');
      el.id = 'guardPanel';
      el.style.cssText = 'position:fixed;z-index:99;right:10px;bottom:10px;width:min(420px,92vw);max-height:40vh;' +
        'overflow:auto;padding:8px 10px;border-radius:8px;background:rgba(8,14,24,.92);border:1px solid #4a6b8f;' +
        'color:#cfe4ff;font:11px/1.6 Consolas,monospace;display:none;white-space:pre-wrap';
      document.body.appendChild(el);
    }
    const miss = missing();
    el.textContent = '模組狀態：' + (miss.length ? '缺少 ' + miss.join('、') : '全部就緒') +
      '\n\n最近訊息：\n' + (LOG.slice(-20).join('\n') || '(無)') +
      '\n\nF8 開關此面板';
    el.style.display = el.style.display === 'block' ? 'none' : 'block';
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'F8') { e.preventDefault(); panel(); }
  }, true);

  window.__GUARD__ = { log: LOG, missing, panel, push };
  setTimeout(() => {
    const miss = missing();
    if (miss.length) {
      push('缺少模組：' + miss.join('、'));
      console.warn('[guard] missing modules:', miss);
    } else {
      push('全部模組就緒');
    }
  }, 6000);
})();


/* ==== bounty.js（v56 懸賞榜） ==== */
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
