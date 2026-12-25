/* =========================================================================
   GEFFEN · 吉芬城接圖樣張（v70.77，獨立模組）
   - 盤點：原遊戲只有吉芬魔法森林 gef_fild07（野外 Lv.30~60），
     無吉芬城地圖；普隆德拉中央為整圖路徑（townrebuild），本城
     比照 B 線（b1line）以模組注入新地圖，不改 app 本體。
   - 素材：既有吉芬 AI 素材 18 件（地面 3＋物件 15，洋紅底
     去背轉 assets/prop/geffen/*.webp、assets/map/geffen*.webp，
     母檔未重壓、顯示縮放與圖檔分開）。拒絕程序圖。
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
  var V = '?v=777';

  var MAP = {
    id: 'geffen', cn: '吉芬城', sub: '魔法之都・安全城鎮',
    sky: 0xbcd2f2, fog: [0xd6e2f5, 0.0045], ground: 'geffen', rep: 13,
    terrain: null, props: 'geffen', bound: 44, music: 'field',
    safe: true, lv: [1, 99], tier: 0, spawnAt: [0, 26],
    spawns: [],
    portals: [{ to: 'gef_fild07', x: 0, z: 38, label: '吉芬魔法森林' }]
  };

  /* 物件佈置 [圖, x, z, 高, 碰撞半徑(0=無)]
     中央廣場噴泉、北側法師塔地標、東西街道商店、南側石拱門；
     中央通道 |x|<3.4 與出生點 (0,26) 周邊不放碰撞。 */
  var PROPS = [
    ['mage-tower', 0, -31, 17, 2.4],
    ['library', -16, -25, 9, 2.6], ['magic-shop', 16, -25, 8.5, 2.6],
    ['potion-shop', -27, -9, 8.5, 2.6], ['library', 27, -9, 9, 2.6],
    ['magic-shop', -27, 9, 8.5, 2.6], ['potion-shop', 27, 9, 8.5, 2.6],
    ['fountain', 0, -3, 5.5, 2.5],
    ['stone-arch', 0, 33, 7.5, 0],
    ['magic-tree', -13, -14, 6.5, 1.2], ['magic-tree', 13, -14, 6.5, 1.2],
    ['magic-tree', -20, 20, 6.5, 1.2], ['magic-tree', 20, 20, 6.5, 1.2],
    ['magic-tree', -34, -24, 7, 1.2], ['magic-tree', 34, -24, 7, 1.2],
    ['crystal-cluster', -6, -27, 3.2, 1.0], ['crystal-cluster', 6, -27, 3.2, 1.0],
    ['crystal-cluster', -33, 2, 3.2, 1.0], ['crystal-cluster', 33, 2, 3.2, 1.0],
    ['banner-flag', -4.5, -24, 4.5, 0], ['banner-flag', 4.5, -24, 4.5, 0],
    ['street-lamp', -5, 22, 3.6, 0], ['street-lamp', 5, 22, 3.6, 0],
    ['street-lamp', -5, 12, 3.6, 0], ['street-lamp', 5, 12, 3.6, 0],
    ['street-lamp', -5, 2, 3.6, 0], ['street-lamp', 5, 2, 3.6, 0],
    ['street-lamp', -5, -12, 3.6, 0], ['street-lamp', 5, -12, 3.6, 0],
    ['street-lamp', -5, -20, 3.6, 0], ['street-lamp', 5, -20, 3.6, 0],
    ['bench', -7, 4, 1.6, 0], ['bench', 7, 4, 1.6, 0],
    ['bench', -7, -9, 1.6, 0], ['bench', 7, -9, 1.6, 0],
    ['flower-pot', -4, 6, 1.5, 0], ['flower-pot', 4, 6, 1.5, 0],
    ['flower-pot', -4, -8, 1.5, 0], ['flower-pot', 4, -8, 1.5, 0],
    ['signpost', 3.2, 27, 2.6, 0],
    ['wooden-fence', -14, 34, 2.2, 0], ['wooden-fence', 14, 34, 2.2, 0],
    ['wooden-fence', -26, 30, 2.2, 0], ['wooden-fence', 26, 30, 2.2, 0]
  ];

  /* NPC [圖, 名牌, x, z, 台詞] 本體高 2.2 與 Q 版角色一致 */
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
    var img = new Image();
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

  function groundPatch(R, file, x, z, size, rep, opacity) {
    var t = tex(file);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep);
    var m = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshLambertMaterial({
        map: t, transparent: opacity < 1, opacity: opacity, depthWrite: false
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.04, z);
    m.renderOrder = 1;
    m.userData = { geffenProp: 'groundpatch:' + file };
    R.ZONE.group.add(m);
  }

  function decorate() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || R.ZONE.id !== 'geffen' || !R.ZONE.group) return;
    var found = false;
    R.ZONE.group.children.forEach(function (o) {
      if (o.userData && o.userData.geffenProp) found = true;
    });
    if (found) return;

    /* 地面分區：中央廣場磚＋東西草地，底層 ground-main 全圖 */
    groundPatch(R, 'assets/map/geffen_plaza.webp', 0, -4, 46, 3, 1);
    groundPatch(R, 'assets/map/geffen_grass.webp', -30, 6, 34, 2, 0.92);
    groundPatch(R, 'assets/map/geffen_grass.webp', 30, 6, 34, 2, 0.92);

    PROPS.forEach(function (p) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex('assets/prop/geffen/' + p[0] + '.webp'),
        transparent: true, depthWrite: false
      }));
      sp.center.set(0.5, 0);
      sp.scale.set(p[3], p[3], 1);
      sp.position.set(p[1], 0, p[2]);
      sp.renderOrder = 10;
      sp.userData = { geffenProp: p[0] };
      fitWidth(sp, p[3]);
      R.ZONE.group.add(sp);
      if (p[4] && R.ZONE.colliders) {
        R.ZONE.colliders.push({ x: p[1], z: p[2], r: p[4], geffen: 1 });
      }
    });
    /* 石拱門門柱碰撞（中央通道保持暢通） */
    if (R.ZONE.colliders) {
      R.ZONE.colliders.push({ x: -3.4, z: 33, r: 0.9, geffen: 1 });
      R.ZONE.colliders.push({ x: 3.4, z: 33, r: 0.9, geffen: 1 });
    }

    NPCS.forEach(function (n) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex('assets/char/npc/' + n[0] + '.webp'),
        transparent: true, depthWrite: false
      }));
      sp.center.set(0.5, 0);
      sp.scale.set(2.2 * 512 / 736, 2.2, 1);
      sp.position.set(n[2], 0, n[3]);
      sp.renderOrder = 12;
      sp.userData = { geffenProp: 'npc:' + n[1] };
      R.ZONE.group.add(sp);
      var tag = labelSprite(n[1]);
      tag.position.set(n[2], 2.32, n[3]);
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

  window.__GEFFEN__ = { map: MAP, props: PROPS, npcs: NPCS, version: '70.77' };
})();
