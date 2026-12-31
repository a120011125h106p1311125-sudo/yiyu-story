/* ART134 v70.134:救回擺放密度/動線檢查+地面去拼貼重複
   背景:art126-132 擺放被 purge 刪光多輪,v70.133 白名單救回後
   第一次全員到齊,中央大道/南門磚路/出生/傳送淨空與密度未實看。
   本檔動實際擺放(不只加道具):
   - 動線淨空:站立小道具(非NPC/非house/tree/fountain/well地標)
     侵入中央大道|x|<4.7、南門磚路|x|<4.3、出生圈、副本入口、
     委託板淨空者,確定性外移到路緣外,碰撞同步跟移,只移一次。
   - 地面打散件去重複:旋轉角/尺寸±10%/暖色微差種子化,
     同圖平鋪不再同向同大小整齊複製(拼貼感來源),只套一次。
   - 接觸陰影方向統一:影子整體偏移東南(+0.18,+0.22),
     全場同一光源方向(西北暖午光),只套一次。
   母檔不動、不用程序圖。可回退 enabled=false(已移擺放不復原)。 */
(function () {
'use strict';
if (window.__ART134__) return;
var enabled = true;
var ART_TAGS = ['__art126', '__art128', '__art129', '__art130',
  '__art131', '__art132', '__art133'];
var LANDMARK = /^(house|house2|house3|house4|tree|tree2|tree3|pine|wtree|fountain|well|guard|maid|blacksmith)\.webp$/;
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
function moveCollider(R, ox, oz, nx, nz) {
  var cs = (R.ZONE && R.ZONE.colliders) || [];
  for (var i = 0; i < cs.length; i++) {
    if (cs[i].r !== undefined &&
        Math.hypot(cs[i].x - ox, cs[i].z - oz) < 0.8) {
      cs[i].x = nx; cs[i].z = nz; return true;
    }
  }
  return false;
}
/* 淨空目標:回傳 [nx,nz] 或 null(不需移) */
function clearTarget(zone, x, z) {
  if (zone === 'prontera') {
    if (Math.abs(x) < 4.7 && z > -20 && z < 24)
      return [(x >= 0 ? 1 : -1) * 5.3, z]; /* 中央大道 */
    var ds = Math.hypot(x - 3.6, z - 7.0);
    if (ds < 2.2) { /* 出生落點圈 */
      var a = Math.atan2(z - 7.0, x - 3.6);
      return [3.6 + Math.cos(a) * 2.5, 7.0 + Math.sin(a) * 2.5];
    }
    if (Math.hypot(x + 5.4, z - 12.0) < 1.6)
      return [x - 1.8, z]; /* 委託板前 */
  } else if (zone === 'prt_fild08') {
    if (Math.abs(x) < 4.3) return [(x >= 0 ? 1 : -1) * 4.9, z]; /* 磚路 */
    if (z < -16 && Math.abs(x) < 3.5)
      return [(x >= 0 ? 1 : -1) * 4.9, z]; /* 城門通道 */
  }
  return null;
}

function unify(R) {
  var zone = R.ZONE.id, cleared = 0, groundDone = 0, shadowDone = 0, standing = 0;
  R.ZONE.group.traverse(function (o) {
    var tag = artTag(o);
    if (!tag) return;
    var v = o.userData[tag];
    if (v === 'shadow') {
      if (!o.userData.__art134shadow) {
        o.userData.__art134shadow = 1;
        o.position.x += 0.18; o.position.z += 0.22; /* 統一光源方向 */
        shadowDone++;
      }
      return;
    }
    if (!o.isSprite || v === 'nameplate' || o.userData.__art132plate) return;
    var f = srcFile(o);
    var ground = o.renderOrder <= 6 || /^(grass|stone|flatstone)/.test(f);
    if (ground) {
      if (!o.userData.__art134ground) {
        o.userData.__art134ground = 1;
        var h = hash(o.position.x, o.position.z);
        if (o.isMesh && o.rotation) o.rotation.z = h * Math.PI * 2;
        var k = 0.9 + h * 0.2; /* 尺寸±10%打散 */
        o.scale.x *= k; o.scale.y *= k;
        if (o.material && o.material.color) {
          var t = 0.94 + hash(o.position.z, o.position.x) * 0.09;
          o.material.color.setRGB(t, t * 0.98, t * 0.93); /* 暖色微差 */
        }
        groundDone++;
      }
      return;
    }
    standing++;
    if (LANDMARK.test(f) || o.userData.__art134clear) return;
    var tgt = clearTarget(zone, o.position.x, o.position.z);
    if (tgt) {
      var ox = o.position.x, oz = o.position.z;
      o.position.x = tgt[0]; o.position.z = tgt[1];
      o.renderOrder = 100 + o.position.z;
      o.userData.__art134clear = 1;
      moveCollider(R, ox, oz, tgt[0], tgt[1]);
      cleared++;
    }
  });
  lastInventory = { zone: zone, standing: standing, clearedFromRoad: cleared,
    groundDeduped: groundDone, shadowsUnified: shadowDone };
  return lastInventory;
}

function tick() {
  var R = window.__RO3__;
  if (!R || !R.ZONE || !R.ZONE.group || window.__LOBBY_ON__ || !enabled) return;
  try {
    if (R.ZONE.id === 'prontera' || R.ZONE.id === 'prt_fild08') unify(R);
  } catch (e) { window.__ART134_ERR__ = String(e && e.message || e); }
}
/* v70.276 舊掃描移除,只跑一次 */ tick();
window.__ART134__ = {
  version: '70.134',
  get enabled() { return enabled; },
  set enabled(v) { enabled = !!v; },
  inventory: function () { return lastInventory; },
  clearTarget: clearTarget,
  scope: ['road/spawn/portal clear-zone for rescued props, collider sync, once',
    'ground scatter rotation/scale/tint de-repeat, shadow direction unify']
};
})();
