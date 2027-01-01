/* =========================================================================
   GEFFEN · 吉芬城（v70.79 地面整張重做，獨立模組）
   - 盤點：原遊戲只有吉芬魔法森林 gef_fild07（野外 Lv.30~60），
     無吉芬城地圖；普隆德拉中央為整圖路徑（townrebuild），本城
     比照 B 線（b1line）以模組注入新地圖，不改 app 本體。
   - 素材：物件 15 件（洋紅底去背轉 assets/prop/geffen/*.webp，
     母檔未重壓、顯示縮放與圖檔分開）。拒絕程序圖。
   - v70.79 地面整張重做：毛毛複檢 v70.77 地面拼貼硬接縫未過，
     改比照南門/中央整圖作法——一張 2048 AI 生圖整圖地面
     （assets/map/geffen_full.webp，中央圓形廣場符文陣對齊噴泉
     (0,-3)、南北大道對齊街燈 x=±5、南端法陣對齊傳送 (0,38)），
     96 寬置於 150 平面、邊緣同色淡出，無第二平面、無接縫。
     舊拼貼真刪：ground-main 平鋪（mapart geffen 引用＋圖檔）、
     廣場磚/草地貼片（貼片函式＋圖檔）全刪，app buildGround
     對 geffen 源頭 return，冷載入無舊圖可冒。
   - 舊層不疊：props:'geffen' 使 app buildProps / WORLD2 DECOR
     無對應分支（不生成程序拼貼）；wildart 已排除 geffen
     （野外拼貼/蝴蝶不進城）；傳送程序圖隱藏，改用
     teleport-circle 生圖平貼。冷載入只有生圖地面＋生圖物件。
   - 功能：安全城（無怪、世界王不刷）、南門傳送回魔法森林、
     森林北側新增入城傳送、世界地圖節點、5 位 NPC 本體＋
     名牌＋點按台詞（功能面板仍在普隆德拉，本樣張不搬）。
   - 樣張界線：只吉芬一城；斐揚/夢羅克通過後同法套用。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__GEFFEN__) return;
  var V = '?v=795'; // v70.91 NPC同高

  var MAP = {
    id: 'geffen', cn: '吉芬城', sub: '魔法之都・安全城鎮',
    sky: 0xbcd2f2, fog: [0xd6e2f5, 0.0045], ground: 'none', rep: 1,
    terrain: null, props: 'geffen', bound: 44, music: 'field',
    safe: true, lv: [1, 99], tier: 0, spawnAt: [0, 26],
    spawns: [],
    portals: [{ to: 'gef_fild07', x: 0, z: 38, label: '吉芬魔法森林' }]
  };

  /* 物件佈置 [圖, x, z, 高, 碰撞半徑(0=無)]
     中央廣場噴泉、北側法師塔地標、東西街道商店、南側石拱門；
     中央通道 |x|<3.4 與出生點 (0,26) 周邊不放碰撞。 */
  var PROPS = [
    ['mage-tower', 0, -31, 20, 2.6],
    ['library', -16, -25, 9, 3.2], ['magic-shop', 16, -25, 8.5, 3.2],
    ['potion-shop', -27, -9, 8.5, 3.2], ['library', 27, -9, 9, 3.2],
    ['magic-shop', -27, 9, 8.5, 3.2], ['potion-shop', 27, 9, 8.5, 3.2], // v70.85 碰撞貼建築寬，玩家不站屋頂/遮陽棚
    ['fountain', 0, -3, 5.5, 2.5],
    ['stone-arch', 0, 33, 7.5, 0],
    ['magic-tree', -13, -14, 6.5, 1.2], ['magic-tree', 13, -14, 6.5, 1.2],
    ['magic-tree', -20, 20, 6.5, 1.2], ['magic-tree', 20, 20, 6.5, 1.2],
    ['magic-tree', -34, -24, 7, 1.2], ['magic-tree', 34, -24, 7, 1.2],
    ['crystal-cluster', -6, -27, 3.2, 1.0], ['crystal-cluster', 6, -27, 3.2, 1.0],
    ['crystal-cluster', -33, 2, 3.2, 1.0], ['crystal-cluster', 33, 2, 3.2, 1.0],
    ['banner-flag', -4.5, -24, 4.5, 0.35], ['banner-flag', 4.5, -24, 4.5, 0.35],
    ['street-lamp', -5, 22, 3.6, 0.35], ['street-lamp', 5, 22, 3.6, 0.35],
    ['street-lamp', -5, 12, 3.6, 0.35], ['street-lamp', 5, 12, 3.6, 0.35],
    ['street-lamp', -5, 2, 3.6, 0.35], ['street-lamp', 5, 2, 3.6, 0.35],
    ['street-lamp', -5, -12, 3.6, 0.35], ['street-lamp', 5, -12, 3.6, 0.35],
    ['street-lamp', -5, -20, 3.6, 0.35], ['street-lamp', 5, -20, 3.6, 0.35],
    ['bench', -7, 4, 1.6, 0.5], ['bench', 7, 4, 1.6, 0.5],
    ['bench', -7, -9, 1.6, 0.5], ['bench', 7, -9, 1.6, 0.5],
    ['flower-pot', -4, 6, 1.5, 0.45], ['flower-pot', 4, 6, 1.5, 0.45],
    ['flower-pot', -4, -8, 1.5, 0.45], ['flower-pot', 4, -8, 1.5, 0.45],
    ['signpost', 3.2, 27, 2.6, 0.4],
    ['wooden-fence', -14, 34, 2.2, 1.4], ['wooden-fence', 14, 34, 2.2, 1.4],
    ['wooden-fence', -26, 30, 2.2, 1.4], ['wooden-fence', 26, 30, 2.2, 1.4]
  ];

  /* NPC [圖, 名牌, x, z, 台詞] v70.91 內容高=玩家2.05，格高=2.05/佔比 */
  var NPCS = [
    ['guard', '吉芬守衛', 3.6, 30, '吉芬守衛：歡迎來到魔法之都，法師塔就在城北。'],
    ['elder', '魔法長老', -4.5, 3, '魔法長老：噴泉的水映著星光，今晚的魔力很充沛。'],
    ['merchant', '道具商人', 12, -17, '道具商人：魔法道具應有盡有，買賣請到普隆德拉市集。'],
    ['woman', '吉芬居民', 6.5, 9, '吉芬居民：圖書館在西北邊，別在裡面施放火球術喔。'],
    ['man', '見習法師', -8, 15, '見習法師：我正在練習咒語，總有一天要登上法師塔。']
  ];

  var texCache = {};
  function tex(path) {
    if (texCache[path]) return texCache[path];
    var img = new Image(); img.decoding = 'async';
    try { img.fetchPriority = 'low'; } catch (e) {} /* v70.335 非關鍵NPC圖低優先不擋載入 */
    var t = new THREE.Texture(img);
    t.anisotropy = 4;
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    img.onload = function () { t.needsUpdate = true; };
    img.src = path + V;
    texCache[path] = t;
    return t;
  }
  function fitWidth(sp, h) {
    var img = sp.material.map.image;
    var fix = function () {
      if (img.naturalWidth) sp.scale.x = h * img.naturalWidth / img.naturalHeight;
    };
    if (img.complete && img.naturalWidth) fix();
    else img.addEventListener('load', fix);
  }
  function labelSprite(text) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 96;
    var g = c.getContext('2d');
    g.fillStyle = 'rgba(18,28,52,0.72)';
    g.beginPath(); g.roundRect(96, 18, 320, 60, 22); g.fill();
    g.strokeStyle = 'rgba(150,200,255,0.9)'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#eaf4ff'; g.font = 'bold 36px "Microsoft YaHei",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 50);
    var t = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: t, transparent: true, depthWrite: false
    }));
    sp.center.set(0.5, 0); sp.scale.set(3.2, 0.6, 1); sp.renderOrder = 18;
    return sp;
  }
  function toast(txt) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = txt; el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('on'); }, 2800);
  }

  function injectMap() {
    var R = window.__RO3__;
    if (!R || !R.WORLD_MAPS) return false;
    if (!R.WORLD_MAPS.geffen) R.WORLD_MAPS.geffen = MAP;
    var W2 = window.__WORLD2__;
    if (W2 && W2.MAPS && !W2.MAPS.geffen) W2.MAPS.geffen = MAP;
    var f = R.WORLD_MAPS.gef_fild07;
    if (f && !f.portals.some(function (p) { return p.to === 'geffen'; })) {
      f.portals.push({ to: 'geffen', x: -20, z: -38, label: '吉芬城' });
    }
    var c = document.querySelector('#wmap .wm-canvas');
    if (c && !c.querySelector('[data-map="geffen"]')) {
      var b = document.createElement('button');
      b.className = 'wm-node t0'; b.dataset.map = 'geffen';
      b.style.cssText = 'left:22%;top:18%';
      b.innerHTML = '<b>吉芬城</b><em>魔法之都</em>';
      b.onclick = function () {
        R.warpTo('geffen');
        document.getElementById('wmap').classList.remove('on');
      };
      c.appendChild(b);
    }
    return true;
  }

  /* 整圖地面（比照 townrebuild）：150 平面＋96 寬整圖置中
     (0,-3)，邊緣淡出到同色，無拼貼、無第二平面 */
  var groundImg = null, groundTex = null, groundPlane = null;
  function fullGround(R) {
    if (!groundImg) {
      groundImg = new Image(); groundImg.decoding = 'async';
      groundImg.__tries = 0;
      groundImg.onerror = function () {
        if (++groundImg.__tries < 12) setTimeout(function () {
          groundImg.src = 'assets/map/geffen_full.webp' + V + '&rt=' + groundImg.__tries;
        }, 800 * groundImg.__tries);
      };
      groundImg.src = 'assets/map/geffen_full.webp' + V;
    }
    if (!groundPlane || !groundPlane.parent) {
      groundPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(150, 150),
        new THREE.MeshBasicMaterial({ color: 0x66784f, side: THREE.DoubleSide })
      );
      groundPlane.rotation.x = -Math.PI / 2;
      groundPlane.position.set(0, 0, -3);
      groundPlane.renderOrder = 0;
      groundPlane.frustumCulled = false;
      groundPlane.userData = { geffenProp: 'groundfull' };
      R.ZONE.group.add(groundPlane);
    }
    if (!groundTex && groundImg.complete && groundImg.naturalWidth > 1) {
      try {
        var S = 2048, c = document.createElement('canvas');
        c.width = S; c.height = S;
        var g = c.getContext('2d');
        g.fillStyle = '#66784f'; g.fillRect(0, 0, S, S);
        var iw = S * 96 / 150, ix = (S - iw) / 2;
        /* v70.84 移除鏡像延伸（同 townrebuild）：相機全夾制後視野
           不越整圖；整圖外以邊緣像素延伸填滿（無對稱倒影），
           遠處漸淡到同色，僅供震動/過渡幀保險 */
        var ex = ix + iw, gw = groundImg.naturalWidth, gh = groundImg.naturalHeight;
        g.drawImage(groundImg, 0, 0, 1, gh, 0, ix, ix, iw);
        g.drawImage(groundImg, gw - 1, 0, 1, gh, ex, ix, S - ex, iw);
        g.drawImage(groundImg, 0, 0, gw, 1, ix, 0, iw, ix);
        g.drawImage(groundImg, 0, gh - 1, gw, 1, ix, ex, iw, S - ex);
        g.drawImage(groundImg, 0, 0, 1, 1, 0, 0, ix, ix);
        g.drawImage(groundImg, gw - 1, 0, 1, 1, ex, 0, S - ex, ix);
        g.drawImage(groundImg, 0, gh - 1, 1, 1, 0, ex, ix, S - ex);
        g.drawImage(groundImg, gw - 1, gh - 1, 1, 1, ex, ex, S - ex, S - ex);
        g.drawImage(groundImg, ix, ix, iw, iw);
        [[ix + iw, 0, S, 0], [ix, 0, 0, 0], [0, ix + iw, 0, S], [0, ix, 0, 0]].forEach(function (f) {
          var gr = g.createLinearGradient(f[0], f[1], f[2], f[3]);
          gr.addColorStop(0, 'rgba(102,120,79,0)');
          gr.addColorStop(1, 'rgba(102,120,79,0.55)');
          g.fillStyle = gr; g.fillRect(0, 0, S, S);
        });
        groundTex = new THREE.CanvasTexture(c);
        groundTex.wrapS = groundTex.wrapT = THREE.ClampToEdgeWrapping;
        groundTex.anisotropy = 8; groundTex.generateMipmaps = true; /* v70.187 開 mipmaps 修地面糊/閃爍 */
        groundTex.minFilter = THREE.LinearMipmapLinearFilter;
        groundTex.magFilter = THREE.LinearFilter;
        if (THREE.SRGBColorSpace) groundTex.colorSpace = THREE.SRGBColorSpace;
      } catch (err) { groundTex = null; }
    }
    if (groundTex && groundPlane.material.map !== groundTex) {
      groundPlane.material.map = groundTex;
      groundPlane.material.color.setHex(0xffffff);
      groundPlane.material.needsUpdate = true;
    }
  }

  var _shadowTex = null;
  function shadowTex() {
    if (_shadowTex) return _shadowTex;
    var c = document.createElement('canvas'); c.width = 128; c.height = 64;
    var g = c.getContext('2d');
    var rg = g.createRadialGradient(64, 32, 2, 64, 32, 62);
    rg.addColorStop(0, 'rgba(30,40,25,0.45)');
    rg.addColorStop(0.6, 'rgba(30,40,25,0.22)');
    rg.addColorStop(1, 'rgba(30,40,25,0)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(64, 32, 62, 30, 0, 0, 6.29); g.fill();
    _shadowTex = new THREE.CanvasTexture(c);
    _shadowTex.minFilter = THREE.LinearFilter; _shadowTex.magFilter = THREE.LinearFilter;
    _shadowTex.generateMipmaps = false;
    return _shadowTex;
  }

  /* v70.86 素材寬高比（alpha bbox 實測）與 footprint：
     建築依視覺寬給矩形（圓半徑 3.2+玩家0.5=3.7 < 商店半寬4.1，
     邊角仍可站上遮陽棚）；噴泉橢圓；樹只擋樹幹（樹冠可走下）；
     拱門兩門柱矩形、中央通道 |x|<1.4 暢通。 */
  var ASPECT = {
    'mage-tower': 0.667, 'library': 0.766, 'magic-shop': 0.957,
    'potion-shop': 0.971, 'fountain': 0.840, 'stone-arch': 0.826,
    'magic-tree': 1.014, 'crystal-cluster': 0.810, 'banner-flag': 0.365,
    'street-lamp': 0.309, 'bench': 1.176, 'flower-pot': 1.016,
    'signpost': 0.699, 'wooden-fence': 1.664
  };
  function propFootprint(p) {
    var name = p[0], x = p[1], z = p[2], h = p[3];
    var w = h * (ASPECT[name] || 0.8);
    if (name === 'fountain') return { ellipse: 1, x: x, z: z, rx: w / 2 + 0.35, rz: w * 0.34, geffen: 1, key: 'fountain' };
    if (name === 'mage-tower' || name === 'library' || name === 'magic-shop' || name === 'potion-shop') {
      var hw = w / 2 * 0.94, hd = Math.max(1.15, w * 0.20);
      return { rect: 1, x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, x: x, z: z, geffen: 1, key: name + '@' + x + ',' + z };
    }
    if (name === 'stone-arch') return null; // 門柱另加
    if (!p[4]) return null;
    return { x: x, z: z, r: p[4], geffen: 1, key: name + '@' + x + ',' + z };
  }
  /* v70.86 碰撞補齊與物件建立解耦：舊版 decorate 見 props 已存在
     就 return，碰撞只在第一次建物件時 push；之後 buildZone 清空
     colliders 而 props 還在 group 時，碰撞永遠補不回來（吉芬
     建築/噴泉擋不住的時序根因）。改每次 decorate 都核對補齊。 */
  function ensureColliders(R) {
    if (!R.ZONE.colliders) R.ZONE.colliders = [];
    var cs = R.ZONE.colliders;
    var want = [];
    PROPS.forEach(function (p) { var f = propFootprint(p); if (f) want.push(f); });
    want.push({ rect: 1, x0: -3.65, x1: -1.9, z0: 31.7, z1: 34.3, x: -2.78, z: 33, geffen: 1, key: 'arch-l' });
    want.push({ rect: 1, x0: 1.9, x1: 3.65, z0: 31.7, z1: 34.3, x: 2.78, z: 33, geffen: 1, key: 'arch-r' });
    NPCS.forEach(function (n) {
      want.push({ x: n[2], z: n[3], r: 0.55, geffen: 1, key: 'npc@' + n[2] + ',' + n[3] });
    });
    want.forEach(function (f) {
      if (!cs.some(function (c) { return c.geffen && c.key === f.key; })) cs.push(f);
    });
    // 落點/存檔若在 footprint 內，推出到外緣（出生 (0,26) 不受影響）
    if (R.player && R.resolveColliders && R.pointBlocked &&
        R.pointBlocked(R.player.pos.x, R.player.pos.z, 0.5)) {
      R.resolveColliders(R.player.pos, 0.5, null, R.player.pos.x, R.player.pos.z + 1);
    }
  }

  function decorate() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || R.ZONE.id !== 'geffen' || !R.ZONE.group) return;
    fullGround(R);
    var found = false;
    R.ZONE.group.children.forEach(function (o) {
      if (o.userData && o.userData.geffenProp && o.userData.geffenProp !== 'groundfull') found = true;
    });
    ensureColliders(R); // v70.86 props 已存在也要補碰撞
    if (found) return;

    PROPS.forEach(function (p) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex('assets/prop/geffen/' + p[0] + '.webp'),
        transparent: true, depthWrite: false, alphaTest: 0.08 // v70.85 切去背光暈 fringe
      }));
      sp.center.set(0.5, 0);
      sp.scale.set(p[3], p[3], 1);
      /* v70.86 落地：拱門底邊 alpha 漸淡（底部 5% 幾乎透明）+
         影寬只有圖寬 62%、門柱在影外，看起來浮空。拱門下沉
         0.22、其餘建築下沉 0.08，影寬改貼視覺寬（見下）。 */
      sp.position.set(p[1], p[0] === 'stone-arch' ? -0.22 : -0.08, p[2]);
      sp.renderOrder = 100 + p[2]; // v70.85 依腳底z排序，玩家在拱門/建築後被遮、在前遮擋
      sp.userData = { geffenProp: p[0] };
      fitWidth(sp, p[3]);
      R.ZONE.group.add(sp);
      /* v70.85 腳下軟影落地（建築貼廣場草地不再浮貼/光 streak） */
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.55),
        new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, opacity: 0.85, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.renderOrder = 1;
      sh.position.set(p[1], 0.04, p[2]);
      var shadowW = Math.max(1.2, p[3] * (ASPECT[p[0]] || 0.8) * 1.04);
      sh.scale.set(shadowW, shadowW, 1); // v70.86 影貼視覺寬，門柱/牆角都有接觸影
      sh.userData = { geffenProp: 'shadow' };
      R.ZONE.group.add(sh);
    });
    /* 石拱門門柱碰撞由 ensureColliders 統一補齊（通道 |x|<1.4） */

    NPCS.forEach(function (n) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex('assets/char/npc/' + n[0] + '.webp'),
        transparent: true, depthWrite: false, alphaTest: 0.08
      }));
      sp.center.set(0.5, 0);
      var gr791 = { guard: 0.966, elder: 0.951, merchant: 0.951, woman: 0.951, man: 0.951 }[n[0]] || 0.951;
      var gh791 = 2.05 / gr791;
      sp.scale.set(gh791 * 512 / 736, gh791, 1);
      sp.position.set(n[2], 0, n[3]);
      sp.renderOrder = 100 + n[3]; // v70.85 依腳底z排序
      var nsh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.85),
        new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, opacity: 0.85, depthWrite: false }));
      nsh.rotation.x = -Math.PI / 2; nsh.renderOrder = 1;
      nsh.position.set(n[2], 0.04, n[3]);
      nsh.userData = { geffenProp: 'shadow' };
      R.ZONE.group.add(nsh);
      sp.userData = { geffenProp: 'npc:' + n[1] };
      R.ZONE.group.add(sp);
      var tag = labelSprite(n[1]);
      tag.position.set(n[2], 2.24, n[3]); tag.renderOrder = 300 + n[3]; // v70.91 名牌貼頭頂
      tag.userData = { geffenProp: 'npctag:' + n[1] };
      R.ZONE.group.add(tag);
    });

    /* 傳送：隱藏程序圖，改生圖傳送圈平貼＋文字牌 */
    (R.ZONE.portals || []).forEach(function (pt) {
      if (pt.sprite) pt.sprite.visible = false;
      if (pt.ring) pt.ring.visible = false;
      var m = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 6),
        new THREE.MeshBasicMaterial({
          map: tex('assets/prop/geffen/teleport-circle.webp'),
          transparent: true, depthWrite: false
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(pt.x, 0.06, pt.z);
      m.renderOrder = 2;
      m.userData = { geffenProp: 'teleport-circle' };
      R.ZONE.group.add(m);
      var tag = labelSprite(pt.label || '吉芬魔法森林');
      tag.scale.set(4.4, 0.83, 1);
      tag.position.set(pt.x, 3.2, pt.z);
      tag.userData = { geffenProp: 'portaltag' };
      R.ZONE.group.add(tag);
    });
  }

  /* 森林入城傳送文字牌（功能傳送由 app portals 建立） */
  function forestLabel() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || R.ZONE.id !== 'gef_fild07' || !R.ZONE.group) return;
    var found = false;
    R.ZONE.group.children.forEach(function (o) {
      if (o.userData && o.userData.geffenProp === 'forestlabel') found = true;
    });
    if (found) return;
    var tag = labelSprite('吉芬城');
    tag.scale.set(4.4, 0.83, 1);
    tag.position.set(-20, R.terrainY(-20, -38) + 3.2, -38);
    tag.userData = { geffenProp: 'forestlabel' };
    R.ZONE.group.add(tag);
  }

  /* NPC 點按台詞（capture 攔截，不觸發點地移動） */
  window.addEventListener('pointerdown', function (e) {
    var R = window.__RO3__;
    if (!R || !R.ZONE || R.ZONE.id !== 'geffen' || !R.toScreen) return;
    for (var i = 0; i < NPCS.length; i++) {
      var s = R.toScreen(NPCS[i][2], 1.1, NPCS[i][3]);
      if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 46) {
        e.stopPropagation(); e.preventDefault();
        toast(NPCS[i][4]);
        return;
      }
    }
  }, true);

  function wrapBuild() {
    var R = window.__RO3__;
    if (!R || typeof R.buildZone !== 'function' || R.__geffenbuild) return;
    var orig = R.buildZone;
    R.buildZone = function (id, opts) {
      injectMap();
      var r = orig.call(this, id, opts);
      try { decorate(); forestLabel(); } catch (err) {}
      return r;
    };
    R.__geffenbuild = true;
  }

  setInterval(function () {
    injectMap(); wrapBuild(); decorate(); forestLabel();
  }, 500);

  window.__GEFFEN__ = { map: MAP, props: PROPS, npcs: NPCS, version: '70.79' };
})();
