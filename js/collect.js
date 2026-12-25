/* =========================================================================
   COLLECT · 卡片擴充 + 外觀收集冊（v65.2）
   - 新增 12 張卡片（武器／防具／頭飾／披風），擊殺低機率掉落
   - 收集冊：卡片・裝備・寵物・榮耀 四分頁，含里程碑獎勵
   - 存檔：roCol_v1
   ========================================================================= */
(function () {
  'use strict';
  if (window.__COL__) return;

  const LS = 'roCol_v1';
  const $ = (id) => document.getElementById(id);
  const P = () => (window.__RO3__ ? window.__RO3__.player : null);
  const num = (n) => (n | 0).toLocaleString('en-US');
  function toast(h, ms) {
    if (typeof window.__TOAST_FN__ === 'function') { try { return window.__TOAST_FN__(h, ms || 1800); } catch (e) {} }
  }
  function ls(d) { try { return JSON.parse(localStorage.getItem(LS) || 'null') || d; } catch (e) { return d; } }
  function save() { try { localStorage.setItem(LS, JSON.stringify(ST)); } catch (e) {} }
  const ST = ls({ v: 1, drops: {}, mile: [], kills: 0 });

  /* ---------------- 新卡片 ---------------- */
  const CARDS = {
    cardPoring: {
      rarity: 'common', kind: 'card', name: '波利卡片', icon: '🟢', type: '卡片', pos: '防具', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '最溫柔的野獸，被踩到也不會生氣。',
      sockText: 'Luk +2　掉寶率 +3%', flat: { luk: 2 }, dropPct: 0.03, slots: []
    },
    cardMush: {
      rarity: 'common', kind: 'card', name: '蘑菇卡片', icon: '🍄', type: '卡片', pos: '頭飾', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '森林裡最愛睡覺的居民。',
      sockText: 'MaxHP +200', flat: { hp: 200 }, slots: []
    },
    cardWolf: {
      rarity: 'rare', kind: 'card', name: '野狼卡片', icon: '🐺', type: '卡片', pos: '武器', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '成群結隊的獵手，會包圍落單的旅人。',
      sockText: 'Atk +18　攻速 +3%', flat: { atk: 18 }, aspdPct: 0.03, slots: []
    },
    cardImp: {
      rarity: 'rare', kind: 'card', name: '小惡魔卡片', icon: '👿', type: '卡片', pos: '武器', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '從熔岩縫隙鑽出來的小傢伙，笑聲很刺耳。',
      sockText: '火屬性傷害 +12%', flat: { atk: 12 }, elemPct: { fire: 0.12 }, slots: []
    },
    cardSkelK: {
      rarity: 'rare', kind: 'card', name: '邪骸士兵卡片', icon: '☠', type: '卡片', pos: '武器', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '骨頭還在動，劍也還在揮。',
      sockText: '對不死系傷害 +20%', flat: { atk: 15 }, racePct: { undead: 0.2 }, slots: []
    },
    cardKeeper: {
      rarity: 'rare', kind: 'card', name: '鐘塔守衛卡片', icon: '🛡', type: '卡片', pos: '盾', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '時間停止後，牠仍在原地守著那扇門。',
      sockText: 'Def +12　受到傷害 -4%', flat: { def: 12 }, dmgTaken: -0.04, slots: []
    },
    cardClock: {
      rarity: 'rare', kind: 'card', name: '崩壞時鐘卡片', icon: '⏱', type: '卡片', pos: '披風', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '齒輪卡住的那一刻，牠醒了。',
      sockText: '詠唱時間 -6%', castPct: -0.06, slots: []
    },
    cardCrab: {
      rarity: 'common', kind: 'card', name: '貝殼蟹卡片', icon: '🦀', type: '卡片', pos: '盾', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '海邊最常見的搬運工。',
      sockText: 'Def +6　水屬性抗性 +5%', flat: { def: 6 }, resPct: { water: 0.05 }, slots: []
    },
    cardMermaid: {
      rarity: 'rare', kind: 'card', name: '美人魚卡片', icon: '🧜', type: '卡片', pos: '頭飾', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '歌聲會讓船偏離航道。',
      sockText: 'Int +3　SP 回復 +10%', flat: { int: 3 }, spRegen: 0.1, slots: []
    },
    cardGhost: {
      rarity: 'rare', kind: 'card', name: '怨靈少女卡片', icon: '👻', type: '卡片', pos: '披風', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '她一直在等一個不會回來的人。',
      sockText: '迴避 +5　暗屬性抗性 +8%', flat: { flee: 5 }, resPct: { dark: 0.08 }, slots: []
    },
    cardBear: {
      rarity: 'rare', kind: 'card', name: '冰原熊卡片', icon: '🐻‍❄️', type: '卡片', pos: '防具', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '冬夜的雪原上，牠比風更安靜。',
      sockText: 'MaxHP +450　冰屬性抗性 +8%', flat: { hp: 450 }, resPct: { water: 0.08 }, slots: []
    },
    cardDrake: {
      rarity: 'mythic', kind: 'card', name: '深淵亞龍卡片', icon: '🐲', type: '卡片', pos: '武器', def: 0, weight: 1, lv: 1,
      jobs: '全職業', story: '亞龍中的異端，鱗片吸走了所有光。',
      sockText: 'Atk +38　全屬性傷害 +8%', flat: { atk: 38 }, elemPct: { all: 0.08 }, slots: []
    }
  };

  // 卡片來源：怪物 kind → 卡片 id
  const SRC = {
    poring: 'cardPoring', worm: 'cardMush', mush: 'cardMush', imp: 'cardImp', wolf: 'cardWolf',
    scorp: 'cardCrab', clock: 'cardClock', keeper: 'cardKeeper', skel: 'cardSkelK',
    crab: 'cardCrab', mermaid: 'cardMermaid', ghostgirl: 'cardGhost', bear: 'cardBear',
    abyssdrake: 'cardDrake', mvp_lord: 'cardDrake'
  };

  function installCards() {
    const I = window.__ROITEM__;
    if (!I || !I.ITEMS) { setTimeout(installCards, 600); return; }
    if (I.__colInstalled) return;
    I.__colInstalled = true;
    Object.keys(CARDS).forEach((k) => { if (!I.ITEMS[k]) I.ITEMS[k] = CARDS[k]; });
    try { I.refresh(); } catch (e) {}
  }

  function onKill(m) {
    ST.kills = (ST.kills | 0) + 1;
    const cid = SRC[m && m.type];
    if (!cid) { save(); return; }
    const I = window.__ROITEM__;
    const it = I && I.ITEMS[cid];
    if (!it) { save(); return; }
    const rare = m.def && m.def.elite ? 2 : 1;
    const p = (it.rarity === 'mythic' ? 0.006 : it.rarity === 'rare' ? 0.016 : 0.03) * rare;
    if (Math.random() > p) { save(); return; }
    ST.drops[cid] = (ST.drops[cid] | 0) + 1;
    const slot = I.INV.filter((s) => s.id === cid)[0];
    if (slot) slot.n += 1; else I.INV.push({ id: cid, n: 1 });
    try { I.refresh(); } catch (e) {}
    save();
    toast('<b style="color:#ffd76a">卡片掉落！</b> ' + it.name + '　（背包 → 插卡）', 2400);
  }

  /* ---------------- 收集冊 ---------------- */
  function css() {
    if ($('colCss')) return;
    const s = document.createElement('style');
    s.id = 'colCss';
    s.textContent = `
    #colPanel{position:fixed;z-index:9997;display:none;flex-direction:column;border-radius:14px;overflow:hidden;
      width:min(600px,94vw);left:50%;top:50%;transform:translate(-50%,-50%);
      background:linear-gradient(180deg,rgba(14,26,44,.985),rgba(9,16,28,.99));
      border:1px solid rgba(150,200,255,.30);box-shadow:0 22px 60px rgba(0,0,0,.62);color:#e6efff;
      font:500 13px/1.55 "Noto Sans TC","Microsoft JhengHei",sans-serif}
    #colPanel.on{display:flex}
    .col-h{display:flex;align-items:center;gap:8px;padding:11px 13px;
      background:linear-gradient(180deg,rgba(52,86,132,.55),rgba(24,40,64,.35));
      border-bottom:1px solid rgba(150,200,255,.22);font-weight:900}
    .col-h em{font-style:normal;color:#ffd98a}
    .col-h .cx{margin-left:auto;width:26px;height:26px;border-radius:7px;cursor:pointer;background:rgba(255,255,255,.07);
      border:1px solid rgba(160,200,255,.25);color:#d8e6ff;font-size:15px;line-height:1}
    .col-tabs{display:flex;gap:6px;padding:9px 13px 0}
    .col-tabs button{flex:1;padding:7px 0;border-radius:8px 8px 0 0;cursor:pointer;font-weight:800;font-size:12px;
      background:rgba(255,255,255,.05);border:1px solid rgba(150,200,255,.18);border-bottom:none;color:#b9cbe4}
    .col-tabs button.on{background:rgba(90,140,200,.34);color:#fff;border-color:rgba(170,215,255,.5)}
    .col-b{padding:11px 13px;overflow:auto;max-height:min(60vh,450px)}
    .col-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(116px,1fr));gap:7px}
    .col-cell{padding:8px;border-radius:9px;background:rgba(255,255,255,.045);
      border:1px solid rgba(150,200,255,.16);text-align:center}
    .col-cell.have{background:rgba(90,150,110,.16);border-color:rgba(140,220,170,.4)}
    .col-cell .ci{font-size:20px;line-height:1.2}
    .col-cell b{display:block;font-size:11.5px;color:#ffd98a;font-weight:800;margin-top:2px}
    .col-cell small{display:block;color:#93a8c6;font-size:10.5px}
    .col-note{color:#93a8c6;font-size:11.5px;margin:2px 0 9px}
    .col-bar{height:6px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden;margin:4px 0 10px}
    .col-bar i{display:block;height:100%;background:linear-gradient(90deg,#4f9be0,#8fe0c0)}
    @media (max-width:620px){#colPanel{left:8px;right:8px;bottom:calc(12px + env(safe-area-inset-bottom));
      top:auto;width:auto;transform:none}.col-b{max-height:48vh}}`;
    document.head.appendChild(s);
  }

  let TAB = 'card';

  function ownCardCount() {
    const I = window.__ROITEM__; if (!I) return 0;
    let n = 0;
    Object.keys(I.ITEMS).forEach((k) => {
      const it = I.ITEMS[k];
      if (it.kind !== 'card') return;
      if (ST.drops[k] || I.INV.some((s) => s.id === k)) n++;
    });
    return n;
  }
  function totalCard() {
    const I = window.__ROITEM__; if (!I) return 17;
    return Object.keys(I.ITEMS).filter((k) => I.ITEMS[k].kind === 'card').length;
  }
  function ownGear() {
    const I = window.__ROITEM__; if (!I) return { n: 0, t: 0 };
    const gear = Object.keys(I.ITEMS).filter((k) => {
      const it = I.ITEMS[k];
      return it.kind === 'gear' || it.kind === 'weapon' || it.kind === 'armor' || it.slot;
    });
    const have = gear.filter((k) => I.WORN[k] || I.INV.some((s) => s.id === k));
    return { n: have.length, t: gear.length };
  }

  function miles() {
    const M = [
      { id: 'card5', n: '卡片收藏家 I', aim: 5, gold: 3000, test: () => ownCardCount() >= 5 },
      { id: 'card10', n: '卡片收藏家 II', aim: 10, gold: 8000, test: () => ownCardCount() >= 10 },
      { id: 'card15', n: '卡片收藏家 III', aim: 15, gold: 20000, test: () => ownCardCount() >= 15 },
      { id: 'kill300', n: '獵人之路', aim: 300, gold: 5000, test: () => (ST.kills | 0) >= 300 },
      { id: 'kill1000', n: '百戰老兵', aim: 1000, gold: 15000, test: () => (ST.kills | 0) >= 1000 }
    ];
    return M;
  }
  function checkMiles() {
    const p = P();
    miles().forEach((m) => {
      if (ST.mile.indexOf(m.id) >= 0) return;
      if (!m.test()) return;
      ST.mile.push(m.id); save();
      if (p) { p.gold += m.gold; const g = $('uiGold'); if (g) g.textContent = p.gold; }
      toast('<b style="color:#ffd76a">收集里程碑</b> ' + m.n + '　+' + num(m.gold) + ' z', 2600);
    });
  }

  function arr(x) { return Array.isArray(x) ? x : (typeof x === 'function' ? (x() || []) : []); }

  function body() {
    const I = window.__ROITEM__;
    if (TAB === 'card') {
      const own = ownCardCount(), tot = totalCard();
      const pct = tot ? Math.round(own / tot * 100) : 0;
      let h = '<div class="col-note">已收集 <b style="color:#ffd98a">' + own + ' / ' + tot + '</b>　（' + pct + '%）' +
        '　打怪掉落、威望商店可取得</div><div class="col-bar"><i style="width:' + pct + '%"></i></div><div class="col-grid">';
      Object.keys(I.ITEMS).filter((k) => I.ITEMS[k].kind === 'card').forEach((k) => {
        const it = I.ITEMS[k];
        const have = !!(ST.drops[k] || I.INV.some((s) => s.id === k));
        h += '<div class="col-cell' + (have ? ' have' : '') + '" title="' +
          (it.sockText || '') + '"><div class="ci">' + (have ? (it.icon || '🎴') : '❔') + '</div>' +
          '<b>' + (have ? it.name : '未解鎖') + '</b><small>' + (have ? (it.pos || '') : '???') + '</small></div>';
      });
      return h + '</div>';
    }
    if (TAB === 'gear') {
      const g = ownGear();
      const pct = g.t ? Math.round(g.n / g.t * 100) : 0;
      const rows = Object.keys(I.ITEMS).filter((k) => {
        const it = I.ITEMS[k];
        return (it.kind === 'gear' || it.kind === 'weapon' || it.kind === 'armor' || it.slot) &&
          (I.WORN[k] || I.INV.some((s) => s.id === k));
      });
      return '<div class="col-note">已擁有裝備 <b style="color:#ffd98a">' + g.n + ' / ' + g.t + '</b>　（' + pct + '%）' +
        '　含副本首領專屬掉落</div><div class="col-bar"><i style="width:' + pct + '%"></i></div><div class="col-grid">' +
        rows.map((k) => {
          const it = I.ITEMS[k];
          const rf = (I.REFINE && I.REFINE[k]) || 0;
          return '<div class="col-cell have"><div class="ci">' + (it.icon || '⚔') + '</div><b>' + it.name +
            (rf ? ' +' + rf : '') + '</b><small>' + (it.type || '') + '</small></div>';
        }).join('') + '</div>';
    }
    if (TAB === 'pet') {
      const px = window.__PETX__;
      const list = px ? px.list() : [];
      if (!list.length) return '<div class="col-note">還沒有寵物。到野外打怪，擊殺時有機率馴服。</div>';
      return '<div class="col-note">已馴服 <b style="color:#ffd98a">' + list.length + '</b> 隻</div><div class="col-grid">' +
        list.map((pt) => '<div class="col-cell have"><div class="ci">' + (pt.emo || '🐾') + '</div><b>' + pt.cn +
          '</b><small>Lv.' + (pt.lv || 1) + (pt.rare ? ' · ★' : '') + '</small></div>').join('') + '</div>';
    }
    // 榮耀
    const T = window.__TITLE__, A = window.__ACH__, D = window.__DUNGEON__, W = window.__WB__;
    let h = '<div class="col-note">擊殺累計 <b style="color:#ffd98a">' + num(ST.kills | 0) + '</b> 隻</div>';
    if (T) {
      const ls2 = arr(T.list);
      const st = (typeof T.state === 'function' ? T.state() : T.state) || {};
      h += '<div class="col-note">稱號：' + (st.title ? '<b style="color:#ffd98a">' + st.title + '</b>' : '未裝備') +
        '（共 ' + ls2.length + ' 個）</div>';
    }
    if (A) {
      const al = arr(A.list);
      const done = al.filter((a) => a.done || a.on).length;
      h += '<div class="col-note">成就：<b style="color:#ffd98a">' + done + ' / ' + al.length + '</b></div>';
    }
    if (W && W.state) {
      const s = W.state();
      const f = Object.keys(s.first || {}).length;
      h += '<div class="col-note">世界王首通：<b style="color:#ffd98a">' + f + ' / 3</b>　擊破 ' + (s.kills | 0) + ' 次</div>';
    }
    if (D && D.list) {
      const dl = D.list();
      const kin = dl.filter((d) => (D.kills ? D.kills(d.map) : 0) > 0).length;
      h += '<div class="col-note">副本攻略：<b style="color:#ffd98a">' + kin + ' / ' + dl.length + '</b></div>';
    }
    h += '<div class="col-note" style="margin-top:10px;color:#ffd98a">— 里程碑 —</div>';
    miles().forEach((m) => {
      const got = ST.mile.indexOf(m.id) >= 0;
      h += '<div class="col-note">' + (got ? '✅ ' : '⬜ ') + m.n + '（' + m.aim + '）' +
        (got ? '　<span style="color:#8fe0a8">已達成</span>' : '　+' + num(m.gold) + ' z') + '</div>';
    });
    return h;
  }

  function open(tab) {
    css();
    ['egRep','egDif','egWB','petPanel'].forEach((id) => { const e = $(id); if (e) e.classList.remove('on'); });
    if (tab) TAB = tab;
    let el = $('colPanel');
    if (!el) {
      el = document.createElement('div');
      el.id = 'colPanel';
      document.body.appendChild(el);
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
    checkMiles();
    el.innerHTML = '<div class="col-h"><em>📖 外觀收集冊</em><button class="cx">×</button></div>' +
      '<div class="col-tabs">' +
      ['card:卡片', 'gear:裝備', 'pet:寵物', 'honor:榮耀'].map((s) => {
        const [k, n] = s.split(':');
        return '<button data-t="' + k + '" class="' + (TAB === k ? 'on' : '') + '">' + n + '</button>';
      }).join('') + '</div><div class="col-b">' + body() + '</div>';
    el.querySelector('.cx').addEventListener('click', () => el.classList.remove('on'));
    el.querySelectorAll('.col-tabs button').forEach((b) => {
      b.addEventListener('click', () => open(b.dataset.t));
    });
    el.classList.add('on');
  }

  // v70.38 Alt+O 對稱：再按一次關閉（open 只開不關，toggle 開關對稱）
  function isOpen() { const el = $('colPanel'); return !!(el && el.classList.contains('on')); }
  function close() { const el = $('colPanel'); if (el) el.classList.remove('on'); }
  function toggle(tab) { if (isOpen()) close(); else open(tab); }

  window.__COL__ = {
    ready: true, ver: 'v70.38', open, close, toggle, isOpen, onKill, cards: CARDS, state: ST,
    own: ownCardCount, total: totalCard, check: checkMiles
  };
  installCards();
  setTimeout(() => { installCards(); if (window.__TOAST_FN__) {} }, 2500);
})();
