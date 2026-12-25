/* ==================================================================
 *  EQUIPPLUS · 裝備階梯 T1–T6 + MVP 專屬掉落 + 圖鑑掉落查詢 v70.39
 *  數值依 equipment-ladder-research.md §6 公式重算版（奶茶研究、毛毛公式）：
 *  武器 ATK T1 45→T6 330、飾品 ATK×2、防具 DEF 合計 28→145、裝備 HP 100→1000，
 *  同級標準怪 TTK 約 10 秒。掉落保持稀有：普通怪裝備 4%、小王 20%、
 *  MVP 專屬 10% + 15 次未出保底（第 16 次必出），卡片骰獨立不動。
 *  固定裝備註冊進 __ROITEM__.ITEMS（存檔以 id 保存、開機由本模組重註冊）。
 * ================================================================== */
(function () {
  'use strict';
  if (window.__EQUIPPLUS__) return;

  /* 階梯：lv=需求等級, atk=武器ATK(階頂), acc=飾品ATK/件, def=防具DEF合計, hp=裝備HP合計 */
  var TIERS = [
    { t: 1, cn: '新手', lv: 1,  atk: 45,  acc: 5,  def: 28,  hp: 100,  rar: 'common', pre: '晨星' },
    { t: 2, cn: '進階', lv: 21, atk: 95,  acc: 12, def: 48,  hp: 250,  rar: 'magic',  pre: '逐風' },
    { t: 3, cn: '精良', lv: 41, atk: 150, acc: 20, def: 72,  hp: 450,  rar: 'rare',   pre: '嵐嶺' },
    { t: 4, cn: '稀有', lv: 61, atk: 210, acc: 28, def: 95,  hp: 650,  rar: 'rare',   pre: '雲穹' },
    { t: 5, cn: '史詩', lv: 81, atk: 270, acc: 38, def: 118, hp: 800,  rar: 'epic',   pre: '星墜' },
    { t: 6, cn: '終局', lv: 96, atk: 330, acc: 48, def: 145, hp: 1000, rar: 'mythic', pre: '根源' }
  ];
  /* 部位：DEF 拆分 身35/盾25/頭15/披13/鞋12（研究 §1）；HP 拆分 身40/盾20/頭15/披15/鞋10 */
  var SLOTS = [
    { k: 'weapon', cn: '武器', pos: '武器', type: '武器', icon: '⚔️' },
    { k: 'armor',  cn: '鎧甲', pos: '鎧甲', type: '鎧甲', icon: '🥋', defPct: 0.35, hpPct: 0.40 },
    { k: 'shield', cn: '盾牌', pos: '盾牌', type: '盾牌', icon: '🛡️', defPct: 0.25, hpPct: 0.20 },
    { k: 'head',   cn: '頭飾', pos: '頭上', type: '頭部裝備', icon: '👑', defPct: 0.15, hpPct: 0.15 },
    { k: 'cloak',  cn: '披風', pos: '披肩', type: '披肩', icon: '🧥', defPct: 0.13, hpPct: 0.15 },
    { k: 'boots',  cn: '戰靴', pos: '戰靴', type: '鞋子', icon: '🥾', defPct: 0.12, hpPct: 0.10 },
    { k: 'acc1',   cn: '戒指', pos: '飾品', type: '裝飾品', icon: '💍' },
    { k: 'acc2',   cn: '項鍊', pos: '飾品', type: '裝飾品', icon: '📿' }
  ];
  var SLOT_N = { weapon: '長劍', armor: '鎧甲', shield: '圓盾', head: '頭冠', cloak: '披風', boots: '戰靴', acc1: '戒指', acc2: '項鍊' };
  var SLOTS_BY_TIER = { 1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 2 }; /* 插槽：研究 §4 稀有1/史詩2，低階從寬 */

  function tierOfLv(lv) {
    lv = lv | 0;
    if (lv >= 96) return TIERS[5];
    if (lv >= 81) return TIERS[4];
    if (lv >= 61) return TIERS[3];
    if (lv >= 41) return TIERS[2];
    if (lv >= 21) return TIERS[1];
    return TIERS[0];
  }

  function buildItems() {
    var items = {};
    TIERS.forEach(function (T) {
      SLOTS.forEach(function (S) {
        var id = 'eq_t' + T.t + '_' + S.k;
        var flat = { atk: 0, def: 0, mdef: 0, hp: 0, sp: 0, matk: 0 };
        var def = 0;
        if (S.k === 'weapon') { flat.atk = T.atk; flat.matk = Math.round(T.atk * 0.9); }
        else if (S.k === 'acc1' || S.k === 'acc2') { flat.atk = T.acc; flat.matk = Math.round(T.acc * 0.9); }
        else {
          def = Math.round(T.def * S.defPct);
          flat.hp = Math.round(T.hp * S.hpPct);
        }
        items[id] = {
          rarity: T.rar, name: T.pre + SLOT_N[S.k], icon: S.icon, type: S.type, pos: S.pos,
          def: def, weight: 30, lv: T.lv, jobs: '全職業',
          story: 'T' + T.t + ' ' + T.cn + '階裝備（Lv.' + T.lv + '+）。同階地圖的魔物有機會掉落，圖鑑（Alt+B）可查。',
          slots: new Array(SLOTS_BY_TIER[T.t]).fill(null),
          add: {}, flat: flat, tier: T.t
        };
      });
      /* 圖鑑/成就掉落顯示用別名（dropInfo 以中文名為 key，兩邊都顯示得出） */
      var alias = 'T' + T.t + T.cn + '裝備（隨機部位）';
      items[alias] = { rarity: T.rar, name: alias, icon: '🎁', type: '裝備', pos: '-', def: 0,
        weight: 0, lv: T.lv, jobs: '-', story: '', slots: [], add: {}, flat: {} };
    });
    return items;
  }

  /* MVP 專屬（研究 §3，武器 ATK 依 §6.3 下修：星墜300/裂隙345；機制效果先以數值/詞條呈現） */
  var MVP_DROPS = {
    mvp_moonlight: [
      { id: 'eq_mvp_moon_crown', name: '花葬之冠', icon: '🌸', pos: '頭上', type: '頭部裝備', def: 16, lv: 60, flat: { hp: 220 }, story: '受擊時花瓣會替你擋下部分傷害。（月蝕樹妖・花葬專屬）' },
      { id: 'eq_mvp_moon_armor', name: '月蝕藤甲', icon: '🌿', pos: '鎧甲', type: '鎧甲', def: 34, lv: 60, flat: { hp: 320 }, story: '地屬性抗性與生命兼備的藤甲。（月蝕樹妖・花葬專屬）' }
    ],
    mvp_stormy: [
      { id: 'eq_mvp_storm_lance', name: '冰暴長槍', icon: '🔱', pos: '武器', type: '武器', def: 0, lv: 65, flat: { atk: 225, matk: 160 }, freezeOnHit: 0.08, story: '攻擊時有機會冰凍敵人。（冰暴騎士專屬）' },
      { id: 'eq_mvp_storm_shield', name: '霜騎士盾', icon: '🛡️', pos: '盾牌', type: '盾牌', def: 30, lv: 65, flat: { hp: 200 }, story: '水屬性抗性極高的霜盾。（冰暴騎士專屬）' }
    ],
    mvp_ifrit: [
      { id: 'eq_mvp_ifrit_dagger', name: '赤牙短刀', icon: '🗡️', pos: '武器', type: '武器', def: 0, lv: 65, flat: { atk: 210, matk: 120 }, crit: 0.08, firePct: 0.15, story: '暴擊時追加火焰傷害。（燼火荒狼・赤牙專屬）' },
      { id: 'eq_mvp_ifrit_boots', name: '荒狼皮靴', icon: '🥾', pos: '戰靴', type: '鞋子', def: 14, lv: 65, flat: { hp: 120 }, movePct: 0.10, aspdPct: 0.05, story: '移速與攻速兼備。（燼火荒狼・赤牙專屬）' }
    ],
    mvp_lord: [
      { id: 'eq_mvp_lord_sword', name: '噬月骨劍', icon: '⚔️', pos: '武器', type: '武器', def: 0, lv: 75, flat: { atk: 255, matk: 150 }, story: '吸血的骨劍，揮砍時魂火搖曳。（深淵骨龍・噬月專屬）' },
      { id: 'eq_mvp_lord_armor', name: '骨龍肋甲', icon: '☠️', pos: '鎧甲', type: '鎧甲', def: 42, lv: 75, flat: { hp: 380 }, story: '暗抗與抗暴擊的肋甲。（深淵骨龍・噬月專屬）' }
    ],
    mvp_bishop: [
      { id: 'eq_mvp_bishop_staff', name: '悉潘權杖', icon: '🔱', pos: '武器', type: '武器', def: 0, lv: 80, flat: { atk: 170, matk: 275 }, story: '治療與聖屬性傷害大幅提升。（墮落大神官・悉潘專屬）' },
      { id: 'eq_mvp_bishop_robe', name: '墮落聖袍', icon: '🧥', pos: '鎧甲', type: '鎧甲', def: 40, lv: 80, flat: { hp: 300, sp: 120 }, story: 'MP 回復與暗抗兼備。（墮落大神官・悉潘專屬）' }
    ],
    mvp_chronos: [
      { id: 'eq_mvp_chrono_eye', name: '克羅諾斯之眼', icon: '👁️', pos: '飾品', type: '裝飾品', def: 0, lv: 85, flat: { atk: 44, matk: 40 }, aspdPct: 0.08, story: '冷卻與攻速提升。（時空之主・克羅諾斯專屬）' },
      { id: 'eq_mvp_chrono_cloak', name: '時空披風', icon: '🧥', pos: '披肩', type: '披肩', def: 18, lv: 85, flat: { hp: 220, flee: 15 }, story: '受擊時有機會瞬移閃避。（時空之主・克羅諾斯專屬）' }
    ],
    mvp_starfall_dragon: [
      { id: 'eq_mvp_star_sword', name: '星墜龍牙劍', icon: '⚔️', pos: '武器', type: '武器', def: 0, lv: 90, flat: { atk: 300, matk: 200 }, story: '攻擊時有機會召喚星火。（星墜巨龍專屬）' },
      { id: 'eq_mvp_star_armor', name: '星核龍鱗甲', icon: '🐉', pos: '鎧甲', type: '鎧甲', def: 52, lv: 90, flat: { hp: 460 }, story: '全屬性抗性與生命兼備。（星墜巨龍專屬）' }
    ],
    mvp_chaos_rift_lord: [
      { id: 'eq_mvp_chaos_blade', name: '裂隙之刃', icon: '🗡️', pos: '武器', type: '武器', def: 0, lv: 96, flat: { atk: 345, matk: 240 }, crit: 0.10, pierce: 0.20, story: '無視部分防禦，暴擊傷害提升。（混沌裂隙之主專屬）' },
      { id: 'eq_mvp_chaos_crown', name: '混沌根源冠', icon: '👑', pos: '頭上', type: '頭部裝備', def: 24, lv: 96, flat: { hp: 300 }, add: { str: 5, int: 5, dex: 5, agi: 5, vit: 5, luk: 5 }, story: '全屬性與技能傷害提升。（混沌裂隙之主專屬）' }
    ]
  };

  var PITY_KEY = 'roMvpPity_v1';
  function pity() {
    try { return JSON.parse(localStorage.getItem(PITY_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function pitySave(p) { try { localStorage.setItem(PITY_KEY, JSON.stringify(p)); } catch (e) {} }

  var CHANCE = { normal: 0.04, boss: 0.20, mvpTier: 0.25, mvpEx: 0.10 };
  function equipChance(rank) {
    if (rank === 'mvp') return CHANCE.mvpTier;
    if (rank === 'boss' || rank === 'mini') return CHANCE.boss;
    return CHANCE.normal;
  }
  function aliasOf(T) { return 'T' + T.t + T.cn + '裝備（隨機部位）'; }

  function register() {
    var R = window.__ROITEM__;
    if (!R || !R.ITEMS) return false;
    if (R.__equipPlus) return true;
    var items = buildItems();
    Object.keys(items).forEach(function (id) { if (!R.ITEMS[id]) R.ITEMS[id] = items[id]; });
    Object.keys(MVP_DROPS).forEach(function (mk) {
      MVP_DROPS[mk].forEach(function (d) {
        var it = {
          rarity: 'mythic', name: d.name, icon: d.icon, type: d.type, pos: d.pos,
          def: d.def || 0, weight: 40, lv: d.lv, jobs: '全職業', story: d.story,
          slots: [null, null], add: d.add || {},
          flat: Object.assign({ atk: 0, def: 0, mdef: 0, hp: 0, sp: 0, matk: 0 }, d.flat || {})
        };
        ['crit', 'aspdPct', 'movePct', 'firePct', 'pierce', 'freezeOnHit'].forEach(function (f) {
          if (d[f]) it[f] = d[f];
        });
        if (!R.ITEMS[d.id]) R.ITEMS[d.id] = it;
        if (!R.ITEMS[d.name]) R.ITEMS[d.name] = it; /* 圖鑑別名 */
      });
    });
    R.__equipPlus = true;
    return true;
  }

  function hookDrops() {
    var L = window.__LOOT__;
    if (!L || L.__equipPlus) return false;
    L.__equipPlus = true;
    /* 取代舊 maybeDrop：裝備改走階梯（舊版 9% 隨機 Lv20-35 底裝與階梯衝突）；
       藥水/果實機率照舊。卡片/金幣/蘋果在 __MOBDROP__.roll 獨立骰，不動。 */
    L.maybeDrop = function (m) {
      var def = (m && m.def) || {};
      var lv = def.lv || (m && m.lv) || 1;
      var rank = def.rank || 'normal';
      var key = def.id || (m && (m.mobKey || m.type)) || '';
      var T = tierOfLv(lv);
      try {
        if (rank === 'mvp' && MVP_DROPS[key]) {
          var p = pity();
          var n = (p[key] | 0) + 1;
          if (n >= 16 || Math.random() < CHANCE.mvpEx) {
            var ex = MVP_DROPS[key][Math.floor(Math.random() * MVP_DROPS[key].length)];
            L.spawnLoot('equip', { item: ex.id, label: ex.name, lv: lv });
            p[key] = 0;
          } else p[key] = n;
          pitySave(p);
        }
        if (Math.random() < equipChance(rank)) {
          var S = SLOTS[Math.floor(Math.random() * SLOTS.length)];
          var id = 'eq_t' + T.t + '_' + S.k;
          var it = window.__ROITEM__ && window.__ROITEM__.ITEMS[id];
          L.spawnLoot('equip', { item: id, label: it ? it.name : id, lv: lv });
        }
        if (Math.random() < 0.26) L.spawnLoot('potion', { item: 'redPot', label: '紅色藥水', ik: 'potion', lv: lv });
        if (Math.random() < 0.12) L.spawnLoot('potion', { item: 'bluePot', label: '藍色藥水', ik: 'potion', lv: lv });
        if (Math.random() < 0.02 + Math.min(10, lv / 10) * 0.006) L.spawnLoot('potion', { item: 'yfruit', label: '天地樹果實', ik: 'potion', lv: lv });
      } catch (e) {}
    };
    return true;
  }

  function hookBestiary() {
    var DB = window.__MOBDB__;
    if (!DB || DB.__equipPlus || !DB.dropInfo) return false;
    DB.__equipPlus = true;
    var orig = DB.dropInfo;
    DB.dropInfo = function (id) {
      var out = orig(id) || [];
      var t = DB.get ? DB.get(id) : null;
      if (!t) return out;
      var T = tierOfLv(t.lv || 1);
      out = out.concat([{ item: aliasOf(T), count: 1, chance: equipChance(t.rank) }]);
      if (t.rank === 'mvp' && MVP_DROPS[id]) {
        MVP_DROPS[id].forEach(function (d) {
          out.push({ item: d.name, count: 1, chance: CHANCE.mvpEx });
        });
      }
      return out;
    };
    if (window.__MOBDROP__) window.__MOBDROP__.info = DB.dropInfo;
    return true;
  }

  function boot() {
    var ok = register();
    ok = hookDrops() && ok;
    ok = hookBestiary() && ok;
    return ok;
  }
  if (!boot()) {
    var tries = 0;
    var iv = setInterval(function () { if (boot() || ++tries > 40) clearInterval(iv); }, 500);
  }

  window.__EQUIPPLUS__ = {
    TIERS: TIERS, SLOTS: SLOTS, MVP_DROPS: MVP_DROPS, CHANCE: CHANCE,
    tierOfLv: tierOfLv, equipChance: equipChance, aliasOf: aliasOf, pity: pity
  };
})();
