/* ==================================================================
 * WILDART · v61.0 野外美術升級（獨立模組，不進 bundle）
 *  1) 地面光斑／暗斑：讓草原、森林、沙漠都有「被打光」的層次
 *  2) 草叢、野花、碎石、蘑菇、枯枝：手繪粗描邊小物，密集鋪在地面
 *  3) 遠景樹線／沙丘：把地圖邊緣的空曠補成有遠景的畫面
 *  4) 森林光柱：斜射的柔光，補足森林的「深度」
 * ================================================================== */
(function () {
  'use strict';
  if (window.__WILDART__) return;

  var INK = 'rgba(44,34,24,.82)';
  var items = [];
  var texc = {};
  var zid = null;

  function cv(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c: c, g: c.getContext('2d') };
  }
  function outline(g, w) { g.strokeStyle = INK; g.lineWidth = w || 5; g.stroke(); }

  function tex(c) {
    var t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  /* ---------------- 貼圖 ---------------- */
  // 草叢（一撮草，手繪粗筆觸）
  function tuftTex(v) {
    var key = 'tuft' + v;
    if (texc[key]) return texc[key];
    var W = 128, H = 120, o = cv(W, H), g = o.g;
    var n = 6 + (v % 4);
    for (var i = 0; i < n; i++) {
      var bx = 64 + (i - (n - 1) / 2) * 8 + rnd(-2, 2);
      var tipX = bx + rnd(-26, 26), tipY = rnd(8, 34);
      g.strokeStyle = v % 3 === 0 ? '#4f7c33' : (v % 3 === 1 ? '#63913e' : '#75a04a');
      g.lineWidth = rnd(3.2, 5.2);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(bx, H - 8);
      g.quadraticCurveTo(bx + (tipX - bx) * 0.28, (H - 8 + tipY) / 2, tipX, tipY);
      g.stroke();
      g.strokeStyle = 'rgba(230,246,150,.22)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(bx - 1, H - 12);
      g.quadraticCurveTo(bx + (tipX - bx) * 0.28 - 1, (H - 8 + tipY) / 2, tipX - 1, tipY + 3);
      g.stroke();
    }
    var sh = g.createLinearGradient(0, H - 26, 0, H);
    sh.addColorStop(0, 'rgba(30,44,18,0)');
    sh.addColorStop(1, 'rgba(30,44,18,.34)');
    g.fillStyle = sh;
    g.beginPath(); g.ellipse(64, H - 6, 42, 9, 0, 0, 6.2832); g.fill();
    texc[key] = tex(o.c);
    return texc[key];
  }

  // 野花叢
  function flowerTex(v) {
    var key = 'flw' + v;
    if (texc[key]) return texc[key];
    var W = 112, H = 112, o = cv(W, H), g = o.g;
    var cols = [['#fff8e6', '#f2c84a'], ['#ffd9e6', '#e86a93'], ['#e6f0ff', '#6d9fe0'], ['#fff0c2', '#e6a03a']][v % 4];
    for (var i = 0; i < 3; i++) {
      var bx = 30 + i * 26 + rnd(-6, 6), by = H - 8;
      var tipY = rnd(24, 46), tipX = bx + rnd(-8, 8);
      g.strokeStyle = '#4f7c33'; g.lineWidth = 2.6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(bx, by); g.lineTo(tipX, tipY); g.stroke();
      for (var k = 0; k < 5; k++) {
        var a = k / 5 * 6.2832;
        g.fillStyle = cols[0];
        g.beginPath(); g.ellipse(tipX + Math.cos(a) * 4.6, tipY + Math.sin(a) * 4.6, 4.2, 2.8, a, 0, 6.2832); g.fill();
      }
      g.fillStyle = cols[1];
      g.beginPath(); g.arc(tipX, tipY, 3, 0, 6.2832); g.fill();
      g.strokeStyle = INK; g.lineWidth = 1;
      g.beginPath(); g.arc(tipX, tipY, 6.2, 0, 6.2832); g.stroke();
    }
    texc[key] = tex(o.c);
    return texc[key];
  }


  // 乾枯草（沙漠／荒地）
  function dryTuftTex(v) {
    var key = 'dry' + v;
    if (texc[key]) return texc[key];
    var W = 128, H = 110, o = cv(W, H), g = o.g;
    var n = 5 + (v % 3);
    for (var i = 0; i < n; i++) {
      var bx = 64 + (i - (n - 1) / 2) * 9 + rnd(-2, 2);
      var tipX = bx + rnd(-24, 24), tipY = rnd(14, 40);
      g.strokeStyle = pick(['#a8863e', '#bd9a4c', '#8e6f32', '#c8a866']);
      g.lineWidth = rnd(2.8, 4.4); g.lineCap = 'round';
      g.beginPath();
      g.moveTo(bx, H - 8);
      g.quadraticCurveTo(bx + (tipX - bx) * 0.3, (H - 8 + tipY) / 2, tipX, tipY);
      g.stroke();
    }
    var sh = g.createLinearGradient(0, H - 22, 0, H);
    sh.addColorStop(0, 'rgba(90,64,28,0)');
    sh.addColorStop(1, 'rgba(90,64,28,.30)');
    g.fillStyle = sh;
    g.beginPath(); g.ellipse(64, H - 6, 38, 8, 0, 0, 6.2832); g.fill();
    texc[key] = tex(o.c);
    return texc[key];
  }

  // 石頭
  function rockTex(v) {
    var key = 'rock' + v;
    if (texc[key]) return texc[key];
    var W = 128, H = 96, o = cv(W, H), g = o.g;
    var base = [v % 2 ? '#9a9384' : '#8b8578', '#b3ab99'];
    g.fillStyle = base[0];
    g.beginPath();
    g.moveTo(14, 82);
    g.quadraticCurveTo(20, 34, 56, 24);
    g.quadraticCurveTo(96, 14, 110, 48);
    g.quadraticCurveTo(120, 78, 96, 84);
    g.closePath();
    g.fill();
    g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke();
    g.save();
    g.beginPath();
    g.moveTo(14, 82);
    g.quadraticCurveTo(20, 34, 56, 24);
    g.quadraticCurveTo(96, 14, 110, 48);
    g.quadraticCurveTo(120, 78, 96, 84);
    g.closePath(); g.clip();
    var lg = g.createLinearGradient(0, 20, 0, 90);
    lg.addColorStop(0, 'rgba(255,252,236,.42)');
    lg.addColorStop(.55, 'rgba(255,252,236,0)');
    lg.addColorStop(1, 'rgba(40,32,22,.34)');
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    if (v % 3 === 0) {
      g.fillStyle = 'rgba(104,132,74,.45)';
      g.beginPath(); g.ellipse(42, 66, 16, 7, -0.4, 0, 6.2832); g.fill();
    }
    g.restore();
    g.strokeStyle = 'rgba(40,32,22,.35)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(58, 30); g.lineTo(72, 62); g.stroke();
    texc[key] = tex(o.c);
    return texc[key];
  }

  // 蘑菇（矮、叢生，有描邊）
  function mushTex(v) {
    var key = 'mush' + v;
    if (texc[key]) return texc[key];
    var W = 96, H = 88, o = cv(W, H), g = o.g;
    var cap = v % 2 ? '#c9b2e6' : '#d8604a';
    var spot = v % 2 ? '#f4ecff' : '#fff3e0';
    for (var i = 0; i < 3; i++) {
      var bx = 26 + i * 22 + rnd(-4, 4);
      var sc = i === 1 ? 1 : 0.72;
      var by = H - 8;
      var cw = 18 * sc, ch = 12 * sc, stemH = 14 * sc;
      g.fillStyle = '#efe6cf';
      g.fillRect(bx - 3.4 * sc, by - stemH - ch * 0.5, 6.8 * sc, stemH + ch * 0.5);
      g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(bx - 3.4 * sc, by - stemH - ch * 0.5, 6.8 * sc, stemH + ch * 0.5);
      g.fillStyle = cap;
      g.beginPath();
      g.ellipse(bx, by - stemH - ch * 0.5, cw, ch, 0, Math.PI, 0);
      g.closePath(); g.fill();
      g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke();
      g.fillStyle = spot;
      g.beginPath(); g.arc(bx - cw * 0.36, by - stemH - ch * 0.86, 2.6 * sc, 0, 6.2832); g.fill();
      g.beginPath(); g.arc(bx + cw * 0.32, by - stemH - ch * 0.74, 2.1 * sc, 0, 6.2832); g.fill();
      g.fillStyle = 'rgba(30,24,16,.20)';
      g.beginPath(); g.ellipse(bx, by, cw * 0.9, 3.2 * sc, 0, 0, 6.2832); g.fill();
    }
    texc[key] = tex(o.c);
    return texc[key];
  }

  // 枯枝荊棘
  function twigTex(v) {
    var key = 'twig' + v;
    if (texc[key]) return texc[key];
    var W = 128, H = 96, o = cv(W, H), g = o.g;
    function branch(x, y, ang, len, wdt, depth) {
      if (depth <= 0 || len < 4) return;
      var x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      g.strokeStyle = v % 2 ? '#7a6242' : '#6a5638';
      g.lineWidth = wdt; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      branch(x2, y2, ang - rnd(0.25, 0.62), len * rnd(0.55, 0.72), wdt * 0.68, depth - 1);
      branch(x2, y2, ang + rnd(0.25, 0.62), len * rnd(0.55, 0.72), wdt * 0.68, depth - 1);
    }
    branch(64, H - 6, -Math.PI / 2 + rnd(-0.2, 0.2), rnd(26, 34), 5, 4);
    g.fillStyle = 'rgba(30,24,16,.18)';
    g.beginPath(); g.ellipse(64, H - 6, 26, 5, 0, 0, 6.2832); g.fill();
    texc[key] = tex(o.c);
    return texc[key];
  }

  // 遠景樹線（一整排樹冠剪影）
  function treeLineTex(v) {
    var key = 'tl' + v;
    if (texc[key]) return texc[key];
    var W = 512, H = 200, o = cv(W, H), g = o.g;
    var dark = v % 2 ? 'rgba(44,66,44,.92)' : 'rgba(58,82,52,.92)';
    var lite = v % 2 ? 'rgba(74,102,62,.9)' : 'rgba(92,120,70,.9)';
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < 16; i++) {
        var cx = i * 34 + (pass ? 14 : 0) + rnd(-6, 6);
        var r = rnd(26, 44) * (pass ? 0.82 : 1);
        var cy = H - 24 - (pass ? 18 : 0) - rnd(0, 22);
        g.fillStyle = pass ? lite : dark;
        g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.fill();
        g.beginPath(); g.arc(cx - r * 0.6, cy + r * 0.36, r * 0.72, 0, 6.2832); g.fill();
        g.beginPath(); g.arc(cx + r * 0.62, cy + r * 0.32, r * 0.66, 0, 6.2832); g.fill();
      }
    }
    // 底部淡出
    var fade = g.createLinearGradient(0, H - 46, 0, H);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = fade; g.fillRect(0, H - 46, W, 46);
    g.globalCompositeOperation = 'source-over';
    texc[key] = tex(o.c);
    return texc[key];
  }

  // 沙丘剪影（遠景）
  function duneLineTex(v) {
    var key = 'dune' + v;
    if (texc[key]) return texc[key];
    var W = 512, H = 160, o = cv(W, H), g = o.g;
    var base = v % 2 ? [214, 189, 140] : [228, 205, 158];
    for (var pass = 0; pass < 2; pass++) {
      g.beginPath();
      g.moveTo(0, H);
      g.lineTo(0, H - 44 - pass * 26);
      for (var x = 0; x <= W; x += 32) {
        var y = H - 44 - pass * 26 - Math.sin((x + pass * 60) / 96) * (12 + pass * 6) - Math.cos(x / 190) * 8;
        g.lineTo(x, y);
      }
      g.lineTo(W, H);
      g.closePath();
      g.fillStyle = 'rgba(' + (base[0] - pass * 16) + ',' + (base[1] - pass * 16) + ',' + (base[2] - pass * 14) + ',.95)';
      g.fill();
    }
    var fade = g.createLinearGradient(0, H - 40, 0, H);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = fade; g.fillRect(0, H - 40, W, 40);
    g.globalCompositeOperation = 'source-over';
    texc[key] = tex(o.c);
    return texc[key];
  }

  // 柔光斑
  function glowTex() {
    if (texc.glow) return texc.glow;
    var S = 256, o = cv(S, S), g = o.g;
    var gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(255,255,255,.55)');
    gr.addColorStop(.45, 'rgba(255,255,255,.22)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    texc.glow = tex(o.c);
    return texc.glow;
  }

  // 森林光柱（橫向羽化，避免出現硬邊斜條）
  function rayTex() {
    if (texc.ray) return texc.ray;
    var W = 160, H = 384, o = cv(W, H), g = o.g;
    var lgY = g.createLinearGradient(0, 0, 0, H);
    lgY.addColorStop(0, 'rgba(255,250,214,.30)');
    lgY.addColorStop(.5, 'rgba(255,250,214,.11)');
    lgY.addColorStop(1, 'rgba(255,250,214,0)');
    g.fillStyle = lgY;
    g.beginPath();
    g.moveTo(66, 0); g.lineTo(94, 0); g.lineTo(132, H); g.lineTo(28, H);
    g.closePath(); g.fill();
    g.globalCompositeOperation = 'destination-in';
    var lgX = g.createLinearGradient(0, 0, W, 0);
    lgX.addColorStop(0, 'rgba(0,0,0,0)');
    lgX.addColorStop(.40, 'rgba(0,0,0,1)');
    lgX.addColorStop(.60, 'rgba(0,0,0,1)');
    lgX.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lgX; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    texc.ray = tex(o.c);
    return texc.ray;
  }

  // 蕨類叢
  function fernTex(v) {
    if (texc['fn' + v]) return texc['fn' + v];
    var W = 240, H = 190, o = cv(W, H), g = o.g;
    g.clearRect(0, 0, W, H);
    var base = [120, H - 8];
    for (var i = 0; i < 7; i++) {
      var ang = -Math.PI / 2 + (i - 3) * 0.38 + (v ? 0.08 : -0.05);
      var len = 110 + (i % 3) * 24;
      var ex = base[0] + Math.cos(ang) * len * 0.92;
      var ey = base[1] + Math.sin(ang) * len;
      // 葉軸
      g.beginPath(); g.moveTo(base[0], base[1]);
      g.quadraticCurveTo(base[0] + Math.cos(ang) * len * 0.4, base[1] + Math.sin(ang) * len * 0.75, ex, ey);
      g.strokeStyle = '#2c4a2c'; g.lineWidth = 4; g.stroke();
      // 羽葉
      for (var t = 0.18; t < 1.02; t += 0.13) {
        var px = base[0] + Math.cos(ang) * len * 0.92 * t;
        var py = base[1] + Math.sin(ang) * len * t;
        var ll = 26 * (1 - t * 0.55);
        [-1, 1].forEach(function (sd) {
          g.beginPath();
          g.moveTo(px, py);
          g.quadraticCurveTo(px + Math.cos(ang + sd * 1.15) * ll * 0.6,
            py + Math.sin(ang + sd * 1.15) * ll * 0.6,
            px + Math.cos(ang + sd * 1.32) * ll, py + Math.sin(ang + sd * 1.32) * ll * 0.9);
          g.quadraticCurveTo(px + Math.cos(ang + sd * 0.8) * ll * 0.5,
            py + Math.sin(ang + sd * 0.8) * ll * 0.5, px, py);
          g.fillStyle = i % 2 ? '#4a7440' : '#3b6136'; g.fill();
          g.strokeStyle = 'rgba(28,48,28,.55)'; g.lineWidth = 1.3; g.stroke();
        });
      }
    }
    texc['fn' + v] = tex(o.c);
    return texc['fn' + v];
  }

  // 灌木
  function bushTex(v) {
    if (texc['bs' + v]) return texc['bs' + v];
    var W = 260, H = 180, o = cv(W, H), g = o.g;
    g.clearRect(0, 0, W, H);
    var B = [[130, 118, 78, 54], [86, 128, 52, 38], [176, 128, 52, 38], [110, 88, 56, 40], [156, 88, 52, 38]];
    B.forEach(function (b) {
      g.beginPath(); g.ellipse(b[0], b[1] + 6, b[2] * 1.05, b[3] * 1.02, 0, 0, 6.28);
      g.fillStyle = '#25401f'; g.fill();
    });
    B.forEach(function (b, i) {
      g.beginPath(); g.ellipse(b[0], b[1], b[2], b[3], 0, 0, 6.28);
      g.fillStyle = i % 2 ? '#3d6434' : '#4b7540'; g.fill();
    });
    B.slice(0, 3).forEach(function (b) {
      g.beginPath(); g.ellipse(b[0] - b[2] * 0.2, b[1] - b[3] * 0.34, b[2] * 0.44, b[3] * 0.3, -0.4, 0, 6.28);
      g.fillStyle = 'rgba(140,180,104,.34)'; g.fill();
    });
    // 小葉點
    for (var i = 0; i < 46; i++) {
      var a = Math.random() * 6.2832, r = 30 + Math.random() * 70;
      g.beginPath(); g.arc(130 + Math.cos(a) * r, 108 + Math.sin(a) * r * 0.7, 3 + Math.random() * 5, 0, 6.28);
      g.fillStyle = Math.random() < 0.5 ? '#3a5f32' : '#527e42'; g.fill();
    }
    if (v) {
      for (var k = 0; k < 6; k++) {
        g.beginPath(); g.arc(96 + k * 13, 96 + (k % 2) * 14, 4, 0, 6.28);
        g.fillStyle = k % 2 ? '#e0707a' : '#e8c25c'; g.fill();
      }
    }
    texc['bs' + v] = tex(o.c);
    return texc['bs' + v];
  }

  // 倒木
  function logTex(v) {
    if (texc['lg' + v]) return texc['lg' + v];
    var W = 480, H = 190, o = cv(W, H), g = o.g;
    g.clearRect(0, 0, W, H);
    // 主幹（橫躺）
    g.beginPath();
    g.moveTo(60, 120); g.quadraticCurveTo(240, 78, 420, 112);
    g.lineTo(420, 168); g.quadraticCurveTo(240, 176, 60, 168);
    g.closePath();
    g.fillStyle = v ? '#6a5237' : '#5b4630'; g.fill(); outline(g, 5);
    // 端面年輪
    g.beginPath(); g.ellipse(60, 144, 26, 28, 0, 0, 6.28);
    g.fillStyle = '#8a6a44'; g.fill(); outline(g, 4);
    [16, 9, 4].forEach(function (r) {
      g.beginPath(); g.ellipse(60, 144, r, r * 1.05, 0, 0, 6.28);
      g.strokeStyle = 'rgba(70,50,30,.55)'; g.lineWidth = 2; g.stroke();
    });
    // 樹皮裂紋
    for (var i = 0; i < 9; i++) {
      var x = 100 + i * 34;
      g.beginPath(); g.moveTo(x, 108 + Math.sin(i) * 6);
      g.quadraticCurveTo(x + 6, 140, x - 2, 166);
      g.strokeStyle = 'rgba(40,28,16,.4)'; g.lineWidth = 2.6; g.stroke();
    }
    // 苔
    for (var k = 0; k < 14; k++) {
      g.fillStyle = 'rgba(96,132,62,.5)';
      g.beginPath(); g.ellipse(90 + Math.random() * 320, 92 + Math.random() * 40,
        8 + Math.random() * 16, 4 + Math.random() * 7, 0, 0, 6.28); g.fill();
    }
    texc['lg' + v] = tex(o.c);
    return texc['lg' + v];
  }

  // 螢火蟲光點
  function fireflyTex() {
    if (texc.ff) return texc.ff;
    var o = cv(64, 64), g = o.g;
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,214,1)');
    gr.addColorStop(.22, 'rgba(236,255,150,.82)');
    gr.addColorStop(.55, 'rgba(190,240,110,.26)');
    gr.addColorStop(1, 'rgba(160,230,90,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    texc.ff = tex(o.c);
    return texc.ff;
  }

  // 森林大樹：粗樹幹（帶樹皮溝紋、根部外擴、地面暗部）
  function trunkTex(v) {
    if (texc['tr' + v]) return texc['tr' + v];
    var W = 200, H = 420, o = cv(W, H), g = o.g;
    g.clearRect(0, 0, W, H);
    function body(sp) {
      g.beginPath();
      g.moveTo(100 - 26 - sp, H);
      g.quadraticCurveTo(100 - 20, H * 0.55, 100 - 15 - sp, 0);
      g.lineTo(100 + 15 + sp, 0);
      g.quadraticCurveTo(100 + 20, H * 0.55, 100 + 26 + sp, H);
      g.closePath();
    }
    body(0); g.fillStyle = v ? '#6a5237' : '#5d4832'; g.fill(); outline(g, 6);
    // 樹皮溝紋
    for (var i = -3; i <= 3; i++) {
      g.beginPath();
      g.moveTo(100 + i * 7, 6);
      for (var y = 6; y < H - 10; y += 26) {
        g.lineTo(100 + i * 7 + Math.sin(y / 40 + i) * 4, y);
      }
      g.strokeStyle = i % 2 ? 'rgba(42,30,18,.34)' : 'rgba(214,186,140,.22)';
      g.lineWidth = 2.6;
      g.stroke();
    }
    // 根部外擴
    g.beginPath();
    g.moveTo(46, H); g.quadraticCurveTo(70, H - 26, 96, H - 34);
    g.lineTo(104, H - 34); g.quadraticCurveTo(134, H - 26, 156, H);
    g.closePath(); g.fillStyle = v ? '#5a4530' : '#4e3b28'; g.fill(); outline(g, 5);
    // 苔痕
    for (var k = 0; k < 9; k++) {
      var mx = 74 + Math.random() * 54, my = 60 + Math.random() * (H - 120);
      g.fillStyle = 'rgba(96,128,66,.28)';
      g.beginPath(); g.ellipse(mx, my, 5 + Math.random() * 8, 3 + Math.random() * 5, 0, 0, 6.28); g.fill();
    }
    texc['tr' + v] = tex(o.c);
    return texc['tr' + v];
  }

  // 森林樹冠：多層葉簇，深描邊（跟角色 sprite 同語彙）
  function canopyTex(v) {
    if (texc['cp' + v]) return texc['cp' + v];
    var W = 480, H = 360, o = cv(W, H), g = o.g;
    g.clearRect(0, 0, W, H);
    var blobs = [
      [240, 210, 128, 96], [150, 176, 96, 72], [330, 176, 96, 72],
      [240, 130, 104, 74], [186, 116, 72, 54], [296, 116, 72, 54],
      [120, 214, 62, 48], [360, 214, 62, 48]
    ];
    var dark = v ? '#2f4d33' : '#28422c', mid = v ? '#3d6340' : '#33553a', lite = v ? '#547f4c' : '#4a7042';
    // 底層深綠剪影（描邊感）
    blobs.forEach(function (b) {
      g.beginPath(); g.ellipse(b[0], b[1] + 8, b[2] * 1.04, b[3] * 1.02, 0, 0, 6.28);
      g.fillStyle = dark; g.fill();
    });
    blobs.forEach(function (b, i) {
      g.beginPath(); g.ellipse(b[0], b[1], b[2], b[3], 0, 0, 6.28);
      g.fillStyle = i % 3 === 0 ? lite : mid; g.fill();
    });
    // 受光高光
    blobs.slice(0, 6).forEach(function (b) {
      g.beginPath(); g.ellipse(b[0] - b[2] * 0.22, b[1] - b[3] * 0.30, b[2] * 0.42, b[3] * 0.32, -0.3, 0, 6.28);
      g.fillStyle = 'rgba(150,190,110,.30)'; g.fill();
    });
    // 葉緣細葉尖
    for (var i = 0; i < 90; i++) {
      var a = Math.random() * 6.2832, r = 150 + Math.random() * 90;
      var px = 240 + Math.cos(a) * r * 0.98, py = 190 + Math.sin(a) * r * 0.72;
      g.beginPath(); g.arc(px, py, 3 + Math.random() * 6, 0, 6.28);
      g.fillStyle = Math.random() < 0.5 ? mid : dark; g.fill();
    }
    texc['cp' + v] = tex(o.c);
    return texc['cp' + v];
  }

  // 藤蔓
  function vineTex(v) {
    if (texc['vn' + v]) return texc['vn' + v];
    var W = 120, H = 300, o = cv(W, H), g = o.g;
    g.clearRect(0, 0, W, H);
    for (var s2 = 0; s2 < 3; s2++) {
      var x0 = 26 + s2 * 34, len = H * (0.6 + s2 * 0.16);
      g.beginPath(); g.moveTo(x0, 0);
      for (var y = 0; y < len; y += 14) g.lineTo(x0 + Math.sin(y / 34 + s2) * 9, y);
      g.strokeStyle = '#3c5a34'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = 'rgba(120,150,86,.55)'; g.lineWidth = 1.2; g.stroke();
      for (var y2 = 12; y2 < len; y2 += 26) {
        var lx = x0 + Math.sin(y2 / 34 + s2) * 9;
        g.beginPath(); g.ellipse(lx + (y2 % 52 ? 8 : -8), y2, 7, 4.5, y2 % 52 ? 0.5 : -0.5, 0, 6.28);
        g.fillStyle = s2 % 2 ? '#4e7a3c' : '#5d8a44'; g.fill();
      }
    }
    texc['vn' + v] = tex(o.c);
    return texc['vn' + v];
  }

  // 沙漠風化岩柱
  function pillarTex(v) {
    if (texc['pl' + v]) return texc['pl' + v];
    var W = 200, H = 480, o = cv(W, H), g = o.g;
    g.clearRect(0, 0, W, H);
    var top = 30 + v * 26;
    function body(sp) {
      g.beginPath();
      g.moveTo(100 - 34 - sp, H);
      g.lineTo(100 - 26, top + 40);
      g.lineTo(100 - 20 - sp, top + 8);
      g.lineTo(100 + 16 + sp, top);
      g.lineTo(100 + 26, top + 40);
      g.lineTo(100 + 34 + sp, H);
      g.closePath();
    }
    body(0); g.fillStyle = '#8a6539'; g.fill(); outline(g, 6);
    // 層理
    for (var y = top + 26; y < H; y += 26 + (y % 3) * 6) {
      g.beginPath();
      g.moveTo(100 - 30, y); g.lineTo(100 + 30, y + (y % 2 ? 2 : -2));
      g.strokeStyle = 'rgba(150,112,60,.45)'; g.lineWidth = 3; g.stroke();
    }
    // 受光／背光
    var lg = g.createLinearGradient(60, 0, 150, 0);
    lg.addColorStop(0, 'rgba(58,38,18,.46)');
    lg.addColorStop(.40, 'rgba(255,232,180,.26)');
    lg.addColorStop(1, 'rgba(52,34,16,.5)');
    g.save(); body(0); g.clip(); g.fillStyle = lg; g.fillRect(0, 0, W, H); g.restore();
    // 頂部風蝕凹
    g.beginPath(); g.ellipse(100, top + 4, 22, 8, 0, 0, 6.28);
    g.fillStyle = 'rgba(120,90,50,.5)'; g.fill();
    texc['pl' + v] = tex(o.c);
    return texc['pl' + v];
  }

  // 沙漠小綠洲（貼地）
  function oasisTex() {
    if (texc.oas) return texc.oas;
    var W = 420, H = 300, o = cv(W, H), g = o.g;
    g.clearRect(0, 0, W, H);
    // 濕沙圈
    var gd = g.createRadialGradient(210, 160, 30, 210, 160, 180);
    gd.addColorStop(0, 'rgba(120,96,54,.55)');
    gd.addColorStop(.7, 'rgba(150,120,70,.28)');
    gd.addColorStop(1, 'rgba(170,140,86,0)');
    g.fillStyle = gd; g.beginPath(); g.ellipse(210, 160, 200, 140, 0, 0, 6.28); g.fill();
    // 水面
    g.beginPath(); g.ellipse(210, 160, 118, 74, 0, 0, 6.28);
    g.fillStyle = '#3f8fa8'; g.fill();
    g.strokeStyle = 'rgba(38,74,74,.5)'; g.lineWidth = 4; g.stroke();
    var wl = g.createLinearGradient(120, 100, 300, 230);
    wl.addColorStop(0, 'rgba(255,255,255,.30)');
    wl.addColorStop(.5, 'rgba(120,200,210,.16)');
    wl.addColorStop(1, 'rgba(20,70,80,.24)');
    g.fillStyle = wl; g.beginPath(); g.ellipse(210, 160, 118, 74, 0, 0, 6.28); g.fill();
    // 水中倒影光斑
    for (var i = 0; i < 16; i++) {
      var a = Math.random() * 6.2832, r = Math.random() * 100;
      g.fillStyle = 'rgba(230,250,255,' + (0.16 + Math.random() * 0.3) + ')';
      g.beginPath(); g.ellipse(210 + Math.cos(a) * r, 158 + Math.sin(a) * r * 0.58,
        4 + Math.random() * 10, 1.6 + Math.random() * 3, 0, 0, 6.28); g.fill();
    }
    // 岸邊蘆葦
    for (var k = 0; k < 26; k++) {
      var aa = Math.random() * 6.2832;
      var px = 210 + Math.cos(aa) * (118 + Math.random() * 42);
      var py = 160 + Math.sin(aa) * (74 + Math.random() * 26);
      g.strokeStyle = 'rgba(96,124,64,.8)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px - 2, py - 10, px - 5, py - 18); g.stroke();
    }
    texc.oas = tex(o.c);
    return texc.oas;
  }

  // 貼地平面（綠洲等）
  function addGround(map, x, z, w, h, order, opacity) {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: map, transparent: true, depthWrite: false, depthTest: false, opacity: opacity == null ? 1 : opacity }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, R.terrainY(x, z) + 0.05, z);
    m.renderOrder = order || 3;
    R.ZONE.group.add(m);
    items.push(m);
  }

  /* ---------------- 放置 ---------------- */
  function addSprite(map, x, z, w, h, order, opts) {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return null;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: map, transparent: true, depthWrite: false, depthTest: false,
      color: (opts && opts.color) || 0xffffff,
      opacity: (opts && opts.opacity) != null ? opts.opacity : 1,
      blending: (opts && opts.blend) || THREE.NormalBlending
    }));
    sp.center.set(0.5, 0);
    sp.scale.set(w, h, 1);
    sp.position.set(x, R.terrainY(x, z) + ((opts && opts.y) || 0), z);
    sp.renderOrder = order;
    R.ZONE.group.add(sp);
    items.push(sp);
    return sp;
  }

  function addBlob(x, z, size, color, opacity, order) {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex(), transparent: true, depthWrite: false, depthTest: false,
      color: color, opacity: opacity
    }));
    sp.center.set(0.5, 0.5);
    sp.scale.set(size, size * 0.62, 1);
    sp.position.set(x, R.terrainY(x, z) + 0.045, z);
    sp.renderOrder = order || 2;
    R.ZONE.group.add(sp);
    items.push(sp);
  }

  function clearAll() {
    items.forEach(function (sp) { if (sp && sp.parent) sp.parent.remove(sp); });
    items = [];
  }
  function dropGrade() {
    try {
      var cvx = document.querySelector('#app > canvas');
      if (cvx) cvx.classList.remove('grade-wild');
    } catch (e) {}
  }


  /* ══════════ v61.6 野外氛圍層：森林霧・草地蝴蝶・沙地腳印 ══════════ */
  function fogTex() {
    return tex((function () {
      var c = document.createElement('canvas'); c.width = 256; c.height = 128;
      var g = c.getContext('2d');
      var rg = g.createRadialGradient(128, 64, 4, 128, 64, 120);
      rg.addColorStop(0, 'rgba(232,240,232,.55)');
      rg.addColorStop(0.5, 'rgba(232,240,232,.24)');
      rg.addColorStop(1, 'rgba(232,240,232,0)');
      g.fillStyle = rg;
      g.beginPath(); g.ellipse(128, 64, 124, 58, 0, 0, 6.283); g.fill();
      return c;
    })());
  }

  function butterflyTex(colA, colB) {
    return tex((function () {
      var c = document.createElement('canvas'); c.width = 48; c.height = 48;
      var g = c.getContext('2d');
      g.translate(24, 24);
      [-1, 1].forEach(function (s) {
        g.fillStyle = colA;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(s * 15, -16, s * 17, -2);
        g.quadraticCurveTo(s * 16, 7, 0, 3);
        g.closePath(); g.fill();
        g.fillStyle = colB;
        g.beginPath();
        g.moveTo(0, 2);
        g.quadraticCurveTo(s * 12, 12, s * 10, 16);
        g.quadraticCurveTo(s * 5, 13, 0, 5);
        g.closePath(); g.fill();
      });
      g.strokeStyle = 'rgba(40,30,22,.75)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 6); g.stroke();
      return c;
    })());
  }

  function footprintTex() {
    return tex((function () {
      var c = document.createElement('canvas'); c.width = 96; c.height = 96;
      var g = c.getContext('2d');
      g.fillStyle = 'rgba(112,82,44,.5)';
      g.beginPath(); g.ellipse(48, 44, 12, 17, 0, 0, 6.283); g.fill();
      g.beginPath(); g.ellipse(48, 70, 9, 7, 0, 0, 6.283); g.fill();
      return c;
    })());
  }

  function ambientLayer(kind) {
    if (kind === 'forest') {
      var fg = fogTex();
      for (var i = 0; i < 6; i++) {
        var fx = (Math.random() * 34) - 17, fz = (Math.random() * 30) - 6;
        addSprite(fg, fx, fz, 9 + Math.random() * 5, 3.4 + Math.random() * 1.6, 22,
          { opacity: 0.20 + Math.random() * 0.12 });
      }
    } else if (kind === 'grass') {
      var bf = [butterflyTex('#f6d94e', '#c79a1e'), butterflyTex('#f0a0bc', '#b95a7c'), butterflyTex('#a9cdf2', '#5c8ec4')];
      for (var j = 0; j < 12; j++) {
        var bx = (Math.random() * 28) - 14, bz = (Math.random() * 26) - 6;
        addSprite(bf[j % 3], bx, bz, 0.62, 0.62, 26, { y: 0.8 + Math.random() * 0.7 });
      }
    } else if (kind === 'sand') {
      var fp = footprintTex();
      var px = -4, pz = 2;
      for (var k = 0; k < 10; k++) {
        px += (Math.random() * 1.6) - 0.6;
        pz += 0.9 + Math.random() * 0.5;
        addGround(fp, px + (k % 2 ? 0.28 : -0.28), pz, 0.62, 0.62, 4, 0.9);
      }
    }
  }

  function build() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return;
    clearAll();
    var id = R.ZONE.id;
    // 地圖地形：直接查表（WORLDMAPS 不一定對外暴露）
    if (id === 'prt_fild08' || id === 'prontera' || id === 'geffen') return; // v70.61 南門/中央整區重做:野外拼貼不再生成;v70.77 吉芬城不進野外拼貼
    var KIND = { gef_fild07: 'forest', moc_fild07: 'sand' };
    var kind = KIND[id] || 'grass';

    // 1) 地面光斑 / 暗斑：所有野外共通
    var lightCol = kind === 'sand' ? 0xfff3d0 : (kind === 'forest' ? 0xd8f0c0 : 0xfff0c8);
    var darkCol = kind === 'sand' ? 0xa07c46 : (kind === 'forest' ? 0x1d2a1c : 0x2c3a1e);
    for (var i = 0; i < 9; i++) {
      var a = Math.random() * 6.2832, r = rnd(6, 44);
      addBlob(Math.cos(a) * r, Math.sin(a) * r, rnd(4.5, 9.5), lightCol, rnd(0.04, 0.075), 2);
    }
    for (i = 0; i < 6; i++) {
      a = Math.random() * 6.2832; r = rnd(8, 44);
      addBlob(Math.cos(a) * r, Math.sin(a) * r, rnd(4, 8.5), darkCol, rnd(0.05, 0.09), 2);
    }

    // v61.6 氛圍層（森林霧／草地蝴蝶／沙地腳印）
    ambientLayer(kind);

    // 2) 依地形撒小物
    var tufts = kind === 'sand' ? 14 : (kind === 'forest' ? 46 : 88);
    for (i = 0; i < tufts; i++) {
      a = Math.random() * 6.2832; r = Math.sqrt(Math.random()) * 46 + 3;
      var x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) < 2.2 && Math.abs(z) < 2.2) continue;
      var sc = rnd(0.75, 1.7);
      var tt = kind === 'sand' ? dryTuftTex((Math.random() * 3) | 0) : tuftTex((Math.random() * 3) | 0);
      addSprite(tt, x, z, sc * 1.5, sc * 1.5, 3,
        { opacity: kind === 'forest' ? 0.95 : 1 });
    }

    if (kind === 'grass' || kind === 'forest') {
      for (i = 0; i < 22; i++) {
        a = Math.random() * 6.2832; r = Math.sqrt(Math.random()) * 42 + 5;
        var fx = Math.cos(a) * r, fz = Math.sin(a) * r;
        var fs = rnd(0.7, 1.2);
        addSprite(flowerTex((Math.random() * 4) | 0), fx, fz, fs * 1.35, fs * 1.35, 3, {});
      }
    }

    var rocks = kind === 'sand' ? 16 : 11;
    for (i = 0; i < rocks; i++) {
      a = Math.random() * 6.2832; r = Math.sqrt(Math.random()) * 44 + 4;
      var rx = Math.cos(a) * r, rz = Math.sin(a) * r;
      var rs = rnd(0.65, 1.5);
      addSprite(rockTex((Math.random() * 3) | 0), rx, rz, rs * 1.7, rs * 1.3, 4, {});
    }

    if (kind === 'forest') {
      for (i = 0; i < 7; i++) {
        a = Math.random() * 6.2832; r = Math.sqrt(Math.random()) * 42 + 4;
        var mx = Math.cos(a) * r, mz = Math.sin(a) * r;
        var ms = rnd(0.55, 1.0);
        addSprite(mushTex((Math.random() * 2) | 0), mx, mz, ms * 1.5, ms * 1.4, 4, {});
      }
      // 大型草叢（森林底層）
      for (i = 0; i < 20; i++) {
        a = Math.random() * 6.2832; r = Math.sqrt(Math.random()) * 38 + 4;
        var gxx = Math.cos(a) * r, gzz = Math.sin(a) * r;
        var gs2 = rnd(1.9, 3.0);
        addSprite(tuftTex((Math.random() * 3) | 0), gxx, gzz, gs2 * 1.5, gs2 * 1.6, 4, { opacity: 0.9 });
      }
      // 灌木
      for (i = 0; i < 12; i++) {
        a = Math.random() * 6.2832; r = Math.sqrt(Math.random()) * 36 + 6;
        var bxx = Math.cos(a) * r, bzz = Math.sin(a) * r;
        var bsc = rnd(0.8, 1.35);
        addSprite(bushTex((Math.random() * 2) | 0), bxx, bzz, bsc * 2.6, bsc * 1.8, 5, {});
      }
      // 倒木
      [[-8.5, -12.0, 0], [9.2, -13.5, 1], [-11.5, 9.5, 1]].forEach(function (L) {
        addSprite(logTex(L[2]), L[0], L[1], 4.4, 1.7, 6, {});
      });
      // 螢火蟲（樹蔭裡的點光）
      for (i = 0; i < 20; i++) {
        a = Math.random() * 6.2832; r = Math.sqrt(Math.random()) * 30 + 3;
        var ffx = Math.cos(a) * r, ffz = Math.sin(a) * r;
        addSprite(fireflyTex(), ffx, ffz, rnd(0.5, 0.95), rnd(0.5, 0.95), 7,
          { blend: THREE.AdditiveBlending, opacity: rnd(0.34, 0.6), y: rnd(0.5, 1.8) });
      }
      // 光柱
      for (i = 0; i < 7; i++) {
        a = Math.random() * 6.2832; r = rnd(10, 40);
        var gx = Math.cos(a) * r, gz = Math.sin(a) * r;
        var gs = rnd(6, 11);
        addSprite(rayTex(), gx, gz, gs * 1.0, gs, 6,
          { blend: THREE.AdditiveBlending, opacity: rnd(0.16, 0.26), y: 2.4 });
      }
    }

    if (kind === 'sand') {
      // 風化岩柱
      [[-9.5, -11.0, 1.0, 0], [9.8, -12.6, 0.86, 1], [11.0, 7.5, 0.9, 0], [-11.2, 8.2, 0.88, 1]].forEach(function (P) {
        var px = P[0], pz = P[1], sc = P[2];
        addBlob(px, pz + 0.5, 4.4 * sc, 0x7d5a34, 0.34, 2);
        addSprite(pillarTex(P[3]), px, pz, 4.2 * sc, 8.6 * sc, 8, {});
      });
      // 小綠洲
      addGround(oasisTex(), 7.2, 12.5, 10, 7.4, 2, 0.96);
      for (i = 0; i < 12; i++) {
        a = Math.random() * 6.2832; r = Math.sqrt(Math.random()) * 44 + 4;
        var tx = Math.cos(a) * r, tz = Math.sin(a) * r;
        var ts = rnd(0.7, 1.3);
        addSprite(twigTex((Math.random() * 2) | 0), tx, tz, ts * 1.8, ts * 1.35, 4, {});
      }
    }

    // 3) 遠景：樹線 / 沙丘（貼在地圖邊緣，壓低飽和度當背景）
    var lineTex = kind === 'sand' ? duneLineTex : treeLineTex;
    for (i = 0; i < 12; i++) {
      var ang = (i / 12) * 6.2832 + rnd(-0.1, 0.1);
      var rr = kind === 'sand' ? 43 : 42;
      var lx = Math.cos(ang) * rr, lz = Math.sin(ang) * rr;
      var lw = rnd(22, 32);
      addSprite(lineTex((Math.random() * 2) | 0), lx, lz, lw, lw * 0.38, 1,
        { opacity: kind === 'sand' ? 0.62 : 0.66 });
    }
  }

  /* ---------------- 監看地圖切換 ---------------- */
  function tick() {
    requestAnimationFrame(tick);
    var R = window.__RO3__;
    if (!R || !R.ZONE) return;
    var id = R.ZONE.id;
    if (id === zid) return;
    // 城鎮與副本地圖不處理（各自有自己的美術層）
    if (id === 'prontera' || id === 'geffen' || id === 'c_tower4' || !id) { zid = id; clearAll(); dropGrade(); return; }
    if (!R.ZONE.built) return;
    zid = id;
    clearAll();
    setTimeout(function () { if (zid === id) build(); }, 180);
    setTimeout(function () { if (zid === id) build(); }, 1400);
  }
  tick();

  window.__WILDART__ = {
    ready: true,
    items: function () { return items.length; },
    rebuild: function () { clearAll(); zid = null; }
  };
})();
