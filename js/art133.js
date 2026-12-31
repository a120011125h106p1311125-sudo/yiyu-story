/* ART133 v70.133:purge 白名單救回後美術統一守正+擺放檢查
   根源:towrebuild legacyPurge 白名單缺 art126-132 標籤,名牌與
   歷輪新擺放建立後 800ms 內被刪留空殼(v70.133 已在 townrebuild
   白名單正名,南門 sprite dead 規則讓白名單優先)。
   本檔負責救回後第一次全員到齊的統一:
   - 尺寸表精確高(±3% 種子微差打散,不亂比例;NPC 精確 2.05)
   - 腳底錨 center(0.5,0.02)、暖午光 tint 全類同一光源
   - 接觸陰影:站立道具缺影補影(錨腳底),既有影守正濃度
   - renderOrder 依 z(地面打散件維持貼地 6)
   - 擺放檢查:站立道具近乎同點重疊(<0.7)者後建者確定性外移
     破疊圖;不動大道/磚路/出生/傳送淨空(外移方向離路)
   母檔不動、不用程序圖、描邊沿用母檔深棕線。可回退 enabled=false。 */
(function () {
'use strict';
if (window.__ART133__) return;
var enabled = true;
var NPC_H = 2.05;
var SIZE = {
  'house.webp': 7.2, 'house2.webp': 7.2, 'house3.webp': 7.2, 'house4.webp': 7.2,
  'tree.webp': 5.2, 'tree2.webp': 5.2, 'tree3.webp': 5.2, 'pine.webp': 5.2,
  'wtree.webp': 5.6, 'stall.webp': 3.6, 'stall2.webp': 3.6, 'stall3.webp': 3.6,
  'stall4.webp': 3.6, 'lamp.webp': 3.4, 'lamp2.webp': 3.4, 'lamp3.webp': 3.4,
  'lamp4.webp': 3.4, 'fountain.webp': 3.4, 'well.webp': 3.1,
  'guard.webp': NPC_H, 'maid.webp': NPC_H, 'blacksmith.webp': NPC_H,
  'bush.webp': 2.0, 'boulder.webp': 2.2, 'fence.webp': 2.0,
  'signpost.webp': 2.6, 'signpost2.webp': 2.55, 'bench.webp': 1.45,
  'planter.webp': 1.55, 'cart.webp': 1.85, 'crates.webp': 1.9, 'hedge.webp': 1.7
};
var TINT_PROP = [1.0, 0.98, 0.93], TINT_NPC = [1.0, 0.99, 0.95];
var ART_TAGS = ['__art126', '__art128', '__art129', '__art130', '__art131', '__art132'];
var lastInventory = null;

function hash(x, z) {
  var n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function srcFile(sp) {
  var img = sp.material && sp.material.map && sp.material.map.image;
  var src = (img && (img.src || img.currentSrc)) || '';
  var m = src.match(/\/([a-z0-9_-]+\.webp)/i);
  return m ? m[1] : '';
}
function artTag(o) {
  if (!o.userData) return null;
  for (var i = 0; i < ART_TAGS.length; i++)
    if (o.userData[ART_TAGS[i]] !== undefined) return ART_TAGS[i];
  return null;
}
var shadowTex = null;
function addShadow(parent, x, z, w, d) {
  if (!shadowTex) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(16,22,12,0.62)');
    gr.addColorStop(0.62, 'rgba(16,22,12,0.34)');
    gr.addColorStop(1, 'rgba(16,22,12,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(c);
  }
  var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true,
      opacity: 0.95, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.frustumCulled = false;
  m.position.set(x, 0.06, z); m.userData.__art133 = 'shadow';
  parent.add(m); return m;
}

function unify(R) {
  var zone = R.ZONE.id, props = [], shadows = [], counts = {};
  R.ZONE.group.traverse(function (o) {
    var tag = artTag(o);
    if (!tag) return;
    var v = o.userData[tag];
    if (v === 'shadow') { shadows.push(o); return; }
    if (!o.isSprite || v === 'nameplate' || o.userData.__art132plate) return;
    counts[tag] = (counts[tag] || 0) + 1;
    props.push(o);
  });
  var standing = [];
  props.forEach(function (o) {
    var f = srcFile(o);
    var ground = o.renderOrder <= 6 || /^(grass|stone|flatstone)/.test(f);
    var isNpc = (f === 'guard.webp' || f === 'maid.webp' || f === 'blacksmith.webp');
    if (SIZE[f]) {
      var target = SIZE[f];
      if (zone === 'prt_fild08' && /^(tree|tree2|tree3|pine)\.webp$/.test(f)) target = 5.6;
      var jitter = isNpc ? 1 : 0.97 + hash(o.position.x, o.position.z) * 0.06;
      var h = target * jitter;
      var ratio = Math.abs(o.scale.x) / Math.max(0.01, Math.abs(o.scale.y));
      var sign = o.scale.x < 0 ? -1 : 1;
      o.scale.set(sign * h * ratio, h, 1);
    }
    o.center.set(0.5, 0.02); /* 腳底錨統一 */
    if (!ground) {
      /* v70.138 模板NPC renderOrder豁免:art132近距320+z成對不被700ms打回 */
      if (!isNpc) o.renderOrder = 100 + o.position.z;
      standing.push(o);
      if (o.material && o.material.color) {
        var t = isNpc ? TINT_NPC : TINT_PROP;
        o.material.color.setRGB(t[0], t[1], t[2]);
      }
    }
  });
  /* 擺放檢查:站立道具同點重疊外移(離大道/磚路方向),破救回後疊圖。
     v70.134 外移排除 NPC(guard/maid/blacksmith 不離崗不跳移),
     且每件只移一次(once 守衛),不再每700ms連續搬移看似漂浮 */
  var moved = 0;
  function isNpcSprite(o) { var f = srcFile(o);
    return f === 'guard.webp' || f === 'maid.webp' || f === 'blacksmith.webp'; }
  for (var i = 0; i < standing.length; i++) {
    for (var j = i + 1; j < standing.length; j++) {
      var a = standing[i], b = standing[j];
      if (isNpcSprite(b) || b.userData.__art133moved) continue;
      if (Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z) < 0.7) {
        var dir = b.position.x >= 0 ? 1 : -1;
        b.position.x += dir * 1.8;
        b.position.z += (hash(b.position.x, b.position.z) - 0.5) * 1.2;
        if (!isNpcSprite(b)) b.renderOrder = 100 + b.position.z;
        b.userData.__art133moved = 1;
        moved++;
      }
    }
  }
  /* 接觸陰影守正+缺影補影(站立道具腳底 1.2 內無影才補,不重複疊) */
  shadows.forEach(function (s) {
    s.position.y = 0.06; s.renderOrder = 4;
    if (s.material) s.material.opacity = 0.95;
  });
  var added = 0;
  standing.forEach(function (o) {
    var has = shadows.some(function (s) {
      return Math.hypot(s.position.x - o.position.x,
        s.position.z - (o.position.z + 0.15)) < 1.2;
    }) || (o.parent && o.parent.children.some(function (s) {
      return s.userData && s.userData.__art133 === 'shadow' &&
        Math.hypot(s.position.x - o.position.x, s.position.z - o.position.z) < 1.2;
    }));
    if (!has && o.parent) {
      addShadow(o.parent, o.position.x, o.position.z + 0.15,
        Math.abs(o.scale.x) * 0.85, Math.abs(o.scale.x) * 0.36);
      added++;
    }
  });
  lastInventory = { zone: zone, propsByTag: counts, standing: standing.length,
    shadows: shadows.length, shadowsAdded: added, overlapMoved: moved };
  return lastInventory;
}

function tick() {
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.ZONE.group || window.__LOBBY_ON__ || !enabled) return;
  try {
    if (R.ZONE.id === 'prontera' || R.ZONE.id === 'prt_fild08') unify(R);
  } catch (e) { window.__ART133_ERR__ = String(e && e.message || e); }
}
/* v70.276 舊掃描移除,只跑一次 */ tick();
window.__ART133__ = {
  version: '70.134',
  get enabled() { return enabled; },
  set enabled(v) { enabled = !!v; },
  inventory: function () { return lastInventory; },
  scope: ['rescued art126-132 props unify: size table/foot anchor/warm tint',
    'contact shadow ensure, overlap de-stack, renderOrder by z']
};
})();
