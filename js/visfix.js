/* =========================================================================
   VISFIX · v70.4 怪物/寵物顯示全面修復
   實機證據（v70.2）：
   1) 南門曼德拉草隱形（只剩名牌+血條）、沙漠仍有隱形怪。
   2) 寵物波利名牌與身體不同步。3) 燭火幽靈影子/血條與身體偏移。
   4) 傳送沙漠後地形仍是南門草原（換圖未重建）。
   根因：
   - __MOBS__.tick 每幀切換時把 sprite.material.map 換回 texOf() 的
     canvas 貼圖；圖片 paint 失敗/延遲時停在 1x1 透明佔位，
     v70.1 守衛換的直接貼圖下一幀就被覆寫回去，修不掉。
   - pet.js 名牌用 toScreen(x,y,z) 三個數字呼叫，但 app.js 的
     toScreen 只接受 Vector3，投影結果錯誤 → 名牌位置不同步。
   - 怪物血條/影子由 m.pos 定位、身體由 sprite.position 定位，
     兩者一旦漂移就分離。
   修法（包裝模組，不改 app.js、數值不動）：
   - rAF 每幀強制怪物 sprite 使用 __MOBS_ART__ 生圖幀的直接
     THREE.Texture（依狀態/幀率切幀，繞過 texOf canvas 管線），
     並預載解碼目前地圖怪物的全部幀。
   - 每幀同步 sprite/flash/shadow 位置與血條 DOM 到 m.pos。
   - 每幀用正確 Vector3 重算寵物名牌位置；寵物離太遠瞬移回身邊。
   - 包裝 buildZone/warpTo：換圖後清除殘留的南門地面物件，
     warp 後若 ZONE.id 未變成目標地圖，強制 buildZone 重建。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__VISFIX__) return;
  var V = '?v=760';
  // v70.60 URL 對齊：怪物幀登記(mobart)/預載(preload)一律 ?v=722；
  // 舊版寵物/flash/KNOWN 裸路徑被補 ?v=760，冷快取等於另一份未預載圖，
  // 寵物波利冷進只剩泡泡/名牌。裸 mob 路徑統一補 ?v=722 吃同一快取。
  function urlOf(src) {
    if (src.indexOf('?') >= 0) return src;
    return src + (src.indexOf('assets/mob/') === 0 ? '?v=722' : V);
  }
  var cache = {};
  var RATE = { idle: 0.20, walk: 0.12, attack: 0.11, hurt: 0.10, death: 0.35 };
  // 前版 內容 bbox 實測（idle0 alpha，256格）：cx=內容中心佔格、
  // top=內容頂距圖底佔格。名牌(mobname)/血條共用同一基準。
  var MOB_TOP = {
    poring: { cx: 0.539, top: 0.758 }, mush: { cx: 0.539, top: 0.828 },
    worm: { cx: 0.518, top: 0.891 }, imp: { cx: 0.516, top: 0.906 },
    wolf: { cx: 0.455, top: 0.934 }, scorp: { cx: 0.537, top: 0.926 },
    clock: { cx: 0.527, top: 0.934 }, keeper: { cx: 0.459, top: 0.957 },
    skel: { cx: 0.527, top: 0.930 }, crab: { cx: 0.539, top: 0.715 },
    egg: { cx: 0.559, top: 0.848 }, xporing: { cx: 0.613, top: 0.711 },
    mvp_stormy: { cx: 0.492, top: 0.973 }, mvp_bishop: { cx: 0.541, top: 0.984 },
    mvp_chronos: { cx: 0.506, top: 0.969 }, mvp_starfall_dragon: { cx: 0.500, top: 0.895 },
    mvp_chaos_rift_lord: { cx: 0.496, top: 0.953 },
    mvp_moonlight: { cx: 0.500, top: 0.950 }, mvp_ifrit: { cx: 0.500, top: 0.950 },
    mvp_lord: { cx: 0.500, top: 0.950 }
  };
  var MOB_TOP_DEFAULT = { cx: 0.52, top: 0.90 };
  // v70.79 MVP/世界王放大：舊公式只認 mvpId/bossId/m.rank（m.rank 從未寫入，
  // rank 在 def），星墜巨龍/混沌裂隙之主與世界王（__wb）全被當一般怪封頂
  // 格高1.95，內容高約1.7-1.9 < 玩家2.05。改依身分給專屬格高：內容高=
  // 格高x內容佔格（idle0實測0.88-0.98），目標玩家1.3-1.6倍（2.67-3.28）。
  // 小怪/小王（rank boss/mini）不動，維持舊封頂。
  var MVP_CELL778 = { mvp_moonlight: 3.55, mvp_stormy: 3.35, mvp_ifrit: 3.55,
    mvp_lord: 3.65, mvp_bishop: 3.30, mvp_chronos: 3.40,
    mvp_starfall_dragon: 3.60, mvp_chaos_rift_lord: 3.45 };
  var WB_CELL778 = { wb_king: 3.50, wb_guard: 3.40, wb_clock: 3.45 };
  /* v70.87 怪物/寵物色調校準（顯示層 tint，母檔不動）：99 隻 idle0
     批次量測 L 均值0.449/S0.495 與城鎮整圖 L0.42-0.45 相符；異常值
     亮 L>0.62 冷色壓暗、飽和 S>0.74 微降、暗 L<0.20 微提亮。 */
  var MOB_TINT787 = {abyss_vine:[1.12,1.1,1.08],acolyte_soul:[0.885,0.913,0.949],banshee:[0.908,0.937,0.974],bear:[0.869,0.896,0.932],bloodknight:[1.12,1.1,1.08],candle_wraith:[0.888,0.915,0.952],chaos_dragon_rider:[1.12,1.1,1.08],chaos_slime:[0.92,0.94,0.96],cloud_serpent:[0.893,0.921,0.957],dewbug:[0.941,0.97,1],egg:[0.896,0.924,0.961],emerald_colossus:[0.92,0.94,0.96],fireimp:[0.92,0.94,0.96],imp:[0.92,0.94,0.96],juno_float_sprite:[0.931,0.959,0.998],mist_jelly:[0.908,0.937,0.974],mvp_chaos_rift_lord:[1.12,1.1,1.08],pine_moth:[0.92,0.94,0.96],rift_imp:[1.12,1.1,1.08],riftwing_beast:[0.934,0.963,1],root_sprite:[0.933,0.962,1],ruins_starlamp:[0.903,0.93,0.968],salt_slime:[0.92,0.94,0.96],scorp:[0.92,0.94,0.96],sky_hunter:[0.915,0.943,0.981],sky_jelly:[0.834,0.86,0.894],sky_knight_captain:[0.931,0.959,0.998],snowbell_rabbit:[0.847,0.873,0.908],starcore_golem:[1.12,1.1,1.08],starcore_guardian:[0.923,0.951,0.989],stardust_colossus:[1.12,1.1,1.08],stardust_slime:[0.92,0.94,0.96],sulfur_lizard:[0.92,0.94,0.96],whitestone_priest:[0.906,0.934,0.971],wildcat:[0.92,0.94,0.96],windfeather_guard:[0.881,0.908,0.945],worm:[0.923,0.951,0.989]};
  function mobTint787(sp, key) {
    if (!sp.material || !sp.material.color) return;
    var t = MOB_TINT787[key];
    if (t) sp.material.color.setRGB(t[0], t[1], t[2]);
    else sp.material.color.setHex(0xffffff);
  }
  function bossCell778(m, key) {
    if (m.__wb) return WB_CELL778[(m.__wbdef && m.__wbdef.id)] || 3.45;
    var k = m.mvpId ? ('mvp_' + m.mvpId) : (m.bossId ? ('mvp_' + m.bossId) : (m.mobKey || m.type || key));
    if (MVP_CELL778[k]) return MVP_CELL778[k];
    if ((m.def && m.def.rank === 'mvp') || /^mvp_/.test(k || '')) return 3.45;
    return 0;
  }


  // v70.7 走路消失修復：貼圖未載入/未解碼就換上去會渲染成透明，
  // walk 每 0.12s 切幀最明顯。改為 ready 才換幀，未 ready 保持上一張好幀。
  function directTex(src) {
    if (cache[src]) {
      var c = cache[src];
      // v70.53 圖已從快取載完但 onload 被錯過時補標 ready，否則貼圖永遠不 ready、本體空白
      if (!c.__ready && c.image && c.image.complete && c.image.naturalWidth > 1) {
        c.__ready = true; c.__failed = false; c.needsUpdate = true;
      }
      // v70.51 重試耗盡/載入失敗後，用到時重啟（舊版失敗貼圖永久空白本體）
      if (!c.__ready && c.__failed && c.image && c.image.complete && !(c.image.naturalWidth > 1)
          && Date.now() - (c.__lastTry || 0) > 4000) {
        c.__failed = false; c.__tries = 0; c.__lastTry = Date.now();
        c.image.src = urlOf(src) + '&rt=' + Date.now() % 100000;
      }
      return c;
    }
    var img = new Image();
    img.decoding = 'async';
    var tex = new THREE.Texture(img);
    tex.anisotropy = 4;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.__ready = false;
    tex.__failed = false;
    var markReady = function () {
      if (img.naturalWidth > 1) { tex.__ready = true; tex.needsUpdate = true; }
    };
    // v70.11：不等 decode（部分瀏覽器 decode promise 遲遲不 resolve，
    // 貼圖永遠不 ready → MVP/修道院怪只剩程序繪製殘影）。load 即 ready。
    img.onload = markReady;
    img.onerror = function () { tex.__failed = true; tex.__lastTry = Date.now(); var n=(tex.__tries=(tex.__tries||0)+1); if(n<5)setTimeout(function(){ img.src=urlOf(src)+'&rt='+n; },900*n); }; // v70.50 原地重試同一texture，不刪快取
    img.src = urlOf(src);
    if (img.complete && img.naturalWidth > 1) markReady();
    cache[src] = tex;
    return tex;
  }
  // v70.12 MOBS tick 每幀把 map 寫回 texOf canvas，rAF 順序輸它時
  // 生圖幀被覆寫（canvas paint 裁切/半透明）。鎖定：只接受直接圖片貼圖。
  // v70.53 本體貼圖可用性：生圖幀（mob/embedded）須已載好；canvas 須已 paint（寬>1）。
  // 舊 lock 只認 assets/mob/，embedded 怪移動切 walk 時 app 寫回 1x1 透明 canvas
  // 貼圖（texOf 未 paint/載入失敗無重試）不被拒，本體消失只剩名牌。
  function texUsable(t) {
    if (!t || !t.image) return false;
    var im = t.image;
    if (im.src) return im.naturalWidth > 1;
    return im.width > 1 && im.height > 1;
  }
  function isArtTex(t) {
    var src = t && t.image && t.image.src || '';
    return src.indexOf('assets/mob/') >= 0 || src.indexOf('assets/embedded/') >= 0;
  }
  function lockMap(mat) {
    if (!mat || mat.__visLock) return;
    var cur = mat.map;
    try {
      Object.defineProperty(mat, 'map', {
        configurable: true, enumerable: true,
        get: function () { return cur; },
        set: function (v) {
          if (v === cur) return;
          // 已有可用本體：只接受另一張可用生圖幀，拒絕 canvas/空圖/未載完圖覆寫
          if (texUsable(cur) && isArtTex(cur)) {
            if (!(isArtTex(v) && texUsable(v))) return;
          } else if (texUsable(cur)) {
            // 目前是可用 canvas 本體：只接受可用生圖幀升級，拒絕空圖佔位
            if (!texUsable(v)) return;
          } else if (!texUsable(v) && texUsable(cur)) return;
          cur = v;
        }
      });
      mat.__visLock = true;
    } catch (e) {}
  }
  // v70.60 本體保底圖:A 既有存檔冷快取時生圖幀未到、texNormal 又是
  // 1x1 透明 canvas(attach 覆寫程序圖),怪只剩名牌血條。改每怪種
  // 一張 canvas 保底本體(色塊剪影+眼睛,僅載入期),生圖就緒自動
  // 升級(lockMap 允許 canvas->生圖);永不只剩名牌。
  var fallbackCache759 = {};
  function fallbackTex759(key) {
    if (fallbackCache759[key]) return fallbackCache759[key];
    try {
      var c = document.createElement('canvas'); c.width = c.height = 256;
      var g = c.getContext('2d');
      var hue = 0; for (var i = 0; i < String(key).length; i++) hue = (hue * 31 + String(key).charCodeAt(i)) % 360;
      g.fillStyle = 'rgba(20,30,20,0.25)';
      g.beginPath(); g.ellipse(128, 232, 62, 14, 0, 0, 6.29); g.fill();
      g.fillStyle = 'hsl(' + hue + ',55%,58%)';
      g.strokeStyle = 'hsl(' + hue + ',55%,32%)'; g.lineWidth = 6;
      g.beginPath(); g.ellipse(128, 150, 72, 82, 0, 0, 6.29); g.fill(); g.stroke();
      g.fillStyle = 'hsl(' + hue + ',60%,72%)';
      g.beginPath(); g.ellipse(128, 182, 42, 44, 0, 0, 6.29); g.fill();
      g.fillStyle = '#20202c';
      g.beginPath(); g.ellipse(102, 128, 10, 14, 0, 0, 6.29); g.fill();
      g.beginPath(); g.ellipse(154, 128, 10, 14, 0, 0, 6.29); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(105, 122, 3.5, 0, 6.29); g.fill();
      g.beginPath(); g.arc(157, 122, 3.5, 0, 6.29); g.fill();
      var t = new THREE.CanvasTexture(c);
      t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = false;
      if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      t.__fallback760 = true; t.needsUpdate = true;
      fallbackCache759[key] = t;
      return t;
    } catch (e) { return null; }
  }
  function texReady(tex) {
    if (tex && tex.image && tex.image.naturalWidth > 1) {
      if (!tex.__ready) { tex.__ready = true; tex.needsUpdate = true; }
      return true;
    }
    return false;
  }

  function stateOf(m) {
    if (m.dead) return 'death';
    if (m.hurtT > 0) return 'hurt';
    if (m.state === 'attack' || m.windup > 0 || m.atkCd > 0.28) return 'attack';
    if (m.state === 'chase' || m.state === 'wander' || m.state === 'return') return 'walk';
    if (m.__visMoving) return 'walk'; // v70.53 wander 在 app 是 idle 狀態位移，依實際移動切 walk 幀
    return 'idle';
  }

  // MVP 實體：生成時借用 poring/devil，mobKey 不是本人；
  // 優先用 mvpId/bossId 對應的 mvp_* 精靈登記，避免被換成波利幀
  function artKeyOf(m) {
    var art = window.__MOBS_ART__ || {};
    var mvpKey = m.mvpId ? 'mvp_' + m.mvpId : (m.bossId ? 'mvp_' + m.bossId : null);
    if (mvpKey && (art[mvpKey] || KNOWN[mvpKey])) {
      if (m.mobKey !== mvpKey) { m.mobKey = mvpKey; m.mobBoss = false; m.mobFrame = -1; }
      return mvpKey;
    }
    return m.mobKey || m.type;
  }

  var KNOWN = {poring:1,worm:1,mush:1,imp:1,wolf:1,scorp:1,clock:1,keeper:1,skel:1,crab:1,samurai:1,egg:1,ghostgirl:1,bear:1,toy:1,xporing:1,mermaid:1,swordfish:1,seaporing:1,wildcat:1,toucan:1,fireimp:1,bloodknight:1,ghoul:1,banshee:1,kate:1,diwen:1,mvp_stormy:1,mvp_bishop:1,mvp_chronos:1,dewbug:1,mossling:1,bamboo_tanuki:1,mistfox:1,snowbell_rabbit:1,salt_slime:1,candle_wraith:1,acolyte_soul:1,sulfur_lizard:1,lab_cub:1,swamp_vine:1,sand_hyena:1,abyss_whelp:1,ice_golemite:1,kunlun_tanuki:1,stream_crab:1,azure_swordsman:1,moss_turtle:1,pine_moth:1,mist_jelly:1,pine_golem:1,stream_guardian:1,windbell_miko:1,cloud_serpent:1,pine_spirit:1,kunlun_hunter:1,cliff_statue:1,kunlun_swordmaster:1,storm_eagle:1,juno_float_sprite:1,ruins_mech_beast:1,sky_jelly:1,whitestone_priest:1,ruins_gatekeeper:1,rift_imp:1,stardust_slime:1,windfeather_guard:1,ruins_starlamp:1,ancient_statue:1,sky_hunter:1,riftwing_beast:1,ruins_colossus:1,sky_knight_captain:1,starcore_guardian:1,starcrystal_beetle:1,plateau_wind_eagle:1,meteor_slime:1,starsand_fox:1,stargazer_soul:1,rift_lizard:1,stardust_knight:1,starfall_guardian:1,plateau_giant_goat:1,comet_imp:1,starcore_golem:1,stardust_colossus:1,meteor_hunter:1,plateau_dragon_rider:1,mvp_starfall_dragon:1,root_sprite:1,root_beetle:1,emerald_tree_spirit:1,abyss_vine:1,worldtree_guardian:1,chaos_slime:1,root_knight:1,emerald_colossus:1,chaos_dragon_rider:1,mvp_chaos_rift_lord:1};
  function frameSrc(m) {
    var key = artKeyOf(m);
    var art = window.__MOBS_ART__ && window.__MOBS_ART__[key];
    if (!art && KNOWN[key]) {
      // v70.12 登記表被覆寫時直接組幀路徑，不依賴 __MOBS_ART__
      var st0 = stateOf(m);
      var n0 = (st0 === 'hurt' || st0 === 'death') ? 2 : 4;
      var i0 = Math.floor((m.mobT || 0) / (RATE[st0] || 0.16));
      if (st0 === 'death') i0 = Math.min(i0, n0 - 1);
      i0 = ((i0 % n0) + n0) % n0;
      return 'assets/mob/' + key + '/' + st0 + i0 + '.webp';
    }
    if (!art) return null;
    var st = stateOf(m);
    var arr = (art[st] && art[st].length) ? art[st] : art.idle;
    if (!arr || !arr.length) return null;
    var idx = Math.floor((m.mobT || 0) / (RATE[st] || 0.16));
    if (st === 'death') idx = Math.min(idx, arr.length - 1);
    idx = ((idx % arr.length) + arr.length) % arr.length;
    return arr[idx];
  }

  function preloadMonster(m) {
    var art = window.__MOBS_ART__ && window.__MOBS_ART__[artKeyOf(m)];
    if (!art) return;
    // v70.53 預載 idle+walk 全幀（移動後本體消失主因之一是 walk 幀未到）；
    // attack/hurt/death 用到再載並保持上一張好幀，避免一次 16 幀搶頻寬
    (art.idle || []).concat(art.walk || []).forEach(function (src) { directTex(src); });
  }

  var preloadedKeys = {};
  function fixMonsters() {
    var R = window.__RO3__;
    if (!R || !R.G || !R.G.monsters || typeof THREE === 'undefined') return 0;
    var fixed = 0;
    R.G.monsters.forEach(function (m) {
      if (!m || !m.sprite) return;
      // v70.54 怪物比玩家高根因：v70.53 size×1.38（內容實測佔格高~80%，
      // 非65%）+封頂4.6，波利2.35→3.24成巨大粉泡。改不改 m.size（射程/
      // 血條/名牌基準不動），只在下方 sprite scale 封頂：一般怪格高≤2.55
      // （內容≤~2.04≈玩家2.05）、MVP≤3.6，依怪種原 size 合理縮放。
      var key = artKeyOf(m);
      if (key && !preloadedKeys[key]) { preloadedKeys[key] = 1; preloadMonster(m); }
      var sp = m.sprite;
      // 前版 錨點符號更正：THREE Sprite center.y 負值是把圖抬高
      // (app flyOf 用 center -fy 浮空)，舊 -0.13 使內容底浮在地面上
      // (0.137+0.13)*格高；內容底距圖底13.7%(實測bbox)須 center=+0.13
      // 才貼地。名牌公式 (topFrac-anchor) 隨 anchor 自動跟上。
      var cy755 = key === 'poring' ? 0.13 : 0;
      // v70.53 實際位移偵測（wander=idle 位移），供 stateOf 切 walk
      if (m.pos) {
        var mvx = m.pos.x - (m.__visPX === undefined ? m.pos.x : m.__visPX);
        var mvz = m.pos.z - (m.__visPZ === undefined ? m.pos.z : m.__visPZ);
        m.__visMoving = Math.hypot(mvx, mvz) > 0.004;
        m.__visPX = m.pos.x; m.__visPZ = m.pos.z;
      }
      // v70.42 傳送後怪物只剩名牌：sprite 被換圖清掉父節點時補回場景
      if (R.ZONE && R.ZONE.group && sp.parent !== R.ZONE.group && !m.dead) {
        try { R.ZONE.group.add(sp); if (m.flash) R.ZONE.group.add(m.flash); if (m.shadow) R.ZONE.group.add(m.shadow); } catch (e) {}
      }
      // 身體：強制生圖幀直接貼圖（每幀，防 __MOBS__.tick 覆寫回 texOf）
      var src = frameSrc(m);
      if (sp.material) lockMap(sp.material); // v70.53 無生圖登記也要鎖，防 1x1 canvas 覆寫
      if (sp.material && !m.dead) {
        // v70.12 無生圖登記的怪也要關深度，否則地形/物件吃掉下半身
        sp.material.depthTest = false; sp.material.depthWrite = false;
        sp.material.opacity = 1; sp.material.transparent = true;
        if (sp.material.alphaTest) sp.material.alphaTest = 0;
        mobTint787(sp, key);
        sp.material.blending = THREE.NormalBlending;
        if (sp.center) sp.center.set(0.5, cy755);
      }
      if (src && sp.material) {
        var tex = directTex(src);
        if (texReady(tex)) {
          if (sp.material.map !== tex) { sp.material.map = tex; sp.material.needsUpdate = true; fixed++; }
          m.__visLastTex = tex;
        } else if (m.__visLastTex && texReady(m.__visLastTex)) {
          // 新幀未解碼：保持上一張好幀，不消失
          if (sp.material.map !== m.__visLastTex) { sp.material.map = m.__visLastTex; sp.material.needsUpdate = true; }
        } else {
          // 還沒有好幀：退回 idle0（通常最早載入）
          var art0 = window.__MOBS_ART__ && window.__MOBS_ART__[key];
          var idleSrc = art0 && art0.idle && art0.idle[0] ? art0.idle[0] : (KNOWN[key] ? 'assets/mob/' + key + '/idle0.webp' : null);
          var idleTex = idleSrc ? directTex(idleSrc) : null;
          if (idleTex && texReady(idleTex)) {
            if (sp.material.map !== idleTex) { sp.material.map = idleTex; sp.material.needsUpdate = true; }
            m.__visLastTex = idleTex;
          } else if (!texUsable(sp.material.map) && fallbackTex759(key)) {
            sp.material.map = fallbackTex759(key); sp.material.needsUpdate = true;
          } else if (m.texNormal && texUsable(m.texNormal) && sp.material.map !== m.texNormal) {
            // v70.51 生圖幀未到：顯示原 canvas 本體（舊版掛未載完 idle 空圖
            // 蓋掉 canvas，hasArtTex 又誤判 true = 只剩名牌無本體）
            var curMap = sp.material.map;
            var curSrc = curMap && curMap.image && curMap.image.src || '';
            if (!curMap || curSrc.indexOf('assets/mob/') >= 0) {
              sp.material.map = m.texNormal; sp.material.needsUpdate = true;
            }
          }
        }
        var hasArtTex = isArtTex(sp.material.map) && texUsable(sp.material.map); // v70.53 embedded 也算生圖本體
        if(!hasArtTex && !m.dead){ sp.material.opacity=1; sp.visible=true; } // v70.50 生圖幀未到先顯示原canvas本體，永不只剩名牌
        else if(m.bar && m.bar.style.display==='none' && !m.dead){ m.bar.style.display=''; }
        if (hasArtTex && sp.material.opacity < 1 && !m.dead) sp.material.opacity = 1;
        if (sp.material.transparent !== true) sp.material.transparent = true;
        // v70.9 只剩眼睛/衣襬：深度遮擋與材質染色會吃掉身體。
        // 怪物 sprite 關深度測試（renderOrder 已在地面之上）、
        // 顏色還原白色、alphaTest 歸零、錨點與尺寸每幀守住。
        sp.material.depthTest = false;
        sp.material.depthWrite = false;
        if (sp.material.alphaTest) sp.material.alphaTest = 0;
        mobTint787(sp, key); // v70.87 校準 tint（原 v70.11 全還原白）
        if (sp.center && (sp.center.x !== 0.5 || sp.center.y !== cy755)) sp.center.set(0.5, cy755);
        var cap759 = { dewbug: 1.35, worm: 1.45, poring: 1.35, mush: 1.70, mossling: 1.55, crab: 1.60 }[key] || 1.95; // v70.60 與 fix754 同公式
        var want = bossCell778(m, key) || ((m.mvpId || m.bossId || m.rank === 'mvp' || m.rank === 'boss') ? Math.min(Math.max((m.size || 2) * 0.82, 2.2), 3.2) : Math.min(Math.max((m.size || 2) * 0.82, 1.30), cap759)); // v70.79 MVP/世界王專屬格高,與 fix754 同表
        if (Math.abs(Math.abs(sp.scale.y) - want) > want * 0.12) {
          var sgn = sp.scale.x < 0 ? -1 : 1;
          sp.scale.set(sgn * want, want, 1);
        }
        sp.material.blending = THREE.NormalBlending;
        if (!m.dead && hasArtTex) sp.material.opacity = 1;
      }
      // 動畫管線可能改 visible/scale/frustum：每幀守住
      if (!sp.visible) { sp.visible = true; fixed++; }
      sp.frustumCulled = false;
      if (sp.renderOrder < 18) sp.renderOrder = 20;
      if (m.flash && m.flash.material) {
        if (!(m.hitFlash > 0) && m.flash.material.opacity > 0.02) m.flash.material.opacity = 0;
        var art = window.__MOBS_ART__ && window.__MOBS_ART__[key];
        var hsrc = (art && art.hurt && art.hurt[0]) || (KNOWN[key] ? 'assets/mob/' + key + '/hurt0.webp' : null);
        if (m.flash.center) m.flash.center.set(0.5, cy755);
        m.flash.scale.copy(sp.scale);
        m.flash.material.depthTest = false;
        if (hsrc) {
          var htex = directTex(hsrc);
          if (texReady(htex) && m.flash.material.map !== htex) { m.flash.material.map = htex; m.flash.material.needsUpdate = true; }
        }
      }
      // v70.60 本體守衛：map 不可用時還原上一張好幀/可用 canvas/
      // 保底本體，永不只剩名牌
      if (!m.dead && sp.material && !texUsable(sp.material.map)) {
        var rescue = (m.__visLastTex && texUsable(m.__visLastTex)) ? m.__visLastTex
          : (texUsable(m.texNormal) ? m.texNormal : fallbackTex759(key));
        if (rescue && sp.material.map !== rescue) { sp.material.map = rescue; sp.material.needsUpdate = true; }
        if (rescue) { sp.visible = true; sp.material.opacity = 1; }
      }
      if (!m.dead && sp.material && texUsable(sp.material.map)) m.__visLastTex = sp.material.map;
      // 位置同步：身體/閃光/影子/血條全部跟 m.pos
      if (m.pos) {
        var hop = Math.max(0, sp.position.y - m.pos.y);
        if (hop > 1.2) hop = 0;
        sp.position.set(m.pos.x, m.pos.y + hop, m.pos.z);
        if (m.flash) m.flash.position.copy(sp.position);
        if (m.shadow) m.shadow.position.set(m.pos.x, m.pos.y + 0.06, m.pos.z); // v70.51 整圖平面+0.02之上，影子不埋
        if (R.toScreen && m.bar && m.bar.style.display !== 'none') {
          // 前版 怪血條移頭頂（名牌下方、內容頂上方4px），
          // 舊版貼腳下被怪群/玩家遮。公式同 mobname 名牌。
          var s = R.toScreen(sp.position.x, sp.position.y, sp.position.z);
          var sx2 = R.toScreen(sp.position.x + 1, sp.position.y, sp.position.z);
          var ppu = Math.abs(sx2.x - s.x);
          var geo2 = MOB_TOP[key] || MOB_TOP_DEFAULT;
          if (isFinite(s.x) && isFinite(s.y) && ppu > 0) {
            var barX = s.x + (geo2.cx - 0.5) * Math.abs(sp.scale.x) * ppu;
            var barY = s.y - (geo2.top - cy755) * Math.abs(sp.scale.y) * ppu - 4;
            m.bar.style.transform = 'translate(' + barX + 'px,' + barY + 'px) translate(-50%,-100%)';
          }
        }
      }
      if (sp.scale && (Math.abs(sp.scale.x) < 0.1 || Math.abs(sp.scale.y) < 0.1)) {
        var sz = m.size || 2;
        var sign = sp.scale.x < 0 ? -1 : 1;
        sp.scale.set(sign * sz, sz, 1);
        fixed++;
      }
    });
    return fixed;
  }

  // v70.60 本體最終守衛：舊守衛只在 visfix rAF(50ms) 跑，幀序輸給
  // app __MOBS__.tick 時，tick 把 map 寫回 texOf 1x1 透明 canvas 後
  // 同幀就 render 出去=冷快取只剩名牌血條；暖快取 texOf 已 paint
  // 所以看不出來。改由 fix754 render 鉤子在 app 更新後、繪製前呼叫
  // 本函式作最終寫入：真圖未到就掛保底本體(真的顯示)，真圖到自動升級。
  function ensureBody(m) {
    if (!m || m.dead || !m.sprite || !m.sprite.material) return false;
    var sp = m.sprite, key = artKeyOf(m);
    lockMap(sp.material);
    var cur = sp.material.map;
    var realOk = isArtTex(cur) && texUsable(cur) && cur.image.complete;
    if (!realOk) {
      var src = frameSrc(m);
      var tex = src ? directTex(src) : null;
      if (tex && texReady(tex)) {
        if (cur !== tex) { sp.material.map = tex; sp.material.needsUpdate = true; }
      } else if (m.__visLastTex && isArtTex(m.__visLastTex) && texUsable(m.__visLastTex)) {
        if (cur !== m.__visLastTex) { sp.material.map = m.__visLastTex; sp.material.needsUpdate = true; }
      } else {
        var idleSrc = (window.__MOBS_ART__ && window.__MOBS_ART__[key] &&
          window.__MOBS_ART__[key].idle && window.__MOBS_ART__[key].idle[0]) ||
          (KNOWN[key] ? 'assets/mob/' + key + '/idle0.webp' : null);
        var idleTex = idleSrc ? directTex(idleSrc) : null;
        if (idleTex && texReady(idleTex)) {
          if (cur !== idleTex) { sp.material.map = idleTex; sp.material.needsUpdate = true; }
          m.__visLastTex = idleTex;
        } else if (!(cur && cur.__fallback760)) {
          var fb = fallbackTex759(key || m.type || 'mob');
          if (fb) { sp.material.map = fb; sp.material.needsUpdate = true; fb.needsUpdate = true; }
        }
      }
    }
    if (isArtTex(sp.material.map) && texUsable(sp.material.map)) m.__visLastTex = sp.material.map;
    sp.visible = true; sp.frustumCulled = false;
    if (sp.renderOrder < 18) sp.renderOrder = 20;
    sp.material.opacity = 1; sp.material.transparent = true;
    sp.material.depthTest = false; sp.material.depthWrite = false;
    if (sp.material.alphaTest) sp.material.alphaTest = 0;
    mobTint787(sp, key);
    var R = window.__RO3__;
    if (R && R.ZONE && R.ZONE.group && sp.parent !== R.ZONE.group) {
      try { R.ZONE.group.add(sp); } catch (e) {}
    }
    return !!(sp.material.map && texUsable(sp.material.map));
  }
  // 遮罩就緒用：該怪種 idle0 真圖是否已載完(保底不算)
  function mobArtReady(m) {
    var key = artKeyOf(m);
    var idleSrc = (window.__MOBS_ART__ && window.__MOBS_ART__[key] &&
      window.__MOBS_ART__[key].idle && window.__MOBS_ART__[key].idle[0]) ||
      (KNOWN[key] ? 'assets/mob/' + key + '/idle0.webp' : null);
    if (!idleSrc) return true;
    return texReady(directTex(idleSrc));
  }
  function petArtReady() {
    return texReady(directTex('assets/mob/poring/idle0.webp'));
  }
  // 寵物名牌螢幕空間定位：底=內容頂上方6px、水平置中內容中心
  // (poring 內容 bbox 中心佔格0.539，舊版對 sprite 中心偏左0.039格)。
  // bundle 內舊 pet tick 每 rAF 用世界Y+1.35 覆寫 left/top 壓臉，
  // 故另以 MutationObserver 在其寫入後、paint 前修正(見 ensureTagObserver)。
  function positionPetTag(tag, pet, R) {
    if (!tag || !pet || !R || !R.toScreen) return;
    var bodyOk = pet.visible && pet.material && texUsable(pet.material.map) && Math.abs(pet.scale.y) > 0.5;
    if (!window.__PET__ || !window.__PET__.on || window.__LOBBY_ON__ || window.__GPAUSE__ || !bodyOk) {
      if (tag.style.display !== 'none') tag.style.display = 'none';
      return;
    }
    var s = R.toScreen(pet.position.x, pet.position.y, pet.position.z);
    var sx = R.toScreen(pet.position.x + 1, pet.position.y, pet.position.z);
    var pxPerUnit = Math.abs(sx.x - s.x);
    var petImg = pet.material && pet.material.map && pet.material.map.image;
    var isArt = !!(petImg && petImg.src);
    var topFrac = isArt ? 0.76 : 0.89;
    var cxFrac = isArt ? 0.539 : 0.5;
    var anchorY = pet.center ? pet.center.y : 0;
    var tagX = s.x + (cxFrac - 0.5) * Math.abs(pet.scale.x) * pxPerUnit;
    var tagY = s.y - (topFrac - anchorY) * Math.abs(pet.scale.y) * pxPerUnit - 6;
    if (s.visible && pxPerUnit > 0 && tagX > -30 && tagX < window.innerWidth + 30 && tagY > 30) {
      var L = tagX + 'px', T = tagY + 'px';
      if (tag.style.display !== 'block') tag.style.display = 'block';
      if (tag.style.left !== L) tag.style.left = L;
      if (tag.style.top !== T) tag.style.top = T;
      if (tag.style.transform !== 'translate(-50%, -100%)') tag.style.transform = 'translate(-50%,-100%)';
    } else if (tag.style.display !== 'none') {
      tag.style.display = 'none';
    }
  }

  /* v70.147 寵物專屬貼圖快取(與怪物directTex共用快取分離) */
  var petTexCache147 = {};
  function petTex147(src) {
    if (petTexCache147[src]) {
      var c147 = petTexCache147[src];
      if (!c147.__ready && c147.image && c147.image.complete &&
          c147.image.naturalWidth > 1) {
        c147.__ready = true; c147.needsUpdate = true; }
      return c147;
    }
    var img147 = new Image(); img147.decoding = 'async';
    var tex147 = new THREE.Texture(img147);
    tex147.anisotropy = 4;
    tex147.minFilter = THREE.LinearFilter;
    tex147.magFilter = THREE.LinearFilter;
    tex147.generateMipmaps = false;
    if (THREE.SRGBColorSpace) tex147.colorSpace = THREE.SRGBColorSpace;
    tex147.__ready = false; tex147.__petDedicated147 = true;
    var origDispose147 = tex147.dispose && tex147.dispose.bind(tex147);
    tex147.dispose = function () {
      tex147.__disposed147 = true; /* 標記待重上傳,不真釋放專屬圖 */
      if (origDispose147) origDispose147();
      tex147.needsUpdate = true;
    };
    img147.onload = function () {
      if (img147.naturalWidth > 1) {
        tex147.__ready = true; tex147.needsUpdate = true; } };
    img147.src = urlOf(src);
    if (img147.complete && img147.naturalWidth > 1) {
      tex147.__ready = true; tex147.needsUpdate = true; }
    petTexCache147[src] = tex147;
    return tex147;
  }
  function fixPet() {
    if (typeof THREE === 'undefined') return 0;
    var R = window.__RO3__;
    var pet = window.__PET__ && window.__PET__.sprite && window.__PET__.sprite();
    if (!pet || !R) return 0;
    var fixed = 0;
    // v70.60 寵物本體守衛:舊版把寵物補回 ZONE.group,換圖 teardown
    // 遍歷 group 把寵物材質 dispose,之後本體透明只剩名牌(A 既有
    // 寵物進南門/中央消失)。改掛 scene(同玩家,不被 teardown 碰),
    // 材質 needsUpdate 重上傳。
    /* v70.150 毛毛接手:換圖teardown後寵物掛舊zone group被移除=跟隨中無本體根源;
       每輪確保掛回scene(同玩家),不在場景就補回 */
    if (R.scene && pet.parent !== R.scene) { try { R.scene.add(pet); fixed++; } catch(e){} }
    else if (!R.scene && R.ZONE && R.ZONE.group && pet.parent !== R.ZONE.group) { try { R.ZONE.group.add(pet); fixed++; } catch(e){} }
    if (!isFinite(pet.position.x) || !isFinite(pet.position.y) || !isFinite(pet.position.z)) {
      if (R.player && R.player.pos) pet.position.set(R.player.pos.x + 1.15, R.player.pos.y, R.player.pos.z + 0.55);
      fixed++;
    }
    if (window.__PET__.on && !pet.visible && !window.__LOBBY_ON__ && !window.__GPAUSE__) {
      pet.visible = true; fixed++;
    }
    if (pet.material) {
      pet.material.opacity = 1;
      pet.material.depthTest = false;
      pet.material.depthWrite = false;
      if (pet.material.color) pet.material.color.setRGB(0.92, 0.94, 0.98); // v70.87 寵物波利 L0.563 冷色壓暗貼合城鎮
      pet.material.blending = THREE.NormalBlending;
      if (pet.center) pet.center.set(0.5, 0.13); // 前版 同上符號更正：+0.13 內容底貼地
      // v70.12 pet tick 每幀寫回 1.05；攔截只放大 <=1.2 的原始值，
      // 已放大值不重複乘（舊版雙重放大/扁平閃爍）。
      // v70.13 寵物與野生波利同尺寸 2.35（原 1.85 明顯較小），
      // 且攔截 pet tick 的 squash 壓扁（扁平圓盤），固定正方形比例。
      if (!pet.userData.__scaleFix && pet.scale && pet.scale.set) {
        var origSet = pet.scale.set.bind(pet.scale);
        pet.scale.set = function (x, y, z) {
          return origSet(1.5, 1.5, 1); // v70.124 寵物波利格高1.5,與野生縮小同步（內容~1.22）小於玩家，不再3.0粉泡壓臉
        };
        pet.userData.__scaleFix = true;
      }
      /* v70.147 scale單一權威:只留上方劫持恆1.5,刪1.18檢查
         (舊版檢查呼叫set(1.18)被劫持回1.5,三處寫入打架) */
      lockMap(pet.material);
      // v70.53 記住原始 canvas 本體，poring 圖未到/失敗時不掛空圖
      if (!pet.userData.__origMap && texUsable(pet.material.map)) pet.userData.__origMap = pet.material.map;
      // v70.55 寵物波利 idle 四幀輪播（粉泡本體持續可見、會呼吸浮動）
      var petFrame = Math.floor(Date.now() / 300) % 4;
      /* v70.147 寵物專屬貼圖不共用directTex快取:換圖teardown dispose
         共用貼圖後同圖不重傳=透明本體chip還跟隨中;專屬實例+dispose
         標記,被釋放下一輪needsUpdate重上傳 */
      var petTex = petTex147('assets/mob/poring/idle' + petFrame + '.webp');
      if (!texReady(petTex)) petTex = petTex147('assets/mob/poring/idle0.webp');
      if (petTex && petTex.__disposed147) {
        petTex.__disposed147 = false; petTex.needsUpdate = true; }
      if (!texReady(petTex) && !texUsable(pet.material.map)) {
        // v70.60 寵物保底本體：真圖未到掛 poring 保底剪影，不只剩泡泡/名牌
        var petFb = fallbackTex759('poring');
        var petWant = petFb || pet.userData.__origMap;
        if (petWant && pet.material.map !== petWant) {
          pet.material.map = petWant; pet.material.needsUpdate = true; fixed++;
        }
      }
      if (texReady(petTex) && pet.material.map !== petTex) {
        pet.material.map = petTex;
        pet.material.needsUpdate = true;
        fixed++;
      }
      /* v70.149 寵物只在dispose時重傳(上方__disposed147標記+
         dispose handler),廢每輪needsUpdate(重傳當幀取樣閃爍透明);
         renderOrder+2主寫入在worldplus.min每幀tick,此處同值備援;
         chip真值(min內嵌查貼圖/scale/螢幕)保留 */
      pet.renderOrder = 100 + pet.position.z + 2;
    }
    // 離玩家太遠（換圖殘留位置）瞬移回身邊
    if (R.player && R.player.pos && window.__PET__.on) {
      var dx = R.player.pos.x + 1.15 - pet.position.x;
      var dz = R.player.pos.z + 0.55 - pet.position.z;
      if (Math.hypot(dx, dz) > 3.5) { /* v70.150 貼身 */
        pet.position.x = R.player.pos.x + 1.15;
        pet.position.z = R.player.pos.z + 0.55;
        fixed++;
      }
    }
    /* v70.151 毛毛接手:bundle pet tick每幀把寵物拉回ZONE.group、
       visfix移scene拉鋸,換圖teardown dispose材質後本體透明只剩chip。
       自有保底本體sprite掛scene恆貼身(depthTest=false置頂),
       貼圖用專屬poring幀,未就緒用粉色保底canvas,必可見;
       原sprite同位置重疊不雙影。 */
    try {
      var bp = window.__MAOMAO_PET151__;
      if (!bp) {
        bp = new THREE.Sprite(new THREE.SpriteMaterial({
          transparent: true, depthTest: false, depthWrite: false,
          alphaTest: 0, opacity: 1 }));
        bp.center.set(0.5, 0.13); bp.scale.set(1.5, 1.5, 1);
        bp.frustumCulled = false; bp.renderOrder = 960;
        bp.userData.__maomaoPet151 = 1;
        window.__MAOMAO_PET151__ = bp;
      }
      if (R.scene && bp.parent !== R.scene) R.scene.add(bp);
      var showBp = !!(window.__PET__.on && !window.__LOBBY_ON__ && !window.__GPAUSE__);
      bp.visible = showBp;
      if (showBp && R.player && R.player.pos) {
        var bx = R.player.pos.x + 1.15, bz = R.player.pos.z + 0.55;
        bp.position.set(bx, (R.terrainY ? R.terrainY(bx, bz) : 0) +
          Math.abs(Math.sin(Date.now() / 300)) * 0.08, bz);
        bp.renderOrder = 960;
        var bTex = petTex147('assets/mob/poring/idle' +
          (Math.floor(Date.now() / 300) % 4) + '.webp');
        if (!texReady(bTex)) bTex = petTex147('assets/mob/poring/idle0.webp');
        var bWant = texReady(bTex) ? bTex : fallbackTex759('poring');
        if (bWant && bp.material.map !== bWant) {
          bp.material.map = bWant; bp.material.needsUpdate = true; }
        bp.material.opacity = 1; bp.material.depthTest = false;
        bp.material.alphaTest = 0;
      }
    } catch (e151) {}
    // 名牌：用正確 Vector3 投影（pet.js 傳三個數字是錯的）
    var tag = document.getElementById('petTag');
    if (tag && R.toScreen) {
      // v70.54 寵物只剩黑名牌防堵：本體圖不可用/不可見時名牌一併藏，本體守衛補圖後再露
      var petBodyOk = pet.visible && pet.material && texUsable(pet.material.map) && Math.abs(pet.scale.y) > 0.5;
      if (!window.__PET__.on || window.__LOBBY_ON__ || window.__GPAUSE__ || !petBodyOk) {
        tag.style.display = 'none';
      } else {
        positionPetTag(tag, pet, R);
      }
    }
    return fixed;
  }


  // v70.43 傳送後怪物只剩名牌：幀未預載、佔位透明。建圖後立刻預載該圖怪幀。
  function preloadZone(id) {
    try {
      var R = window.__RO3__;
      var keys = {};
      var M = R && R.WORLD_MAPS && R.WORLD_MAPS[id];
      if (M && M.spawns) M.spawns.forEach(function (sp) { if (sp && sp[0]) keys[sp[0]] = 1; });
      if (R && R.G && R.G.monsters) R.G.monsters.forEach(function (m) { var k = artKeyOf(m); if (k) keys[k] = 1; });
      // v70.53 卡頓修復：預載分批排程（每批4張/120ms），不再換圖瞬間
      // 一次塞入全部怪物×8幀搶頻寬+解碼卡頓；idle0優先排最前
      var queue = [];
      Object.keys(keys).forEach(function (k) {
        if (!KNOWN[k]) return;
        queue.push('assets/mob/' + k + '/idle0.webp');
      });
      Object.keys(keys).forEach(function (k) {
        if (!KNOWN[k]) return;
        ['idle1','idle2','idle3','walk0','walk1','walk2','walk3','attack0','attack1','hurt0']
          .forEach(function (f) { queue.push('assets/mob/' + k + '/' + f + '.webp'); });
      });
      (function pump() {
        for (var i = 0; i < 4 && queue.length; i++) directTex(queue.shift());
        if (queue.length) setTimeout(pump, 120);
      })();
    } catch (e) {}
  }
  /* ---- 換圖守衛：清殘留南門物件 + warp 未生效強制重建 ---- */
  function cleanStale(id) {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group || id === 'prt_fild08') return 0;
    var removed = 0;
    var kill = [];
    R.ZONE.group.traverse(function (o) {
      if (o.name === 'meadowGround') kill.push(o);
    });
    kill.forEach(function (o) {
      if (o.parent) o.parent.remove(o);
      removed++;
    });
    // v70.125 切圖後掃除孤兒elchip(不在現行怪物清單者),不凍結殘留
    try {
      var aliveChips = {};
      (R.G && R.G.monsters || []).forEach(function (m) { if (m && m.elchip) aliveChips[m.elchip] = 1; });
      document.querySelectorAll('.elchip').forEach(function (c) {
        if (!aliveChips[c] && c.parentNode) { c.parentNode.removeChild(c); removed++; }
      });
    } catch (e) {}
    return removed;
  }

  function patchZone() {
    var R = window.__RO3__;
    if (!R || typeof R.buildZone !== 'function' || R.__visfixZone) return false;
    var origBuild = R.buildZone;
    R.buildZone = function (id, opts) {
      var r;
      try {
        r = origBuild.call(this, id, opts);
      } catch (e) {
        // 建圖中途出錯會留下舊地形：清殘留後重試一次
        try { cleanStale(id); r = origBuild.call(this, id, opts); } catch (e2) { throw e2; }
      }
      try { cleanStale(id); } catch (e) {}
      preloadedKeys = {};
      preloadZone(id);
      return r;
    };
    if (typeof R.warpTo === 'function') {
      var origWarp = R.warpTo;
      R.warpTo = function (id, spawn) {
        var before = R.ZONE && R.ZONE.id;
        var r = origWarp.call(this, id, spawn);
        if (id && id !== before) {
          setTimeout(function () {
            // 900ms 後還沒換到目標地圖（TRANSIT 卡住等）→ 強制重建
            if (R.ZONE && R.ZONE.id !== id) {
              try { R.buildZone(id, { spawn: spawn }); } catch (e) {}
            }
          }, 900);
        }
        return r;
      };
    }
    R.__visfixZone = true;
    return true;
  }
  if (!patchZone()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (patchZone() || ++tries > 40) clearInterval(iv);
    }, 250);
  }

  function fixPlayerBars() {
    var R = window.__RO3__;
    if (!R || !R.player || !R.toScreen || typeof THREE === 'undefined') return;
    var bars = document.querySelectorAll('.ubar:not(.mon)');
    if (!bars.length) return;
    // 前版 玩家血條移頭頂上方（螢幕空間，同名牌公式）：舊版貼腳下
    // (z+0.12、y+2/+10)，野怪圍到腳邊時血條正壓在怪身上；改 SP 底=
    // 內容頂上方6px、HP 底再上方10px，置中玩家本體，不壓怪也不壓臉。
    var sp = R.player.sprite;
    var px = sp ? sp.position.x : R.player.pos.x;
    var py = sp ? sp.position.y : R.player.pos.y;
    var pz = sp ? sp.position.z : R.player.pos.z;
    var s = R.toScreen(px, py, pz);
    var sx = R.toScreen(px + 1, py, pz);
    var pxPerUnit = Math.abs(sx.x - s.x);
    if (!isFinite(s.x) || !isFinite(s.y) || !(pxPerUnit > 0)) return;
    var scaleY = sp ? Math.abs(sp.scale.y) : 2.3;
    var anchorY = (sp && sp.center) ? sp.center.y : 0;
    var headTopY = s.y - (0.90 - anchorY) * scaleY * pxPerUnit; // 前版 貼頭頂不過高、x=s.x 置中本體不偏左
    var hpT = 'translate(' + s.x + 'px,' + (headTopY - 14) + 'px) translate(-50%,-100%)';
    var spT = 'translate(' + s.x + 'px,' + (headTopY - 5) + 'px) translate(-50%,-100%)';
    if (bars[0] && bars[0].style.transform !== hpT) bars[0].style.transform = hpT;
    if (bars[1] && bars[1].style.transform !== spT) bars[1].style.transform = spT;
  }
  // bundle 舊 pet tick / app 每幀寫名牌與血條 style，rAF 順序輸它就被
  // 覆寫回壓臉/腳下。只觀察這 3 個元素本身的 style（非 body subtree，
  // 無 v70.53 的 mutation 放大問題），寫入後微任務修正、paint 前生效；
  // 修正函式只在值不同時寫入，不會自我觸發迴圈。
  var __tagObs = null;
  function ensureTagObserver() {
    if (__tagObs || typeof MutationObserver === 'undefined') return;
    var tag = document.getElementById('petTag');
    var bars = document.querySelectorAll('.ubar:not(.mon)');
    if (!tag && !bars.length) return;
    __tagObs = new MutationObserver(function () {
      try {
        var R = window.__RO3__;
        var pet = window.__PET__ && window.__PET__.sprite && window.__PET__.sprite();
        if (tag && pet && R) positionPetTag(tag, pet, R);
        fixPlayerBars();
      } catch (e) {}
    });
    if (tag) __tagObs.observe(tag, { attributes: true, attributeFilter: ['style'] });
    bars.forEach(function (b) { __tagObs.observe(b, { attributes: true, attributeFilter: ['style'] }); });
  }
  // v70.51 怪物血條：app 每幀用 y=0.05（忽略地形高）覆寫 transform，
  // 90ms 修正必被蓋掉 = 血條與身體分離。改每幀只定位該顯示的血條
  // （受傷/仇恨/鎖定），貼腳下中心、寬度同步 hp。
  function fixMonsterBars() {
    var R = window.__RO3__;
    if (!R || !R.G || !R.G.monsters || !R.toScreen) return;
    var player = R.player;
    R.G.monsters.forEach(function (m) {
      if (!m || !m.bar || !m.pos) return;
      var mdl129 = (player && player.pos) ? Math.abs(m.pos.x - player.pos.x) + Math.abs(m.pos.z - player.pos.z) : 0;
      var show = !m.dead && (!player || !player.pos || mdl129 < 34 || m.aggro || (player && player.target === m)); // v70.129 與名牌同距離<34成對,18~34同漸淡
      if (!show) { if (m.bar.style.display !== 'none') m.bar.style.display = 'none'; return; }
      var sp2 = m.sprite;
      var bx0 = sp2 ? sp2.position.x : m.pos.x;
      var by0 = sp2 ? sp2.position.y : m.pos.y;
      var bz0 = sp2 ? sp2.position.z : m.pos.z;
      var s = R.toScreen(bx0, by0, bz0);
      var sx3 = R.toScreen(bx0 + 1, by0, bz0);
      var ppu3 = Math.abs(sx3.x - s.x);
      if (!isFinite(s.x) || !isFinite(s.y) || s.visible === false || !(ppu3 > 0)) {
        if (m.bar.style.display !== 'none') m.bar.style.display = 'none'; return;
      }
      var geo3 = MOB_TOP[m.mobKey || m.type] || MOB_TOP_DEFAULT;
      var anchor3 = (sp2 && sp2.center) ? sp2.center.y : 0;
      var bh3 = sp2 ? Math.abs(sp2.scale.y) : (m.size || 2);
      var bw3 = sp2 ? Math.abs(sp2.scale.x) : bh3;
      var barX3 = s.x + (geo3.cx - 0.5) * bw3 * ppu3;
      var barY3 = s.y - (geo3.top - anchor3) * bh3 * ppu3 - 2; // v70.125 血條底貼內容頂2px(舊6px浮空),名牌底上方18px
      // v70.128 名牌血條同錨:名牌去重疊位移多少,血條跟多少,不分離
      if (m.__tagX != null && m.__tagBaseX != null) {
        barX3 += m.__tagX - m.__tagBaseX;
        barY3 += m.__tagY - m.__tagBaseY;
      }
      m.bar.style.display = 'block';
      m.bar.style.opacity = mdl129 <= 18 ? 1 : Math.max(0.55, 1 - (mdl129 - 18) / 16 * 0.45);
      m.bar.style.transform = 'translate(' + barX3 + 'px,' + barY3 + 'px) translate(-50%,-100%)';
      if (m.bar.firstChild && m.maxHp > 0)
        m.bar.firstChild.style.width = Math.max(0, Math.min(1, m.hp / m.maxHp)) * 100 + '%';
    });
  }
  // v70.14 visfix rAF 註冊早於 app frame，每幀先跑、被 app 原投影覆寫。
  // 用 MutationObserver：app 寫入血條 transform 後微任務（paint 前）修正。
  // v70.53 卡頓修復：移除 body subtree style MutationObserver——名牌/血條
  // 每幀寫 transform 會觸發大量 mutation 回呼；改由下方 rAF loop 每幀
  // 直接定位血條（成本固定、不隨 DOM 寫入放大）
  var __lastFix = 0, __lastPet = 0;
  function loop() {
    requestAnimationFrame(loop);
    // v70.53 卡頓修復：血條每幀（app每幀覆寫）、本體守衛50ms（切幀率
    // 最快0.10s，50ms足夠）、寵物100ms；舊版三者全每幀+observer疊加
    try { fixMonsterBars(); } catch (e) {}
    try { fixPlayerBars(); } catch (e) {}
    try { ensureTagObserver(); } catch (e) {}
    var now = Date.now();
    if (now - __lastPet >= 100) { __lastPet = now; try { fixPet(); } catch (e) {} }
    if (now - __lastFix < 50) return;
    __lastFix = now;
    try { fixMonsters(); } catch (e) {}
  }
  requestAnimationFrame(loop);
  setTimeout(function(){ preloadZone('prt_fild08'); }, 1500);
  // 前版 核對用版號：左上 top14 left14（右欄小地圖/地點字/Lv/
  // MVP 已排滿，舊 top244 right14 壓 MVP 雷達）；z-index 86 低於
  // 系統選單87，選單開啟/大廳時隱藏，不壓「匯入存檔」按鈕。
  function ensureVersionBadge() {
    var el = document.getElementById('verBig');
    if (!el) {
      el = document.createElement('div'); el.id = 'verBig';
      document.body.appendChild(el);
    }
    el.style.cssText = 'position:fixed;top:14px;left:14px;z-index:86;pointer-events:none;background:rgba(0,0,0,.55);color:#ffe600;border:1px solid rgba(255,230,0,.75);border-radius:6px;padding:1px 8px;font:900 15px/1.25 "Noto Sans TC","Microsoft JhengHei",sans-serif;letter-spacing:1px;text-shadow:0 1px 2px rgba(0,0,0,.9)';
    if (window.__VERSION__ && el.textContent !== window.__VERSION__) el.textContent = window.__VERSION__; /* v70.140 守單一來源,不寫死 */
    var menu = document.querySelector('#sysMenu.on');
    el.style.display = (window.__LOBBY_ON__ || menu ||
      document.body.classList.contains('sys-open758')) ? 'none' : 'block';
    if (window.__RO3__) {
      var bd = document.getElementById('bootDiag'); if (bd) bd.remove();
      var bw = document.getElementById('bootWatch'); if (bw) bw.remove();
    }
    var v = document.getElementById('ver');
    if (v) { v.style.display = 'none'; if (window.__VERSION__ && v.textContent.indexOf(window.__VERSION__) !== 0) v.textContent = window.__VERSION__ + ' \u00b7 ' + v.textContent.replace(/^v70\.\d+\s*\u00b7\s*/, ''); } // v70.60 版號只留左上徽章，左下 #ver 重複小字永久隱藏
  }
  try { ensureVersionBadge(); } catch (e) {}
  setInterval(function () { try { ensureVersionBadge(); } catch (e) {} }, 2000);

  window.__VISFIX__ = {
    version: '70.60', fixMonsters: fixMonsters, fixPet: fixPet, artKeyOf: artKeyOf,
    fixMonsterBars: fixMonsterBars, frameSrc: frameSrc, ensureBody: ensureBody, mobArtReady: mobArtReady, petArtReady: petArtReady, urlOf: urlOf, fallbackTex759: fallbackTex759, texUsable: texUsable, ensureVersionBadge: ensureVersionBadge, stateOf: stateOf, texReady: texReady, directTex: directTex, cleanStale: cleanStale, preloadZone: preloadZone
  };
})();
