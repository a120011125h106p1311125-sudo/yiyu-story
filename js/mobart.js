/* =========================================================================
   MOBART · v67 怪物精靈圖升級（AI 生圖，取代程序繪製怪物）
   - 27 隻程序怪全數完成（poring~diwen），每隻 idle/walk/attack/hurt/death 16 幀
   - 作法：把生圖幀登記進 window.__MOBS_ART__（與 app.js 內建精靈怪
     同一個物件），__MOBS__.attach 就會自動用 idle/walk/attack/hurt/
     death 幀動畫播放，數值完全不動。
   - v70.5 全地圖怪物檢查修復：
     * 補 3 隻程序 MVP（冰暴騎士/墮落大神官/時空之主）生圖精靈表，
       並為 3 隻精靈表 MVP 登記 mvp_* 別名 → 66 隻全數有登記。
     * frost_minotaur hurt/death 原有 3 幀且 death[2] 近全透明
       （死亡動畫會停在空白幀），修剪為標準 2 幀。
     * frostflame_wolf 缺屬性/種族標籤（TRAIT 漏列，預設無/無形），
       補為水/動物。
     * 9 隻怪物未配置任何地圖刷新（poring/mush/imp/egg/bear/toy/
       mermaid/seaporing/keeper），依主題補進對應地圖 spawns。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__MOBART__) return;

  var V = '?v=722';
  var IDS = ['poring', 'worm', 'mush', 'imp', 'wolf', 'scorp', 'clock', 'keeper', 'skel', 'crab', 'samurai', 'egg', 'ghostgirl', 'bear', 'toy', 'xporing', 'mermaid', 'swordfish', 'seaporing', 'wildcat', 'toucan', 'fireimp', 'bloodknight', 'ghoul', 'banshee', 'kate', 'diwen',
    'mvp_stormy', 'mvp_bishop', 'mvp_chronos',
    'dewbug','mossling','bamboo_tanuki','mistfox','snowbell_rabbit','salt_slime','candle_wraith','acolyte_soul','sulfur_lizard','lab_cub','swamp_vine','sand_hyena','abyss_whelp','ice_golemite','kunlun_tanuki','stream_crab','azure_swordsman','moss_turtle','pine_moth','mist_jelly','pine_golem','stream_guardian','windbell_miko','cloud_serpent','pine_spirit','kunlun_hunter','cliff_statue','kunlun_swordmaster','storm_eagle','juno_float_sprite','ruins_mech_beast','sky_jelly','whitestone_priest','ruins_gatekeeper','rift_imp','stardust_slime','windfeather_guard','ruins_starlamp','ancient_statue','sky_hunter','riftwing_beast','ruins_colossus','sky_knight_captain','starcore_guardian','starcrystal_beetle','plateau_wind_eagle','meteor_slime','starsand_fox','stargazer_soul','rift_lizard','stardust_knight','starfall_guardian','plateau_giant_goat','comet_imp','starcore_golem','stardust_colossus','meteor_hunter','plateau_dragon_rider','mvp_starfall_dragon','root_sprite','root_beetle','emerald_tree_spirit','abyss_vine','worldtree_guardian','chaos_slime','root_knight','emerald_colossus','chaos_dragon_rider','mvp_chaos_rift_lord'];
  // 精靈表 MVP 的 mvp_* 別名（原登記鍵為 treant/emberWolf/boneDragon）
  var ALIAS = { mvp_moonlight: 'treant', mvp_ifrit: 'emberWolf', mvp_lord: 'boneDragon' };
  // 原出怪表未配置地圖的 9 隻，依主題/等級補刷新點（不動數值/掉落）
  var EXTRA_SPAWNS = {
    // v70.11 出生點 (0,8) 附近必有波利（教學點擊）+ 毒蘑菇可遇
    prt_fild08: [['poring', 3.5, 11], ['poring', -3.5, 11], ['poring', 5, 5], ['poring', -5, 5], ['poring', 4.8, 15] /* v70.128 離磚路 */, ['poring', 8, 16], ['mush', 15, 17], ['mush', -15, 17], ['mush', 17, 1] /* v70.127 毒蘑菇移出出生安全圈(距出生>16) */],
    gef_fild07: [['imp', -16, -14], ['imp', 18, 16]],
    ama_fild01: [['egg', 16, 14], ['egg', -18, -12]],
    xmas_fild01: [['bear', 18, 18], ['toy', -18, 14], ['toy', 20, -16]],
    iz_dun03: [['mermaid', -18, 16], ['seaporing', 18, -18]],
    c_tower4: [['keeper', -12, -16], ['keeper', 12, 16]],
    // A線14隻刷新（A1近出生6點、A2 5點、其餘3-4點；南門地面不動）
    ama_fild01b: [],
    pay_fild08: [['mistfox', -14, 12], ['mistfox', 15, -14], ['mistfox', -16, -16], ['mistfox', 17, 15]],
    mag_dun02: [['sulfur_lizard', -14, 12], ['sulfur_lizard', 15, -13], ['sulfur_lizard', -16, -15]],
    gl_knt02: [['candle_wraith', -15, 13], ['candle_wraith', 16, -14], ['candle_wraith', -17, -16]],
    abbey02: [['acolyte_soul', -14, 12], ['acolyte_soul', 15, 14], ['acolyte_soul', -16, -14], ['abyss_whelp', 17, -16], ['abyss_whelp', -18, 17], ['abyss_whelp', 19, 18]],
    lhz_dun03: [['lab_cub', -15, 13], ['lab_cub', 16, -14], ['lab_cub', -17, -15], ['ice_golemite', 18, 16], ['ice_golemite', -19, 18], ['ice_golemite', 20, -18]],
    moc_fild07: [['sand_hyena', -16, 13], ['sand_hyena', 17, -14], ['sand_hyena', -18, -16], ['sand_hyena', 19, 17]]
  };
  EXTRA_SPAWNS.prt_fild08 = EXTRA_SPAWNS.prt_fild08.concat([['dewbug',6.5,10],['dewbug',-6.5,13],['dewbug',6,13],['dewbug',-6,9],['dewbug',5.5,17],['dewbug',-8,15] /* v70.128 刷新離路 */,['mossling',9,9],['mossling',-10,11],['mossling',11,15],['mossling',-12,5],['mossling',13,3]]);
  EXTRA_SPAWNS.gef_fild07 = EXTRA_SPAWNS.gef_fild07.concat([['swamp_vine',-17,14],['swamp_vine',18,-15],['swamp_vine',-19,-17]]);
  EXTRA_SPAWNS.ama_fild01 = EXTRA_SPAWNS.ama_fild01.concat([['bamboo_tanuki',-15,13],['bamboo_tanuki',16,-14],['bamboo_tanuki',-17,-15],['bamboo_tanuki',18,16]]);
  EXTRA_SPAWNS.xmas_fild01 = EXTRA_SPAWNS.xmas_fild01.concat([['snowbell_rabbit',-15,13],['snowbell_rabbit',16,-14],['snowbell_rabbit',-17,-15],['snowbell_rabbit',18,16]]);
  EXTRA_SPAWNS.iz_dun03 = EXTRA_SPAWNS.iz_dun03.concat([['salt_slime',-15,13],['salt_slime',16,-14],['salt_slime',-17,-15],['salt_slime',18,16]]);
  delete EXTRA_SPAWNS.ama_fild01b;

  function frames(id) {
    var base = 'assets/mob/' + id + '/';
    var f = function (state, n) {
      var arr = [];
      for (var i = 0; i < n; i++) arr.push(base + state + i + '.webp' + V);
      return arr;
    };
    return {
      idle: f('idle', 4),
      walk: f('walk', 4),
      attack: f('attack', 4),
      hurt: f('hurt', 2),
      death: f('death', 2)
    };
  }

  function register() {
    if (!window.__MOBS_ART__) window.__MOBS_ART__ = {};
    IDS.forEach(function (id) {
      window.__MOBS_ART__[id] = frames(id);
    });
    Object.keys(ALIAS).forEach(function (id) {
      var src = window.__MOBS_ART__[ALIAS[id]] ||
        (window.__MOBS_BOSS_ART__ && window.__MOBS_BOSS_ART__[ALIAS[id]]);
      if (src) window.__MOBS_ART__[id] = src;
    });
    // frost_minotaur：hurt/death 修剪為 2 幀（原 death[2] 近全透明）
    var fm = window.__MOBS_ART__.frost_minotaur;
    if (fm) {
      if (fm.hurt && fm.hurt.length > 2) fm.hurt = fm.hurt.slice(0, 2);
      if (fm.death && fm.death.length > 2) fm.death = fm.death.slice(0, 2);
    }
    // frostflame_wolf：補屬性/種族標籤
    var db = window.__MOBDB__;
    if (db && db.table && db.table.frostflame_wolf) {
      db.table.frostflame_wolf.el = 'water';
      db.table.frostflame_wolf.race = 'animal';
    }
    return true;
  }
  register();
  // v70.12：app 內建 __MOBS_ART__ 會在 mobart 之後整表覆寫（實測登記全消失，
  // 冰暴/大神官/報喪女妖因此停在程序圖+深度遮擋只剩半截）。週期冪等重登記。
  setInterval(function(){var a=window.__MOBS_ART__;if(!a||!a.mvp_stormy||!a.banshee)register();},600);

  // 補刷新點 v70.11：MOBS.patchMaps 會在 mobart 之後把 spawns 整表
  // 覆寫回 MOBDB 原表，舊版 __extraSpawns 旗標還在 → 永遠補不回來，
  // 出生點看不到波利、圖鑑出沒「—」。改為逐筆檢查存在性（冪等），
  // buildZone 前再補一次，並同步 MOBDB table.maps（圖鑑讀 t.maps）。
  function hasSpawn(list, s) {
    return (list || []).some(function (x) {
      return x[0] === s[0] && x[1] === s[1] && x[2] === s[2];
    });
  }
  function patchSpawns() {
    var R = window.__RO3__;
    var WM = R && R.WORLD_MAPS;
    var M2 = window.__WORLD2__ && window.__WORLD2__.MAPS;
    if ((!WM || !Object.keys(WM).length) && !M2) return false;
    Object.keys(EXTRA_SPAWNS).forEach(function (mapId) {
      [WM && WM[mapId], M2 && M2[mapId]].forEach(function (M) {
        if (!M) return;
        M.spawns = M.spawns || [];
        EXTRA_SPAWNS[mapId].forEach(function (s) {
          if (!hasSpawn(M.spawns, s)) M.spawns.push(s.slice());
        });
      });
      // 圖鑑同步
      var db = window.__MOBDB__;
      if (db && db.table) {
        EXTRA_SPAWNS[mapId].forEach(function (s) {
          var t = db.table[s[0]];
          if (t) {
            t.maps = t.maps || [];
            if (t.maps.indexOf(mapId) < 0) t.maps.push(mapId);
          }
        });
      }
    });
    // 首進世界 buildZone 可能在 wrap 安裝前就跑完，補生缺席的額外怪
    try {
      var zid = R && R.ZONE && R.ZONE.id;
      if (zid && EXTRA_SPAWNS[zid] && R.G && R.G.monsters && R.makeMonster) {
        var want = {};
        EXTRA_SPAWNS[zid].forEach(function (s) { want[s[0]] = (want[s[0]] || 0) + 1; });
        Object.keys(want).forEach(function (kind) {
          var have = R.G.monsters.filter(function (m) {
            return (m.type === kind || m.mobKey === kind) && !m.mvpId;
          }).length;
          if (have < want[kind]) {
            var pts = EXTRA_SPAWNS[zid].filter(function (s) { return s[0] === kind; });
            for (var i = have; i < want[kind]; i++) {
              R.makeMonster(kind, pts[i][1], pts[i][2], 900 + i);
            }
          }
        });
      }
    } catch (e) {}
    return true;
  }
  patchSpawns();
  // __RO3__ 進世界才建立，patch 必須長期守候（舊版 10 秒就放棄）
  setInterval(patchSpawns, 1000);
  // buildZone 前確保刷新表完整（防任何後載模組覆寫）
  patchBuild.n = 0;
  function patchBuild() {
    var R = window.__RO3__;
    if (!R || typeof R.buildZone !== 'function') {
      setTimeout(patchBuild, 250);
      return;
    }
    if (R.__mobartBuild) return;
    var orig = R.buildZone;
    R.buildZone = function (id, opts) {
      try { patchSpawns(); } catch (e) {}
      return orig.call(this, id, opts);
    };
    R.__mobartBuild = true;
  }
  patchBuild();

  // 閒置時預抓 idle 幀，第一次遇怪不用等圖
  function preload() {
    IDS.forEach(function (id) {
      for (var i = 0; i < 4; i++) {
        var im = new Image();
        im.src = 'assets/mob/' + id + '/idle' + i + '.webp' + V;
      }
    });
  }
  if (window.requestIdleCallback) requestIdleCallback(preload, { timeout: 4000 });
  else setTimeout(preload, 2500);

  window.__MOBART__ = { ids: IDS, alias: ALIAS, extraSpawns: EXTRA_SPAWNS, patchSpawns: patchSpawns, version: '70.15', register: register };
})();
