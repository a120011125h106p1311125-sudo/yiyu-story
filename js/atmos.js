/* =========================================================================
   ATMOS v59.0 · 城鎮氛圍層（獨立模組，不進 bundle）
   - 晝夜循環（8 分鐘一天）：天空／霧色、畫面調色（multiply 夜色 + screen 暖光）
   - 招牌紅燈籠：城鎮限定的燈籠 sprite＋暖光暈，夜晚自動亮起
   - 環境粒子：白天飄花瓣、夜晚螢火蟲（跟著玩家所在城鎮）
   - 招呼對話：居民／NPC 靠近時冒出對話泡泡
   所有效果都只作用在 prontera，離開城鎮自動收乾淨。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__ATMOS__) return;

  var DAY_MS = 480000;          // 8 分鐘一輪晝夜
  var T0 = Date.now();
  var elTint = null, elGlow = null, elBox = null;
  var zid = '', baseBg = null, baseFogHex = null, baseFogDen = null;
  var lanterns = [], motes = [], bubPool = [], bubCool = {};
  var lamps = [], shadows = [], texLamp = null, texShadow = null;
  var texLantern = null, texGlow = null, texMote = null;
  var last = 0, skyOn = false;

  /* ---------------------------- CSS ---------------------------- */
  function css() {
    if (document.getElementById('atmosCSS')) return;
    var st = document.createElement('style');
    st.id = 'atmosCSS';
    st.textContent = [
      '#atmosTint,#atmosGlow{position:absolute;inset:0;pointer-events:none;z-index:1;',
      '  transition:background .9s linear,opacity .9s linear}',
      '#atmosGlow{z-index:2;mix-blend-mode:screen;opacity:0}',
      '#atmosBubbles{position:absolute;inset:0;pointer-events:none;z-index:12;overflow:hidden}',
      '.atm-bub{position:absolute;transform:translate(-50%,-100%) scale(.86);max-width:190px;',
      '  padding:5px 10px 6px;border-radius:12px;background:rgba(255,255,255,.96);',
      '  border:1px solid rgba(126,156,196,.65);color:#274055;text-align:center;',
      '  font:700 11.5px/1.4 "Microsoft YaHei","PingFang SC",sans-serif;',
      '  box-shadow:0 5px 14px rgba(0,0,0,.22);white-space:nowrap;opacity:0;',
      '  transition:opacity .2s ease,transform .2s ease}',
      '.atm-bub.on{opacity:1;transform:translate(-50%,-100%) scale(1)}',
      '.atm-bub::after{content:"";position:absolute;left:50%;bottom:-5px;width:9px;height:9px;',
      '  background:inherit;border-right:1px solid rgba(126,156,196,.65);',
      '  border-bottom:1px solid rgba(126,156,196,.65);transform:translateX(-50%) rotate(45deg)}',
      '#app canvas{filter:saturate(1.07) contrast(1.03)}'
    ].join('');
    document.head.appendChild(st);
  }

  function dom() {
    var hud = document.getElementById('hud');
    if (!hud) return false;
    if (!elTint) {
      elTint = document.createElement('div'); elTint.id = 'atmosTint';
      elGlow = document.createElement('div'); elGlow.id = 'atmosGlow';
      hud.insertBefore(elGlow, hud.firstChild);
      hud.insertBefore(elTint, elGlow);
    }
    if (!elBox) {
      elBox = document.createElement('div'); elBox.id = 'atmosBubbles';
      hud.appendChild(elBox);
      for (var i = 0; i < 3; i++) {
        var b = document.createElement('div');
        b.className = 'atm-bub';
        elBox.appendChild(b);
        bubPool.push({ el: b, on: false, until: 0 });
      }
    }
    return true;
  }

  /* -------------------------- 貼圖工廠 -------------------------- */
  function cv(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c: c, g: c.getContext('2d') };
  }
  function tex(c) {
    var t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }

  function lanternTex() {
    if (texLantern) return texLantern;
    var o = cv(128, 168), g = o.g;
    // 吊繩
    g.strokeStyle = '#5a4020'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 26); g.stroke();
    // 上蓋
    g.fillStyle = '#c9a24a'; g.fillRect(40, 24, 48, 10);
    // 燈身（紅紙）
    var grd = g.createLinearGradient(24, 0, 104, 0);
    grd.addColorStop(0, '#8f1d12'); grd.addColorStop(.28, '#e8452a');
    grd.addColorStop(.52, '#ff8451'); grd.addColorStop(.74, '#d63322');
    grd.addColorStop(1, '#8d1a10');
    g.fillStyle = grd;
    g.beginPath(); g.ellipse(64, 78, 40, 46, 0, 0, 7); g.fill();
    // 竹骨
    g.strokeStyle = 'rgba(250,210,140,.45)'; g.lineWidth = 2;
    for (var i = -2; i <= 2; i++) {
      g.beginPath();
      g.ellipse(64, 78, Math.abs(i) === 2 ? 20 : 32, 46, 0, 0, 7);
      g.stroke();
    }
    // 高光
    g.fillStyle = 'rgba(255,230,180,.32)';
    g.beginPath(); g.ellipse(50, 62, 9, 22, -0.3, 0, 7); g.fill();
    // 下蓋 + 流蘇
    g.fillStyle = '#c9a24a'; g.fillRect(46, 120, 36, 9);
    g.strokeStyle = '#ffcf6a'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(64, 129); g.lineTo(64, 158); g.stroke();
    g.fillStyle = '#f0b24a';
    g.beginPath(); g.moveTo(64, 160); g.lineTo(60, 150); g.lineTo(68, 150); g.closePath(); g.fill();
    texLantern = tex(o.c);
    return texLantern;
  }

  function glowTex() {
    if (texGlow) return texGlow;
    var o = cv(128, 128), g = o.g;
    var grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,214,140,.95)');
    grd.addColorStop(.28, 'rgba(255,168,80,.52)');
    grd.addColorStop(.62, 'rgba(255,132,50,.16)');
    grd.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    texGlow = tex(o.c);
    return texGlow;
  }

  function moteTex() {
    if (texMote) return texMote;
    var o = cv(64, 64), g = o.g;
    var grd = g.createRadialGradient(32, 32, 1, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(.35, 'rgba(255,255,255,.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    texMote = tex(o.c);
    return texMote;
  }

  function lampTex() {
    if (texLamp) return texLamp;
    var o = cv(96, 300), g = o.g;
    // 底座
    g.fillStyle = '#4a4238';
    g.beginPath(); g.ellipse(48, 288, 20, 8, 0, 0, 7); g.fill();
    g.fillStyle = '#5c5346';
    g.fillRect(40, 258, 16, 32);
    g.fillStyle = '#6b6152'; g.fillRect(40, 258, 6, 32);
    // 燈桿
    var pg = g.createLinearGradient(41, 0, 55, 0);
    pg.addColorStop(0, '#3b342c'); pg.addColorStop(.42, '#7d7261');
    pg.addColorStop(.72, '#4d453a'); pg.addColorStop(1, '#2e2822');
    g.fillStyle = pg; g.fillRect(42, 74, 12, 190);
    // 燈桿裝飾環
    g.fillStyle = '#8b8069';
    g.fillRect(38, 150, 20, 7); g.fillRect(38, 206, 20, 6);
    // 燈罩（梯形玻璃）
    g.beginPath();
    g.moveTo(30, 44); g.lineTo(66, 44); g.lineTo(60, 86); g.lineTo(36, 86);
    g.closePath();
    var lg = g.createLinearGradient(30, 44, 66, 86);
    lg.addColorStop(0, '#ffe6b0'); lg.addColorStop(.5, '#ffc46e'); lg.addColorStop(1, '#e08a34');
    g.fillStyle = lg; g.fill();
    // 燈骨
    g.strokeStyle = '#3a332b'; g.lineWidth = 3;
    g.stroke();
    g.beginPath(); g.moveTo(48, 44); g.lineTo(48, 86); g.stroke();
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(30, 65); g.lineTo(66, 65); g.stroke();
    // 頂蓋 + 尖頂
    g.fillStyle = '#39322a';
    g.beginPath(); g.moveTo(24, 44); g.lineTo(72, 44); g.lineTo(64, 30); g.lineTo(32, 30);
    g.closePath(); g.fill();
    g.fillStyle = '#4b4238';
    g.beginPath(); g.moveTo(32, 30); g.lineTo(64, 30); g.lineTo(48, 14); g.closePath(); g.fill();
    g.fillStyle = '#8b8069'; g.fillRect(46, 8, 4, 8);
    texLamp = tex(o.c);
    return texLamp;
  }

  function shadowTex() {
    if (texShadow) return texShadow;
    var o = cv(128, 128), g = o.g;
    var grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grd.addColorStop(0, 'rgba(0,0,0,.62)');
    grd.addColorStop(.55, 'rgba(0,0,0,.34)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.save(); g.translate(64, 64); g.scale(1, .58); g.translate(-64, -64);
    g.fillRect(0, 0, 128, 128); g.restore();
    texShadow = tex(o.c);
    return texShadow;
  }

  /* ------------------------- 睡一晚：推到隔天 ------------------------- */
  var MORNING = 0.79;          // 0.75 清晨 → 0.79 約早上七點，天已亮
  var sleepEl = null;
  function ensureSleepEl() {
    if (sleepEl) return sleepEl;
    sleepEl = document.createElement('div');
    sleepEl.id = 'atmosSleep';
    sleepEl.style.cssText = 'position:fixed;inset:0;background:#070911;opacity:0;' +
      'pointer-events:none;transition:opacity .55s ease;z-index:9998;';
    (document.getElementById('hud') || document.body).appendChild(sleepEl);
    return sleepEl;
  }
  function nextMorning() {
    var now = Date.now();
    var el = now - T0;
    var day = Math.floor(el / DAY_MS);
    var frac = el - day * DAY_MS;
    var target = MORNING * DAY_MS;
    // 睡一晚一律算「新的一天」（就算天還沒亮也一樣）
    day += 1;
    T0 = now - (day * DAY_MS + target);
  }

  /* ------------------------- 晝夜計算 ------------------------- */
  // p: 0 = 正午, .25 = 黃昏, .5 = 午夜, .75 = 清晨
  function phase() {
    return ((Date.now() - T0) % DAY_MS) / DAY_MS;
  }
  function nightAmt(p) {
    var k = Math.cos(p * Math.PI * 2);      // 1 正午, -1 午夜
    return Math.max(0, Math.min(1, -k));
  }
  function duskAmt(p) {
    var a = Math.exp(-Math.pow((p - 0.25) / 0.055, 2));
    var b = Math.exp(-Math.pow((p - 0.75) / 0.055, 2));
    return Math.min(1, a + b);
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function mixHex(h1, h2, t) {
    var r1 = (h1 >> 16) & 255, g1 = (h1 >> 8) & 255, b1 = h1 & 255;
    var r2 = (h2 >> 16) & 255, g2 = (h2 >> 8) & 255, b2 = h2 & 255;
    return ((lerp(r1, r2, t) | 0) << 16) | ((lerp(g1, g2, t) | 0) << 8) | (lerp(b1, b2, t) | 0);
  }

  /* --------------------------- 天空 --------------------------- */
  function tickSky(N, D, now) {
    var R = window.__RO3__;
    if (!R || !R.scene) return;
    if (!baseBg || zid !== (R.ZONE && R.ZONE.id)) {
      zid = (R.ZONE && R.ZONE.id) || '';
      baseBg = R.scene.background && R.scene.background.getHex ? R.scene.background.getHex() : 0xbfe3ff;
      if (R.scene.fog) { baseFogHex = R.scene.fog.color.getHex(); baseFogDen = R.scene.fog.density; }
      else { baseFogHex = null; baseFogDen = null; }
      skyOn = true;
    }
    if (now - last < 180) return;
    last = now;

    var bg = baseBg;
    bg = mixHex(bg, 0xff9a5c, D * 0.55);      // 黃昏偏橘
    bg = mixHex(bg, 0x141d3c, N * 0.88);      // 夜晚深藍
    try { R.scene.background.setHex(bg); } catch (e) {}
    if (R.scene.fog && baseFogHex !== null) {
      var fh = mixHex(baseFogHex, 0xffa268, D * 0.5);
      fh = mixHex(fh, 0x202a52, N * 0.85);
      R.scene.fog.color.setHex(fh);
      R.scene.fog.density = baseFogDen + N * 0.0055 + D * 0.0016;
    }
  }

  /* ------------------------- 燈籠 / 粒子 ------------------------- */
  function clearWorld() {
    var R = window.__RO3__;
    lanterns.forEach(function (l) {
      [l.sp, l.em, l.glow, l.pool].forEach(function (o) { if (o && o.parent) o.parent.remove(o); });
    });
    motes.forEach(function (m) { if (m.sp && m.sp.parent) m.sp.parent.remove(m.sp); });
    lanterns = []; motes = []; lamps = []; shadows = [];
    if (R) { baseBg = null; baseFogHex = null; skyOn = false; }
    Object.keys(bubCool).forEach(function (k) { delete bubCool[k]; });
    bubPool.forEach(function (b) { b.on = false; b.el.classList.remove('on'); });
  }

  var groundMesh = null;
  function findGround() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return null;
    var out = null;
    R.ZONE.group.children.forEach(function (o) {
      if (out) return;
      if (o.isMesh && o.geometry && o.geometry.type === 'PlaneGeometry' &&
        o.geometry.parameters && o.geometry.parameters.width >= 200) out = o;
    });
    return out;
  }

  function buildWorld() {
    return; // v70.61 中央整區重做:舊燈籠/街燈/粒子不再生成(泡泡/調色保留)
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return;
    var grp = R.ZONE.group;
    var L = [
      [-9.7, 7.4], [9.7, 7.4], [-5.4, 12.7], [5.4, 12.7],
      [-7.6, -1.3], [7.6, -1.3], [-2.6, 15.4], [2.6, 15.4]
    ];
    L.forEach(function (p) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: lanternTex(), transparent: true, depthWrite: false, depthTest: false
      }));
      sp.center.set(0.5, 1);
      sp.scale.set(1.35, 1.85, 1);
      sp.position.set(p[0], R.terrainY(p[0], p[1]) + 3.35, p[1]);
      sp.renderOrder = 42;
      grp.add(sp);

      // 自發光層：夜晚讓燈籠本體「自己會亮」，不被整體壓暗吃掉
      var em = new THREE.Sprite(new THREE.SpriteMaterial({
        map: lanternTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xff7a2e, opacity: 0
      }));
      em.center.set(0.5, 1);
      em.scale.copy(sp.scale);
      em.position.copy(sp.position);
      em.renderOrder = 43;
      em.visible = false;
      grp.add(em);

      var gl = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xffc070, opacity: 0.2
      }));
      gl.center.set(0.5, 0.5);
      gl.scale.set(2.6, 2.6, 1);
      gl.position.set(p[0], R.terrainY(p[0], p[1]) + 2.75, p[1]);
      gl.renderOrder = 41;
      grp.add(gl);

      // 地面光池：夜晚燈籠在地板灑一圈暖光（假打光，成本近乎零）
      var pool = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xffab5c, opacity: 0
      }));
      pool.center.set(0.5, 0.5);
      pool.scale.set(4.4, 2.6, 1);
      pool.position.set(p[0], R.terrainY(p[0], p[1]) + 0.08, p[1] + 0.2);
      pool.renderOrder = 6;
      grp.add(pool);

      lanterns.push({ sp: sp, em: em, glow: gl, pool: pool, ph: Math.random() * 6.28, y: sp.position.y });
    });

    // 環境粒子 26 顆
    var mt = moteTex();
    for (var i = 0; i < 26; i++) {
      var m = new THREE.Sprite(new THREE.SpriteMaterial({
        map: mt, transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xffffff, opacity: 0
      }));
      m.center.set(0.5, 0.5);
      var s = 0.22 + Math.random() * 0.2;
      m.scale.set(s, s, 1);
      m.position.set((Math.random() - 0.5) * 24, 1 + Math.random() * 3,
        2 + Math.random() * 15);
      m.renderOrder = 32;
      grp.add(m);
      motes.push({
        sp: m, vx: (Math.random() - 0.5) * 0.28, vy: -0.05 - Math.random() * 0.1,
        vz: (Math.random() - 0.5) * 0.24, ph: Math.random() * 6.28, s: s
      });
    }

    buildLamps(grp);
    buildShadows(grp);
    groundMesh = findGround();
  }

  /* -------- 街燈：燈桿 + 燈頭光暈 + 地面兩層光斑 -------- */
  var LAMP_POS = [
    [-13.4, 1.2], [13.4, 1.2], [-13.4, -6.4], [13.4, -6.4],
    [-7.2, 18.4], [7.2, 18.4], [-17.6, 10.6], [17.6, 10.6],
    [-10.8, -11.6], [10.8, -11.6]
  ];
  function buildLamps(grp) {
    var R = window.__RO3__;
    LAMP_POS.forEach(function (p) {
      var y0 = R.terrainY(p[0], p[1]);
      var post = new THREE.Sprite(new THREE.SpriteMaterial({
        map: lampTex(), transparent: true, depthWrite: false, depthTest: false
      }));
      post.center.set(0.5, 0);
      post.scale.set(1.55, 4.55, 1);
      post.position.set(p[0], y0, p[1]);
      post.renderOrder = 40;
      grp.add(post);

      var head = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xffc880, opacity: 0
      }));
      head.center.set(0.5, 0.5);
      head.scale.set(1.9, 1.9, 1);
      head.position.set(p[0], y0 + 4.02, p[1]);
      head.renderOrder = 43;
      grp.add(head);

      // 外圈柔光（大）
      var wide = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xffa552, opacity: 0
      }));
      wide.center.set(0.5, 0.5);
      wide.scale.set(10.6, 6.0, 1);
      wide.position.set(p[0], y0 + 0.07, p[1] + 0.5);
      wide.renderOrder = 5;
      grp.add(wide);

      // 內圈亮斑（小、集中）
      var hot = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xffcd8a, opacity: 0
      }));
      hot.center.set(0.5, 0.5);
      hot.scale.set(4.0, 2.4, 1);
      hot.position.set(p[0], y0 + 0.075, p[1] + 0.35);
      hot.renderOrder = 6;
      grp.add(hot);

      lamps.push({ post: post, head: head, wide: wide, hot: hot, ph: Math.random() * 6.28, y: y0 });
    });
  }

  /* -------- NPC／居民腳下軟影（讓 sprite 站得住） -------- */
  function buildShadows(grp) {
    var t = shadowTex();
    for (var i = 0; i < 26; i++) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: t, transparent: true, depthWrite: false, depthTest: false,
        color: 0x000000, opacity: 0
      }));
      sp.center.set(0.5, 0.5);
      sp.scale.set(1.15, 0.68, 1);
      sp.renderOrder = 4;
      sp.visible = false;
      grp.add(sp);
      shadows.push(sp);
    }
  }

  function updateShadows(R) {
    var T = window.__TOWNPLUS__;
    var list = [];
    if (T) {
      if (T.npcs) T.npcs().forEach(function (n) { list.push([n.x, n.z]); });
      if (T.folk) T.folk().forEach(function (f) { list.push([f.x, f.z]); });
    }
    if (R.player && R.player.pos) list.push([R.player.pos.x, R.player.pos.z, 1]);
    for (var i = 0; i < shadows.length; i++) {
      var sp = shadows[i];
      if (i < list.length) {
        var c = list[i];
        sp.visible = true;
        sp.position.set(c[0], R.terrainY(c[0], c[1]) + 0.055, c[1] + 0.06);
        var k = c[2] ? 1.25 : 1.0;
        sp.scale.set(1.15 * k, 0.68 * k, 1);
        sp.material.opacity = 0.34;
      } else if (sp.visible) {
        sp.visible = false;
      }
    }
  }

  function tickWorld(N, D, now, dt) {
    var R = window.__RO3__;
    if (!R) return;
    if (zid !== 'prontera') return;
    var px = R.player ? R.player.pos.x : 0, pz = R.player ? R.player.pos.z : 0;

    // 燈籠：夜晚亮、微微呼吸
    for (var i = 0; i < lanterns.length; i++) {
      var l = lanterns[i];
      if (!l.sp.parent) continue;
      var pulse = 0.82 + 0.18 * Math.sin(now / 620 + l.ph);

      l.glow.material.opacity = (0.10 + N * 0.55) * pulse;
      var sc = 2.3 + N * 0.7 + 0.12 * Math.sin(now / 520 + l.ph);
      l.glow.scale.set(sc, sc, 1);
      if (l.pool) l.pool.material.opacity = N * 0.27 * pulse;
      l.sp.position.y = l.y + Math.sin(now / 1500 + l.ph) * 0.035;
    }

    // 地面材質在夜間乘法壓暗：地面變暗、燈光與角色維持亮度 → 層次拉開
    if (!groundMesh) groundMesh = findGround();
    if (groundMesh && groundMesh.material && groundMesh.material.color) {
      groundMesh.material.color.setRGB(1 - N * 0.50, 1 - N * 0.46, 1 - N * 0.30);
    }

    // 街燈：夜晚亮起，地面兩層光斑 + 微閃爍
    for (var li = 0; li < lamps.length; li++) {
      var lp = lamps[li];
      var flick = 0.9 + 0.1 * Math.sin(now / 310 + lp.ph) + 0.045 * Math.sin(now / 97 + lp.ph * 2.3);
      lp.head.material.opacity = (0.04 + N * 0.72) * flick;
      lp.head.scale.setScalar((1.5 + N * 0.55) * (0.97 + 0.03 * flick));
      lp.wide.material.opacity = N * 0.85 * flick;
      lp.hot.material.opacity = N * 0.95 * flick;
    }
    updateShadows(R);

    // 粒子：白天花瓣（粉白、往下飄）、夜晚螢火（暖黃、上浮）
    var nightMote = N > 0.35;
    for (var j = 0; j < motes.length; j++) {
      var m = motes[j], sp = m.sp;
      if (!sp.parent) continue;
      if (nightMote) {
        sp.material.color.setHex(0xffd27a);
        m.vy = 0.18 + 0.12 * Math.sin(now / 900 + m.ph);
        m.vx *= 0.995; m.vz *= 0.995;
        sp.material.opacity = (0.25 + 0.55 * Math.abs(Math.sin(now / 700 + m.ph))) * Math.min(1, N * 1.6);
        sp.scale.set(m.s * 0.9, m.s * 0.9, 1);
      } else {
        sp.material.color.setHex(0xffd9e6);
        m.vy = -0.28;
        m.vx = 0.16 * Math.sin(now / 1100 + m.ph);
        m.vz = -0.1;
        sp.material.opacity = (1 - N) * 0.42;
        sp.scale.set(m.s * 0.8, m.s * 0.8, 1);
      }
      sp.position.x += m.vx * dt;
      sp.position.y += m.vy * dt;
      sp.position.z += m.vz * dt;
      sp.position.x += Math.sin(now / 700 + m.ph) * 0.002;
      var dx = sp.position.x - px, dz = sp.position.z - pz;
      if (sp.position.y < 0.25 || sp.position.y > 5.2 || Math.abs(dx) > 17 || Math.abs(dz) > 17) {
        sp.position.set(px + (Math.random() - 0.5) * 20, nightMote ? 0.6 : 3.6 + Math.random() * 1.4,
          pz + (Math.random() - 0.5) * 16);
      }
    }
  }

  /* --------------------------- 招呼泡泡 --------------------------- */
  var NPC_LINE = {
    questboard: '要接委託就點我這塊板子～',
    merchant: '紅水藍水都補齊了嗎？',
    inn: '累了就進來睡一晚吧。',
    daily: '今日限定，錯過要等明天喔。',
    portal: '副本在裡面，記得先組隊。',
    clerk: '艾蓮：最近魔物真的很不安分呢。'
  };
  var FOLK_LINE = [
    '嗨，冒險者！', '今天天氣真好～', '小心南門外的史萊姆。',
    '你也是剛來普隆德拉的嗎？', '噴水池的水好涼啊。',
    '聽說鐘塔晚上有怪聲音…', '祝你打到好裝備！'
  ];

  function say(ent, key, line, now, sx, sy, vis) {
    var slot = null;
    for (var i = 0; i < bubPool.length; i++) {
      if (bubPool[i].key === key && bubPool[i].on) { slot = bubPool[i]; break; }
    }
    if (!slot) {
      for (var j = 0; j < bubPool.length; j++) {
        if (!bubPool[j].on) { slot = bubPool[j]; break; }
      }
    }
    if (!slot) return;
    if (slot.key !== key) {
      slot.key = key;
      slot.el.textContent = line;
      slot.until = now + 3500; /* v70.135 顯示3.5秒 */
    }
    slot.on = true; slot.ent = ent; slot.el.__bubEnt = ent; /* v70.133 錨本體 */
    slot.el.style.left = sx + 'px';
    slot.el.style.top = sy + 'px';
    slot.el.classList.toggle('on', !!vis);
  }

  function tickBubbles(now) {
    if (!elBox) return;
    for (var i = 0; i < bubPool.length; i++) {
      if (bubPool[i].on && now > bubPool[i].until) {
        bubPool[i].on = false;
        bubPool[i].el.classList.remove('on');
      }
    }
    var R = window.__RO3__;
    if (!R || !R.toScreen || !R.player) return;
    if (zid !== 'prontera') return;
    var T = window.__TOWNPLUS__;
    if (!T) return;
    var p = R.player.pos;

    /* v70.134 泡泡錨老闆本體:townplus npcs 是攤位座標表(偏-1.35壓攤棚),
       merchant/daily/clerk 改取 central owner actor sp.position 即時本體位 */
    var OWNER_X134 = { merchant: 5.4, daily: 7.6, clerk: -8.8 };
    function ownerBody134(id) {
      var ox = OWNER_X134[id];
      if (ox === undefined) return null;
      try {
        var part = window.__CENTRAL__ && window.__CENTRAL__.part('npc');
        var acts = part && part.actors ? part.actors() : [];
        for (var i = 0; i < acts.length; i++)
          if (acts[i].kind === 'owner' && acts[i].x === ox && acts[i].sp)
            return { x: acts[i].x, z: acts[i].z, y: 2.85,
              ready: !!acts[i].bodyTexReady && acts[i].pairVisible143 !== false && !acts[i].occludedBy,
              occluded: !!acts[i].occludedBy }; /* v70.143 ready讀pairVisible */ /* v70.137 就緒+未被遮才泡泡,錨本體sp.position,高度牌頂2.77+0.08 */
      } catch (e) {}
      return null;
    }
    var cands = [];
    /* v70.143 設施候選移除:questboard/inn/portal無本體泡泡浮建築離身,
       只留老闆actor本體;找不到actor不fallback攤位座標 */
    (T.npcs ? T.npcs() : []).forEach(function (n) {
      if (OWNER_X134[n.id] === undefined) return;
      var bp = ownerBody134(n.id);
      if (!bp) return;
      cands.push({ key: 'n_' + n.id, x: bp.x, z: bp.z, y: 2.85,
        ready: bp.ready,
        line: NPC_LINE[n.id] || '你好呀。',
        getPos: function () { return ownerBody134(n.id); } });
    });
    var folkActs136 = [];
    try { var np136 = window.__CENTRAL__ && window.__CENTRAL__.part('npc');
      folkActs136 = (np136 && np136.actors ? np136.actors() : [])
        .filter(function (a) { return a.kind === 'folk' || a.kind === 'guard'; }); } catch (e) {}
    /* v70.143 居民泡泡以actor物件為key直接迭代(舊索引對映actor重建後
       閉包抓舊陣列/錯人);key綁actor物件身分不隨座標變 */
    folkActs136.forEach(function (fa, i) {
      if (!fa.__bubKey143) fa.__bubKey143 = 'f_actor_' + (fa.grp && fa.grp.uuid ? fa.grp.uuid : i + '_' + fa.sheet);
      cands.push({ key: fa.__bubKey143, x: fa.grp.position.x,
        z: fa.grp.position.z, y: 2.85,
        ready: !!(fa.bodyTexReady && fa.pairVisible143 !== false && !fa.occludedBy),
        line: FOLK_LINE[i % FOLK_LINE.length],
        getPos: (function (a2) { return function () {
          return a2 && a2.sp ? { x: a2.grp.position.x, z: a2.grp.position.z, y: 2.85,
            ready: !!(a2.bodyTexReady && a2.pairVisible143 !== false && !a2.occludedBy),
            occluded: !!a2.occludedBy } : null; }; })(fa) });
    });

    var best = null, bd = 1e9;
    cands.forEach(function (c) {
      if (!c.ready) return; /* v70.136 泡泡只選本體就緒者 */
      var d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < bd) { bd = d; best = c; }
    });
    window.__BUBDEBUG135__ = { best: best && best.key, ready: !!(best && best.ready), dist: +bd.toFixed(2),
      coolLeft: (best && bubCool[best.key]) ? Math.max(0, bubCool[best.key] - now) : 0,
      showing: bubPool.filter(function (b) { return b.on; }).length };
    if (!best || bd > 6) return; /* v70.135 距離放寬6,貼身必出現 */
    if (bubCool[best.key] && now < bubCool[best.key]) return;
    var s = null;
    try { s = R.toScreen(best.x, best.y, best.z); } catch (e) { s = null; }
    if (!s || !s.visible) return; /* 投影不可見不燒冷卻 */
    bubCool[best.key] = now + 9000; /* v70.135 成功顯示才寫冷卻9秒 */
    say(best, best.key, best.line, now, s.x, s.y - 6, true);
  }

  /* ---------------------------- 主迴圈 ---------------------------- */
  function tick(now) {
    if (!elTint && !dom()) return;
    var R = window.__RO3__;
    if (!R || !R.ZONE) return;
    var id = (R.ZONE && R.ZONE.id) || '';
    var p = phase(), N = nightAmt(p), D = duskAmt(p);

    // 進出城鎮
    if (id !== zid) {
      clearWorld();
      zid = id;
    }
    if (id === 'prontera' && window.__TOWNPLUS__ && window.__TOWNPLUS__.ready && !lanterns.length) {
      buildWorld();
    }
    if (id !== 'prontera' && lanterns.length) clearWorld();

    // 畫面調色（用一般混合，避免 mix-blend-mode 在某些顯卡／分層下失效變成「灰白霧」）
    var r = lerp(255, 22, N), g = lerp(255, 30, N), b = lerp(255, 80, N);
    var a = N * 0.42;
    if (D > 0.02) {                       // 黃昏再疊一層暖橘
      r = lerp(r, 150, D * 0.55); g = lerp(g, 74, D * 0.55); b = lerp(b, 34, D * 0.55);
      a = Math.max(a, D * 0.17);
    }
    elTint.style.background = 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a.toFixed(3) + ')';
    elTint.style.mixBlendMode = 'normal';
    // 夜裡整體壓暗後，用暖光暈把「有燈的區域」拉回來
    elGlow.style.opacity = (0.10 + N * 0.30).toFixed(3);
    elGlow.style.background = 'radial-gradient(85% 62% at 50% 82%,rgba(255,176,96,' +
      (0.05 + N * 0.10 + D * 0.10).toFixed(3) + '),rgba(255,140,70,' + (N * 0.03).toFixed(3) +
      ') 62%,rgba(0,0,0,0) 100%)';
    tickSky(N, D, now);
    var dt = 0.016;
    tickWorld(N, D, now, dt);
    tickBubbles(now);

    window.__ATMOS__.night = N;
    window.__ATMOS__.dusk = D;
    window.__ATMOS__.phase = p;
  }

  function loop(now) {
    requestAnimationFrame(loop);
    try { tick(now); } catch (e) { window.__ATMOS_ERR__ = String(e); }
  }

  window.__ATMOS__ = {
    ready: false, night: 0, dusk: 0, phase: 0,
    // 除錯／展示用：直接跳到指定相位（0 正午 / .25 黃昏 / .5 午夜 / .75 清晨）
    setPhase: function (v) { T0 = Date.now() - v * DAY_MS; },
    setDayLength: function (ms) { DAY_MS = Math.max(60000, ms); },
    nextMorning: nextMorning,
    day: function () { return Math.floor((Date.now() - T0) / DAY_MS) + 1; },
    // 睡一晚：黑幕 → 推到隔天早上 → 淡出（cb 在黑幕最暗時執行）
    sleep: function (cb) {
      var el = ensureSleepEl();
      el.style.opacity = '1';
      setTimeout(function () {
        nextMorning();
        try { if (cb) cb(); } catch (e) {}
        setTimeout(function () { el.style.opacity = '0'; }, 260);
      }, 620);
    },
    lanterns: function () { return lanterns.length; },
    lamps: function () { return lamps.length; },
    bubbles: function () { return bubPool.filter(function (b) { return b.on; }).length; },
    bubbleDebug: function () { return window.__BUBDEBUG135__ || null; }
  };

  function install() {
    if (!css || !dom()) { setTimeout(install, 400); return; }
    css();
    dom();
    window.__ATMOS__.ready = true;
    requestAnimationFrame(loop);
  }
  setTimeout(install, 900);
})();
