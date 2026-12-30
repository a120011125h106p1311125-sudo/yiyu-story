/* =========================================================================
   R4 · v70.88 傳送圈＋點撿＋名牌（RO 式）
   - 傳送：全圖傳送門統一地面生圖傳送圈（town/teleport-circle），
     浮空旋轉程序門 sprite＋程序 ring 一律隱藏；吉芬已有生圖圈不疊。
     觸發範圍/傳送限制不動（app portals 原邏輯，檢查用傳送保留）。
   - 點撿：掉落名 Alt 按住顯示（DOM 標籤可點，點名走過去撿）；
     觸控裝置近距離自動顯示標籤。自動吸附拾取改設定開關、預設關
     （app updateLoot 讀 __R4__.settings.autoPick）。
   - 名牌：怪物（mobname 讀 __R4__）/NPC 懸停・目標・近距離才顯示，
     MVP/世界王常駐；設定可切回常駐（系統選單 ☰ 內切換，存 localStorage）。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__R4__) return;

  var KEY = 'yiyuR4_v1';
  var settings = { nameplate: 'hover', autoPick: false };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      if (saved.nameplate === 'always' || saved.nameplate === 'hover') settings.nameplate = saved.nameplate;
      settings.autoPick = !!saved.autoPick;
    }
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) {} }

  var hoverMob = null;      // 滑鼠懸停的怪物（mobname 讀）
  var hoverLoot = null;     // 滑鼠懸停的掉落
  var mouse = { x: -9999, y: -9999, seen: false };
  var altDown = false;
  var coarse = false;
  try { coarse = window.matchMedia && window.matchMedia('(pointer:coarse)').matches; } catch (e) {}

  function toastMsg(txt) { if (window.__TOAST_FN__) window.__TOAST_FN__(txt, 1500); }

  /* ---------- 名牌可見判定（NPC sprite 名牌共用） ---------- */
  function plateVisible(x, z) {
    if (settings.nameplate === 'always') return true;
    var R = window.__RO3__;
    if (!R || !R.player || !R.player.pos) return true;
    var d = Math.hypot(x - R.player.pos.x, z - R.player.pos.z);
    if (d < 40) return true; // v70.129 NPC一律有名牌(舊懸停/半徑15多數看不到),與怪名牌同錨同淡出帶
    if (mouse.seen && R.toScreen) {
      var s = R.toScreen(x, 2.2, z);
      if (s && isFinite(s.x) && Math.hypot(s.x - mouse.x, s.y - mouse.y) < 90) return true;
    }
    return false;
  }

  /* ---------- 傳送圈 ---------- */
  var circleTex = null;
  function getCircleTex() {
    if (circleTex) return circleTex;
    if (typeof THREE === 'undefined') return null;
    circleTex = new THREE.TextureLoader().load('assets/prop/town/teleport-circle.webp?v=799');
    if (THREE.SRGBColorSpace) circleTex.colorSpace = THREE.SRGBColorSpace;
    return circleTex;
  }
  var circles = []; // {mesh, phase}
  function syncPortals() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group || !R.ZONE.portals) return;
    var seen = {};
    R.ZONE.portals.forEach(function (pt) {
      // 浮空程序門一律隱藏（全圖統一地面圈）
      if (pt.sprite) pt.sprite.visible = false;
      if (pt.ring) pt.ring.visible = false;
      if (R.ZONE.id === 'geffen') return; // 吉芬已有生圖傳送圈，不疊第二圈
      if (pt.__wide761) return; // v70.98 寬通道複本不畫圈,三圈疊加放大根因
      var k = pt.to + '|' + pt.x.toFixed(1) + '|' + pt.z.toFixed(1);
      if (seen[k]) return; // townrebuild 寬通道複本同座標去重
      seen[k] = 1;
      if (pt.__r4circle && pt.__r4circle.parent === R.ZONE.group) return;
      var tex = getCircleTex();
      if (!tex) return;
      // v70.98 素材是透視橢圓,平貼地面再被俯角壓扁=過扁橢圓;改方形平面補償+縮小3.6
      var m = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 3.6),
        new THREE.MeshBasicMaterial({
          map: tex, transparent: true, depthWrite: false, opacity: 0.9
        })
      );
      m.rotation.x = -Math.PI / 2;
      var gy = R.terrainY ? R.terrainY(pt.x, pt.z) : 0;
      m.position.set(pt.x, gy + 0.06, pt.z);
      m.renderOrder = 2;
      m.userData = { r4: 'warpcircle' };
      R.ZONE.group.add(m);
      pt.__r4circle = m;
      circles.push({ mesh: m, phase: Math.random() * 6.28 });
    });
    // 換圖後舊圈不在場景，清單修剪
    circles = circles.filter(function (c) { return c.mesh.parent; });
  }

  /* ---------- 掉落名標籤（Alt 顯示・可點） ---------- */
  var css = document.createElement('style');
  css.id = 'r4Css';
  css.textContent =
    '.r4-loot{position:fixed;left:0;top:0;z-index:61;display:none;pointer-events:auto;cursor:pointer;' +
    'font:700 11px/1.3 "Microsoft YaHei","Noto Sans TC",sans-serif;color:#fff;white-space:nowrap;' +
    'background:rgba(16,24,40,.72);border:1px solid rgba(160,200,255,.55);border-radius:4px;padding:1px 6px;' +
    'transform:translate(-50%,-100%);text-shadow:0 1px 2px rgba(0,0,0,.9)}' +
    '.r4-loot:hover{background:rgba(38,64,110,.9);border-color:#ffe9a8}';
  document.head.appendChild(css);

  var KIND_NAME = { coin: '金幣', apple: '蘋果', card: '卡片' };
  var RAR_COL = { common: '#eaf0ff', magic: '#8fd0ff', rare: '#cda6ff', epic: '#ffcb80', mythic: '#ff9090' };
  function lootName(l) {
    if (l.label) return l.label;
    return KIND_NAME[l.kind] || '道具';
  }
  function ensureLootTag(l) {
    if (l.__r4tag && l.__r4tag.parentNode) return l.__r4tag;
    var el = document.createElement('div');
    el.className = 'r4-loot';
    el.textContent = lootName(l);
    if (l.rar && RAR_COL[l.rar]) el.style.color = RAR_COL[l.rar];
    el.addEventListener('pointerdown', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      pickLootTarget(l);
    });
    document.body.appendChild(el);
    l.__r4tag = el;
    return el;
  }
  function pickLootTarget(l) {
    var R = window.__RO3__;
    if (!R || !R.player || l.taken) return;
    var p = R.player;
    p.lootTarget = l;
    p.target = null;
    p.goal = null; p.blockT = 0; p.detourN = 0;
    if (R.projectTarget && typeof THREE !== 'undefined') {
      p.moveTarget = R.projectTarget(new THREE.Vector3(l.pos.x, 0, l.pos.z), 0.5, p.pos.x, p.pos.z);
    }
  }
  var prevLoot = new Set();
  function syncLootTags() {
    var R = window.__RO3__;
    if (!R || !R.G || !R.toScreen) return;
    var hideAll = window.__LOBBY_ON__;
    var alive = new Set();
    (R.G.loot || []).forEach(function (l) {
      if (!l || !l.pos || l.taken) return;
      alive.add(l);
      var el = ensureLootTag(l);
      var d = (R.player && R.player.pos)
        ? Math.hypot(l.pos.x - R.player.pos.x, l.pos.z - R.player.pos.z) : 999;
      var rare = l.rar === 'rare' || l.rar === 'epic' || l.rar === 'mythic';
      var show = !hideAll && (altDown || hoverLoot === l ||
        (R.player && R.player.lootTarget === l) || rare ||
        (coarse && d < 12));
      // 裝備/藥水原 sprite 標籤與 DOM 標籤二選一，避免雙名牌
      if (l.lab) l.lab.visible = false;
      if (!show) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
      var s = R.toScreen(l.pos.x, l.pos.y + 0.55, l.pos.z);
      if (!s || !isFinite(s.x) || s.visible === false ||
          s.x < -80 || s.x > window.innerWidth + 80 || s.y < 10 || s.y > window.innerHeight + 40) {
        if (el.style.display !== 'none') el.style.display = 'none';
        return;
      }
      if (el.style.display !== 'block') el.style.display = 'block';
      el.style.left = s.x + 'px';
      el.style.top = s.y + 'px';
    });
    prevLoot.forEach(function (l) {
      if (!alive.has(l) && l.__r4tag && l.__r4tag.parentNode) {
        l.__r4tag.parentNode.removeChild(l.__r4tag);
        l.__r4tag = null;
      }
    });
    prevLoot = alive;
  }

  /* ---------- NPC DOM 名牌（.plusTag）近距離/懸停 ---------- */
  function syncPlusTags() {
    return; // v70.129 NPC一律有名牌:舊版螢幕300px外藏.plusTag=多數NPC無名牌,停用隱藏
    if (settings.nameplate === 'always') return;
    var R = window.__RO3__;
    if (!R || !R.player || !R.player.pos || !R.toScreen) return;
    var ps = R.toScreen(R.player.pos.x, 2.2, R.player.pos.z);
    if (!ps || !isFinite(ps.x)) return;
    document.querySelectorAll('.plusTag').forEach(function (el) {
      if (el.style.display === 'none') return;
      var x = parseFloat(el.style.left), y = parseFloat(el.style.top);
      if (!isFinite(x) || !isFinite(y)) return;
      var nearPlayer = Math.hypot(x - ps.x, y - ps.y) < 300;
      var hover = mouse.seen && Math.hypot(x - mouse.x, y - mouse.y) < 110;
      if (!nearPlayer && !hover) el.style.display = 'none';
    });
  }

  /* ---------- NPC sprite 名牌（吉芬/傳送牌/守衛等） ---------- */
  function syncPlateSprites() {
    return; /* v70.141 舊牌源頭刪除、名牌單一權威art132成對決策,r4停寫visible */
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return;
    R.ZONE.group.children.forEach(function (o) {
      if (!o.isSprite || !o.userData) return;
      var u = o.userData;
      var isPlate = u.__z85 === 'plate' || u.__gateGuardSign !== undefined ||
        (typeof u.geffenProp === 'string' && u.geffenProp.indexOf('npctag') === 0);
      // 出口方向牌 __exitSign761 是導航標示，保留常駐不藏
      if (!isPlate) return;
      // 中央功能 NPC 名牌 npcart 守正時用同一 plateVisible 判定，兩邊一致不閃爍
      o.visible = plateVisible(o.position.x, o.position.z);
    });
  }

  /* ---------- 懸停追蹤 ---------- */
  document.addEventListener('pointermove', function (ev) {
    if (ev.pointerType === 'touch') return;
    mouse.x = ev.clientX; mouse.y = ev.clientY; mouse.seen = true;
    var R = window.__RO3__;
    if (!R || !R.G || !R.toScreen) return;
    var best = null, bd = 62;
    (R.G.monsters || []).forEach(function (m) {
      if (!m || m.dead || !m.pos) return;
      var s = R.toScreen(m.pos.x, 1.0, m.pos.z);
      if (!s || !isFinite(s.x)) return;
      var d = Math.hypot(s.x - ev.clientX, s.y - ev.clientY);
      if (d < bd) { bd = d; best = m; }
    });
    hoverMob = best;
    var bl = null, bld = 48;
    (R.G.loot || []).forEach(function (l) {
      if (!l || l.taken || !l.pos) return;
      var s = R.toScreen(l.pos.x, l.pos.y + 0.4, l.pos.z);
      if (!s || !isFinite(s.x)) return;
      var d = Math.hypot(s.x - ev.clientX, s.y - ev.clientY);
      if (d < bld) { bld = d; bl = l; }
    });
    hoverLoot = bl;
  }, { passive: true });

  /* v70.159 Alt 掉落名:只認 Alt 本身+攔瀏覽器選單預設,不閃爍;
     Alt+字母面板鍵不設 altDown 也不攔,照常運作 */
  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'Alt') { altDown = true; ev.preventDefault(); }
  });
  window.addEventListener('keyup', function (ev) {
    if (ev.key === 'Alt') { altDown = false; ev.preventDefault(); }
  });
  window.addEventListener('blur', function () { altDown = false; });

  /* ---------- 系統選單設定切換 ---------- */
  function injectMenu() {
    var box = document.getElementById('sysMenu');
    if (!box) return;
    var foot = box.querySelector('.sm-foot');
    function mk(id, label, fn) {
      var b = box.querySelector('#' + id);
      if (!b) {
        b = document.createElement('button');
        b.id = id;
        b.addEventListener('click', function () { fn(); paint(); });
        if (foot) box.insertBefore(b, foot); else box.appendChild(b);
      }
      b.textContent = label();
      return b;
    }
    function paint() {
      mk('r4NameBtn', function () {
        return '🏷 名牌顯示：' + (settings.nameplate === 'always' ? '常駐' : '懸停/近距');
      }, function () {
        settings.nameplate = settings.nameplate === 'always' ? 'hover' : 'always';
        save();
        toastMsg('名牌顯示：' + (settings.nameplate === 'always' ? '常駐' : '懸停/目標/近距離'));
      });
      mk('r4PickBtn', function () {
        return '🧲 自動拾取：' + (settings.autoPick ? '開' : '關（點撿）');
      }, function () {
        settings.autoPick = !settings.autoPick;
        save();
        toastMsg('自動拾取：' + (settings.autoPick ? '開（走近吸附）' : '關（點掉落/Alt點名撿）'));
      });
    }
    paint();
  }

  /* ---------- 主迴圈 ---------- */
  var lastSync = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    try {
      if (now - lastSync > 400) {
        lastSync = now;
        syncPortals();
        injectMenu();
      }
      var t = now / 1000;
      circles.forEach(function (c) {
        if (!c.mesh.parent) return;
        var k = 1 + Math.sin(t * 1.6 + c.phase) * 0.02;
        c.mesh.scale.set(k, k, 1);
        c.mesh.material.opacity = 0.86 + Math.sin(t * 1.6 + c.phase) * 0.08;
      });
      syncLootTags();
      syncPlusTags();
      syncPlateSprites();
    } catch (e) {}
  }
  requestAnimationFrame(loop);

  window.__R4__ = {
    version: '70.88',
    settings: settings,
    save: save,
    plateVisible: plateVisible,
    pickLootTarget: pickLootTarget,
    get hoverMob() { return hoverMob; },
    get hoverLoot() { return hoverLoot; },
    get altDown() { return altDown; }
  };
})();
