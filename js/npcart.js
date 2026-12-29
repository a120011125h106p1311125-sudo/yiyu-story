/* =========================================================================
   NPCART · v70.6 城鎮 NPC 專屬精靈圖（AI 生圖）
   - 原況：功能 NPC 3 位（卡普拉共用 woman 圖、鐵匠共用 elder 圖、
     巴基力程序圖）；居民 12 位 + 衛兵 2 位共用 6 張通用圖。
   - 修法：補生 12 張專屬圖（kafra/smith/valkyrie + 居民變體
     woman2/3 man2/3 merchant2/3 elder2 girl2 guard2），
     包裝 buildZone 後依位置/尺寸辨識 sprite 換圖。
     功能 NPC 以固定座標辨識；居民以 renderOrder 36 + 身高分組，
     同組依序分配不同變體，12 位居民 + 2 衛兵全部不同臉。
   - 不改 app.js / townplus 本體、功能與數值不動。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__NPCART__) return;
  var V = '?v=799'; // v70.98 NPC不複製人:強換色衍生+新增girl-c/woman-c
  var cache = {};

  function tex(name) {
    if (cache[name]) {
      var c = cache[name];
      // v70.53 快取圖已載完但 onload 錯過時補標，否則 NPC 本體永遠等不到圖
      if (!c.__ready && c.image && c.image.complete && c.image.naturalWidth > 1) {
        c.__ready = true; c.needsUpdate = true;
      }
      if (!c.__ready && c.image && c.image.complete && !(c.image.naturalWidth > 1)
          && Date.now() - (c.__lastTry || 0) > 4000) {
        c.__lastTry = Date.now();
        c.image.src = 'assets/char/npc/' + name + '.webp' + V + '&rt=' + Date.now() % 100000;
      }
      return c;
    }
    var img = new Image();
    img.decoding = 'async';
    var t = new THREE.Texture(img);
    // v70.95 NPC糊修:anisotropy16+mipmap線性(舊4+預設過濾,縮小顯示糊)
    t.anisotropy = 16; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.__ready = false;
    var mark = function () {
      if (img.naturalWidth > 1) { t.__ready = true; t.needsUpdate = true; swapAll(); }
    };
    img.onload = mark; // v70.11 不等 decode
    var tries = 0;
    img.onerror = function () { // v70.45 原地重試，綁定中的 texture 才能恢復
      t.__lastTry = Date.now();
      if (++tries < 8) setTimeout(function () {
        img.src = 'assets/char/npc/' + name + '.webp' + V + '&rt=' + tries;
      }, 1200 * tries);
    };
    cache[name] = t; // 先入快取防 mark->swapAll 遞迴
    img.src = 'assets/char/npc/' + name + '.webp' + V;
    if (img.complete && img.naturalWidth > 1) mark();
    return t;
  }
  function ready(name) { var t = tex(name); return t.__ready ? t : null; }
  // v70.42 NPC 32幀多幀精靈圖：8欄x4列，列=下/上/左/右，欄0-3待機 4-7走路
  var SHEETS = { kapra:1, blacksmith:1, elaine:1, grocer:1, elder:1, boy:1, 'resident-female':1, 'resident-male':1, guardfix:1, guard2:1, 'resident-female-b':1, 'elaine-b':1, 'elder-b':1, 'resident-male-b':1, 'boy-b':1, 'grocer-b':1, 'kapra-b':1, 'blacksmith-b':1, 'girl-c':1, 'woman-c':1 }; // v70.96 guard原sheet幀跨格碎片改guardfix重排版;換色衍生sheet讓14居民+3老闆全不同臉不複製人
  var sheetImgs = {};
  function sheetImg(name) {
    if (sheetImgs[name]) {
      var im = sheetImgs[name];
      // v70.51 sheet 載入失敗重啟（舊版重試耗盡後 NPC 永久無本體）
      if (im.complete && !(im.naturalWidth > 1) && Date.now() - (im.__lastTry || 0) > 4000) {
        im.__lastTry = Date.now();
        im.src = 'assets/char/npc/' + name + '_sheet.webp' + V + '&rt=' + Date.now() % 100000;
      }
      return im;
    }
    var img = new Image(); img.decoding = 'async';
    var tries = 0;
    // v70.44 載入失敗原地重試（保留同一 img，綁定它的 texture 才會恢復，
    // 舊版刪快取後舊 texture 永遠綁壞圖 = NPC 本體永久消失）
    img.onerror = function () {
      img.__lastTry = Date.now();
      if (++tries < 8) setTimeout(function () {
        img.src = 'assets/char/npc/' + name + '_sheet.webp' + V + '&rt=' + tries;
      }, 1200 * tries);
    };
    sheetImgs[name] = img;
    img.src = 'assets/char/npc/' + name + '_sheet.webp' + V;
    return img;
  }
  // v70.45 sheet 載入前先掛單張 fallback 本體，永遠有名牌也有身體
  var FALLBACK = { kapra:'kafra', blacksmith:'smith', elaine:'elaine', grocer:'merchant',
                   elder:'elder', boy:'boy', 'resident-female':'woman', 'resident-male':'man',
                   guardfix:'guard', guard2:'guard2', 'resident-female-b':'woman', 'elaine-b':'elaine',
                   'elder-b':'elder', 'resident-male-b':'man', 'boy-b':'boy', 'grocer-b':'merchant',
                   'kapra-b':'kafra', 'blacksmith-b':'smith', 'girl-c':'girl', 'woman-c':'woman' };
  // v70.53 本體可用性與原圖保底：sheet/fallback 未到時保留原 canvas 本體，
  // 絕不掛空圖或把 opacity 打成 0 後無人救回（NPC 無本體主因）
  function texUsable(t) {
    if (!t || !t.image) return false;
    var im = t.image;
    return im.src ? im.naturalWidth > 1 : (im.width > 1 && im.height > 1);
  }
  function rememberOrig(o) {
    if (o && o.material && !o.userData.__origMap && texUsable(o.material.map))
      o.userData.__origMap = o.material.map;
  }
  var animReg = []; // 已接 sheet 的 sprite，輕量動畫更新用（不全場 traverse）
  function regAnim(o, name) {
    o.userData.__animName = name;
    if (animReg.indexOf(o) < 0) animReg.push(o);
  }
  // 每個 sprite 自有 texture（repeat/offset 各自切幀），共用同一張圖
  /* v70.87 NPC 色調校準（顯示層 tint，母檔不動）：NPC sheet L 均值
     0.412 與城鎮整圖相符，僅亮異常微壓：valkyrie0.709/girl2 0.643/
     elder2 0.589/elaine0.504。 */
  var NPC_TINT787 = { valkyrie:[0.82,0.85,0.90], girl2:[0.90,0.92,0.96],
    elder2:[0.94,0.95,0.98], elaine:[0.92,0.94,0.97] }; // v70.93 新NPC L0.34-0.51與地面同光影,僅巴基力0.644/艾蓮0.507微壓
  var TINT97 = [[1,.97,.95],[.96,.98,1],[.97,1,.97],[1,.99,.94],[.98,.96,1],[.95,1,.98],[1,.97,.99],[.98,.98,.98],[1,.98,.94],[.96,.98,1],[.99,1,.96],[1,.95,.95],[.97,.99,.98],[.99,.97,.95],[.97,.96,1],[.96,1,.98],[1,.99,.97],[.98,.99,1],[.99,.97,.99],[.97,1,.98]]; // v70.98 sheet已強換色區分,tint只微調不染色
  function npcTint787(o, name) {
    if (!o || !o.material || !o.material.color) return;
    if (o.userData.__tint97) { var u = o.userData.__tint97; o.material.color.setRGB(u[0], u[1], u[2]); return; } // v70.97 每NPC獨特色調,同造型不複製人
    var t = NPC_TINT787[name];
    if (t) o.material.color.setRGB(t[0], t[1], t[2]);
    else o.material.color.setHex(0xffffff);
  }
  function applySheet(o, name, dir, walking) {
    npcTint787(o, name);
    if (!SHEETS[name]) return false;
    rememberOrig(o);
    var img = sheetImg(name);
    if (!o.userData.__sheetTex || o.userData.__sheetName !== name) {
      var t = new THREE.Texture(img);
      // v70.95 sheet糊修:4096x2048母圖+anisotropy16+mipmap(舊關mipmap
      // 縮小取樣糊/閃);幀間有透明邊距,mip bleeding 不可見
      t.anisotropy = 16; t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      t.repeat.set(1/8 - 4/4096, 1/4 - 4/2048); // v70.96 UV內縮防mip鄰幀滲色
      o.userData.__sheetTex = t; o.userData.__sheetName = name;
      var mark = function () { t.needsUpdate = true; };
      if (img.complete && img.naturalWidth > 1) mark(); else img.addEventListener('load', mark);
    }
    var texS = o.userData.__sheetTex;
    // v70.43 圖未載入就換上會變空白本體：未 ready 保留舊圖/隱藏，載入後 swapAll 補換
    if (!(img.naturalWidth > 1)) {
      // v70.45 fallback 單圖先上，本體不消失；sheet 到再換多幀
      var fb = FALLBACK[name] ? ready(FALLBACK[name]) : null; // v70.50 fallback未載完不掛空圖，保留原map本體
      if (fb && o.material.map !== fb) {
        fb.repeat.set(1, 1); fb.offset.set(0, 0); // v70.53 單圖不吃 sheet 切幀參數
        o.material.map = fb; o.material.needsUpdate = true;
      } else if (!texUsable(o.material.map) && o.userData.__origMap) {
        o.material.map = o.userData.__origMap; o.material.needsUpdate = true; // v70.53 原圖保底
      }
      o.visible = true;
      o.material.opacity = texUsable(o.material.map) ? 1 : 0;
      if (!img.__swapHook) { img.__swapHook = true; img.addEventListener('load', function(){ try{swapAll();}catch(e){} }); }
      regAnim(o, name);
      return false;
    }
    if (o.material.map !== texS) { o.material.map = texS; o.material.needsUpdate = true; }
    var now = Date.now();
    // v70.95 雙腳交互步頻同步移動距離:每走0.42單位換一幀(左右腳來回),
    // 不再用固定時間切幀(慢走快踏/快走滑步);待機維持呼吸幀
    var frame = walking ? 4 + (Math.floor((o.userData.__walkDist || 0) / 0.42) % 4)
                        : (Math.floor(now / 340) % 4);
    texS.offset.set(frame / 8 + 2/4096, 1 - (dir + 1) / 4 + 2/2048);
    if (img.naturalWidth > 1 && !texS.__up) { texS.__up = true; texS.needsUpdate = true; }
    o.visible = true; o.material.opacity = 1; o.material.transparent = true; o.material.depthTest = true; o.material.depthWrite = false; var __hh97 = cellH791(name); o.scale.set(__hh97, __hh97, 1); // v70.97 每幀守同高2.05,async換圖不再改高矮
    regAnim(o, name);
    return true;
  }
  // v70.45 輕量動畫：只更新已註冊 sprite 的幀 offset，不 traverse 全場
  /* v70.142 central actor 為唯一本體權威:prontera 且 central npc
     actors 存在時停補建/停功能老闆居民守正,不再復活重複本體
     (功能3+老闆3重複體無牌=剩幾個本體沒牌根源);裝飾分支保留。
     註:npcart 目前停載,此為防再載入/雙保險。 */
  function centralActors142() {
    try {
      var C = window.__CENTRAL__;
      var part = C && C.part ? C.part('npc') : null;
      var acts = (part && part.actors) ? (part.actors() || []) : [];
      return acts.length > 0;
    } catch (e) { return false; }
  }
  function animTick() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || R.ZONE.id !== 'prontera') return;
    if (centralActors142()) return; /* v70.142 不守正重複體visible/opacity */
    for (var i = animReg.length - 1; i >= 0; i--) {
      var o = animReg[i];
      if (!o.parent) { animReg.splice(i, 1); continue; }
      var name = o.userData.__animName;
      if (!name || !SHEETS[name]) continue;
      var an = (o.renderOrder === 36 || o.userData.__z85 === 'folk') ? folkAnim(o) : { dir: 0, walking: false };
      applySheet(o, name, an.dir, an.walking);
    }
  }
  // 居民方向/走動偵測（150ms 取樣位移）
  function folkAnim(o) {
    var now = Date.now(), u = o.userData;
    if (!u.__animT || now - u.__animT > 50) {
      var dx = o.position.x - (u.__animX === undefined ? o.position.x : u.__animX);
      var dz = o.position.z - (u.__animZ === undefined ? o.position.z : u.__animZ);
      var stepD = Math.hypot(dx, dz);
      u.__walkDist = (u.__walkDist || 0) + stepD; // v70.95 累積步距驅動雙腳幀
      u.__walking = stepD > 0.008;
      if (u.__walking) u.__dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 3 : 2) : (dz > 0 ? 0 : 1);
      u.__animX = o.position.x; u.__animZ = o.position.z; u.__animT = now;
    }
    return { dir: u.__dir || 0, walking: !!u.__walking };
  }
  // v70.42 城鎮建築/物件 RO 美術圖
  var townCache = {};
  function townTex(name) {
    if (townCache[name]) return townCache[name];
    var img = new Image(); img.decoding = 'async';
    var t = new THREE.Texture(img); t.anisotropy = 4;
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    img.onload = function () { t.__ready = true; t.needsUpdate = true; try{swapAll();}catch(e){} };
    var tries = 0;
    img.onerror = function () {
      if (++tries < 3) setTimeout(function () {
        img.src = 'assets/prop/town/' + name + '.webp' + V + '&rt=' + tries;
      }, 1200 * tries);
    };
    townCache[name] = t;
    img.src = 'assets/prop/town/' + name + '.webp' + V;
    return t;
  }
  // v70.44 建築/裝飾 sprite 不掛空貼圖：未載入先隱藏，載入後才上圖顯示，
  // 避免整城空白/白塊；載入失敗由 townTex 清快取、下輪 swapAll 重建補上。
  function townSprite(name) {
    var t = townTex(name);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
    sp.center.set(0.5, 0);
    var show = function () {
      if (t.__ready) { sp.material.map = t; sp.material.opacity = 1; sp.material.needsUpdate = true; }
    };
    show();
    if (!t.__ready && t.image && t.image.addEventListener) t.image.addEventListener('load', show);
    sp.userData.__townArt = name;
    return sp;
  }
  var TOWN_RATIO = { 'notice-board':0.689,'market-stall-a':0.844,'market-stall-b':0.932,'house-wall-roof-a':0.82,'house-wall-roof-b':0.869,'shop-building':0.942,'kapra-building':0.609,'blacksmith-forge':0.744,'dungeon-portal':0.77,'fountain':1.099,'street-lamp':0.325,'round-shrub':0.933,'bench':1.317,'crate-barrel':1.303,'flower-pot':0.982,'lantern-pole':0.766,'signpost':0.716,'banner-flag':0.379,'wooden-fence':1.722 };

  // v70.12 tickFolk 每幀把居民 map 寫回原角色 canvas 圖，rAF 守衛順序輸它
  // → 棕髮女僕同模重複。鎖定 material.map：已分配變體者拒絕 canvas 圖寫入。
  function lockMap(o) {
    if (!o.material || o.material.__npcLock) return;
    rememberOrig(o);
    var cur = o.material.map;
    try {
      Object.defineProperty(o.material, 'map', {
        configurable: true, enumerable: true,
        get: function () { return cur; },
        set: function (v) {
          if (v === cur) return;
          var assigned = o.userData.__npcart;
          npcTint787(o, assigned);
          // v70.53 空圖/未載完圖永遠不准覆寫可用本體（sheet、fallback、canvas 皆然）
          if (texUsable(cur) && !texUsable(v)) return;
          if (assigned && assigned !== 'orig') {
            var src = v && v.image && v.image.src ? v.image.src : '';
            if (SHEETS[assigned]) {
              // 已分配 sheet：只接受可用 sheet 或可用 fallback，原 canvas 只在無可用圖時保底
              var isSheet = src.indexOf('_sheet.webp') >= 0;
              var isFb = FALLBACK[assigned] && src.indexOf('/' + FALLBACK[assigned] + '.webp') >= 0;
              if (!isSheet && !isFb && texUsable(cur)) return;
              if (isSheet && texUsable(cur) && cur.image.src && cur.image.src.indexOf('_sheet.webp') >= 0 && !texUsable(v)) return;
            } else if (!src && texUsable(cur)) return; // 單圖變體已上，拒 canvas 寫回
          }
          cur = v;
        }
      });
      o.material.__npcLock = true;
    } catch (e) {}
  }

  // v70.13 名牌鏡像反字：scale.x 一旦被朝向翻面寫成負值，app tick 的
  // lerp 會跨零慢慢轉回，期間文字鏡像。鎖定名牌 scale.x 只接受正值。
  function lockPlate(o) {
    if (!o.scale || o.userData.__plateLock) return;
    var cur = Math.abs(o.scale.x) || 3;
    try {
      Object.defineProperty(o.scale, 'x', {
        configurable: true, enumerable: true,
        get: function () { return cur; },
        set: function (v) { cur = Math.abs(v) || 3; }
      });
      o.userData.__plateLock = true;
    } catch (e) {}
    if (o.material) o.material.rotation = 0;
  }

  // 功能 NPC 固定座標（app.js buildNpcs）
  // v70.54 x/z=原建立座標（辨識用）；nx/nz=整圖噴泉外落點（原座標距中心6.35
  // 落在整圖噴泉池緣=站進噴泉，移至距中心~8.4的石板路，互動距離8仍可達）
  var FUNC = [
    { name: 'kapra', x: 5.6, z: 3.0, nx: 7.4, nz: 4.0 },
    { name: 'blacksmith', x: -5.6, z: 3.0, nx: -7.4, nz: 4.0 },
    { name: 'valkyrie', x: -4.4, z: -4.6, nx: -6.0, nz: -6.0 }
  ];
  // 居民變體分配（依身高分組，null = 保留原圖）
  var VARIANTS = {
    '2.56': [null, 'girl2'],
    '2.94': [null, 'elder2', 'elder3'],
    '3.10': [null, 'guard2'],
    '3.02': [null, 'woman2', 'man2', 'merchant2',
             'woman3', 'man3', 'merchant3',
             'woman4', 'man4', 'merchant4']
  };

  var counters = {}; // v70.9 持久計數：舊版每次重置，後建立居民拿到重複變體
  // v70.13 依角色分配變體（舊版依身高+升級完成順序，woman 三人可能
  // 同時停在原圖女僕裝、且性別錯置）。folkRaw 順序即建立順序。
  // v70.40 奶茶新 NPC 圖（精緻 RO Q 版約3頭身）：kafra/smith/woman/man/
  // elder/merchant 主圖已換新，elaine/boy 為新變體。舊變體風格不一，
  // 全數退出輪替（居民寧可同款重複，也不拼貼不同畫風）。
  var ROLE_VARIANTS = { // v70.96 14位居民全不同sheet(換色衍生),不再複製人
    woman: ['resident-female', 'elaine', 'resident-female-b'],
    man: ['resident-male', 'boy', 'resident-male-b'],
    merchant: ['grocer', 'boy-b'],
    elder: ['elder', 'elder-b'],
    girl: ['girl-c', 'woman-c'], // v70.98 舊girl用kapra sheet與功能卡普拉撞臉,改專屬兩張
    guard: ['guardfix', 'guard2']
  };
  // v70.40 尺寸統一：玩家 sprite 高 2.5，NPC 原 3.02~3.15 明顯大一圈；
  // 全降到玩家同級（功能 NPC 略高 2.62、居民 2.55、少女 2.3）。
  // v70.91 主人定案：NPC 跟玩家一樣大小（守衛/兒童也一樣，不略大不縮小）。
  // 內容高一律 = 玩家 2.05；格高 = 2.05 / 該圖實測內容佔比（alpha bbox 量測，
  // sheet 為每幀中位數），不再用 0.9 一刀切（舊法居民實際 1.75~2.00、少女最矮）。
  var NPC_H791 = 2.05;
  var SHEET_R791 = { kapra: 0.891, blacksmith: 0.891, elaine: 0.891, grocer: 0.891,
    elder: 0.891, boy: 0.891, 'resident-female': 0.891, 'resident-male': 0.891,
    guardfix: 0.891, guard2: 0.891, 'resident-female-b': 0.891, 'elaine-b': 0.891,
    'elder-b': 0.891, 'resident-male-b': 0.891, 'boy-b': 0.891, 'grocer-b': 0.891,
    'kapra-b': 0.891, 'blacksmith-b': 0.891, 'girl-c': 0.891, 'woman-c': 0.891 }; // v70.96 全NPC同高2.05
  var SINGLE_R791 = { woman: 0.951, man: 0.951, elder: 0.951, merchant: 0.951,
    guard: 0.951, girl: 0.967, valkyrie: 0.859, guard2: 0.951, // v70.93 新單圖實測 girl2: 0.912,
    elder2: 0.929, elder3: 0.811, woman2: 0.957, woman3: 0.946, woman4: 0.955,
    man2: 0.803, man3: 0.883, man4: 0.936, merchant2: 0.868, merchant3: 0.840,
    merchant4: 0.955, boy: 0.951, elaine: 0.951 };
  function cellH791(name) { // 回傳格高，使內容高 = 2.05
    var r = SHEETS[name] ? SHEET_R791[name] : SINGLE_R791[name];
    return NPC_H791 / (r || 0.9);
  }
  var ROLE_H = { woman: NPC_H791, man: NPC_H791, merchant: NPC_H791, elder: NPC_H791, girl: NPC_H791, guard: NPC_H791 };
  var FUNC_H = NPC_H791;
  // 攤位老闆（townplus renderOrder 39）：依座標接新圖
  var OWNERS = [ // v70.96 老闆用專屬換色sheet,不跟居民撞臉
    { name: 'kapra-b', x: -8.8, z: 9.2 },
    { name: 'grocer-b', x: 5.4, z: 12.0 },
    { name: 'blacksmith-b', x: 7.6, z: -2.2 }
  ];
  // 攤位/建築 sprite（townplus renderOrder 40，原高 3.82 過大壓人）
  var STALLS = [
    // v70.54 功能互動物與人物同比例封頂（舊3.3-3.8壓人且與整圖建築疊圖）
    // v70.60 攤位/建築 sprite 封頂2.05（舊2.2-2.6巨圖蓋玩家動線，
    // 玩家浮貼攤位前）；fix754 shrinkPlates758 每幀守同一上限
    { x: -5.4, z: 12.0, h: 1.9, art: 'notice-board' }, { x: 5.4, z: 12.0, h: 2.05, art: 'market-stall-a' },
    { x: -7.6, z: -2.2, h: 2.05, art: 'house-wall-roof-a' }, { x: 7.6, z: -2.2, h: 2.05, art: 'market-stall-b' },
    { x: -8.8, z: 9.2, h: 2.05, art: 'shop-building' }, { x: 0, z: 16.5, h: 2.05, art: 'dungeon-portal' }
  ];
  var FOLK_ROLES = ['woman','man','merchant','elder','man','woman','merchant','girl','elder','woman','man','girl','guard','guard'];
  function assignFolkByRole() {
    var T = window.__TOWNPLUS__;
    if (!T || !T.folkRaw) return 0;
    var folk = [];
    try { folk = T.folkRaw() || []; } catch (e) { return 0; }
    if (!folk.length) return 0;
    var seen = {}, n = 0;
    folk.forEach(function (f, i) {
      if (!f || !f.sp || !f.sp.parent) return;
      var role = f.npc || FOLK_ROLES[i];
      if (!role || !ROLE_VARIANTS[role]) return;
      f.sp.userData.__z85 = 'folk'; // v70.85 居民依腳底z排序（app每幀）
      var idx = seen[role] || 0; seen[role] = idx + 1;
      var o = f.sp;
      rememberOrig(o);
      if (o.userData.__npcartRole === role && o.userData.__npcart) {
        // 已分配：守回變體圖（tickFolk 寫回原圖由 lockMap 拒絕）
        var cur = o.userData.__npcart;
        npcTint787(o, cur);
        if (SHEETS[cur]) {
          var an = folkAnim(o);
          applySheet(o, cur, an.dir, an.walking);
          var sh = cellH791(cur); // v70.91 內容高=玩家2.05
          o.scale.set(sh, sh, 1);
        } else {
          if (cur !== 'orig') { var ct = ready(cur); if (ct && o.material.map !== ct) { o.material.map = ct; o.material.needsUpdate = true; } }
          var chh = cellH791(cur === 'orig' ? role : cur);
          if (Math.abs(Math.abs(o.scale.y) - chh) > 0.03) {
            o.scale.set((o.scale.x < 0 ? -1 : 1) * chh * 0.696, chh, 1);
          }
        }
        o.visible = true; if (texUsable(o.material.map)) o.material.opacity = 1;
        return;
      }
      var list = ROLE_VARIANTS[role];
      var name = list[idx % list.length];
      o.userData.__npcart = name || 'orig'; o.userData.__tint97 = TINT97[i % TINT97.length];
      npcTint787(o, name);
      o.userData.__npcartRole = role;
      lockMap(o);
      var sign = o.scale.x < 0 ? -1 : 1;
      o.visible = true; o.material.opacity = 1; o.material.depthTest = true; // v70.96 正確遮擋不站屋頂
      if (name && SHEETS[name]) {
        applySheet(o, name, 0, false);
        var hh2 = cellH791(name); o.scale.set(hh2, hh2, 1);
      } else {
        var hh3 = cellH791(name || role);
        o.scale.set(sign * hh3 * 0.696, hh3, 1);
        if (name) {
          var nt = ready(name);
          if (nt) { o.material.map = nt; o.material.needsUpdate = true; }
          else tex(name);
        }
      }
      n++;
    });
    return n;
  }
  // v70.42 消失修復：攤位老闆/功能NPC 本體若非同步建立失敗或被換圖清掉，
  // 直接補建 sprite（名牌在、本體不在的根因防堵），重複本體只留一隻。
  function ensureBodies(R) {
    var found = {};
    R.ZONE.group.traverse(function (o) {
      if (!o.isSprite) return;
      if (o.renderOrder === 39 || o.userData.__z85 === 'owner') OWNERS.forEach(function (ow) {
        if (Math.abs(o.position.x - ow.x) < 0.6 && Math.abs(o.position.z - ow.z) < 1.8) {
          if (found['o' + ow.name]) o.visible = false; // v70.98 重複老闆隱藏不疊碎片
          else found['o' + ow.name] = o;
        }
      });
      if ((o.renderOrder === 19 || o.renderOrder === 21 || o.renderOrder === 38 || o.userData.__z85 === 'npc') && Math.abs(o.scale.y) >= 0.5) FUNC.forEach(function (f) {
        // v70.54 原座標或移位後落點都認，避免移出噴泉後守衛失效重複補建
        if ((Math.abs(o.position.x - f.x) < 0.6 && Math.abs(o.position.z - f.z) < 0.6) ||
            (Math.abs(o.position.x - f.nx) < 0.6 && Math.abs(o.position.z - f.nz) < 0.6)) {
          if (found['f' + f.name] && found['f' + f.name] !== o) o.visible = false; // v70.98 重複功能NPC隱藏
          else found['f' + f.name] = o;
        }
      });
    });
    OWNERS.forEach(function (ow) {
      if (found['o' + ow.name]) {
        var ex = found['o' + ow.name]; rememberOrig(ex);
        if (!texUsable(ex.material.map)) applySheet(ex, ow.name, 0, false);
        ex.visible = true; if (texUsable(ex.material.map)) ex.material.opacity = 1;
        return;
      }
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: true }));
      sp.center.set(0.5, 0); sp.userData.__z85 = 'owner'; sp.renderOrder = 100 + ow.z + 1.35;
      sp.position.set(ow.x, R.terrainY ? R.terrainY(ow.x, ow.z) : 0, ow.z + 1.35); // v70.98 老闆站攤前不被櫃台/棚遮碎片
      sp.userData.__npcart = ow.name;
      R.ZONE.group.add(sp);
      applySheet(sp, ow.name, 0, false); // v70.45 fallback 本體，不隱藏
      var oh791 = cellH791(ow.name); sp.scale.set(oh791, oh791, 1); // v70.91
    });
    FUNC.forEach(function (f) {
      if (found['f' + f.name]) {
        var fx = found['f' + f.name]; rememberOrig(fx);
        npcTint787(fx, f.name);
        if (SHEETS[f.name] && !texUsable(fx.material.map)) applySheet(fx, f.name, 0, false);
        fx.visible = true; if (texUsable(fx.material.map)) fx.material.opacity = 1;
        return;
      }
      if (!SHEETS[f.name]) return;
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: true }));
      sp.center.set(0.5, 0); sp.userData.__z85 = 'npc'; sp.renderOrder = 100 + f.nz;
      sp.position.set(f.nx, R.terrainY ? R.terrainY(f.nx, f.nz) : 0, f.nz); // v70.54 補建本體也在噴泉外
      sp.userData.__npcart = f.name;
      R.ZONE.group.add(sp);
      applySheet(sp, f.name, 0, false); // v70.45 fallback 本體，不隱藏
      var fh791 = cellH791(f.name); sp.scale.set(fh791, fh791, 1); // v70.91
    });
  }
  // v70.42 整城裝飾：石板路 + 攤位/長椅/花盆/燈/灌木（RO 美術圖，邊緣擺放不擋路）
  function ensureDecor(R) {
    if (R.ZONE.group.userData.__townDecor742) return;
    R.ZONE.group.userData.__townDecor742 = true;
    try {
      var pathTex = new THREE.TextureLoader().load('assets/map/town_path.webp' + V);
      pathTex.wrapS = pathTex.wrapT = THREE.RepeatWrapping; pathTex.repeat.set(1, 7);
      if (THREE.SRGBColorSpace) pathTex.colorSpace = THREE.SRGBColorSpace;
      var geo = new THREE.PlaneGeometry(6.4, 40, 1, 24);
      var pos = geo.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var px = pos.getX(i), py = pos.getY(i);
        pos.setZ(i, (R.terrainY ? R.terrainY(px, 8 - py) : 0) + 0.04);
      }
      geo.computeVertexNormals();
      var path = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: pathTex, transparent: true, opacity: 0.96, depthWrite: false }));
      path.rotation.x = -Math.PI / 2; path.position.set(0, 0, 8); path.renderOrder = 2;
      R.ZONE.group.add(path);
    } catch (e) {}
    var decor = [
      ['bench', -4.6, 5.4, 1.0], ['bench', 4.6, 5.4, 1.0],
      ['flower-pot', -3.8, 12.6, 1.1], ['flower-pot', 3.8, 12.6, 1.1],
      ['crate-barrel', -11.6, 12.4, 1.2], ['crate-barrel', 11.8, 9.6, 1.2],
      ['street-lamp', -4.2, 15.6, 2.6], ['street-lamp', 4.2, 15.6, 2.6],
      ['street-lamp', -4.2, 0.4, 2.6], ['street-lamp', 4.2, 0.4, 2.6],
      ['round-shrub', -12.4, 5.6, 1.5], ['round-shrub', 12.4, 5.6, 1.5],
      ['round-shrub', -12.4, 17.6, 1.5], ['round-shrub', 12.4, 17.6, 1.5],
      ['lantern-pole', -6.4, 18.6, 2.2], ['lantern-pole', 6.4, 18.6, 2.2],
      ['signpost', 2.6, 19.4, 1.7], ['banner-flag', -2.6, 19.4, 2.4]
    ];
    decor.forEach(function (d) {
      var sp = townSprite(d[0]); sp.renderOrder = 17;
      sp.scale.set(d[3] * (TOWN_RATIO[d[0]] || 0.9), d[3], 1);
      sp.position.set(d[1], R.terrainY ? R.terrainY(d[1], d[2]) : 0, d[2]);
      R.ZONE.group.add(sp);
    });
  }

  // v70.43 城鎮空白修復：townplus 只在換圖當下檢查 __QUEST__/__SHOP__，
  // 未就緒就整城不建（攤位/居民全缺）。延遲 2.5s 後仍缺攤位就自建；
  // 背景建築列（卡普拉屋/鐵匠鋪/民房/噴泉）立即補，城鎮不再空。
  function ensureTownBuildings(R) {
    var g = R.ZONE.group;
    if (!g.userData.__townSeen743) g.userData.__townSeen743 = Date.now();
    if (!g.userData.__townBld743) {
      g.userData.__townBld743 = true;
      var bld = [
        ['kapra-building', 5.6, -2.6, 4.4], ['blacksmith-forge', -5.6, -2.6, 4.0],
        ['house-wall-roof-a', -14.5, -4, 5.2], ['house-wall-roof-b', 14.5, -4, 5.2],
        ['house-wall-roof-b', -14.5, 7, 5.2], ['house-wall-roof-a', 14.5, 7, 5.2],
        ['shop-building', -13.5, 15, 4.6], ['market-stall-b', 13.5, 15, 3.6],
        ['fountain', 0, -7.5, 3.2],
        ['round-shrub', -4.5, -7.5, 1.6], ['round-shrub', 4.5, -7.5, 1.6],
        ['street-lamp', -3.2, -3.5, 2.8], ['street-lamp', 3.2, -3.5, 2.8]
      ];
      bld.forEach(function (d) {
        var sp = townSprite(d[0]); sp.renderOrder = 16;
        sp.scale.set(d[3] * (TOWN_RATIO[d[0]] || 0.9), d[3], 1);
        sp.position.set(d[1], R.terrainY ? R.terrainY(d[1], d[2]) : 0, d[2]);
        g.add(sp);
      });
    }
    if (Date.now() - g.userData.__townSeen743 < 1200 || g.userData.__stallSelf743) return;
    var has = {};
    g.traverse(function (o) {
      if (o.isSprite && (o.renderOrder === 40 || o.userData.__z85 === 'stall')) STALLS.forEach(function (st) {
        if (Math.abs(o.position.x - st.x) < 0.6 && Math.abs(o.position.z - st.z) < 0.6) has[st.art] = true;
      });
    });
    var missing = STALLS.filter(function (st) { return !has[st.art]; });
    if (!missing.length) { g.userData.__stallSelf743 = true; return; }
    g.userData.__stallSelf743 = true;
    missing.forEach(function (st) {
      var sp = townSprite(st.art); sp.userData.__z85 = 'stall'; sp.renderOrder = 100 + st.z;
      sp.scale.set(st.h * (TOWN_RATIO[st.art] || 0.9), st.h, 1);
      sp.position.set(st.x, R.terrainY ? R.terrainY(st.x, st.z) : 0, st.z);
      g.add(sp);
    });
  }
  function swapAll() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group || R.ZONE.id !== 'prontera') return 0;
    var central142 = centralActors142();
    if (!central142) try { assignFolkByRole(); } catch (e) {}
    try {
      var tp = window.__TOWNPLUS__;
      if (tp && tp.npcsRaw) tp.npcsRaw().forEach(function (n) { n.tagY = 2.4; }); // v70.54 名牌貼2.05高本體頭頂，不浮空壓頭
    } catch (e) {}
    var swapped = 0, seenOwner98 = {}, seenFunc98 = {};
    if (!central142) try { ensureBodies(R); } catch (e) {} /* v70.142 中央停補建 */
    // v70.49 中央整圖已含建築/裝飾，不再疊舊拼貼裝飾與建築列
    R.ZONE.group.traverse(function (o) {
      // v70.42 副本入口白圈過大：縮小淡化
      if (o.isMesh && o.renderOrder === 50 && Math.abs(o.position.x) < 0.6 && Math.abs(o.position.z - 16.5) < 0.6) {
        o.scale.set(0.55, 0.55, 0.55); if (o.material) o.material.opacity = 0.3; return;
      }
      // v70.42 城鎮物件換 RO 美術圖（propart 已換的 house/stall/lamp/bush 再換新城鎮圖）
      if ((o.isSprite || o.isMesh) && o.material && o.material.map && o.material.map.image && o.material.map.image.src && !o.userData.__townArt) {
        var src = o.material.map.image.src;
        var rep = null;
        if (/house1\.webp/.test(src)) rep = 'house-wall-roof-a';
        else if (/house2\.webp/.test(src)) rep = 'house-wall-roof-b';
        else if (/prop\/stall\.webp/.test(src)) rep = 'market-stall-a';
        else if (/prop\/lamp\.webp/.test(src)) rep = 'street-lamp';
        else if (/prop\/bush\.webp/.test(src)) rep = 'round-shrub';
        else if (/prop\/fountain\.webp/.test(src)) rep = 'fountain';
        else if (/prop\/tree\.webp/.test(src)) rep = 'round-shrub';
        if (rep && o.renderOrder < 18 && townTex(rep).__ready) {
          o.material.map = townTex(rep); o.material.transparent = true; o.material.needsUpdate = true;
          o.userData.__townArt = rep;
          if (o.isSprite) o.scale.x = (o.scale.x < 0 ? -1 : 1) * Math.abs(o.scale.y) * (TOWN_RATIO[rep] || 0.9);
          swapped++;
        }
      }
      if (!o.isSprite || !o.material) return;
      // 功能 NPC：renderOrder 19、固定座標
      if (o.renderOrder === 19 || o.renderOrder === 21 || o.renderOrder === 38 || o.userData.__z85 === 'npc' || o.userData.__z85 === 'plate') { // v70.14/v70.85 38=名牌已處理，仍每幀守正（舊版改38後不再進分支，轉向翻面無人修正）
        if (central142) return; /* v70.142 功能本體停守正不復活ro19,art132源頭刪重複體 */
        for (var i = 0; i < FUNC.length; i++) {
          var f = FUNC[i];
          if ((Math.abs(o.position.x - f.x) < 0.6 && Math.abs(o.position.z - f.z) < 0.6) ||
              (Math.abs(o.position.x - f.nx) < 0.6 && Math.abs(o.position.z - f.nz) < 0.6)) { // v70.54 移位後仍守
            // v70.11 名牌 sprite 與本體同 x/z、renderOrder 21，舊版把名牌
            // 也換成 NPC 圖 → 鐵匠兩倍高、名稱消失。名牌 scale.y=0.8 只守可見。
            if (Math.abs(o.scale.y) < 1.5) {
              // 名牌：正向、不鏡像、貼合頭頂（本體高3.15，舊 y=4.05 浮太高）
              lockPlate(o);
              // v70.88 R4 名牌：懸停/近距離才顯示（設定常駐時全顯示）
              o.visible = window.__R4__ ? window.__R4__.plateVisible(f.nx, f.nz) : true;
              o.material.opacity = 1;
              o.material.depthTest = false;
              o.material.rotation = 0;
              o.userData.__z85 = 'plate'; o.renderOrder = 300 + f.nz; // v70.85 名牌依z排序置頂
              o.scale.set(Math.abs(o.scale.x) || 3, Math.abs(o.scale.y) || 0.8, 1);
              if (o.center) o.center.set(0.5, 0);
              if (o.material.map) { o.material.map.repeat.set(1, 1); o.material.map.offset.set(0, 0); }
              o.position.x = f.nx; o.position.z = f.nz; // v70.54 名牌跟本體移出噴泉
              o.position.y = (R.terrainY ? R.terrainY(f.nx, f.nz) : 0) + FUNC_H + 0.16;
              return;
            }
            if (seenFunc98[f.name]) { o.visible = false; return; } // v70.98 同功能NPC只留一隻
            seenFunc98[f.name] = 1;
            rememberOrig(o); o.userData.__npcart = f.name; lockMap(o);
            if (SHEETS[f.name]) { applySheet(o, f.name, 0, false); swapped++; }
            else {
              var ft = ready(f.name);
              if (ft && o.material.map !== ft) {
                o.material.map = ft;
                o.material.needsUpdate = true;
                swapped++;
              }
            }
            // 卡普拉有名牌無身體：強制可見/不透明/關深度遮擋
            o.visible = true;
            o.material.opacity = 1;
            o.material.transparent = true;
            o.material.depthTest = true; // v70.96 功能NPC正確遮擋
            o.userData.__z85 = 'npc'; o.renderOrder = 100 + f.nz; // v70.85 依腳底z排序
            o.position.x = f.nx; o.position.z = f.nz; // v70.54 本體移出噴泉、腳踏石板路
            o.position.y = R.terrainY ? R.terrainY(f.nx, f.nz) : 0;
            if (o.center) o.center.set(0.5, 0); // v70.54 錨點腳底，全身可見不浮空/只剩腿
            // v70.11 鐵匠本體原高 3.82 已比居民 3.02 高，舊版再 x1.22 過頭。
            // 統一功能 NPC 高 3.15（略高於居民、名牌在 4.05 不被遮）。
            // v70.14 功能 NPC 正面圖不翻面：scale.x 恆正，防轉向鏡像
            if (SHEETS[f.name]) { var fh = cellH791(f.name); o.scale.set(fh, fh, 1); }
            else { var fh2 = cellH791(f.name); o.scale.set(fh2 * 0.696, fh2, 1); } // v70.91 內容高=2.05
            if (o.material.rotation) o.material.rotation = 0;
            return;
          }
        }
        return;
      }
      // v70.40 居民黑影：一片黑的根因是 folk 影子為直立 billboard 橢圓
      // sprite（renderOrder 30），且 tickFolk 不更新影子位置、clearFolk
      // 不刪影子，黑斑留在原地並逐次重建累積。直接隱藏（AI 立繪自帶
      // 地面感，不需要這塊黑）。
      if (o.renderOrder === 30 && o.isSprite) { o.visible = false; return; } // v70.97 直立影子sprite=只露腿/頭半透明碎片,隱藏
      // v70.40 攤位老闆接新圖 + 尺寸統一
      if (o.renderOrder === 39 || o.userData.__z85 === 'owner') {
        if (central142) return; /* v70.142 老闆停守正 */
        for (var oi = 0; oi < OWNERS.length; oi++) {
          var ow = OWNERS[oi];
          if (Math.abs(o.position.x - ow.x) < 0.6 && Math.abs(o.position.z - ow.z) < 1.8) {
            if (seenOwner98[ow.name]) { o.visible = false; return; } // v70.98 同老闆只留一隻,重疊碎片根因
            seenOwner98[ow.name] = 1;
            rememberOrig(o); o.userData.__npcart = ow.name; lockMap(o);
            applySheet(o, ow.name, 0, false); swapped++;
            o.visible = true; o.material.opacity = 1; o.material.depthTest = true;
            o.userData.__z85 = 'owner'; o.renderOrder = 100 + ow.z + 1.35; // v70.98 老闆在攤位南側前緣
            var oh2 = cellH791(ow.name); o.scale.set(oh2, oh2, 1); // v70.91
            o.position.x = ow.x; o.position.z = ow.z + 1.35;
            o.position.y = (R.terrainY ? R.terrainY(ow.x, ow.z) : 0);
            return;
          }
        }
        return;
      }
      // v70.40 攤位/建築縮到與人同比例，標籤高度同步下修
      if (o.renderOrder === 40 || o.userData.__z85 === 'stall') {
        o.visible = false; return; // v70.97 舊攤位/委託板/傳送門sprite與routea 3D重疊=半透明碎片/站攤棚錯覺,真隱藏
        for (var si = 0; si < STALLS.length; si++) {
          var st = STALLS[si];
          if (Math.abs(o.position.x - st.x) < 0.6 && Math.abs(o.position.z - st.z) < 0.6) {
            if (st.art) {
              var tt = townTex(st.art);
              if (tt.__ready && o.material.map !== tt) { o.material.map = tt; o.material.needsUpdate = true; }
              o.scale.set(st.h * (TOWN_RATIO[st.art] || 0.9), st.h, 1);
            } else o.scale.set(st.h * (2.35 / 3.82), st.h, 1);
            o.visible = true; o.material.opacity = 1; o.material.depthTest = true;
            o.userData.__z85 = 'stall'; o.renderOrder = 100 + st.z; // v70.85 依腳底z排序
            return;
          }
        }
        return;
      }
      // 居民/衛兵：renderOrder 36，依身高分組分配變體
      if (o.renderOrder === 36 || o.userData.__z85 === 'folk') {
        if (central142) return; /* v70.142 居民停守正 */
        if (o.userData.__npcartRole) return; // v70.13 已依角色分配
        var key = Math.abs(o.scale.y).toFixed(2);
        var list = VARIANTS[key];
        if (!list) return;
        if (o.userData.__npcart) {
          var assigned = o.userData.__npcart;
          if (assigned !== 'orig') {
            var at = ready(assigned);
            if (at && o.material.map !== at) {
              o.material.map = at;
              o.material.needsUpdate = true;
            }
          }
          // v70.91 舊分組路徑也守內容高=2.05（舊格高2.56~3.10過大）
          var lh = cellH791(assigned === 'orig' ? ({'2.56':'girl','2.94':'elder','3.10':'guard'}[key] || 'woman') : assigned);
          o.scale.set((o.scale.x < 0 ? -1 : 1) * lh * 0.696, lh, 1);
          o.visible = true; o.material.opacity = 1; o.material.depthTest = true;
          return;
        }
        var idx = counters[key] || 0;
        counters[key] = idx + 1;
        var name = list[idx % list.length];
        o.userData.__npcart = name || 'orig'; // v70.12 先分配鎖定，圖載入後補換
        npcTint787(o, name);
        lockMap(o);
        o.visible = true; o.material.opacity = 1; o.material.depthTest = true;
        if (name) {
          var sign = o.scale.x < 0 ? -1 : 1;
          var nt = ready(name);
          if (nt) { o.material.map = nt; o.material.needsUpdate = true; }
          else tex(name);
          var lh2 = cellH791(name); o.scale.set(sign * lh2 * 0.696, lh2, 1); // v70.91
          swapped++;
        }
      }
    });
    return swapped;
  }

  function patch() {
    var R = window.__RO3__;
    if (!R || typeof R.buildZone !== 'function' || R.__npcart) return false;
    var orig = R.buildZone;
    R.buildZone = function (id, opts) {
      if (id === 'prontera') counters = {}; // v70.11 重建居民重新分配，避免偏移重複
      var r = orig.call(this, id, opts);
      // NPC/居民為非同步建立，延遲多次補換
      [300, 900, 1800, 3200].forEach(function (ms) {
        setTimeout(function () { try { swapAll(); } catch (e) {} }, ms);
      });
      return r;
    };
    R.__npcart = true;
    [300, 1200].forEach(function (ms) {
      setTimeout(function () { try { swapAll(); } catch (e) {} }, ms);
    });
    return true;
  }
  if (!patch()) {
    var iv = setInterval(function () {
      if (patch()) clearInterval(iv); // __RO3__ 進世界才建立，長期守候
    }, 250);
  }

  ['valkyrie','guard2','kafra','smith','elaine','merchant','elder','boy','woman','man'].forEach(function(n){ try{tex(n);}catch(e){} }); // v70.45 fallback 本體預載
  Object.keys(SHEETS).forEach(function(n){ try{sheetImg(n);}catch(e){} });
  // v70.45 建築主圖立即預載（城鎮不空白），裝飾小圖 idle 再載
  ['kapra-building','blacksmith-forge','house-wall-roof-a','house-wall-roof-b','shop-building',
   'market-stall-a','market-stall-b','notice-board','dungeon-portal','fountain']
    .forEach(function(n){ try{townTex(n);}catch(e){} });
  var preloadTown = function(){ Object.keys(TOWN_RATIO).forEach(function(n){ try{townTex(n);}catch(e){} }); };
  if (window.requestIdleCallback) requestIdleCallback(preloadTown, { timeout: 5000 }); else setTimeout(preloadTown, 3000);
  setInterval(function () { try { swapAll(); } catch (e) {} }, 1000);
  // 走路覆寫貼圖每 190ms 切換，用 rAF 守住已分配變體（只在 prontera）
  var __lastSwap = 0;
  (function guardLoop() {
    requestAnimationFrame(guardLoop);
    var now = Date.now();
    if (now - __lastSwap < 160) return;
    __lastSwap = now;
    // v70.45 只做輕量幀動畫；全場 traverse 的 swapAll 改走 1 秒 interval，
    // 舊版每 160ms 全場 traverse + visfix 每幀，雲端 CPU 被餓死貼圖不上傳
    try { animTick(); } catch (e) {}
  })();
  window.__NPCART__ = { version: '70.142', swapAll: swapAll, applySheet: applySheet, centralActors142: centralActors142 };
})();
