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
