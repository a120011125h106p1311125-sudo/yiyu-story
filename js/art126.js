/* v70.126 美術優化第一層＋第二層樣張（毛毛正式轉達，楊城市「美術優化一輪」）
   第一層：深度遮擋/接觸陰影/傳送橢圓/UI收合/霧幕/傷害數字/小地圖去黑盤。
   第二層樣張（可回退，window.__ART126__.enabled=false 即停用樣張接入）：
   中央一棟+噴泉+樹+攤+燈同框、prt_fild08 路邊一段、波利RO化、NPC三類。
   樣張圖為 AI 生圖母檔裁切（assets/sample126-masters/ 母檔、assets/sample126/ 衍生）。
   pitch 只提供樣張區參數對照（__ART126__.pitchSample），不全圖套用。 */
(function () {
'use strict';
if (window.__ART126__) return;
var V = '?v=826';
var enabled = true;
var texCache = {};
function tex(path) {
  if (!texCache[path]) {
    var t = new THREE.TextureLoader().load(path + V);
    t.anisotropy = 16; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    texCache[path] = t;
  }
  return texCache[path];
}
/* ---- 統一接觸陰影（柔和橢圓，錨腳底） ---- */
var shadowTex = null;
function makeShadow(w, d, opacity) {
  if (!shadowTex) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(18,24,14,0.55)');
    gr.addColorStop(0.62, 'rgba(18,24,14,0.30)');
    gr.addColorStop(1, 'rgba(18,24,14,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(c);
  }
  var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: opacity || 0.9, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.frustumCulled = false;
  m.userData.__art126 = 'shadow';
  return m;
}
function addShadow(parent, x, z, w, d, y) {
  var s = makeShadow(w, d);
  s.position.set(x, (y == null ? 0.06 : y), z);
  parent.add(s); return s;
}
/* ---- 樣張精靈（腳底錨點、依腳底 z 排序、正確遮擋） ---- */
function sampleSprite(parent, file, x, z, h, aspect) {
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex('assets/sample126/' + file), transparent: true, depthTest: true, depthWrite: true, alphaTest: 0.35 })); /* v70.144 道具/本體寫深度 */
  sp.center.set(0.5, 0.02);
  sp.scale.set(h * aspect, h, 1);
  sp.position.set(x, 0, z);
  sp.renderOrder = 100 + z; sp.frustumCulled = false;
  sp.userData.__art126 = 'sample'; sp.userData.__z85 = 'sample126';
  sp.userData.__npcFile = file; /* v70.135 建立時登記,不靠貼圖載入後src */
  parent.add(sp);
  addShadow(parent, x, z + 0.15, h * aspect * 0.82, h * aspect * 0.34);
  return sp;
}
function addCollider(R, key, x, z, r) {
  var cs = R.ZONE.colliders || (R.ZONE.colliders = []);
  if (!cs.some(function (c) { return c.key === key; }))
    cs.push({ x: x, z: z, r: r, __z86c: 1, key: key });
}
function addRect(R, key, x0, x1, z0, z1) {
  var cs = R.ZONE.colliders || (R.ZONE.colliders = []);
  if (!cs.some(function (c) { return c.key === key; }))
    cs.push({ rect: 1, x0: x0, x1: x1, z0: z0, z1: z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, __z86c: 1, key: key });
}
/* ---- 中央樣張：東側大道一棟+噴泉+樹+攤+燈同框（不換其他建築） ---- */
function buildCentralSample(R) {
  var g = R.ZONE.group;
  if (g.userData.__sample126) { /* v70.133 查本體:grp還在且有子物件才算建好,空殼/被刪重建 */
    var ok133 = false;
    g.traverse(function (o) { if (o.userData && o.userData.__art126 === 'central-sample' && o.children && o.children.length) ok133 = true; });
    if (ok133) return; delete g.userData.__sample126;
  }
  g.userData.__sample126 = 1;
  var grp = new THREE.Group(); grp.userData.__art126 = 'central-sample'; g.add(grp);
  // 建築立面樣張（東北空地，不擋大道/傳送/出生落點[3.6,7]）
  sampleSprite(grp, 'house.webp', 17.5, -10.5, 7.2, 568 / 669);
  addRect(R, 'sample126-house', 15.2, 19.8, -12.2, -9.4);
  // 噴泉樣張（中央噴泉東側對照位，橢圓盆+深水泡沫）
  sampleSprite(grp, 'fountain.webp', 9.5, 1.0, 3.4, 504 / 532);
  addCollider(R, 'sample126-fountain', 9.5, 1.0, 1.7);
  // 樹/攤/燈同框
  sampleSprite(grp, 'tree.webp', 13.5, -4.5, 5.2, 550 / 590);
  addCollider(R, 'sample126-tree', 13.5, -4.5, 0.7);
  sampleSprite(grp, 'stall.webp', 13.0, 5.5, 3.6, 527 / 605);
  addRect(R, 'sample126-stall', 11.8, 14.2, 4.6, 5.9);
  sampleSprite(grp, 'lamp.webp', 10.8, 7.5, 3.4, 223 / 573);
  addCollider(R, 'sample126-lamp', 10.8, 7.5, 0.35);
  // v70.135 中央守衛只留巡邏一套:樣張守衛改路牌裝飾,不再兩套錯配
  sampleSprite(grp, 'signpost.webp', 11.0, 10.5, 2.6, 320 / 465);
  addCollider(R, 'sample126-sign2', 11.0, 10.5, 0.35);
  sampleSprite(grp, 'maid.webp', 9.2, 15.8, 2.05, 361 / 728); /* v70.146 移出東邊緣x<=9.5不被UI切,離lamp(5.2,14)/cart(13.5,17.5)>=3.9 */
  sampleSprite(grp, 'blacksmith.webp', 9.4, 10.8, 2.05, 373 / 743); /* v70.146 移出東邊緣x<=9.5,離sign(11,10.5)>=1.6/lamp(10.8,7.5)>=3.5 */
}
/* ---- 野外樣張：prt_fild08 磚路東側一段成簇物件+地面打散 ---- */
function buildWildSample(R) {
  var g = R.ZONE.group;
  if (g.userData.__sample126w) { /* v70.133 查本體:grp還在且有子物件才算建好,空殼/被刪重建 */
    var ok133 = false;
    g.traverse(function (o) { if (o.userData && o.userData.__art126 === 'wild-sample' && o.children && o.children.length) ok133 = true; });
    if (ok133) return; delete g.userData.__sample126w;
  }
  g.userData.__sample126w = 1;
  var grp = new THREE.Group(); grp.userData.__art126 = 'wild-sample'; g.add(grp);
  sampleSprite(grp, 'wtree.webp', 9.5, -2.0, 5.6, 559 / 647);
  addCollider(R, 'sample126-wtree', 9.5, -2.0, 0.8);
  sampleSprite(grp, 'boulder.webp', 12.5, 1.5, 2.2, 410 / 334);
  addCollider(R, 'sample126-boulder', 12.5, 1.5, 1.1);
  sampleSprite(grp, 'signpost.webp', 6.2, 3.5, 2.6, 320 / 465);
  addCollider(R, 'sample126-sign', 6.2, 3.5, 0.35);
  sampleSprite(grp, 'fence.webp', 10.5, 5.5, 2.0, 456 / 368);
  addRect(R, 'sample126-fence', 9.2, 11.8, 5.1, 5.9);
  sampleSprite(grp, 'bush.webp', 13.5, 6.5, 2.0, 481 / 381);
  addCollider(R, 'sample126-bush', 13.5, 6.5, 0.9);
  // 地面打散：草叢花石貼地（低 renderOrder、不擋路）
  [['grass1.webp', 7.5, 0.5, 1.1, 308 / 254], ['grass2.webp', 11.0, 3.2, 1.0, 261 / 241],
   ['grass3.webp', 8.2, 7.5, 0.9, 256 / 239], ['grass4.webp', 14.5, 3.8, 0.8, 234 / 123],
   ['stone1.webp', 6.8, -3.5, 0.8, 161 / 157], ['stonepair.webp', 14.0, -1.0, 0.9, 199 / 171],
   ['flatstone.webp', 5.6, 6.2, 0.7, 221 / 127]].forEach(function (it) {
    var sp = sampleSprite(grp, it[0], it[1], it[2], it[3], it[4]);
    sp.renderOrder = 6; // 貼地打散，不遮角色
  });
  // 土肩過渡：路東側半透明土色帶（顯示層，不改碰撞）
  var dirt = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 16),
    new THREE.MeshBasicMaterial({ color: 0x9a7a4e, transparent: true, opacity: 0.28, depthWrite: false }));
  dirt.rotation.x = -Math.PI / 2; dirt.position.set(4.9, 0.045, 2.0);
  dirt.renderOrder = 5; dirt.userData.__art126 = 'dirt-shoulder'; grp.add(dirt);
}
/* ---- 波利 RO 化樣張：換 poring 本體貼圖來源（果凍壓縮伸展） ---- */
var poringTex = null;
function poringSample(R) {
  if (!poringTex) poringTex = tex('assets/sample126/poring_sheet.webp');
  ((R.G && R.G.monsters) || []).forEach(function (m) {
    if (!m || m.dead || !m.sprite) return;
    var kind = m.kind || m.id || (m.def && m.def.id) || '';
    if (!/poring/i.test(String(kind)) || /xporing|seaporing/i.test(String(kind))) return;
    var sp = m.sprite;
    if (sp.userData.__poring126) {
      // 果凍壓縮伸展：依移動/受擊相位縮放（不改碰撞/數值）
      var t = performance.now() / 1000;
      var moving = m.pos && sp.userData.__lastPos &&
        Math.hypot(m.pos.x - sp.userData.__lastPos.x, m.pos.z - sp.userData.__lastPos.z) > 0.001;
      var ph = moving ? Math.sin(t * 9 + (m.seed126 || 0)) : Math.sin(t * 3.2 + (m.seed126 || 0)) * 0.4;
      var base = sp.userData.__baseScale126;
      if (base) sp.scale.set(base.x * (1 - ph * 0.10), base.y * (1 + ph * 0.13), 1);
      sp.userData.__lastPos = { x: m.pos.x, z: m.pos.z };
      return;
    }
    // 首次：記錄原貼圖可回退，換樣張 sheet 單幀（idle 第一格）
    sp.userData.__poring126 = 1;
    sp.userData.__origMap126 = sp.material.map;
    m.seed126 = Math.random() * 6.28;
    var t2 = poringTex.clone(); t2.needsUpdate = true;
    t2.repeat.set(0.25, 0.25); t2.offset.set(0, 0.75);
    sp.material.map = t2; sp.material.needsUpdate = true;
    sp.userData.__baseScale126 = { x: sp.scale.x, y: sp.scale.y };
  });
}
/* ---- 第一層：深度遮擋（腳底 z 排序）＋接觸陰影統一 ---- */
function depthAndShadow(R) {
  var central = R.ZONE.id === 'prontera';
  R.ZONE.group.traverse(function (o) {
    if (!o.isSprite || !o.visible) return;
    var tag = o.userData && o.userData.__z85;
    /* v70.138 模板NPC本體豁免:近距成對政策(art132)不被140ms覆寫打回100+z */
    if (o.userData && (o.userData.__actorBody137 || o.userData.__art132plate ||
        /^(maid|blacksmith|guard)\.webp$/.test(o.userData.__npcFile || ''))) return;
    var body = tag === 'folk' || tag === 'sample126' || o.renderOrder === 19 ||
      o.renderOrder === 36 || o.renderOrder === 39 || o.renderOrder === 40;
    var plate = tag === 'plate' || o.renderOrder === 38;
    if (body) {
      o.renderOrder = 100 + o.position.z;
      if (central && o.material) { o.material.depthTest = true; o.material.depthWrite = false; }
      // NPC/攤位等本體補接觸陰影（跟隨腳底）
      if ((tag === 'folk' || o.renderOrder === 40) && !o.userData.__shadow126 && o.parent) {
        o.userData.__shadow126 = addShadow(o.parent, o.position.x, o.position.z + 0.12,
          Math.abs(o.scale.x) * 0.72, Math.abs(o.scale.x) * 0.30);
      }
      if (o.userData.__shadow126) {
        o.userData.__shadow126.position.x = o.position.x;
        o.userData.__shadow126.position.z = o.position.z + 0.12;
        o.userData.__shadow126.visible = o.visible;
      }
    } else if (plate) {
      o.renderOrder = 300 + o.position.z;
    }
  });
  // 玩家/寵物影子統一（錨腳底、橢圓、renderOrder 4）
  var p = R.player;
  if (p && p.sprite) {
    p.sprite.renderOrder = 100 + p.pos.z;
    if (central && p.sprite.material) p.sprite.material.depthTest = true;
    if (p.shadow) {
      p.shadow.position.set(p.pos.x, p.pos.y + 0.055, p.pos.z);
      p.shadow.scale.set(1.55, 0.82, 1); p.shadow.renderOrder = 4;
      if (p.shadow.material) p.shadow.material.opacity = 0.72;
    }
  }
  var pet = window.__PET__ && window.__PET__.sprite && window.__PET__.sprite();
  if (pet && pet.visible) { /* v70.146 寵物renderOrder單一權威pet.js,此處只補影不寫排序 */
    if (!pet.userData.__shadow126 && pet.parent)
      pet.userData.__shadow126 = addShadow(pet.parent, pet.position.x, pet.position.z, 1.0, 0.45);
    if (pet.userData.__shadow126) {
      pet.userData.__shadow126.position.x = pet.position.x;
      pet.userData.__shadow126.position.z = pet.position.z + 0.1;
    }
  }
  // 怪物影子統一不透明度/排序（尺寸沿用 v70.124 波利縮小）
  ((R.G && R.G.monsters) || []).forEach(function (m) {
    if (m && m.sprite && !m.dead) m.sprite.renderOrder = 100 + m.pos.z;
    if (m && m.shadow) { m.shadow.renderOrder = 4; if (m.shadow.material) m.shadow.material.opacity = 0.68; }
  });
}
/* ---- 第一層：傳送圈統一地面投影橢圓 ---- */
function portalEllipses(R) {
  var t = performance.now() / 1000;
  (R.ZONE.portals || []).forEach(function (pt) {
    if (pt.ring) pt.ring.visible = false;          // 舊不一致圈隱藏
    if (pt.__r4circle) pt.__r4circle.visible = false;
    if (!pt.__ellipse126) {
      var grp = new THREE.Group();
      var disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40),
        new THREE.MeshBasicMaterial({ color: 0x35d6e8, transparent: true, opacity: 0.16, depthWrite: false }));
      disc.rotation.x = -Math.PI / 2;
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.0, 40),
        new THREE.MeshBasicMaterial({ color: 0x7deef7, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012;
      var ring2 = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.66, 40),
        new THREE.MeshBasicMaterial({ color: 0xd8fbff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
      ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.02;
      grp.add(disc); grp.add(ring); grp.add(ring2);
      grp.scale.set(1.75, 1, 1.12); // 地面投影橢圓（對齊斜角地面）
      grp.position.set(pt.x, 0.07, pt.z);
      grp.renderOrder = 6; grp.frustumCulled = false;
      grp.userData.__art126 = 'portal-ellipse';
      R.ZONE.group.add(grp);
      pt.__ellipse126 = grp;
    }
    var s = 1 + Math.sin(t * 2.6 + pt.x) * 0.045;
    pt.__ellipse126.scale.set(1.75 * s, 1, 1.12 * s);
    pt.__ellipse126.visible = true;
    // 招牌抬高避快捷欄
    if (pt.sprite && pt.sprite.position.y < 3.4) pt.sprite.position.y = 3.4;
  });
}
/* ---- 第一層：霧幕降覆蓋（不洗全場） ---- */
function fogTame(R) {
  if (R.scene && R.scene.fog && R.scene.fog.density != null) {
    if (R.scene.fog.density > 0.006) R.scene.fog.density = 0.006;
  }
  ['atmosTint', 'atmosGlow'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.style.maxOpacity = '';
  });
  var tint = document.getElementById('atmosTint');
  if (tint && tint.style.background) {
    var m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(tint.style.background);
    if (m && parseFloat(m[4]) > 0.30)
      tint.style.background = 'rgba(' + m[1] + ',' + m[2] + ',' + m[3] + ',0.30)';
  }
}
/* ---- 第一層：小地圖城內去黑盤（覆寫底色為 RO 淺色紙面） ---- */
function minimapPaper() {
  var mini = document.getElementById('mini');
  if (mini && !mini.classList.contains('art126-paper')) mini.classList.add('art126-paper');
}
/* ---- 第一層：UI 收合（雷達/懸賞可收合，安全邊距見 game.css） ---- */
function uiCollapse() {
  if (document.getElementById('art126UiBtn')) return;
  var btn = document.createElement('button');
  btn.id = 'art126UiBtn'; btn.type = 'button'; btn.textContent = '介面';
  btn.title = '收合/展開雷達與懸賞';
  btn.addEventListener('click', function () {
    document.body.classList.toggle('art126-ui-collapsed');
  });
  document.body.appendChild(btn);
}
var lastZone = null;
function tick() {
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.ZONE.group || window.__LOBBY_ON__) return;
  try {
    if (R.ZONE.id !== lastZone) { lastZone = R.ZONE.id; }
    depthAndShadow(R);
    portalEllipses(R);
    fogTame(R);
    minimapPaper();
    uiCollapse();
    if (enabled) {
      if (R.ZONE.id === 'prontera') buildCentralSample(R);
      if (R.ZONE.id === 'prt_fild08') { buildWildSample(R); poringSample(R); }
    }
  } catch (e) { window.__ART126_ERR__ = String(e && e.message || e); }
}
setInterval(tick, 140);
window.__ART126__ = {
  version: '70.126',
  get enabled() { return enabled; },
  set enabled(v) { enabled = !!v; },
  // pitch 樣張區參數對照（不全圖套用）：現行相機與候選 pitch 供截圖對照
  pitchSample: { current: '沿用現行 three.js 相機', candidatesDeg: [38, 42, 46],
    note: '只在中央樣張區試，楊城市看過再決定全圖套用，不換引擎' },
  samples: ['central:house/fountain/tree/stall/lamp', 'wild:prt_fild08 east strip',
    'poring:RO sheet+squash', 'npc:guard/maid/blacksmith same height 2.05']
};
})();
