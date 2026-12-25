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
