/* ==================================================================
 * TOWNART · v59.2 城鎮美術升級（獨立模組，不進 bundle）
 *  1) 街道家具：長椅 / 木桶 / 木箱 / 花盆 / 路牌 / 旗幟（帶深色描邊，跟角色 sprite 同語彙）
 *  2) 店鋪霓虹外框：夜晚發光、呼吸、輕微閃爍
 *  3) 廣場地磚大圓盤：打破單調格紋，讓噴水池周邊有「設計過」的廣場感
 * ================================================================== */
(function () {
  'use strict';
  if (window.__TOWNART__) return;

  var INK = '#2b241d';
  var items = [];        // { sp, shadow }
  var neons = [];        // { sp, glow, col, ph, pool }
  var outs = [];         // 描邊剪影 { sp, src }
  var glows = [];        // 房屋窗光 { sp }
  var inlay = null;
  var zid = '';
  var texc = {};
  var tickN = 0;

  function cv(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c: c, g: c.getContext('2d') };
  }
  function tex(c) {
    var t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function outline(g, w, col) {
    g.strokeStyle = col || INK;
    g.lineWidth = w || 4;
    g.stroke();
  }

  /* ---------------- 影子 ---------------- */
  function shadowTex() {
    if (texc.shad) return texc.shad;
    var o = cv(128, 128), g = o.g;
    var grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grd.addColorStop(0, 'rgba(0,0,0,.5)');
    grd.addColorStop(.6, 'rgba(0,0,0,.26)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.save(); g.translate(64, 64); g.scale(1, .55); g.translate(-64, -64);
    g.fillRect(0, 0, 128, 128); g.restore();
    texc.shad = tex(o.c);
    return texc.shad;
  }

  /* ---------------- 街道家具 ---------------- */
  function benchTex() {
    if (texc.bench) return texc.bench;
    var o = cv(200, 140), g = o.g;
    // 腳
    g.fillStyle = '#4a3a2a';
    [[30, 78], [140, 78]].forEach(function (p) {
      rr(g, p[0], p[1], 16, 52, 4); g.fill(); outline(g, 3);
    });
    // 座板
    var wg = g.createLinearGradient(0, 60, 0, 96);
    wg.addColorStop(0, '#b98a52'); wg.addColorStop(1, '#8d6238');
    g.fillStyle = wg; rr(g, 16, 62, 168, 30, 8); g.fill(); outline(g, 4);
    // 靠背
    var bg = g.createLinearGradient(0, 8, 0, 46);
    bg.addColorStop(0, '#c2915a'); bg.addColorStop(1, '#94693c');
    g.fillStyle = bg; rr(g, 22, 10, 156, 16, 7); g.fill(); outline(g, 4);
    rr(g, 22, 32, 156, 14, 6); g.fill(); outline(g, 3);
    // 木紋
    g.strokeStyle = 'rgba(60,40,24,.35)'; g.lineWidth = 2;
    [72, 84].forEach(function (y) {
      g.beginPath(); g.moveTo(22, y); g.lineTo(180, y); g.stroke();
    });
    // 高光
    g.fillStyle = 'rgba(255,238,200,.22)'; rr(g, 20, 64, 160, 6, 3); g.fill();
    texc.bench = tex(o.c);
    return texc.bench;
  }

  function barrelTex() {
    if (texc.barrel) return texc.barrel;
    var o = cv(120, 150), g = o.g;
    var bg = g.createLinearGradient(18, 0, 102, 0);
    bg.addColorStop(0, '#7d5732'); bg.addColorStop(.4, '#b98a52');
    bg.addColorStop(.68, '#95673b'); bg.addColorStop(1, '#6f4a2a');
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(24, 18); g.quadraticCurveTo(8, 74, 24, 132);
    g.lineTo(96, 132); g.quadraticCurveTo(112, 74, 96, 18);
    g.closePath(); g.fill(); outline(g, 4);
    // 桶蓋
    g.fillStyle = '#a97c48';
    g.beginPath(); g.ellipse(60, 18, 36, 10, 0, 0, 7); g.fill(); outline(g, 4);
    // 鐵箍
    g.strokeStyle = '#4d4740'; g.lineWidth = 7;
    [46, 78, 110].forEach(function (y) {
      g.beginPath(); g.moveTo(13 + (y - 18) * 0.02, y); g.lineTo(107 - (y - 18) * 0.02, y); g.stroke();
    });
    g.strokeStyle = 'rgba(255,235,190,.25)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(36, 28); g.lineTo(34, 122); g.stroke();
    texc.barrel = tex(o.c);
    return texc.barrel;
  }

  function crateTex() {
    if (texc.crate) return texc.crate;
    var o = cv(130, 120), g = o.g;
    var wg = g.createLinearGradient(0, 20, 0, 112);
    wg.addColorStop(0, '#c2915a'); wg.addColorStop(1, '#8d6238');
    g.fillStyle = wg; rr(g, 12, 18, 106, 92, 6); g.fill(); outline(g, 4);
    g.strokeStyle = '#6b4b2c'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(16, 22); g.lineTo(114, 106); g.moveTo(114, 22); g.lineTo(16, 106); g.stroke();
    g.strokeStyle = 'rgba(43,36,29,.75)'; g.lineWidth = 4;
    rr(g, 12, 18, 106, 92, 6); g.stroke();
    g.fillStyle = 'rgba(255,240,210,.18)'; rr(g, 16, 22, 98, 8, 4); g.fill();
    texc.crate = tex(o.c);
    return texc.crate;
  }

  function planterTex() {
    if (texc.planter) return texc.planter;
    var o = cv(140, 170), g = o.g;
    // 盆
    var pg = g.createLinearGradient(0, 110, 0, 160);
    pg.addColorStop(0, '#c9bfa8'); pg.addColorStop(1, '#9a8f78');
    g.fillStyle = pg;
    g.beginPath(); g.moveTo(24, 108); g.lineTo(116, 108); g.lineTo(106, 158); g.lineTo(34, 158);
    g.closePath(); g.fill(); outline(g, 4);
    g.fillStyle = '#b3a68d'; g.beginPath(); g.ellipse(70, 108, 46, 12, 0, 0, 7); g.fill(); outline(g, 4);
    // 泥土
    g.fillStyle = '#5a4630';
    g.beginPath(); g.ellipse(70, 108, 38, 9, 0, 0, 7); g.fill();
    // 葉
    for (var i = 0; i < 9; i++) {
      var a = -0.3 + (i / 8) * 3.4;
      g.fillStyle = i % 2 ? '#4f7a3c' : '#68964b';
      g.save(); g.translate(70 + Math.cos(a) * 22, 96 + Math.sin(a) * 8);
      g.rotate(a - 1.5);
      g.beginPath(); g.ellipse(0, -16, 9, 22, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(43,36,29,.55)'; g.lineWidth = 2; g.stroke();
      g.restore();
    }
    // 花
    var cols = ['#f2718f', '#ffd267', '#f0f0f8', '#e879b6'];
    for (var k = 0; k < 7; k++) {
      var fx = 40 + (k % 4) * 20 + (k % 2) * 4, fy = 62 - ((k * 7) % 18);
      for (var p = 0; p < 5; p++) {
        var pa = p / 5 * 6.28;
        g.fillStyle = cols[k % cols.length];
        g.beginPath(); g.ellipse(fx + Math.cos(pa) * 6, fy + Math.sin(pa) * 6, 5, 3.4, pa, 0, 7); g.fill();
      }
      g.fillStyle = '#ffe07a'; g.beginPath(); g.arc(fx, fy, 3, 0, 7); g.fill();
    }
    texc.planter = tex(o.c);
    return texc.planter;
  }

  function signTex() {
    if (texc.sign) return texc.sign;
    var o = cv(110, 190), g = o.g;
    g.fillStyle = '#6b4b2c'; rr(g, 49, 70, 12, 112, 4); g.fill(); outline(g, 3.5);
    var wg = g.createLinearGradient(0, 14, 0, 76);
    wg.addColorStop(0, '#e0c288'); wg.addColorStop(1, '#c19d5f');
    g.fillStyle = wg;
    g.beginPath();
    g.moveTo(12, 22); g.lineTo(82, 16); g.lineTo(100, 42); g.lineTo(82, 68); g.lineTo(12, 74);
    g.closePath(); g.fill(); outline(g, 4);
    g.fillStyle = '#4a3a24';
    g.beginPath(); g.moveTo(22, 42); g.lineTo(40, 42); g.lineTo(40, 38); g.lineTo(50, 45);
    g.lineTo(40, 52); g.lineTo(40, 48); g.lineTo(22, 48); g.closePath(); g.fill();
    texc.sign = tex(o.c);
    return texc.sign;
  }

  function bannerTex() {
    if (texc.banner) return texc.banner;
    var o = cv(110, 260), g = o.g;
    g.fillStyle = '#6b4b2c'; rr(g, 50, 6, 10, 246, 5); g.fill(); outline(g, 3.5);
    var cg = g.createLinearGradient(16, 0, 94, 0);
    cg.addColorStop(0, '#a8302c'); cg.addColorStop(.45, '#d5494b'); cg.addColorStop(1, '#8e2422');
    g.fillStyle = cg;
    g.beginPath();
    g.moveTo(16, 30); g.lineTo(94, 30); g.lineTo(94, 176);
    g.lineTo(55, 158); g.lineTo(16, 176); g.closePath();
    g.fill(); outline(g, 4);
    // 紋章
    g.fillStyle = '#f2d98c';
    g.beginPath(); g.arc(55, 78, 17, 0, 7); g.fill();
    g.fillStyle = '#a8302c';
    g.beginPath(); g.arc(55, 78, 9, 0, 7); g.fill();
    g.strokeStyle = '#f2d98c'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(24, 110); g.lineTo(86, 110); g.stroke();
    texc.banner = tex(o.c);
    return texc.banner;
  }

  /* ---------------- 遮陽傘／花叢 ---------------- */
  function umbrellaTex() {
    if (texc.umb) return texc.umb;
    var o = cv(240, 280), g = o.g;
    var cx = 120, cy = 96, R = 104;
    var cols = ['#d9484b', '#f4efe2'];
    for (var i = 0; i < 10; i++) {
      var a0 = Math.PI + (i / 10) * Math.PI, a1 = Math.PI + ((i + 1) / 10) * Math.PI;
      g.beginPath(); g.moveTo(cx, cy);
      g.arc(cx, cy, R, a0, a1); g.closePath();
      g.fillStyle = cols[i % 2]; g.fill();
      g.strokeStyle = 'rgba(43,36,29,.85)'; g.lineWidth = 2.5; g.stroke();
    }
    g.strokeStyle = INK; g.lineWidth = 5;
    g.beginPath(); g.arc(cx, cy, R, Math.PI, Math.PI * 2); g.stroke();
    g.fillStyle = '#c9a24a';
    g.beginPath(); g.moveTo(cx, cy - 10); g.lineTo(cx - 9, cy + 8); g.lineTo(cx + 9, cy + 8); g.closePath(); g.fill();
    outline(g, 3);
    var pg = g.createLinearGradient(cx - 5, 0, cx + 5, 0);
    pg.addColorStop(0, '#8a7452'); pg.addColorStop(.5, '#d7c39a'); pg.addColorStop(1, '#7d6746');
    g.fillStyle = pg; g.fillRect(cx - 5, cy, 10, 172);
    g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(cx - 5, cy, 10, 172);
    g.fillStyle = '#6b6152'; rr(g, cx - 22, 260, 44, 12, 5); g.fill(); outline(g, 3);
    g.fillStyle = '#f0b24a';
    g.beginPath(); g.moveTo(cx + 8, cy + 26); g.lineTo(cx + 42, cy + 36); g.lineTo(cx + 8, cy + 48); g.closePath(); g.fill();
    outline(g, 3);
    texc.umb = tex(o.c);
    return texc.umb;
  }

  function bushTex() {
    if (texc.bush) return texc.bush;
    var o = cv(190, 150), g = o.g;
    var blobs = [[58, 104, 42], [104, 92, 46], [140, 108, 36], [86, 120, 40]];
    blobs.forEach(function (b, i) {
      g.fillStyle = i % 2 ? '#4f7a3c' : '#5f8c46';
      g.beginPath(); g.arc(b[0], b[1], b[2], 0, 7); g.fill();
      g.strokeStyle = 'rgba(43,36,29,.8)'; g.lineWidth = 3.5; g.stroke();
    });
    blobs.forEach(function (b) {
      g.fillStyle = 'rgba(160,200,120,.35)';
      g.beginPath(); g.arc(b[0] - b[2] * 0.25, b[1] - b[2] * 0.35, b[2] * 0.42, 0, 7); g.fill();
    });
    var cols = ['#f2718f', '#ffd267', '#fbfbff', '#e879b6', '#ff9a5c'];
    for (var k = 0; k < 12; k++) {
      var fx = 34 + ((k * 37) % 122), fy = 62 + ((k * 53) % 46);
      for (var pI = 0; pI < 5; pI++) {
        var pa = pI / 5 * 6.28;
        g.fillStyle = cols[k % cols.length];
        g.beginPath(); g.ellipse(fx + Math.cos(pa) * 6, fy + Math.sin(pa) * 6, 5, 3.4, pa, 0, 7); g.fill();
      }
      g.fillStyle = '#ffe07a'; g.beginPath(); g.arc(fx, fy, 3, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(40,50,30,.25)';
    g.beginPath(); g.ellipse(96, 134, 74, 12, 0, 0, 7); g.fill();
    texc.bush = tex(o.c);
    return texc.bush;
  }

  /* ---------------- 霓虹框 ---------------- */
  // 霓虹招牌：整片會被材質顏色染色 → 面 0.42 亮度、外框滿亮度（看起來像發光燈牌）
  function neonBar() {
    if (texc.neonbar) return texc.neonbar;
    var o = cv(420, 150), g = o.g;
    var px = 14, py = 24, pw = 420 - px * 2, ph = 150 - py * 2;
    g.lineCap = 'round';
    // 板面
    g.fillStyle = 'rgba(255,255,255,.40)';
    rr(g, px, py, pw, ph, 22); g.fill();
    // 外框粗燈管
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 13;
    rr(g, px + 7, py + 7, pw - 14, ph - 14, 17); g.stroke();
    // 內框細燈管
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4;
    rr(g, px + 24, py + 24, pw - 48, ph - 48, 12); g.stroke();
    // 中央三條光帶（像燈箱內的燈管）
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6;
    [0.36, 0.5, 0.64].forEach(function (t) {
      var y = py + ph * t;
      g.beginPath(); g.moveTo(px + 40, y); g.lineTo(px + pw - 40, y); g.stroke();
    });
    // 吊桿
    g.strokeStyle = 'rgba(30,25,20,.9)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(120, 4); g.lineTo(120, py); g.moveTo(300, 4); g.lineTo(300, py); g.stroke();
    texc.neonbar = tex(o.c);
    return texc.neonbar;
  }

  /* 建築投影貼圖：近端深、遠端淡，兩側柔化 */
  function castTex() {
    if (texc.cast) return texc.cast;
    var o = cv(128, 256), g = o.g;
    var lin = g.createLinearGradient(0, 0, 0, 256);
    lin.addColorStop(0, 'rgba(0,0,0,.80)');
    lin.addColorStop(0.45, 'rgba(0,0,0,.42)');
    lin.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lin; g.fillRect(0, 0, 128, 256);
    // 兩側柔化
    g.globalCompositeOperation = 'destination-in';
    var side = g.createLinearGradient(0, 0, 128, 0);
    side.addColorStop(0, 'rgba(0,0,0,0)');
    side.addColorStop(0.18, 'rgba(0,0,0,1)');
    side.addColorStop(0.82, 'rgba(0,0,0,1)');
    side.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = side; g.fillRect(0, 0, 128, 256);
    g.globalCompositeOperation = 'source-over';
    texc.cast = tex(o.c);
    return texc.cast;
  }

  function tintPoolTex() {
    if (texc.tintpool) return texc.tintpool;
    var o = cv(128, 128), g = o.g;
    var grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,255,255,.85)');
    grd.addColorStop(.4, 'rgba(255,255,255,.34)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    texc.tintpool = tex(o.c);
    return texc.tintpool;
  }

  /* ---------------- 廣場地磚圓盤 ---------------- */
  function inlayTex() {
    if (texc.inlay) return texc.inlay;
    var S = 640, o = cv(S, S), g = o.g;
    var c = S / 2;
    // 外圈石帶
    g.save();
    g.beginPath(); g.arc(c, c, c - 6, 0, 7); g.clip();
    g.fillStyle = 'rgba(226,214,188,.10)';
    g.beginPath(); g.arc(c, c, c - 6, 0, 7); g.fill();
    // 環
    for (var i = 0; i < 5; i++) {
      var r = 66 + i * 56;
      g.strokeStyle = 'rgba(88,76,58,' + (0.20 - i * 0.02) + ')';
      g.lineWidth = 5;
      g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(255,250,232,.16)'; g.lineWidth = 2;
      g.beginPath(); g.arc(c, c, r - 4, 0, 7); g.stroke();
    }
    // 外圈環形石板帶（兩層錯縫，讓廣場像真的鋪裝）
    for (var ring = 0; ring < 2; ring++) {
      var r0 = 206 + ring * 54, r1 = r0 + 52;
      var seg = 26 + ring * 6;
      for (var s2 = 0; s2 < seg; s2++) {
        var jj = Math.abs(Math.sin(s2 * 12.9898 + ring * 78.233) * 43758.5453) % 1;
        var a0 = s2 / seg * 6.2832 + (ring % 2) * 0.055;
        var a1 = (s2 + 1) / seg * 6.2832 - 0.010 + (ring % 2) * 0.055;
        g.beginPath();
        g.arc(c, c, r1, a0, a1);
        g.arc(c, c, r0, a1, a0, true);
        g.closePath();
        g.fillStyle = 'rgba(' + (204 + (jj * 26 | 0)) + ',' + (188 + (jj * 22 | 0)) + ',' + (158 + (jj * 18 | 0)) + ',.60)';
        g.fill();
        g.strokeStyle = 'rgba(82,68,50,.34)'; g.lineWidth = 3; g.stroke();
        // 上緣受光
        g.strokeStyle = 'rgba(255,248,226,.22)'; g.lineWidth = 1.6;
        g.beginPath(); g.arc(c, c, r1 - 4, a0, a1); g.stroke();
      }
    }
    // 放射石縫
    for (var k = 0; k < 24; k++) {
      var a = k / 24 * 6.28;
      g.strokeStyle = 'rgba(88,76,58,.14)'; g.lineWidth = 3;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * 62, c + Math.sin(a) * 62);
      g.lineTo(c + Math.cos(a) * (c - 10), c + Math.sin(a) * (c - 10));
      g.stroke();
    }
    // 中央羅盤裝飾
    g.strokeStyle = 'rgba(146,56,42,.34)'; g.lineWidth = 6;
    g.beginPath(); g.arc(c, c, 52, 0, 7); g.stroke();
    g.fillStyle = 'rgba(146,56,42,.30)';
    for (var p = 0; p < 4; p++) {
      g.save(); g.translate(c, c); g.rotate(p * Math.PI / 2);
      g.beginPath(); g.moveTo(0, -46); g.lineTo(10, -18); g.lineTo(-10, -18); g.closePath(); g.fill();
      g.restore();
    }
    g.restore();
    // 邊緣淡出
    var fade = g.createRadialGradient(c, c, c * 0.72, c, c, c);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = fade; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'source-over';
    texc.inlay = tex(o.c);
    return texc.inlay;
  }

  /* ---------------- 場景建置 ---------------- */
  var PROPS = [
    ['bench', -11.2, 3.6, 2.5, 1.75, 0.55],
    ['bench', 11.2, 3.6, 2.5, 1.75, 0.55],
    ['bench', -11.2, 12.6, 2.5, 1.75, 0.55],
    ['bench', 11.2, 12.6, 2.5, 1.75, 0.55],
    ['barrel', 9.4, -4.9, 1.15, 1.5, 0.5],
    ['barrel', 10.5, -3.4, 1.15, 1.5, 0.5],
    ['crate', 8.6, -5.6, 1.3, 1.2, 0.5],
    ['crate', 9.7, -6.6, 1.1, 1.0, 0.45],
    ['barrel', -9.6, -5.2, 1.15, 1.5, 0.5],
    ['crate', -10.6, -4.1, 1.25, 1.15, 0.5],
    ['planter', -14.4, 7.4, 1.6, 1.95, 0.55],
    ['planter', 14.4, 7.4, 1.6, 1.95, 0.55],
    ['planter', -14.4, -1.8, 1.6, 1.95, 0.55],
    ['planter', 14.4, -1.8, 1.6, 1.95, 0.55],
    ['planter', -3.4, 19.8, 1.45, 1.8, 0.5],
    ['planter', 3.4, 19.8, 1.45, 1.8, 0.5],
    ['sign', -3.0, 15.4, 1.1, 1.9, 0.4],
    ['sign', 3.0, 15.4, 1.1, 1.9, 0.4],
    ['banner', -16.2, 12.2, 1.5, 3.5, 0.4],
    ['banner', 16.2, 12.2, 1.5, 3.5, 0.4],
    ['banner', -16.2, 0.6, 1.5, 3.5, 0.4],
    ['banner', 16.2, 0.6, 1.5, 3.5, 0.4],
    ['umbrella', -12.8, 16.8, 3.3, 3.9, 0.7],
    ['umbrella', 12.8, 16.8, 3.3, 3.9, 0.7],
    ['bush', -12.9, 9.4, 2.3, 1.8, 0.6],
    ['bush', 12.9, 9.4, 2.3, 1.8, 0.6],
    ['bush', -13.0, -6.4, 2.1, 1.65, 0.55],
    ['bush', 13.0, -6.4, 2.1, 1.65, 0.55],

  ];

  /* ==================================================================
   * v60.1 連棟店面：在房屋之間的空隙插入窄店面立面，
   * 讓八棟獨立房子沿街黏成一排連續街牆（帶遮陽篷、布簾、櫥窗暖光）
   * ================================================================== */
  var FRONTS = [
    [-16.6, -4.0, 5.8, 6.9, 0],
    [16.6, -4.0, 5.8, 6.9, 1],
    [-17.3, 12.4, 5.0, 6.6, 2],
    [17.3, 12.4, 5.0, 6.6, 3]
  ];
  function signIcon(g, v, cx, cy) {
    g.fillStyle = '#e9c47f';
    if (v % 4 === 0) {              // 麵包
      g.beginPath(); g.ellipse(cx, cy, 15, 9, 0, 0, 6.2832); g.fill();
      g.strokeStyle = 'rgba(90,58,26,.75)'; g.lineWidth = 2;
      for (var i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(cx + i * 7 - 3, cy - 5); g.lineTo(cx + i * 7 + 3, cy + 5); g.stroke(); }
    } else if (v % 4 === 1) {       // 藥瓶
      g.fillRect(cx - 8, cy - 4, 16, 13);
      g.fillRect(cx - 4, cy - 11, 8, 7);
      g.fillStyle = 'rgba(70,44,22,.7)'; g.fillRect(cx - 8, cy + 1, 16, 3);
    } else if (v % 4 === 2) {       // 書
      g.fillRect(cx - 14, cy - 9, 28, 18);
      g.fillStyle = 'rgba(90,58,26,.6)'; g.fillRect(cx - 2, cy - 9, 4, 18);
      g.fillStyle = '#e9c47f'; g.fillRect(cx - 14, cy - 9, 4, 18); g.fillRect(cx + 10, cy - 9, 4, 18);
    } else {                        // 弓
      g.strokeStyle = '#e9c47f'; g.lineWidth = 3.4;
      g.beginPath(); g.arc(cx + 4, cy, 13, 1.9, 4.4); g.stroke();
      g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx - 6, cy - 10); g.lineTo(cx - 6, cy + 10); g.stroke();
      g.beginPath(); g.moveTo(cx - 14, cy); g.lineTo(cx + 14, cy); g.stroke();
    }
  }
  function shopfrontTex(v) {
    var key = 'sf' + v;
    if (texc[key]) return texc[key];
    var W = 320, H = 388, o = cv(W, H), g = o.g;
    var ink = 'rgba(48,34,24,.92)';

    /* 屋瓦 */
    var roofH = 34;
    g.fillStyle = '#b8492f'; g.fillRect(0, 0, W, roofH);
    for (var i = 0; i < 12; i++) {
      g.beginPath(); g.arc(i * 28 + 14, roofH - 1, 15, Math.PI, 0);
      g.fillStyle = (i % 2 ? '#c2543a' : '#a9402a'); g.fill();
      g.strokeStyle = 'rgba(96,32,18,.5)'; g.lineWidth = 1.6; g.stroke();
    }
    /* 檐板 + 檐口瓦當 */
    g.fillStyle = '#f4ecdd'; g.fillRect(0, roofH - 1, W, 12);
    g.fillStyle = 'rgba(120,96,70,.32)'; g.fillRect(0, roofH + 11, W, 4);
    for (i = 0; i < 15; i++) {
      g.beginPath(); g.arc(12 + i * 21, roofH + 9, 5, 0, Math.PI);
      g.fillStyle = '#a2452c'; g.fill();
      g.strokeStyle = 'rgba(40,16,10,.8)'; g.lineWidth = 1.4; g.stroke();
    }

    /* 牆體（灰泥 + 木構） */
    var wallTop = roofH + 13, wallBot = 348;
    g.fillStyle = '#e9dcc4'; g.fillRect(0, wallTop, W, wallBot - wallTop);
    g.fillStyle = 'rgba(198,178,146,.30)';
    for (i = 0; i < 24; i++) g.fillRect(0, wallTop + 8 + i * 13, W, 1.2);
    g.fillStyle = '#8a6540';
    g.fillRect(0, wallTop, 9, wallBot - wallTop); g.fillRect(W - 9, wallTop, 9, wallBot - wallTop);
    g.fillStyle = 'rgba(60,42,26,.55)';
    g.fillRect(0, wallTop + 6, W, 4);

    /* 二樓小窗 */
    g.fillStyle = '#8a6540'; g.fillRect(110, 54, 100, 62);
    var wg = g.createLinearGradient(0, 62, 0, 108);
    wg.addColorStop(0, '#ffe8bd'); wg.addColorStop(1, '#e8a860');
    g.fillStyle = wg; g.fillRect(118, 62, 84, 46);
    g.strokeStyle = '#6b4a2e'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(160, 62); g.lineTo(160, 108); g.moveTo(118, 85); g.lineTo(202, 85); g.stroke();
    g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(110, 54, 100, 62);
    g.fillStyle = 'rgba(120,92,62,.4)'; g.fillRect(104, 112, 112, 6);

    /* 招牌 */
    var sbY = 126;
    g.fillStyle = '#6b4a2e'; rr(g, 30, sbY, 260, 36, 5); g.fill();
    g.strokeStyle = 'rgba(40,26,16,.9)'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = 'rgba(228,192,124,.8)'; g.lineWidth = 2; rr(g, 37, sbY + 5, 246, 26, 4); g.stroke();
    signIcon(g, v, 160, sbY + 18);

    /* 遮陽篷（斜出 + 條紋） */
    var awY = 168;
    var pal = [['#c9432f', '#f6efe0'], ['#2f6ea8', '#f2f6fa'], ['#3d7a4d', '#f4f0e2'], ['#a34a7c', '#f8eef4']][v % 4];
    g.save();
    g.beginPath(); g.moveTo(-2, awY); g.lineTo(W + 2, awY); g.lineTo(W + 2, awY + 32); g.lineTo(-2, awY + 32); g.closePath(); g.clip();
    for (i = 0; i < 11; i++) { g.fillStyle = pal[i % 2]; g.fillRect(i * 30 - 2, awY, 30, 32); }
    g.fillStyle = 'rgba(40,26,16,.16)'; g.fillRect(-2, awY + 24, W + 4, 8);
    g.restore();
    g.strokeStyle = 'rgba(40,26,16,.55)'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(-2, awY); g.lineTo(W + 2, awY); g.stroke();
    for (i = 0; i < 11; i++) {
      g.beginPath(); g.arc(i * 30 + 14, awY + 32, 15, 0, Math.PI);
      g.fillStyle = pal[0]; g.fill();
      g.strokeStyle = 'rgba(40,26,16,.45)'; g.lineWidth = 1.6; g.stroke();
    }

    /* 櫥窗 */
    var wy = 214, wh = 104;
    g.fillStyle = '#7d5a3a'; g.fillRect(14, wy - 12, 190, wh + 24);
    var gg = g.createLinearGradient(0, wy, 0, wy + wh);
    gg.addColorStop(0, '#ffe7bd'); gg.addColorStop(1, '#eda85c');
    g.fillStyle = gg; g.fillRect(22, wy, 174, wh);
    g.fillStyle = 'rgba(120,72,32,.45)';
    g.fillRect(28, wy + 44, 162, 5); g.fillRect(28, wy + 78, 162, 5);
    for (i = 0; i < 9; i++) {
      g.fillStyle = ['#e05a4a', '#f2c14e', '#7fc26b', '#7ab6e8'][i % 4];
      g.beginPath(); g.arc(38 + i * 18, wy + 36, 6, 0, 6.2832); g.fill();
    }
    g.save(); g.globalAlpha = .17; g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(28, wy + wh); g.lineTo(92, wy); g.lineTo(128, wy); g.lineTo(64, wy + wh); g.closePath(); g.fill();
    g.restore();
    g.strokeStyle = '#6b4a2e'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(109, wy); g.lineTo(109, wy + wh); g.stroke();
    g.strokeStyle = ink; g.lineWidth = 3.4; g.strokeRect(14, wy - 12, 190, wh + 24);

    /* 門 + 布簾 */
    g.fillStyle = '#7a5232'; g.fillRect(214, 204, 92, 114);
    g.fillStyle = '#5d3d24'; g.fillRect(222, 214, 76, 104);
    g.fillStyle = 'rgba(255,214,150,.55)'; g.fillRect(232, 222, 56, 40);
    g.strokeStyle = ink; g.lineWidth = 3.4; g.strokeRect(214, 204, 92, 114);
    g.fillStyle = '#c8a05c'; g.beginPath(); g.arc(290, 272, 4.5, 0, 6.2832); g.fill();

    var nc = v % 2 ? '#7b2f3f' : '#2f4c7a';
    for (i = 0; i < 3; i++) {
      var px = 216 + i * 31, pw = 28;
      g.fillStyle = nc; g.fillRect(px, 182, pw, 30);
      g.beginPath(); g.arc(px + pw / 2, 212, pw / 2, 0, Math.PI); g.fill();
      g.strokeStyle = 'rgba(30,20,12,.45)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(px + pw, 182); g.lineTo(px + pw, 208); g.stroke();
    }
    g.fillStyle = 'rgba(246,238,224,.92)';
    g.beginPath(); g.arc(262, 196, 7, 0, 6.2832); g.fill();
    g.strokeStyle = 'rgba(30,20,12,.5)'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(262, 196, 7, 0, 6.2832); g.stroke();
    g.strokeStyle = 'rgba(30,20,12,.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(214, 181); g.lineTo(308, 181); g.stroke();

    /* 石基 + 台階 + 接地陰影 */
    g.fillStyle = '#b9ab92'; g.fillRect(0, wallBot, W, 24);
    g.fillStyle = 'rgba(60,46,30,.32)'; g.fillRect(0, wallBot, W, 3);
    g.strokeStyle = 'rgba(70,56,38,.32)'; g.lineWidth = 1.5;
    for (i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 40 + 20, wallBot); g.lineTo(i * 40 + 20, wallBot + 24); g.stroke(); }
    g.fillStyle = '#cfc3a8'; g.fillRect(6, wallBot + 24, W - 12, 9);
    g.fillStyle = 'rgba(60,48,32,.28)'; g.fillRect(6, wallBot + 31, W - 12, 4);
    var sg = g.createLinearGradient(0, wallBot + 30, 0, H);
    sg.addColorStop(0, 'rgba(30,22,14,.40)'); sg.addColorStop(1, 'rgba(30,22,14,0)');
    g.fillStyle = sg; g.fillRect(0, wallBot + 30, W, H - wallBot - 30);

    /* 外描邊 */
    g.strokeStyle = ink; g.lineWidth = 4;
    g.beginPath();
    g.moveTo(2, roofH + 12); g.lineTo(2, wallBot + 22); g.lineTo(W - 2, wallBot + 22); g.lineTo(W - 2, roofH + 12);
    g.stroke();

    texc[key] = tex(o.c);
    return texc[key];
  }

  var TEXF = {
    bench: benchTex, barrel: barrelTex, crate: crateTex,
    planter: planterTex, sign: signTex, banner: bannerTex,
    umbrella: umbrellaTex, bush: bushTex,
    tree: function () { return treeTex(0); },
    tree2: function () { return treeTex(1); },
    tree3: function () { return treeTex(2); }
  };

  // 店鋪霓虹：座標與顏色對應 __TOWNPLUS__ 的 NPC
  var SHOPS = [
    ['questboard', -5.4, 12.0, 0xffd76a, '委託所'],
    ['merchant', 5.4, 12.0, 0x7fe0a8, '雜貨'],
    ['inn', -7.6, -2.2, 0xffb066, '旅館'],
    ['daily', 7.6, -2.2, 0x8fd7ff, '每日'],
    ['clerk', -8.8, 9.2, 0xf2a0d6, '公會']
  ];

  function clearAll() {
    items.forEach(function (it) {
      [it.sp, it.sh].forEach(function (o) { if (o && o.parent) o.parent.remove(o); });
    });
    items = [];
    neons.forEach(function (n) {
      [n.sp, n.glow, n.pool].forEach(function (o) { if (o && o.parent) o.parent.remove(o); });
    });
    neons = [];
    outs.forEach(function (o) { if (o.sp && o.sp.parent) o.sp.parent.remove(o.sp); });
    outs = [];
    glows.forEach(function (o) { if (o.sp && o.sp.parent) o.sp.parent.remove(o.sp); });
    glows = [];
    if (inlay && inlay.parent) inlay.parent.remove(inlay);
    inlay = null;
  }

  /* -------- 墨線描邊：在 NPC／居民的 sprite 後面墊一張略大的純黑剪影，
     讓攤位、路人跟角色的粗描邊風格一致（成本：每個物件 1 張 sprite） -------- */
  function syncOutlines() {
    var T = window.__TOWNPLUS__;
    var R = window.__RO3__;
    if (!T || !R || !R.ZONE || !R.ZONE.group) return;
    var list = [];
    try {
      (T.npcsRaw ? T.npcsRaw() : []).forEach(function (n) { if (n && n.sp && n.sp.parent) list.push(n.sp); });
      (T.folkRaw ? T.folkRaw() : []).forEach(function (f) { if (f && f.sp && f.sp.parent) list.push(f.sp); });
    } catch (e) { return; }
    var grp = R.ZONE.group;
    while (outs.length < list.length) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        color: 0x1a1510, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false
      }));
      sp.center.set(0.5, 0.5);
      sp.renderOrder = 30;
      grp.add(sp);
      outs.push({ sp: sp });
    }
    for (var i = 0; i < outs.length; i++) {
      var o = outs[i], src = list[i];
      if (!src) { o.sp.visible = false; continue; }
      var m = src.material;
      if (m && m.map) { o.sp.material.map = m.map; o.sp.material.needsUpdate = true; }
      o.sp.visible = true;
      o.sp.position.copy(src.position);
      o.sp.center.copy(src.center);
      o.sp.scale.set(src.scale.x * 1.075 + 0.06, src.scale.y * 1.06 + 0.06, 1);
      o.sp.renderOrder = (src.renderOrder || 40) - 1;
      o.sp.material.opacity = 0.9;
    }
  }


  // ── 街道彩旗串 ───────────────────────────────
  function buntingTex(seed) {
    var W = 1024, H = 96, o = cv(W, H), c = o.c, g = o.g;
    var PAL = ['#e85d5d', '#f0b93c', '#5fa8d8', '#7fc08a', '#e58bb4', '#f28b52'];
    // 繩
    g.strokeStyle = 'rgba(92,72,52,.6)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 10); g.quadraticCurveTo(W / 2, 44, W, 10); g.stroke();
    var n = 26;
    for (var i = 0; i < n; i++) {
      var t = (i + 0.5) / n;
      var px = t * W;
      var py = 10 + 2 * (1 - t) * t * 4 * 34 * 0.5 + 0; // 近似二次曲線
      py = (1 - t) * (1 - t) * 10 + 2 * (1 - t) * t * 44 + t * t * 10;
      var w = 20, h = 34;
      g.fillStyle = PAL[(i + seed) % PAL.length];
      g.beginPath();
      g.moveTo(px - w / 2, py); g.lineTo(px + w / 2, py); g.lineTo(px, py + h);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(58,44,32,.55)'; g.lineWidth = 2; g.stroke();
    }
    return tex(c);
  }
  function addBunting(z, y, seed) {
    var sm = new THREE.SpriteMaterial({ map: buntingTex(seed), transparent: true, depthWrite: false });
    var sp = new THREE.Sprite(sm);
    sp.scale.set(30, 2.1, 1);
    sp.position.set(0, y, z);
    sp.renderOrder = 12;
    window.__RO3__.ZONE.group.add(sp);
    return sp;
  }


  // ══════════ v59.8 廣場水池／石雕重生 ══════════
  var ripples = [];

  function basinTex() {
    var o = cv(512, 256), g = o.g;
    g.clearRect(0, 0, 512, 256);
    var rows = 2, rh = 256 / rows;
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * 88;
      for (var cxi = -1; cxi < 4; cxi++) {
        var x = cxi * 176 + off + 4, y = r * rh + 4, w = 168, h = rh - 8;
        var j = hashS(cxi * 7 + r, r * 5 + cxi);
        var b = 176 + j * 26;
        rr(g, x, y, w, h, 7);
        g.fillStyle = 'rgb(' + (b | 0) + ',' + ((b - 6) | 0) + ',' + ((b - 22) | 0) + ')';
        g.fill();
        g.save(); rr(g, x, y, w, h, 7); g.clip();
        var lg = g.createLinearGradient(x, y, x, y + h);
        lg.addColorStop(0, 'rgba(255,252,240,.30)');
        lg.addColorStop(.6, 'rgba(0,0,0,0)');
        lg.addColorStop(1, 'rgba(52,42,30,.34)');
        g.fillStyle = lg; g.fillRect(x, y, w, h);
        // 苔痕
        for (var i = 0; i < 3; i++) {
          var px = x + hashS(cxi + i * 3, r + i) * w, py = y + hashS(cxi * 2 + i, r * 3 + i) * h;
          g.fillStyle = 'rgba(104,124,86,.18)';
          g.beginPath(); g.ellipse(px, py, 6 + hashS(i, cxi) * 14, 4 + hashS(i, r) * 7, 0, 0, 6.28); g.fill();
        }
        g.restore();
        rr(g, x, y, w, h, 7);
        g.strokeStyle = 'rgba(62,52,38,.20)'; g.lineWidth = 1.6; g.stroke();
      }
    }
    var t = tex(o.c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1);
    return t;
  }
  function hashS(a, b) {
    var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  /* 中央石雕：持水瓶的女神像（Q 版比例，遠看可辨） */
  function statueTex() {
    var o = cv(512, 780), g = o.g;
    var ST = '#a3937a', LI = '#cbbda1', DA = '#7d6f59', DK = '#645846', IN = '#241f17';
    function ol(w) { g.strokeStyle = IN; g.lineWidth = w * 1.35; g.stroke(); }
    function path(fn) { g.beginPath(); fn(); g.fill(); ol(6); }
    // 基座
    path(function () { rr(g, 128, 706, 256, 52, 10); }); g.fillStyle = '#9c9380'; g.fill(); ol(6);
    path(function () { rr(g, 156, 678, 200, 34, 8); }); g.fillStyle = '#b3aa95'; g.fill(); ol(6);
    // 長袍
    g.beginPath();
    g.moveTo(172, 312); g.lineTo(340, 312);
    g.bezierCurveTo(372, 470, 390, 600, 396, 682);
    g.lineTo(116, 682);
    g.bezierCurveTo(122, 600, 140, 470, 172, 312);
    g.closePath();
    g.fillStyle = ST; g.fill(); ol(7);
    // 袍身明暗與褶皺
    g.save(); g.clip();
    var lg = g.createLinearGradient(150, 300, 380, 690);
    lg.addColorStop(0, 'rgba(255,252,240,.40)');
    lg.addColorStop(.45, 'rgba(255,252,240,0)');
    lg.addColorStop(1, 'rgba(60,50,36,.34)');
    g.fillStyle = lg; g.fillRect(110, 300, 300, 400);
    g.strokeStyle = 'rgba(90,80,64,.55)'; g.lineWidth = 5;
    for (var i = 0; i < 4; i++) {
      var fx = 196 + i * 42;
      g.beginPath(); g.moveTo(fx, 360); g.quadraticCurveTo(fx - 10, 520, fx + 6, 678); g.stroke();
    }
    g.restore();
    // 腰帶
    path(function () { rr(g, 174, 424, 164, 34, 8); }); g.fillStyle = '#8f8774'; g.fill(); ol(5);
    // 披巾（胸前）
    g.beginPath(); g.moveTo(186, 316); g.lineTo(326, 316); g.lineTo(310, 418);
    g.lineTo(256, 392); g.lineTo(202, 418); g.closePath();
    g.fillStyle = LI; g.fill(); ol(5);
    // 左臂（垂下，微外張）
    g.beginPath(); g.moveTo(186, 318);
    g.bezierCurveTo(146, 366, 136, 424, 142, 472);
    g.lineTo(190, 476); g.bezierCurveTo(184, 428, 196, 372, 216, 336);
    g.closePath(); g.fillStyle = DA; g.fill(); ol(6);
    // 右手（舉起持水瓶）
    g.beginPath(); g.moveTo(326, 320);
    g.bezierCurveTo(366, 344, 386, 372, 388, 396);
    g.lineTo(344, 402); g.bezierCurveTo(340, 380, 330, 358, 306, 344);
    g.closePath(); g.fillStyle = LI; g.fill(); ol(6);
    // 水瓶（傾倒）
    g.save(); g.translate(376, 420); g.rotate(0.55);
    rr(g, -26, -40, 52, 74, 16); g.fillStyle = '#b8b09b'; g.fill(); ol(5);
    rr(g, -10, -62, 20, 26, 7); g.fillStyle = '#ada492'; g.fill(); ol(5);
    g.restore();
    // 頸
    g.beginPath(); g.moveTo(232, 246); g.lineTo(280, 246); g.lineTo(284, 300); g.lineTo(228, 300);
    g.closePath(); g.fillStyle = '#a79e8a'; g.fill(); ol(5);
    // 頭（較大，Q 版）
    g.beginPath(); g.ellipse(256, 186, 66, 72, 0, 0, 6.28);
    g.fillStyle = '#c0b8a3'; g.fill(); ol(7);
    // 臉部明暗
    g.save(); g.beginPath(); g.ellipse(256, 186, 66, 72, 0, 0, 6.28); g.clip();
    var fg = g.createLinearGradient(200, 140, 320, 250);
    fg.addColorStop(0, 'rgba(255,255,245,.50)'); fg.addColorStop(.55, 'rgba(255,255,245,0)');
    fg.addColorStop(1, 'rgba(60,50,36,.26)');
    g.fillStyle = fg; g.fillRect(190, 114, 132, 144);
    g.restore();
    // 頭髮（石雕波浪，蓋住上半與兩側）
    g.beginPath();
    g.moveTo(190, 176);
    g.bezierCurveTo(188, 108, 224, 96, 256, 96);
    g.bezierCurveTo(292, 96, 326, 110, 322, 176);
    g.bezierCurveTo(316, 150, 300, 136, 278, 132);
    g.bezierCurveTo(262, 150, 240, 150, 226, 134);
    g.bezierCurveTo(204, 140, 194, 156, 190, 176);
    g.closePath(); g.fillStyle = '#8f8773'; g.fill(); ol(6);
    // 兩側長髮
    g.beginPath(); g.moveTo(192, 170); g.bezierCurveTo(178, 228, 178, 288, 186, 322);
    g.lineTo(216, 314); g.bezierCurveTo(208, 272, 210, 222, 218, 176); g.closePath();
    g.fillStyle = '#8a8270'; g.fill(); ol(4);
    g.beginPath(); g.moveTo(320, 170); g.bezierCurveTo(334, 228, 334, 288, 326, 322);
    g.lineTo(296, 314); g.bezierCurveTo(304, 272, 302, 222, 294, 176); g.closePath();
    g.fillStyle = '#847c6a'; g.fill(); ol(4);
    // 五官（石刻）
    g.strokeStyle = 'rgba(56,46,34,.85)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(226, 190); g.lineTo(244, 193); g.stroke();
    g.beginPath(); g.moveTo(268, 193); g.lineTo(286, 190); g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(256, 202); g.lineTo(253, 214); g.stroke();
    g.beginPath(); g.moveTo(242, 228); g.quadraticCurveTo(256, 236, 270, 228); g.stroke();
    // 桂冠
    g.beginPath(); g.ellipse(256, 128, 60, 24, 0, 3.36, 6.06);
    g.strokeStyle = '#7d7561'; g.lineWidth = 9; g.stroke();
    g.beginPath(); g.ellipse(256, 128, 60, 24, 0, 3.36, 6.06);
    g.strokeStyle = IN; g.lineWidth = 3; g.stroke();
    // 底部苔痕
    g.save(); g.globalCompositeOperation = 'source-atop';
    var bg = g.createLinearGradient(0, 600, 0, 760);
    bg.addColorStop(0, 'rgba(96,118,74,0)'); bg.addColorStop(1, 'rgba(88,108,68,.34)');
    g.fillStyle = bg; g.fillRect(110, 600, 300, 170);
    g.restore();
    return tex(o.c);
  }


  /* 大樹（三種樹冠變化） */
  function treeTex(v) {
    var o = cv(360, 460), g = o.g;
    var IN = '#2b3a25';
    function ol(w) { g.strokeStyle = IN; g.lineWidth = w; g.stroke(); }
    // 樹幹
    g.beginPath();
    g.moveTo(160, 460); g.lineTo(200, 460);
    g.bezierCurveTo(204, 380, 208, 330, 214, 292);
    g.lineTo(146, 292);
    g.bezierCurveTo(152, 330, 156, 380, 160, 460);
    g.closePath();
    g.fillStyle = '#8a6242'; g.fill(); ol(6);
    // 樹皮紋
    g.strokeStyle = 'rgba(74,48,30,.55)'; g.lineWidth = 4;
    for (var i = 0; i < 3; i++) {
      var bx = 166 + i * 14;
      g.beginPath(); g.moveTo(bx, 452); g.quadraticCurveTo(bx + 4, 380, bx + 8, 304); g.stroke();
    }
    // 根部
    g.beginPath(); g.moveTo(150, 458); g.lineTo(210, 458); g.lineTo(220, 442); g.lineTo(140, 442); g.closePath();
    g.fillStyle = '#7b563a'; g.fill(); ol(5);
    // 樹冠三層
    var CY = [
      [180, 240, 118, 96, '#4e7a44', '#3c6136'],
      [150, 190, 96, 80, '#5b8a4d', '#456f3e'],
      [210, 200, 92, 76, '#548347', '#3f6739']
    ];
    for (var k = 0; k < 3; k++) {
      var c = CY[k];
      g.beginPath();
      g.ellipse(c[0], c[1] + (v === 1 ? k * 4 : 0), c[2], c[3], 0, 0, 6.28);
      g.fillStyle = k ? c[4] : '#456f3e'; g.fill(); ol(6);
    }
    // 主冠（最大）
    g.beginPath();
    g.ellipse(180, 150 - (v === 2 ? 10 : 0), 128, 96, 0, 0, 6.28);
    g.fillStyle = '#578646'; g.fill(); ol(7);
    // 受光面
    g.save(); g.beginPath(); g.ellipse(180, 150 - (v === 2 ? 10 : 0), 128, 96, 0, 0, 6.28); g.clip();
    var lg = g.createRadialGradient(140, 108, 10, 180, 150, 150);
    lg.addColorStop(0, 'rgba(198,226,150,.55)');
    lg.addColorStop(.5, 'rgba(150,190,110,.10)');
    lg.addColorStop(1, 'rgba(30,52,28,.28)');
    g.fillStyle = lg; g.fillRect(40, 40, 300, 240);
    // 葉叢筆觸
    for (var i2 = 0; i2 < 26; i2++) {
      var ax = 60 + hashS(i2 + v * 7, 3) * 240;
      var ay = 70 + hashS(i2 * 5 + v, 11) * 150;
      g.strokeStyle = 'rgba(38,64,34,.30)'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.arc(ax, ay, 5 + hashS(i2, v) * 5, 0.6, 2.2); g.stroke();
    }
    g.restore();
    // 頂端高光
    g.beginPath(); g.ellipse(126, 96, 48, 30, -0.4, 0, 6.28);
    g.fillStyle = 'rgba(196,226,150,.30)'; g.fill();
    return tex(o.c);
  }

  /* 石花壇 */
  function flowerBedTex(seed) {
    var o = cv(320, 300), g = o.g;
    var FL = [['#e8656a', '#ffb3b6'], ['#f0c04a', '#ffe6a3'], ['#e58bb4', '#ffc9de'], ['#f5f1e8', '#ffffff']][seed % 4];
    // 花叢
    for (var i = 0; i < 16; i++) {
      var ax = 60 + hashS(i + seed * 5, 3) * 200, ay = 60 + hashS(i * 3 + seed, 7) * 70;
      g.fillStyle = '#5f9a5f';
      g.beginPath(); g.ellipse(ax, ay + 16, 16, 11, 0, 0, 6.28); g.fill();
      g.fillStyle = i % 3 === 0 ? FL[1] : FL[0];
      g.beginPath(); g.arc(ax, ay, 9 + hashS(i, seed) * 5, 0, 6.28); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath(); g.arc(ax - 3, ay - 3, 3.2, 0, 6.28); g.fill();
    }
    // 石盆
    g.beginPath(); g.moveTo(44, 150); g.lineTo(276, 150); g.lineTo(300, 168); g.lineTo(20, 168); g.closePath();
    g.fillStyle = '#d8d0bd'; g.fill(); g.strokeStyle = '#463c30'; g.lineWidth = 5; g.stroke();
    g.beginPath(); g.moveTo(52, 168); g.lineTo(268, 168); g.lineTo(240, 268); g.lineTo(80, 268); g.closePath();
    g.fillStyle = '#c8c0ac'; g.fill(); g.stroke();
    g.save(); g.clip();
    var lg = g.createLinearGradient(52, 170, 240, 268);
    lg.addColorStop(0, 'rgba(255,255,245,.30)'); lg.addColorStop(1, 'rgba(70,58,44,.30)');
    g.fillStyle = lg; g.fillRect(50, 168, 200, 100);
    g.restore();
    // 盆沿石塊
    g.strokeStyle = 'rgba(70,58,44,.35)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(90, 172); g.lineTo(96, 265); g.stroke();
    g.beginPath(); g.moveTo(160, 172); g.lineTo(160, 265); g.stroke();
    g.beginPath(); g.moveTo(228, 172); g.lineTo(222, 265); g.stroke();
    return tex(o.c);
  }

  /* 水面漣漪 */
  function rippleTex() {
    var o = cv(256, 256), g = o.g;
    var gr = g.createRadialGradient(128, 128, 78, 128, 128, 126);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(.55, 'rgba(236,250,255,.85)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 126, 0, 6.28); g.fill();
    return tex(o.c);
  }

  function stainTex(kind) {
    var o = cv(160, 120), g = o.g;
    var gr = g.createRadialGradient(80, 60, 4, 80, 60, 78);
    if (kind) {
      gr.addColorStop(0, 'rgba(88,106,70,.50)');
      gr.addColorStop(.62, 'rgba(88,106,70,.16)');
      gr.addColorStop(1, 'rgba(88,106,70,0)');
    } else {
      gr.addColorStop(0, 'rgba(52,44,32,.46)');
      gr.addColorStop(.6, 'rgba(52,44,32,.13)');
      gr.addColorStop(1, 'rgba(52,44,32,0)');
    }
    g.fillStyle = gr; g.beginPath(); g.ellipse(80, 60, 78, 56, 0, 0, 6.28); g.fill();
    return tex(o.c);
  }
  function groundStains(grp) {
    var R = window.__RO3__;
    var T = [stainTex(0), stainTex(1)];
    var SP = [[-4.2, 4.4, 0], [3.8, 6.8, 1], [-6.8, 9.6, 0], [7.2, 9.2, 1],
      [-9.4, 2.4, 0], [9.8, 1.6, 0], [2.6, -3.2, 1], [-3.6, -4.4, 0],
      [11.6, 5.4, 1], [-11.8, 6.2, 0], [5.2, 15.6, 0], [-5.8, 16.4, 1]];
    SP.forEach(function (p, i) {
      var x = p[0], z = p[1], y = R.terrainY(x, z);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: T[p[2]], transparent: true, depthWrite: false, depthTest: false, opacity: 0.9
      }));
      sp.center.set(0.5, 0.5);
      var w = 3.2 + hashS(i, 3) * 2.6;
      sp.scale.set(w, w * 0.72, 1);
      sp.position.set(x, y + 0.06, z);
      sp.renderOrder = 4;
      grp.add(sp);
    });
  }


  /* 廣場石矮柱 */
  function bollardTex() {
    var o = cv(120, 320), g = o.g;
    var IN = '#332b22';
    function ol(w) { g.strokeStyle = IN; g.lineWidth = w; g.stroke(); }
    // 底座
    g.beginPath(); g.moveTo(24, 310); g.lineTo(96, 310); g.lineTo(88, 284); g.lineTo(32, 284); g.closePath();
    g.fillStyle = '#a49b87'; g.fill(); ol(4);
    // 柱身
    rr(g, 34, 128, 52, 160, 10); g.fillStyle = '#b5ac97'; g.fill(); ol(4);
    // 柱身明暗
    g.save(); rr(g, 34, 128, 52, 160, 10); g.clip();
    var lg = g.createLinearGradient(34, 0, 86, 0);
    lg.addColorStop(0, 'rgba(255,252,240,.42)'); lg.addColorStop(.5, 'rgba(255,252,240,0)');
    lg.addColorStop(1, 'rgba(58,48,34,.34)');
    g.fillStyle = lg; g.fillRect(34, 128, 52, 160);
    g.restore();
    // 柱頸環
    rr(g, 30, 118, 60, 18, 6); g.fillStyle = '#9d947f'; g.fill(); ol(4);
    // 頂球
    g.beginPath(); g.arc(60, 92, 26, 0, 6.28); g.fillStyle = '#d8b673'; g.fill(); ol(4);
    g.beginPath(); g.arc(52, 84, 9, 0, 6.28); g.fillStyle = 'rgba(255,240,200,.65)'; g.fill();
    g.beginPath(); g.arc(66, 100, 8, 0, 6.28); g.fillStyle = 'rgba(120,86,40,.25)'; g.fill();
    // 苔痕
    g.save(); g.globalCompositeOperation = 'source-atop';
    var bg = g.createLinearGradient(0, 250, 0, 320);
    bg.addColorStop(0, 'rgba(92,112,72,0)'); bg.addColorStop(1, 'rgba(92,112,72,.35)');
    g.fillStyle = bg; g.fillRect(20, 250, 90, 70);
    g.restore();
    return tex(o.c);
  }

  function fountainArt(grp) {
    var R = window.__RO3__, y0 = R.terrainY(0, 0);
    // 池壁換成石砌磚
    R.ZONE.group.traverse(function (o) {
      if (o.isMesh && o.geometry && o.geometry.parameters) {
        var rt = o.geometry.parameters.radiusTop || 0;
        if (Math.abs(rt - 4.58) < 0.02) {
          o.material = new THREE.MeshLambertMaterial({ map: basinTex(), side: THREE.DoubleSide });
        }
        // 原本的兩層白水盤 → 收起來，改用石雕
        if (Math.abs(rt - 1.16) < 0.02 || Math.abs(rt - 0.46) < 0.02) o.visible = false;
        // 中央基座換成石雕同色
        if (Math.abs(rt - 0.58) < 0.02) {
          o.material = new THREE.MeshLambertMaterial({ color: 0x9a8f78 });
        }
      }
    });
    // 水面漣漪 ×3
    for (var i = 0; i < 3; i++) {
      var rg = new THREE.RingGeometry(0.86, 1.0, 56);
      var rm = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({
        map: rippleTex(), color: 0xeaf7ff, transparent: true, opacity: 0.5,
        depthWrite: false, side: THREE.DoubleSide
      }));
      rm.rotation.x = -Math.PI / 2;
      rm.position.set(0, y0 + 0.47, 0);
      rm.renderOrder = 5;
      grp.add(rm);
      ripples.push({ sp: rm, t: i / 3 });
    }
    // 中央石雕
    var st = new THREE.Sprite(new THREE.SpriteMaterial({
      map: statueTex(), transparent: true, depthWrite: false, depthTest: false
    }));
    st.center.set(0.5, 0);
    st.scale.set(2.3, 2.65, 1);
    st.position.set(0, y0 + 0.55, 0);
    st.renderOrder = 22;
    grp.add(st);
    // 雕像脚下软影
    var sh = new THREE.Sprite(new THREE.SpriteMaterial({
      map: shadowTex(), transparent: true, depthWrite: false, depthTest: false, color: 0x000000, opacity: 0.42
    }));
    sh.center.set(0.5, 0.5); sh.scale.set(3.4, 1.5, 1);
    sh.position.set(0, y0 + 0.48, 0); sh.renderOrder = 4;
    grp.add(sh);
    // 四角石花壇
    var PS = [[-10.6, 2.2, 0], [10.6, 2.2, 1]];
    PS.forEach(function (p) {
      var x = p[0], z = p[1], yy = R.terrainY(x, z);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: flowerBedTex(p[2]), transparent: true, depthWrite: false, depthTest: false
      }));
      sp.center.set(0.5, 0); sp.scale.set(2.5, 2.34, 1);
      sp.position.set(x, yy, z); sp.renderOrder = 34;
      grp.add(sp);
      var ps = new THREE.Sprite(new THREE.SpriteMaterial({
        map: shadowTex(), transparent: true, depthWrite: false, depthTest: false, color: 0x000000, opacity: 0.34
      }));
      ps.center.set(0.5, 0.5); ps.scale.set(2.5, 1.2, 1);
      ps.position.set(x, yy + 0.06, z); ps.renderOrder = 5; grp.add(ps);
      if (window.__WORLD3__ && __WORLD3__.addCollider) __WORLD3__.addCollider(x, z, 0.95);
    });
    // 廣場四角石矮柱
    [[-5.4, -5.4], [5.4, -5.4], [-5.4, 5.4], [5.4, 5.4]].forEach(function (q) {
      var bx = q[0], bz = q[1], by = R.terrainY(bx, bz);
      var bs = new THREE.Sprite(new THREE.SpriteMaterial({
        map: bollardTex(), transparent: true, depthWrite: false, depthTest: false
      }));
      bs.center.set(0.5, 0); bs.scale.set(0.86, 2.3, 1);
      bs.position.set(bx, by, bz); bs.renderOrder = 34;
      grp.add(bs);
      var bsh = new THREE.Sprite(new THREE.SpriteMaterial({
        map: shadowTex(), transparent: true, depthWrite: false, depthTest: false, color: 0x000000, opacity: 0.3
      }));
      bsh.center.set(0.5, 0.5); bsh.scale.set(0.9, 0.45, 1);
      bsh.position.set(bx, by + 0.05, bz); bsh.renderOrder = 5; grp.add(bsh);
    });
    // 夜間池水暖光
    var wg = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tintPoolTex(), transparent: true, depthWrite: false, depthTest: false,
      blending: THREE.AdditiveBlending, color: 0x9fd6ff, opacity: 0
    }));
    wg.center.set(0.5, 0.5); wg.scale.set(9.0, 4.4, 1);
    wg.position.set(0, y0 + 0.5, 0); wg.renderOrder = 6;
    grp.add(wg);
    glows.push({ sp: wg, k: 0.16 });
  }


  // ══════════ v61.1 街道生活層：燈串／貨箱木桶／地毯／盆栽／曬衣繩 ══════════
  function lampStrTex(seed) {
    var o = cv(560, 120), g = o.g;
    g.clearRect(0, 0, 560, 120);
    var y0 = 14, sag = 34 + seed * 6;
    function py(t) { return y0 + Math.sin(Math.PI * t) * sag; }
    // 繩（雙股）
    for (var k = 0; k < 2; k++) {
      g.beginPath();
      for (var x = 0; x <= 560; x += 8) {
        var t = x / 560, y = py(t) + k * 2.4;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.strokeStyle = k ? 'rgba(70,56,40,.5)' : 'rgba(48,38,26,.78)';
      g.lineWidth = k ? 1.4 : 2.2;
      g.stroke();
    }
    // 燈泡
    for (var i = 0; i < 13; i++) {
      var t2 = 0.04 + i * 0.0767, xx = t2 * 560, yy = py(t2) + 5;
      var gg = g.createRadialGradient(xx, yy, 0, xx, yy, 16);
      gg.addColorStop(0, 'rgba(255,238,190,.85)');
      gg.addColorStop(.45, 'rgba(255,214,140,.34)');
      gg.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = gg;
      g.beginPath(); g.arc(xx, yy, 16, 0, 6.28); g.fill();
      // 燈座
      g.fillStyle = '#3a2f22';
      rr(g, xx - 3.4, yy - 12, 6.8, 6, 2); g.fill();
      // 燈罩＋玻璃
      g.beginPath(); g.moveTo(xx - 6.5, yy - 6); g.lineTo(xx + 6.5, yy - 6);
      g.lineTo(xx + 4.6, yy + 5); g.lineTo(xx - 4.6, yy + 5); g.closePath();
      g.fillStyle = '#ffe6a8'; g.fill(); outline(g, 2, 'rgba(60,44,26,.85)');
      g.fillStyle = 'rgba(255,255,240,.9)';
      g.beginPath(); g.ellipse(xx - 1.4, yy - 1.6, 1.8, 2.6, 0, 0, 6.28); g.fill();
    }
    return tex(o.c);
  }

  function crateTex(v) {
    var o = cv(160, 176), g = o.g;
    g.clearRect(0, 0, 160, 176);
    function box(x, y, w, h, base, rot) {
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot || 0); g.translate(-w / 2, -h / 2);
      rr(g, 0, 0, w, h, 4); g.fillStyle = base; g.fill(); outline(g, 4);
      // 木條
      for (var i = 1; i < 4; i++) {
        g.beginPath(); g.moveTo(0, (h / 4) * i); g.lineTo(w, (h / 4) * i);
        g.strokeStyle = 'rgba(84,58,34,.5)'; g.lineWidth = 2.6; g.stroke();
      }
      // 交叉斜撑
      g.strokeStyle = 'rgba(96,66,38,.55)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(3, 3); g.lineTo(w - 3, h - 3); g.moveTo(w - 3, 3); g.lineTo(3, h - 3); g.stroke();
      var lg = g.createLinearGradient(0, 0, w, h);
      lg.addColorStop(0, 'rgba(255,244,214,.22)'); lg.addColorStop(.55, 'rgba(0,0,0,0)');
      lg.addColorStop(1, 'rgba(40,26,14,.26)');
      g.fillStyle = lg; rr(g, 0, 0, w, h, 4); g.fill();
      g.restore();
    }
    box(14, 96, 74, 62, '#b98a52', 0);
    box(80, 108, 62, 50, '#a97c49', 0);
    box(34, 40, 78, 60, '#c4944f', v ? -0.05 : 0.04);
    // 布巾塞在箱縫
    g.fillStyle = '#d9c9a6'; rr(g, 44, 34, 40, 12, 5); g.fill(); outline(g, 2.6, 'rgba(70,52,30,.6)');
    return tex(o.c);
  }

  function barrelTex() {
    var o = cv(96, 132), g = o.g;
    g.clearRect(0, 0, 96, 132);
    g.beginPath(); g.moveTo(14, 16); g.quadraticCurveTo(4, 66, 14, 118);
    g.lineTo(82, 118); g.quadraticCurveTo(92, 66, 82, 16); g.closePath();
    g.fillStyle = '#a9713f'; g.fill(); outline(g, 4);
    // 桶箍
    [26, 62, 100].forEach(function (y) {
      g.beginPath(); g.moveTo(9, y); g.lineTo(87, y);
      g.strokeStyle = '#6a6257'; g.lineWidth = 7; g.stroke();
      g.strokeStyle = 'rgba(255,246,220,.4)'; g.lineWidth = 2; g.stroke();
    });
    // 木紋
    for (var i = 0; i < 4; i++) {
      g.beginPath(); g.moveTo(20 + i * 16, 18); g.lineTo(20 + i * 16, 118);
      g.strokeStyle = 'rgba(80,50,28,.35)'; g.lineWidth = 2.4; g.stroke();
    }
    var lg = g.createLinearGradient(14, 0, 82, 0);
    lg.addColorStop(0, 'rgba(0,0,0,.24)'); lg.addColorStop(.36, 'rgba(255,240,200,.3)');
    lg.addColorStop(1, 'rgba(30,18,10,.3)');
    g.fillStyle = lg; g.beginPath(); g.moveTo(14, 16); g.quadraticCurveTo(4, 66, 14, 118);
    g.lineTo(82, 118); g.quadraticCurveTo(92, 66, 82, 16); g.closePath(); g.fill();
    // 桶口
    g.beginPath(); g.ellipse(48, 16, 34, 8, 0, 0, 6.28);
    g.fillStyle = '#7d5230'; g.fill(); outline(g, 3.4);
    return tex(o.c);
  }

  function rugTex(v) {
    var o = cv(256, 160), g = o.g;
    g.clearRect(0, 0, 256, 160);
    var base = ['#8d3f36', '#3f5a72', '#7a6033', '#5b4a6e'][v % 4];
    rr(g, 2, 2, 252, 156, 8); g.fillStyle = base; g.fill(); outline(g, 4, 'rgba(46,32,20,.8)');
    // 邊框
    rr(g, 12, 12, 232, 136, 5); g.strokeStyle = 'rgba(255,236,200,.65)'; g.lineWidth = 4; g.stroke();
    // 條紋與菱形
    for (var i = 0; i < 6; i++) {
      var x = 26 + i * 36;
      g.beginPath(); g.moveTo(x, 26); g.lineTo(x + 18, 80); g.lineTo(x, 134); g.lineTo(x - 18, 80); g.closePath();
      g.fillStyle = 'rgba(255,240,208,' + (0.10 + (i % 2) * 0.10) + ')'; g.fill();
    }
    g.fillStyle = 'rgba(30,20,12,.16)';
    for (var j = 0; j < 26; j++) { g.fillRect(16 + (j * 37) % 224, 18 + (j * 53) % 124, 8, 5); }
    return tex(o.c);
  }

  function potTex(v) {
    var o = cv(96, 128), g = o.g;
    g.clearRect(0, 0, 96, 128);
    // 陶盆
    g.beginPath(); g.moveTo(24, 76); g.lineTo(72, 76); g.lineTo(66, 118); g.lineTo(30, 118); g.closePath();
    g.fillStyle = v ? '#b5714e' : '#a0613f'; g.fill(); outline(g, 4);
    g.beginPath(); g.moveTo(20, 70); g.lineTo(76, 70); g.lineTo(76, 80); g.lineTo(20, 80); g.closePath();
    g.fillStyle = v ? '#c98459' : '#b26e48'; g.fill(); outline(g, 4);
    // 葉叢
    for (var i = 0; i < 9; i++) {
      var a = -Math.PI / 2 + (i - 4) * 0.34, len = 26 + (i % 3) * 11;
      var cx = 48 + Math.cos(a) * 8, cy = 70 + Math.sin(a) * 4;
      g.beginPath();
      g.moveTo(cx, cy);
      g.quadraticCurveTo(cx + Math.cos(a) * len * 0.6 - 8, cy + Math.sin(a) * len * 0.7,
        cx + Math.cos(a) * len, cy + Math.sin(a) * len * 0.9);
      g.quadraticCurveTo(cx + Math.cos(a) * len * 0.5 + 8, cy + Math.sin(a) * len * 0.5, cx, cy);
      g.fillStyle = i % 2 ? '#4e7a3c' : '#618f47'; g.fill();
      g.strokeStyle = 'rgba(32,52,26,.7)'; g.lineWidth = 1.6; g.stroke();
    }
    if (v) {
      for (var k = 0; k < 5; k++) {
        g.beginPath(); g.arc(30 + k * 9, 44 + (k % 2) * 8, 4.2, 0, 6.28);
        g.fillStyle = k % 2 ? '#e8a5b6' : '#f3d27a'; g.fill();
      }
    }
    return tex(o.c);
  }

  function laundryTex() {
    var o = cv(320, 120), g = o.g;
    g.clearRect(0, 0, 320, 120);
    // 繩
    g.beginPath(); g.moveTo(0, 16); g.quadraticCurveTo(160, 40, 320, 16);
    g.strokeStyle = 'rgba(48,38,26,.85)'; g.lineWidth = 3.2; g.stroke();
    // 布巾
    var cloths = [[30, 118, 66, '#d8e4ee'], [92, 104, 82, '#e8d9b4'], [168, 116, 60, '#c8d8c8']];
    cloths.forEach(function (c) {
      var x = c[0], w = c[1], y = 18 + Math.sin(Math.PI * (x + w / 2) / 320) * 20, h = c[2];
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x + w, y);
      g.quadraticCurveTo(x + w - 4, y + h, x + w - 12, y + h);
      g.quadraticCurveTo(x + w / 2, y + h - 12, x + 10, y + h);
      g.quadraticCurveTo(x + 4, y + h, x, y);
      g.closePath();
      g.fillStyle = c[3]; g.fill(); outline(g, 3.4, 'rgba(50,38,24,.75)');
      g.fillStyle = 'rgba(80,60,36,.16)'; g.fillRect(x + 6, y + h * 0.55, w - 16, 5);
      // 夾子
      [0.2, 0.8].forEach(function (t) {
        g.fillStyle = '#8a6a3e';
        g.fillRect(x + w * t - 3, y - 7, 6, 12);
      });
    });
    return tex(o.c);
  }

  function addDeco(map, x, z, w, h, order, nightK, col) {
    var R = window.__RO3__, grp = R.ZONE.group, y0 = R.terrainY(x, z);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: map, transparent: true, depthWrite: false, depthTest: false
    }));
    sp.center.set(0.5, 0);
    sp.scale.set(w, h, 1);
    sp.position.set(x, y0, z);
    sp.renderOrder = order || 34;
    grp.add(sp);
    if (nightK) {
      var g2 = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tintPoolTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: col || 0xffc888, opacity: 0
      }));
      g2.center.set(0.5, 0.5);
      g2.scale.set(w * 1.5, h * 1.1, 1);
      g2.position.set(x, y0 + h * 0.62, z + 0.1);
      g2.renderOrder = (order || 34) + 1;
      grp.add(g2);
      glows.push({ sp: g2, k: nightK });
      items.push({ sp: sp, sh: g2 });
    } else {
      items.push({ sp: sp, sh: null });
    }
    return sp;
  }

  function streetLife() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return;

    // 1) 街燈串：跨越街道的三條，白天是燈、夜晚整串發亮
    [[-16.2, 7.5, 0], [-9.4, 7.8, 1], [-3.0, 7.4, 2]].forEach(function (L) {
      var z = L[0], hh = L[1], sd = L[2];
      var y = R.terrainY(0, z) + hh;
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: lampStrTex(sd), transparent: true, depthWrite: false, depthTest: false
      }));
      sp.center.set(0.5, 0.5);
      sp.scale.set(30, 6.4, 1);
      sp.position.set(0, y, z);
      sp.renderOrder = 13;
      R.ZONE.group.add(sp);
      // 夜間燈光暈（沿燈串多點）
      for (var i = 0; i < 5; i++) {
        var gx = -12 + i * 6;
        var gl = new THREE.Sprite(new THREE.SpriteMaterial({
          map: tintPoolTex(), transparent: true, depthWrite: false, depthTest: false,
          blending: THREE.AdditiveBlending, color: 0xffd79a, opacity: 0
        }));
        gl.center.set(0.5, 0.5);
        gl.scale.set(4.2, 4.2, 1);
        gl.position.set(gx * 0.86, y - 1.3, z + 0.2);
        gl.renderOrder = 14;
        R.ZONE.group.add(gl);
        glows.push({ sp: gl, k: 0.13 });
      }
    });

    // 2) 店面旁的貨箱／木桶／地毯
    [[-16.8, -1.4, 0], [-16.8, 8.6, 1], [16.8, -1.4, 2], [16.8, 8.6, 3]].forEach(function (P) {
      var x = P[0], z = P[1], v = P[2];
      // 地毯（貼地）
      var rug = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.8),
        new THREE.MeshBasicMaterial({ map: rugTex(v), transparent: true, depthWrite: false, depthTest: false }));
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(x * 0.92, R.terrainY(x, z) + 0.064, z);
      rug.renderOrder = 4;
      R.ZONE.group.add(rug);
      items.push({ sp: rug, sh: null });
      // 貨箱與木桶
      addDeco(crateTex(v % 2), x, z - 0.6, 2.2, 2.4, 34);
      addDeco(barrelTex(), x + (x > 0 ? 1.5 : -1.5), z + 1.0, 1.5, 2.0, 34);
    });

    // 3) 門口盆栽
    [[-16.2, 3.4, 0], [16.2, 3.4, 1], [-25.5, 22.0, 0], [25.5, 22.0, 1],
     [-17.6, -1.0, 1], [17.6, -1.0, 0]].forEach(function (P) {
      addDeco(potTex(P[2]), P[0], P[1], 1.5, 2.0, 34);
    });

    // 4) 兩棟房子之間的曬衣繩
    addDeco(laundryTex(), -26.6, 21.0, 12, 4.5, 33);
    addDeco(laundryTex(), 26.6, 21.0, 12, 4.5, 33);
  }


  /* ══════════ v61.6 街道地面細節：落葉・水漬・井蓋 ══════════ */
  function groundDecal(map, x, z, w, h, order, opacity, rot) {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: map, transparent: true, depthWrite: false, depthTest: false,
        opacity: opacity == null ? 1 : opacity
      }));
    m.rotation.set(-Math.PI / 2, 0, 0);
    if (rot) m.rotateZ(rot);
    m.position.set(x, R.terrainY(x, z) + 0.047, z);
    m.renderOrder = order || 3;
    R.ZONE.group.add(m);
    items.push({ sp: m, sh: null });
  }

  function leafTex(col, col2) {
    return tex((function () {
      var c = document.createElement('canvas'); c.width = 64; c.height = 64;
      var g = c.getContext('2d');
      g.translate(32, 34); g.rotate(-0.35);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, 20); g.quadraticCurveTo(-20, 4, -13, -12);
      g.quadraticCurveTo(-3, -20, 0, -22);
      g.quadraticCurveTo(3, -20, 13, -12);
      g.quadraticCurveTo(20, 4, 0, 20);
      g.closePath(); g.fill();
      g.strokeStyle = col2; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(0, 18); g.lineTo(0, -19); g.stroke();
      g.lineWidth = 1.2;
      [-8, -2, 4, 10].forEach(function (y) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(-8, y - 6); g.stroke();
        g.beginPath(); g.moveTo(0, y); g.lineTo(8, y - 6); g.stroke();
      });
      return c;
    })());
  }

  function stainTex() {
    return tex((function () {
      var c = document.createElement('canvas'); c.width = 128; c.height = 128;
      var g = c.getContext('2d');
      var rg = g.createRadialGradient(64, 64, 6, 64, 64, 60);
      rg.addColorStop(0, 'rgba(60,58,52,.20)');
      rg.addColorStop(0.6, 'rgba(60,58,52,.10)');
      rg.addColorStop(1, 'rgba(60,58,52,0)');
      g.fillStyle = rg;
      g.beginPath(); g.ellipse(64, 64, 60, 44, 0.3, 0, 6.283); g.fill();
      // 邊緣水痕
      g.strokeStyle = 'rgba(48,46,42,.16)'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(64, 64, 52, 37, 0.3, 0, 6.283); g.stroke();
      return c;
    })());
  }

  function manholeTex() {
    return tex((function () {
      var c = document.createElement('canvas'); c.width = 128; c.height = 128;
      var g = c.getContext('2d');
      g.fillStyle = '#6b6560'; g.beginPath(); g.arc(64, 64, 52, 0, 6.283); g.fill();
      g.strokeStyle = '#3f3a35'; g.lineWidth = 4;
      g.beginPath(); g.arc(64, 64, 52, 0, 6.283); g.stroke();
      g.strokeStyle = 'rgba(40,36,32,.55)'; g.lineWidth = 3;
      for (var r = 16; r <= 42; r += 9) { g.beginPath(); g.arc(64, 64, r, 0, 6.283); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.12)';
      g.beginPath(); g.arc(50, 48, 30, 0, 6.283); g.fill();
      return c;
    })());
  }

  function streetDetail() {
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return;
    var leaves = [leafTex('#b9743a', '#7d4718'), leafTex('#c98a3e', '#8a5a20'), leafTex('#8f6b32', '#5c4218')];
    for (var i = 0; i < 30; i++) {
      var x = (Math.random() * 30) - 15;
      var z = (Math.random() * 26) - 6;
      if (Math.hypot(x, z) < 6.4) continue;          // 不落在水池裡
      var w = 0.55 + Math.random() * 0.35;
      groundDecal(leaves[i % 3], x, z, w, w, 12, 0.95, Math.random() * 6.283);
    }
    var stain = stainTex();
    for (var j = 0; j < 8; j++) {
      var sx = (Math.random() * 30) - 15, sz = (Math.random() * 26) - 6;
      if (Math.hypot(sx, sz) < 6.8) continue;
      var sw = 2.6 + Math.random() * 2.4;
      groundDecal(stain, sx, sz, sw, sw * 0.78, 11, 0.9, Math.random() * 6.283);
    }
    var mh = manholeTex();
    [[-6.2, 3.4], [7.8, 8.6], [-3.4, 17.4]].forEach(function (p) {
      groundDecal(mh, p[0], p[1], 1.25, 1.25, 12, 0.96, 0);
    });
  }

  function build() {
    return; // v70.61 中央整區重做:舊地磚/彩旗/噴泉/街景裝飾不再生成
    var R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return;
    var grp = R.ZONE.group;

    // 廣場地磚圓盤
    var m = new THREE.Mesh(new THREE.PlaneGeometry(36, 36),
      new THREE.MeshBasicMaterial({
        map: inlayTex(), transparent: true, opacity: 0.78, depthWrite: false
      }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, R.terrainY(0, 0) + 0.058, 0.4);
    m.renderOrder = 3;
    grp.add(m);
    inlay = m;

    // 街道彩旗串（三條）
    addBunting(-5.6, R.terrainY(0, -5.6) + 7.6, 0);
    addBunting(7.4, R.terrainY(0, 7.4) + 7.9, 2);
    addBunting(19.6, R.terrainY(0, 19.6) + 7.5, 4);

    // 廣場水池／石雕重生
    fountainArt(grp);

    // v61.6 街道地面細節
    streetDetail();

    /* v60.1 廣場聚焦光 + 水池落地投影：讓中央亮起來、池子「坐」在地上 */
    var focus = new THREE.Mesh(new THREE.PlaneGeometry(52, 52),
      new THREE.MeshBasicMaterial({
        map: tintPoolTex(), transparent: true, depthWrite: false, depthTest: false,
        color: 0xffe6c0, opacity: 0.16
      }));
    focus.rotation.x = -Math.PI / 2;
    focus.position.set(0, R.terrainY(0, 2) + 0.061, 2.0);
    focus.renderOrder = 3;
    grp.add(focus);
    glows.push({ sp: focus, k: 0.10 });

    var poolSh = new THREE.Mesh(new THREE.RingGeometry(4.10, 6.6, 64, 1),
      new THREE.MeshBasicMaterial({
        map: tintPoolTex(), transparent: true, depthWrite: false, depthTest: false,
        color: 0x1f1810, opacity: 0.36, side: THREE.DoubleSide
      }));
    poolSh.geometry.rotateX(-Math.PI / 2);
    poolSh.position.set(0, R.terrainY(0, 0) + 0.062, 0);
    poolSh.renderOrder = 4;
    grp.add(poolSh);
    var cvx = document.querySelector('#app > canvas');
    if (cvx) cvx.classList.add('grade-town');

    // 街面苔痕／水痕補丁
    groundStains(grp);

    // v61.1 街道生活層
    try { streetLife(); } catch (e) {}

    // 家具
    PROPS.forEach(function (p) {
      var kind = p[0], x = p[1], z = p[2], w = p[3], h = p[4], rad = p[5];
      var y0 = R.terrainY(x, z);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: TEXF[kind](), transparent: true, depthWrite: false, depthTest: false
      }));
      sp.center.set(0.5, 0);
      sp.scale.set(w, h, 1);
      sp.position.set(x, y0, z);
      sp.renderOrder = 36;
      grp.add(sp);

      var sh = new THREE.Sprite(new THREE.SpriteMaterial({
        map: shadowTex(), transparent: true, depthWrite: false, depthTest: false, color: 0x000000, opacity: 0.4
      }));
      sh.center.set(0.5, 0.5);
      sh.scale.set(w * 1.15, w * 0.62, 1);
      sh.position.set(x, y0 + 0.05, z + 0.08);
      sh.renderOrder = 4;
      grp.add(sh);

      items.push({ sp: sp, sh: sh });
      if (rad && window.__WORLD3__ && window.__WORLD3__.addCollider) {
        try { window.__WORLD3__.addCollider(x, z, rad); } catch (e) {}
      }
    });


    /* 連棟店面：把房子之間的空隙補成店面，街道變成連續街牆 */
    FRONTS.forEach(function (f) {
      var fx = f[0], fz = f[1], fw = f[2], fh = f[3], fv = f[4];
      var fy = R.terrainY(fx, fz);
      var fsp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: shopfrontTex(fv), transparent: true, depthWrite: false, depthTest: false
      }));
      fsp.center.set(0.5, 0);
      fsp.scale.set(fw, fh, 1);
      fsp.position.set(fx, fy, fz);
      fsp.renderOrder = 9;
      grp.add(fsp);

      var fsh = new THREE.Sprite(new THREE.SpriteMaterial({
        map: shadowTex(), transparent: true, depthWrite: false, depthTest: false,
        color: 0x000000, opacity: 0.4
      }));
      fsh.center.set(0.5, 0.5);
      fsh.scale.set(fw * 1.1, fw * 0.55, 1);
      fsh.position.set(fx, fy + 0.05, fz + 0.1);
      fsh.renderOrder = 4;
      grp.add(fsh);
      items.push({ sp: fsp, sh: fsh });

      // 櫥窗夜間暖光（貼在立面上）＋門前地面光
      var fwin = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tintPoolTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xffc98a, opacity: 0
      }));
      fwin.center.set(0.5, 0.5);
      fwin.scale.set(fw * 0.52, fh * 0.30, 1);
      fwin.position.set(fx - fw * 0.14, fy + fh * 0.66, fz + 0.08);
      fwin.renderOrder = 10;
      grp.add(fwin);
      glows.push({ sp: fwin, k: 0.17 });

      var fpool = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tintPoolTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xffb877, opacity: 0
      }));
      fpool.center.set(0.5, 0.5);
      fpool.scale.set(fw * 0.8, fw * 0.4, 1);
      fpool.position.set(fx, fy + 0.07, fz + 1.1);
      fpool.renderOrder = 7;
      grp.add(fpool);
      glows.push({ sp: fpool, k: 0.10 });

      if (window.__WORLD3__ && window.__WORLD3__.addCollider) {
        try { window.__WORLD3__.addCollider(fx, fz, 2.2); } catch (e) {}
      }
    });

    // 店鋪霓虹：吊在店面上方的燈牌（白天微亮、夜晚發光）
    SHOPS.forEach(function (s) {
      var x = s[1], z = s[2], col = s[3], name = s[4];
      var y0 = R.terrainY(x, z);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: neonBar(), transparent: true, depthWrite: false, depthTest: false,
        color: col, opacity: 0.95
      }));
      sp.center.set(0.5, 0);
      sp.scale.set(2.75, 0.98, 1);
      sp.position.set(x, y0 + 4.62, z);
      sp.renderOrder = 42;
      grp.add(sp);

      var pool = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tintPoolTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: col, opacity: 0
      }));
      pool.center.set(0.5, 0.5);
      pool.scale.set(3.6, 1.9, 1);
      pool.position.set(x, y0 + 0.065, z + 0.5);
      pool.renderOrder = 6;
      grp.add(pool);

      neons.push({ sp: sp, glow: sp, pool: pool, col: col, ph: Math.random() * 6.28 });
    });

    /* 夜晚：房屋窗戶暖光（貼在立面上＋門前地面光） */
    var HOUSES = [[-15, -13, 7.9], [15, -13, 7.9], [-18, 5, 8.8], [18, 5, 8.8],
      [-19, 20, 9.7], [19, 20, 9.7], [-27, 24, 8.8], [27, 24, 9.7]];
    HOUSES.forEach(function (hs) {
      var x = hs[0], z = hs[1], hh = hs[2];
      var y0 = (window.__RO3__ && __RO3__.terrainY) ? __RO3__.terrainY(x, z) : 0;
      [0.60, 0.33].forEach(function (f, i) {
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: tintPoolTex(), transparent: true, depthWrite: false, depthTest: false,
          blending: THREE.AdditiveBlending, color: 0xffc072, opacity: 0
        }));
        sp.center.set(0.5, 0.5);
        sp.scale.set(hh * (i ? 0.30 : 0.38), hh * (i ? 0.12 : 0.15), 1);
        sp.position.set(x, y0 + hh * f, z + 0.85);
        sp.renderOrder = 10;
        grp.add(sp);
        glows.push({ sp: sp, k: i ? 0.13 : 0.18 });
      });
      var pool = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tintPoolTex(), transparent: true, depthWrite: false, depthTest: false,
        blending: THREE.AdditiveBlending, color: 0xffb265, opacity: 0
      }));
      pool.center.set(0.5, 0.5);
      pool.scale.set(hh * 0.46, hh * 0.22, 1);
      pool.position.set(x, y0 + 0.07, z + 1.9);
      pool.renderOrder = 7;
      grp.add(pool);
      glows.push({ sp: pool, k: 0.15 });
    });

    /* 白天：建築向北側投下的長影（統一光源方向，夜晚淡出） */
    var LDIR = { x: 0.52, z: 0.85 };   // 光從左上 → 影子往右下
    HOUSES.forEach(function (hs) {
      var x = hs[0], z = hs[1], hh = hs[2];
      var y0 = (window.__RO3__ && __RO3__.terrainY) ? __RO3__.terrainY(x, z) : 0;
      var len = hh * 1.15, wid = hh * 0.98;
      var geo = new THREE.PlaneGeometry(wid, len);
      geo.rotateX(-Math.PI / 2);
      var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        map: castTex(), transparent: true, depthWrite: false, depthTest: false,
        color: 0x2a2218, opacity: 0.42, side: THREE.DoubleSide
      }));
      m.rotation.y = Math.atan2(LDIR.x, LDIR.z);
      var off = hh * 0.62;
      m.position.set(x + LDIR.x * (off + len * 0.5), y0 + 0.085, z + LDIR.z * (off + len * 0.5));
      m.renderOrder = 8;
      grp.add(m);
      // 建築接地暗部（讓房子「坐」在地上）
      var cg = new THREE.PlaneGeometry(hh * 1.02, hh * 0.30);
      cg.rotateX(-Math.PI / 2);
      var cm = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({
        map: castTex(), transparent: true, depthWrite: false, depthTest: false,
        color: 0x241d14, opacity: 0.42, side: THREE.DoubleSide
      }));
      cm.position.set(x, y0 + 0.09, z + hh * 0.34);
      cm.renderOrder = 9;
      grp.add(cm);
      glows.push({ sp: cm, k: -0.42, day: true });

      glows.push({ sp: m, k: -0.42, day: true });
    });

    setTimeout(syncOutlines, 60);
    setTimeout(syncOutlines, 900);
  }

  /* ---------------- tick ---------------- */
  function tick() {
    requestAnimationFrame(tick);
    var R = window.__RO3__;
    if (!R || !R.ZONE) return;
    var id = R.ZONE.id || '';
    if (id !== zid) {
      zid = id;
      clearAll();
      if (id === 'prontera') {
        // 等 townplus 與 atmos 就緒再建，避免拿到空的 group
        var tries = 0;
        (function waitBuild() {
          if (id !== zid) return;
          var ok = window.__ATMOS__ && window.__ATMOS__.ready;
          if (!ok && tries++ < 60) { setTimeout(waitBuild, 120); return; }
          build();
        })();
      }
    }
    if (!neons.length && !items.length) return;
    var N = (window.__ATMOS__ && typeof window.__ATMOS__.night === 'number') ? window.__ATMOS__.night : 0;
    var now = Date.now();
    if ((tickN++ % 6) === 0) syncOutlines();
    for (var i = 0; i < neons.length; i++) {
      var n = neons[i];
      var pulse = 0.86 + 0.14 * Math.sin(now / 540 + n.ph);
      var flick = (Math.sin(now / 90 + n.ph * 3) > 0.94) ? 0.55 : 1;
      var k = 0.52 + 0.48 * N;
      n.sp.material.color.setRGB(((n.col >> 16) & 255) / 255 * k,
        ((n.col >> 8) & 255) / 255 * k, (n.col & 255) / 255 * k);
      n.sp.material.opacity = 0.26 + N * 0.72 * pulse;
      if (n.pool) n.pool.material.opacity = N * 0.26 * pulse;
    }
    for (var gi = 0; gi < glows.length; gi++) {
      var gv = glows[gi];
      if (gv.day) gv.sp.material.opacity = Math.abs(gv.k) * (1 - N * 0.92);
      else gv.sp.material.opacity = N * gv.k * (0.92 + 0.08 * Math.sin(now / 700 + gi));
    }
    for (var ri = 0; ri < ripples.length; ri++) {
      var rp = ripples[ri];
      rp.t = (rp.t + 0.0042) % 1;
      var sc = 0.7 + rp.t * 2.4;
      rp.sp.scale.set(sc, sc, 1);
      rp.sp.material.opacity = 0.30 * (1 - rp.t) * (1 - rp.t);
    }
  }
  tick();

  window.__TOWNART__ = {
    ready: true,
    props: function () { return items.length; },
    neons: function () { return neons.length; },
    outlines: function () { return outs.length; },
    pools: function () { return neons.filter(function (n) { return !!n.pool; }).length; },
    rebuild: function () { clearAll(); zid = ''; }
  };
})();
