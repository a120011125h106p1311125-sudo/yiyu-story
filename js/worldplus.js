/* ---- townplus.js ---- */
/* =========================================================================
   TOWNPLUS · 城鎮內容（獨立模組）
   - 普隆德拉新增「委託板」與「雜貨商人」兩個可互動 NPC
   - 不修改原本卡普拉／忽克連／巴基力
   ========================================================================= */
(function () {
  'use strict';
  if (window.__TOWNPLUS__) return;

  let cur = '';
  let npcs = [];
  let hint = null;
  let last = performance.now();

  function toast(txt) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = txt;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('on'), 1500);
  }
  function canvasTex(c) {
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }
  function C1(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c, g: c.getContext('2d') };
  }
  function C(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.scale(2, 2);
    return { c, g };
  }

  // 委託板：木牌架（小屋簷＋委託單＋金驚嘆號）
  function boardArt() {
    const { c, g } = C(320, 520);
    const ink = (w, col) => { g.strokeStyle = col || '#2b2118'; g.lineWidth = w || 3; g.stroke(); };
    // 立柱＋石基
    [[44], [106]].forEach(([x]) => {
      const pg = g.createLinearGradient(x, 0, x + 10, 0);
      pg.addColorStop(0, '#3e2716'); pg.addColorStop(.45, '#8a5b31'); pg.addColorStop(1, '#3e2716');
      g.fillStyle = pg; g.fillRect(x, 150, 10, 96);
      g.strokeStyle = '#2b2118'; g.lineWidth = 2.5; g.strokeRect(x, 150, 10, 96);
      g.fillStyle = '#9a8f78';
      g.beginPath(); g.ellipse(x + 5, 247, 16, 7, 0, 0, 7); g.fill(); ink(2.5);
    });
    // 小屋簷
    g.beginPath(); g.moveTo(12, 48); g.lineTo(80, 12); g.lineTo(148, 48); g.closePath();
    const rg = g.createLinearGradient(0, 12, 0, 48);
    rg.addColorStop(0, '#c1553a'); rg.addColorStop(1, '#8f3323');
    g.fillStyle = rg; g.fill(); ink(3);
    g.save(); g.beginPath(); g.moveTo(12, 48); g.lineTo(80, 12); g.lineTo(148, 48); g.closePath(); g.clip();
    for (let r = 0; r < 3; r++) {
      for (let x = 16 + (r % 2) * 7; x < 150; x += 14) {
        g.beginPath(); g.moveTo(x, 42 + r * 12);
        g.quadraticCurveTo(x + 7, 32 + r * 12, x + 14, 42 + r * 12);
        g.strokeStyle = 'rgba(60,24,14,.42)'; g.lineWidth = 1.6; g.stroke();
      }
    }
    g.restore();
    // 簷下陰影
    g.fillStyle = 'rgba(60,40,24,.22)'; g.fillRect(26, 48, 108, 7);
    // 板面
    g.fillStyle = '#6b4a2e'; g.fillRect(22, 46, 116, 118);
    g.strokeStyle = '#2b2118'; g.lineWidth = 3; g.strokeRect(22, 46, 116, 118);
    g.fillStyle = '#8a5b31'; g.fillRect(28, 52, 104, 106);
    g.strokeStyle = 'rgba(50,30,16,.45)'; g.lineWidth = 1.5;
    for (let y = 64; y < 156; y += 12) { g.beginPath(); g.moveTo(30, y); g.lineTo(130, y + 1); g.stroke(); }
    g.fillStyle = 'rgba(255,235,200,.12)'; g.fillRect(28, 52, 104, 6);
    // 委託單
    const paper = (x, y, w, h, rot) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.fillStyle = 'rgba(60,40,20,.22)'; g.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);
      g.fillStyle = '#f5ead0'; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = 'rgba(70,46,22,.5)'; g.lineWidth = 1.2; g.strokeRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = 'rgba(90,60,30,.45)';
      for (let i = 0; i < 4; i++) {
        g.beginPath(); g.moveTo(-w / 2 + 3, -h / 2 + 5 + i * (h / 6)); g.lineTo(w / 2 - 3, -h / 2 + 5 + i * (h / 6)); g.stroke();
      }
      g.restore();
    };
    paper(52, 76, 30, 34, -0.08);
    paper(88, 74, 30, 36, 0.07);
    paper(66, 118, 54, 32, 0.02);
    // 紅印
    g.fillStyle = 'rgba(176,48,40,.9)'; g.beginPath(); g.arc(58, 100, 5.5, 0, 7); g.fill();
    g.strokeStyle = 'rgba(176,48,40,.55)'; g.lineWidth = 1.6; g.beginPath(); g.arc(58, 100, 8, 0, 7); g.stroke();
    // 金驚嘆號徽章
    g.beginPath(); g.arc(126, 34, 15, 0, 7);
    const bg = g.createLinearGradient(112, 20, 140, 48);
    bg.addColorStop(0, '#ffe9a3'); bg.addColorStop(1, '#e0a83c');
    g.fillStyle = bg; g.fill(); ink(2.6, '#5a3c10');
    g.fillStyle = '#3a2a0c';
    g.fillRect(123.4, 22, 5.4, 15);
    g.beginPath(); g.arc(126, 42, 3.2, 0, 7); g.fill();
    return canvasTex(c);
  }

  // 雜貨商人：條紋布棚攤位＋綠圍裙女商人
  /* ── v61.5：Q 版人物繪製器（照職業角色精靈的頭身比與硬邊上色）──
     繪製座標空間：160 × 260，腳底 y = footY */
  function qchar(g, o0) {
    const o = Object.assign({
      cx: 80, footY: 246, h: 200,
      skin: '#f9dcc0', skin2: '#e8b894',
      hair: '#6e4527', hair2: '#42260f', hairHi: '#b57a45',
      cloth: '#2f6b4c', cloth2: '#1c4430', cloth3: '#4f9a72',
      apron: null, apronLine: 'rgba(120,105,80,.55)',
      belt: '#8a5f2a', boots: '#5a3a22', boot2: '#38220f',
      hat: null, beard: null, glasses: false, braid: false, pouch: false, hammer: false
    }, o0);
    const ink = (w, col) => { g.strokeStyle = col || '#3a2b20'; g.lineWidth = w || 2.8; g.stroke(); };
    const cx = o.cx, h = o.h, fy = o.footY;
    const R = h * 0.20;                 // 頭半徑（頭徑 ≈ 身高 37%）
    const top = fy - h;
    const hcy = top + R;                 // 頭心
    const shoulder = hcy + R * 0.62;
    const waist = fy - h * 0.30;
    const hip = fy - h * 0.24;
    const legB = fy - 6;
    const shoeT = fy - h * 0.115;

    // ── 腿
    g.fillStyle = o.cloth2;
    [-1, 1].forEach((s) => {
      g.beginPath();
      g.moveTo(cx + s * 4, hip - 2);
      g.lineTo(cx + s * 22, hip - 2);
      g.lineTo(cx + s * 21, shoeT);
      g.lineTo(cx + s * 5, shoeT);
      g.closePath(); g.fill(); ink(2.6);
    });
    // ── 靴
    [-1, 1].forEach((s) => {
      g.fillStyle = o.boots;
      g.beginPath();
      g.moveTo(cx + s * 4, shoeT - 2);
      g.lineTo(cx + s * 22, shoeT - 2);
      g.lineTo(cx + s * 24, legB - 2);
      g.quadraticCurveTo(cx + s * 24, legB + 4, cx + s * 13, legB + 4);
      g.quadraticCurveTo(cx + s * 2, legB + 4, cx + s * 3, legB - 8);
      g.closePath(); g.fill(); ink(2.8);
      g.fillStyle = o.boot2;
      g.beginPath();
      g.moveTo(cx + s * 4, legB - 8); g.lineTo(cx + s * 24, legB - 10);
      g.lineTo(cx + s * 24, legB - 3); g.lineTo(cx + s * 4, legB - 3);
      g.closePath(); g.fill();
    });

    // ── 軀幹（梯形＋三階）
    const shW = R * 0.86, waW = R * 0.72, hiW = R * 0.78;
    g.beginPath();
    g.moveTo(cx - shW, shoulder);
    g.quadraticCurveTo(cx - shW - 3, shoulder + 8, cx - shW + 1, shoulder + 14);
    g.lineTo(cx - waW, waist);
    g.lineTo(cx - hiW, hip);
    g.lineTo(cx + hiW, hip);
    g.lineTo(cx + waW, waist);
    g.lineTo(cx + shW - 1, shoulder + 14);
    g.quadraticCurveTo(cx + shW + 3, shoulder + 8, cx + shW, shoulder);
    g.closePath();
    g.fillStyle = o.cloth; g.fill(); ink(3);
    // 亮面（左）
    g.save(); g.clip();
    g.fillStyle = o.cloth3;
    g.beginPath();
    g.moveTo(cx - shW, shoulder); g.lineTo(cx - shW + 12, shoulder);
    g.lineTo(cx - waW + 8, hip); g.lineTo(cx - hiW, hip);
    g.closePath(); g.fill();
    // 暗面（右）
    g.fillStyle = o.cloth2;
    g.beginPath();
    g.moveTo(cx + shW - 10, shoulder); g.lineTo(cx + shW, shoulder);
    g.lineTo(cx + hiW, hip); g.lineTo(cx + hiW - 9, hip);
    g.closePath(); g.fill();
    g.restore();

    // ── 圍裙
    if (o.apron) {
      g.fillStyle = o.apron;
      g.beginPath();
      g.moveTo(cx - R * 0.42, shoulder + 12);
      g.lineTo(cx + R * 0.42, shoulder + 12);
      g.lineTo(cx + hiW * 0.86, hip + 2);
      g.lineTo(cx - hiW * 0.86, hip + 2);
      g.closePath(); g.fill(); ink(2.4);
      g.strokeStyle = o.apronLine; g.lineWidth = 1.6;
      for (let y = shoulder + 26; y < hip; y += 11) { g.beginPath(); g.moveTo(cx - hiW * 0.8, y); g.lineTo(cx + hiW * 0.8, y); g.stroke(); }
    }
    // ── 腰帶
    if (o.belt) {
      g.fillStyle = o.belt;
      g.fillRect(cx - hiW, waist + 2, hiW * 2, 8);
      g.strokeStyle = '#3a2b20'; g.lineWidth = 2; g.strokeRect(cx - hiW, waist + 2, hiW * 2, 8);
      g.fillStyle = '#e8c46a';
      g.fillRect(cx - 5, waist + 1, 10, 10);
      g.strokeStyle = '#8a6a20'; g.lineWidth = 1.6; g.strokeRect(cx - 5, waist + 1, 10, 10);
    }

    // ── 手臂（袖子＋手）
    [-1, 1].forEach((s) => {
      const ax = cx + s * (shW + 4), ay = shoulder + 12;
      g.fillStyle = o.cloth3;
      g.beginPath(); g.ellipse(ax, ay + 16, 9.5, 20, s * 0.16, 0, 6.283); g.fill(); ink(2.6);
      g.fillStyle = o.skin;
      g.beginPath(); g.arc(ax + s * 1, ay + 36, 7.6, 0, 6.283); g.fill(); ink(2.4);
    });

    // ── 脖子
    g.fillStyle = o.skin2;
    g.fillRect(cx - 8, hcy + R * 0.55, 16, 14);
    g.strokeStyle = '#3a2b20'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(cx - 8, hcy + R * 0.55); g.lineTo(cx - 8, hcy + R * 0.55 + 12); g.stroke();
    g.beginPath(); g.moveTo(cx + 8, hcy + R * 0.55); g.lineTo(cx + 8, hcy + R * 0.55 + 12); g.stroke();

    // ── 頭
    g.fillStyle = o.skin;
    g.beginPath(); g.arc(cx, hcy, R, 0, 6.283); g.fill(); ink(3);
    // 耳朵
    [-1, 1].forEach((s) => {
      g.fillStyle = o.skin;
      g.beginPath(); g.arc(cx + s * (R - 2), hcy + 4, R * 0.19, 0, 6.283); g.fill(); ink(2.2);
    });
    // 下巴陰影
    g.fillStyle = 'rgba(210,160,130,.35)';
    g.beginPath(); g.ellipse(cx, hcy + R * 0.62, R * 0.55, R * 0.18, 0, 0, 6.283); g.fill();

    // ── 頭髮（多層尖束＋三階）
    g.fillStyle = o.hair;
    g.beginPath();
    g.moveTo(cx - R, hcy - 2);
    g.quadraticCurveTo(cx - R * 1.02, hcy - R * 0.86, cx - R * 0.3, hcy - R * 0.98);
    g.quadraticCurveTo(cx - R * 0.12, hcy - R * 1.22, cx + R * 0.16, hcy - R * 0.96);
    g.quadraticCurveTo(cx + R * 0.72, hcy - R * 1.08, cx + R * 0.99, hcy - R * 0.6);
    g.quadraticCurveTo(cx + R * 1.06, hcy - 4, cx + R, hcy + R * 0.1);
    g.quadraticCurveTo(cx + R * 0.72, hcy - R * 0.3, cx + R * 0.2, hcy - R * 0.44);
    g.quadraticCurveTo(cx - R * 0.42, hcy - R * 0.52, cx - R, hcy - 2);
    g.closePath(); g.fill(); ink(2.8);
    // 瀏海尖
    g.fillStyle = o.hair;
    g.beginPath();
    g.moveTo(cx - R * 0.92, hcy - R * 0.22);
    g.quadraticCurveTo(cx - R * 0.5, hcy - R * 0.34, cx - R * 0.02, hcy - R * 0.46);
    g.quadraticCurveTo(cx + R * 0.14, hcy - R * 0.26, cx - R * 0.2, hcy - R * 0.06);
    g.quadraticCurveTo(cx - R * 0.56, hcy - R * 0.02, cx - R * 0.90, hcy - R * 0.16);
    g.closePath(); g.fill(); ink(2.4);
    // 髮絲高光
    g.strokeStyle = o.hairHi; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - R * 0.55, hcy - R * 0.62); g.quadraticCurveTo(cx - R * 0.1, hcy - R * 0.9, cx + R * 0.42, hcy - R * 0.62); g.stroke();
    g.lineCap = 'butt';
    // 鬢角
    [-1, 1].forEach((s) => {
      g.fillStyle = o.hair2;
      g.beginPath();
      g.moveTo(cx + s * R * 0.96, hcy - R * 0.3);
      g.quadraticCurveTo(cx + s * (R * 1.06), hcy + R * 0.42, cx + s * (R * 0.82), hcy + R * 0.5);
      g.quadraticCurveTo(cx + s * (R * 0.92), hcy + R * 0.1, cx + s * R * 0.86, hcy - R * 0.28);
      g.closePath(); g.fill();
    });
    if (o.braid) {
      g.fillStyle = o.hair;
      g.beginPath(); g.arc(cx, hcy - R * 1.02, R * 0.26, 0, 6.283); g.fill(); ink(2.2);
      g.beginPath(); g.ellipse(cx + R * 1.02, hcy + R * 0.42, R * 0.2, R * 0.5, 0.3, 0, 6.283); g.fill(); ink(2.2);
    }

    // ── 五官
    const ey = hcy + R * 0.20, ex = R * 0.40;
    // 眉
    [-1, 1].forEach((s) => {
      g.strokeStyle = o.hair2; g.lineWidth = 3.2; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(cx + s * (ex - R * 0.18), ey - R * 0.40);
      g.quadraticCurveTo(cx + s * ex, ey - R * 0.50, cx + s * (ex + R * 0.19), ey - R * 0.36);
      g.stroke(); g.lineCap = 'butt';
    });
    // 大眼
    [-1, 1].forEach((s) => {
      g.fillStyle = '#2b1d12';
      g.beginPath(); g.ellipse(cx + s * ex, ey, R * 0.205, R * 0.275, 0, 0, 6.283); g.fill();
      g.fillStyle = '#5a3a22';
      g.beginPath(); g.ellipse(cx + s * ex, ey + R * 0.06, R * 0.135, R * 0.15, 0, 0, 6.283); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(cx + s * ex - R * 0.05, ey - R * 0.09, R * 0.06, 0, 6.283); g.fill();
      g.beginPath(); g.arc(cx + s * ex + R * 0.06, ey + R * 0.08, R * 0.028, 0, 6.283); g.fill();
      // 上眼線
      g.strokeStyle = '#2b1d12'; g.lineWidth = 2.4;
      g.beginPath(); g.ellipse(cx + s * ex, ey, R * 0.215, R * 0.29, 0, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
    });
    if (o.glasses) {
      g.strokeStyle = '#8a7448'; g.lineWidth = 2;
      [-1, 1].forEach((s) => { g.beginPath(); g.arc(cx + s * ex, ey, R * 0.29, 0, 6.283); g.stroke(); });
      g.beginPath(); g.moveTo(cx - ex + R * 0.29, ey); g.lineTo(cx + ex - R * 0.29, ey); g.stroke();
    }
    // 鼻
    g.strokeStyle = 'rgba(170,110,80,.65)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx + 2, ey + R * 0.30); g.lineTo(cx - 2, ey + R * 0.40); g.stroke();
    // 腮紅
    g.fillStyle = 'rgba(238,132,140,.42)';
    [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(cx + s * R * 0.60, ey + R * 0.30, R * 0.18, R * 0.11, 0, 0, 6.283); g.fill(); });
    // 嘴
    g.strokeStyle = '#a35d50'; g.lineWidth = 2.2;
    g.beginPath(); g.arc(cx, ey + R * 0.38, R * 0.15, 0.3, Math.PI - 0.3); g.stroke();
    // 鬍子
    if (o.beard) {
      g.fillStyle = o.beard;
      g.beginPath();
      g.moveTo(cx - R * 0.66, ey + R * 0.45);
      g.quadraticCurveTo(cx, ey + R * 1.32, cx + R * 0.66, ey + R * 0.45);
      g.quadraticCurveTo(cx + R * 0.3, ey + R * 0.62, cx, ey + R * 0.6);
      g.quadraticCurveTo(cx - R * 0.3, ey + R * 0.62, cx - R * 0.66, ey + R * 0.45);
      g.closePath(); g.fill(); ink(2.2);
    }

    // ── 帽子
    if (o.hat) {
      const H = o.hat;
      if (H.type === 'band') {
        g.fillStyle = H.col;
        g.beginPath();
        g.moveTo(cx - R * 1.02, hcy - R * 0.34);
        g.quadraticCurveTo(cx, hcy - R * 1.12, cx + R * 1.02, hcy - R * 0.34);
        g.lineTo(cx + R * 1.02, hcy - R * 0.06);
        g.lineTo(cx - R * 1.02, hcy - R * 0.06);
        g.closePath(); g.fill(); ink(2.8);
        g.fillStyle = H.col2 || 'rgba(255,255,255,.35)';
        g.fillRect(cx - R * 1.02, hcy - R * 0.2, R * 2.04, 4);
      } else if (H.type === 'brim') {
        g.fillStyle = H.col;
        g.beginPath(); g.ellipse(cx, hcy - R * 0.42, R * 1.34, R * 0.34, 0, 0, 6.283); g.fill(); ink(2.8);
        g.beginPath();
        g.moveTo(cx - R * 0.72, hcy - R * 0.5);
        g.quadraticCurveTo(cx - R * 0.5, hcy - R * 1.5, cx + R * 0.5, hcy - R * 0.5);
        g.closePath(); g.fillStyle = H.col; g.fill(); ink(2.6);
        g.fillStyle = H.col2 || '#3a2510';
        g.fillRect(cx - R * 0.74, hcy - R * 0.62, R * 1.48, 6);
      } else if (H.type === 'cap') {
        g.fillStyle = H.col;
        g.beginPath();
        g.moveTo(cx - R * 1.02, hcy - R * 0.2);
        g.quadraticCurveTo(cx, hcy - R * 1.24, cx + R * 1.02, hcy - R * 0.2);
        g.closePath(); g.fill(); ink(2.8);
        g.fillStyle = H.col2 || '#f6f2e6';
        g.fillRect(cx - R * 1.02, hcy - R * 0.26, R * 2.04, 5);
      }
    }
    if (o.pouch) {
      g.fillStyle = '#c79a4b';
      g.beginPath(); g.arc(cx + hiW + 6, waist + 18, 11, 0, 6.283); g.fill(); ink(2.4, '#7f5b24');
      g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(cx + hiW + 6, waist + 18, 3.4, 0, 6.283); g.fill();
    }
  }

  function merchantArt() {
    const { c, g } = C(320, 520);
    const ink = (w, col) => { g.strokeStyle = col || '#2b2118'; g.lineWidth = w || 3; g.stroke(); };
    // 布棚支柱
    [[16], [136]].forEach(([x]) => {
      g.fillStyle = '#5a3a22'; g.fillRect(x, 34, 7, 152);
      g.strokeStyle = '#2b2118'; g.lineWidth = 2.4; g.strokeRect(x, 34, 7, 152);
    });
    // 條紋布棚
    g.save();
    g.beginPath();
    g.moveTo(6, 24); g.lineTo(154, 24); g.lineTo(148, 52); g.lineTo(12, 52); g.closePath();
    g.fillStyle = '#f7f2e4'; g.fill();
    g.clip();
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#c0392b' : '#f7f2e4';
      g.fillRect(6 + i * 19, 20, 19, 36);
    }
    g.restore();
    g.beginPath(); g.moveTo(6, 24); g.lineTo(154, 24); g.lineTo(148, 52); g.lineTo(12, 52); g.closePath(); ink(3);
    // 荷葉邊
    g.fillStyle = '#c0392b';
    for (let i = 0; i < 8; i++) {
      g.beginPath(); g.arc(15.5 + i * 18.4, 52, 9.2, 0, Math.PI); g.fill();
      if (i % 2 === 0) { g.fillStyle = '#f7f2e4'; } else { g.fillStyle = '#c0392b'; }
    }
    g.restore && 0;
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(6, 52); g.lineTo(154, 52); g.stroke();
    // 攤台
    g.fillStyle = '#a9825a'; g.fillRect(18, 186, 124, 12);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.6; g.strokeRect(18, 186, 124, 12);
    g.fillStyle = '#6b4a2e'; g.fillRect(18, 198, 124, 44);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.6; g.strokeRect(18, 198, 124, 44);
    g.strokeStyle = 'rgba(45,28,16,.5)'; g.lineWidth = 1.6;
    for (let x = 30; x < 142; x += 15) { g.beginPath(); g.moveTo(x, 200); g.lineTo(x, 240); g.stroke(); }
    g.fillStyle = 'rgba(255,235,200,.13)'; g.fillRect(18, 198, 124, 5);
    // 布幔
    g.fillStyle = '#2f6b4c'; g.fillRect(18, 198, 124, 12);
    g.strokeStyle = 'rgba(20,50,34,.7)'; g.lineWidth = 2; g.strokeRect(18, 198, 124, 12);
    // 攤上貨物：紅水藍水 蘋果 卷軸
    const potion = (x, col) => {
      g.fillStyle = '#7f8d99'; g.fillRect(x - 2, 170, 4, 8);
      g.beginPath(); g.moveTo(x - 7, 186); g.quadraticCurveTo(x - 9, 174, x, 174);
      g.quadraticCurveTo(x + 9, 174, x + 7, 186); g.closePath();
      const pg = g.createLinearGradient(x - 7, 174, x + 7, 186);
      pg.addColorStop(0, col); pg.addColorStop(1, 'rgba(255,255,255,.35)');
      g.fillStyle = col; g.fill();
      g.strokeStyle = '#2b2118'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - 4, 177, 2.6, 5);
    };
    potion(34, '#d9453f'); potion(50, '#3f8ad9');
    g.fillStyle = '#d94f4f'; g.beginPath(); g.arc(70, 179, 7, 0, 7); g.fill(); ink(2);
    g.fillStyle = '#5c9a45'; g.beginPath(); g.ellipse(73, 172, 4, 2.6, -0.5, 0, 7); g.fill();
    g.fillStyle = '#e0cf9f'; g.fillRect(84, 172, 16, 14);
    g.strokeStyle = '#8a7440'; g.lineWidth = 1.8; g.strokeRect(84, 172, 16, 14);
    g.fillStyle = '#c9a24a'; g.fillRect(128, 176, 12, 10); ink(2);
    // 人物由立繪 sprite 呈現（addNpc 的 owner 參數）
    return canvasTex(c);
  }

  // 旅館：木造客棧（瓦簷＋暖窗＋吊牌＋燈籠）
  function innArt() {
    const { c, g } = C(320, 520);
    const ink = (w, col) => { g.strokeStyle = col || '#2b2118'; g.lineWidth = w || 3; g.stroke(); };
    // 牆
    const wg = g.createLinearGradient(0, 70, 0, 250);
    wg.addColorStop(0, '#efe3c6'); wg.addColorStop(.7, '#e6d8b6'); wg.addColorStop(1, '#cdbb95');
    g.fillStyle = wg; g.fillRect(30, 74, 100, 176);
    g.strokeStyle = '#2b2118'; g.lineWidth = 3; g.strokeRect(30, 74, 100, 176);
    // 木構（立柱＋腰樑）
    g.fillStyle = '#6b4a2e';
    g.fillRect(30, 74, 8, 176); g.fillRect(122, 74, 8, 176);
    g.fillRect(30, 140, 100, 7);
    g.strokeStyle = 'rgba(43,28,16,.7)'; g.lineWidth = 1.8;
    g.strokeRect(30, 74, 8, 176); g.strokeRect(122, 74, 8, 176); g.strokeRect(30, 140, 100, 7);
    // 石基
    g.fillStyle = '#c9c0ad'; g.fillRect(26, 236, 108, 16);
    g.strokeStyle = 'rgba(70,60,46,.7)'; g.lineWidth = 2; g.strokeRect(26, 236, 108, 16);
    g.fillStyle = 'rgba(60,48,34,.35)'; g.fillRect(26, 246, 108, 6);
    // 屋頂
    g.beginPath(); g.moveTo(10, 78); g.lineTo(80, 26); g.lineTo(150, 78); g.closePath();
    const rg = g.createLinearGradient(0, 26, 0, 78);
    rg.addColorStop(0, '#c1553a'); rg.addColorStop(.6, '#a8482c'); rg.addColorStop(1, '#8b2f20');
    g.fillStyle = rg; g.fill(); ink(3);
    g.save(); g.beginPath(); g.moveTo(10, 78); g.lineTo(80, 26); g.lineTo(150, 78); g.closePath(); g.clip();
    for (let r = 0; r < 4; r++) {
      for (let x = 8 + (r % 2) * 8; x < 152; x += 16) {
        g.beginPath(); g.moveTo(x, 66 + r * 12);
        g.quadraticCurveTo(x + 8, 56 + r * 12, x + 16, 66 + r * 12);
        g.strokeStyle = 'rgba(60,24,14,.4)'; g.lineWidth = 1.8; g.stroke();
      }
    }
    g.fillStyle = 'rgba(255,235,200,.14)';
    g.beginPath(); g.moveTo(10, 78); g.lineTo(80, 26); g.lineTo(80, 40); g.lineTo(26, 78); g.closePath(); g.fill();
    g.restore();
    // 簷板＋落影
    g.fillStyle = '#efe6d2'; g.fillRect(10, 76, 140, 8);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.4; g.strokeRect(10, 76, 140, 8);
    g.fillStyle = 'rgba(60,44,30,.18)'; g.fillRect(10, 84, 140, 9);
    // 二樓暖窗
    const win = (x, y, w, h, grid) => {
      g.fillStyle = '#5a3a22'; g.fillRect(x - 4, y - 4, w + 8, h + 8);
      g.strokeStyle = '#2b2118'; g.lineWidth = 2; g.strokeRect(x - 4, y - 4, w + 8, h + 8);
      const gl = g.createLinearGradient(x, y, x + w, y + h);
      gl.addColorStop(0, '#ffefc4'); gl.addColorStop(.6, '#f3d296'); gl.addColorStop(1, '#d6ab6e');
      g.fillStyle = gl; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,255,255,.4)';
      g.beginPath(); g.moveTo(x + 3, y + h - 3); g.lineTo(x + w * .6, y + 3); g.lineTo(x + w * .85, y + 3); g.lineTo(x + w * .25, y + h - 3); g.closePath(); g.fill();
      if (grid) {
        g.strokeStyle = '#5a3a22'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.stroke();
        g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
      }
      g.strokeStyle = 'rgba(44,32,20,.6)'; g.lineWidth = 1.6; g.strokeRect(x, y, w, h);
    };
    win(42, 96, 30, 30, true);
    win(90, 96, 30, 30, true);
    // 一樓窗
    win(40, 156, 26, 34, true);
    // 門
    g.fillStyle = '#7a4a26'; g.fillRect(80, 166, 34, 70);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.6; g.strokeRect(80, 166, 34, 70);
    g.strokeStyle = 'rgba(40,24,12,.55)'; g.lineWidth = 1.8;
    for (let x = 88; x < 114; x += 8) { g.beginPath(); g.moveTo(x, 168); g.lineTo(x, 236); g.stroke(); }
    g.fillStyle = '#e3bf6a'; g.beginPath(); g.arc(107, 200, 3.2, 0, 7); g.fill();
    // 吊牌
    g.fillStyle = '#3c2a18'; g.fillRect(112, 80, 3, 26); g.fillRect(136, 80, 3, 26);
    g.fillStyle = '#8a5b31'; g.fillRect(106, 104, 42, 30);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.6; g.strokeRect(106, 104, 42, 30);
    g.fillStyle = '#ffd76a'; g.font = '900 17px "Microsoft YaHei",sans-serif'; g.textAlign = 'center';
    g.fillText('旅館', 127, 125);
    // 門燈
    g.fillStyle = '#ffe6a8'; g.beginPath(); g.arc(76, 172, 7, 0, 7); g.fill();
    g.strokeStyle = '#2b2118'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,214,120,.35)'; g.beginPath(); g.arc(76, 172, 13, 0, 7); g.fill();
    return canvasTex(c);
  }

  // 每日商人：木攤車（車輪＋三貨箱＋布棚）
  function dailyArt() {
    const { c, g } = C(320, 520);
    const ink = (w, col) => { g.strokeStyle = col || '#2b2118'; g.lineWidth = w || 3; g.stroke(); };
    // 車輪
    [[44, 214], [116, 214]].forEach(([x, y]) => {
      g.beginPath(); g.arc(x, y, 20, 0, 7);
      g.fillStyle = '#6b4a2e'; g.fill(); ink(2.8);
      g.strokeStyle = 'rgba(30,18,10,.75)'; g.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16); g.stroke();
      }
      g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
    });
    // 支架
    g.fillStyle = '#5a3a22'; g.fillRect(28, 180, 7, 42); g.fillRect(125, 180, 7, 42);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.2;
    g.strokeRect(28, 180, 7, 42); g.strokeRect(125, 180, 7, 42);
    // 車斗
    g.fillStyle = '#a9825a'; g.fillRect(22, 150, 116, 12);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.6; g.strokeRect(22, 150, 116, 12);
    g.fillStyle = '#6b4a2e'; g.fillRect(22, 162, 116, 22);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.6; g.strokeRect(22, 162, 116, 22);
    g.strokeStyle = 'rgba(45,28,16,.45)'; g.lineWidth = 1.5;
    for (let x = 36; x < 136; x += 14) { g.beginPath(); g.moveTo(x, 163); g.lineTo(x, 183); g.stroke(); }
    // 三貨箱
    const crate = (x, col) => {
      g.fillStyle = col; g.fillRect(x, 126, 28, 24);
      g.strokeStyle = '#2b2118'; g.lineWidth = 2.4; g.strokeRect(x, 126, 28, 24);
      g.strokeStyle = 'rgba(40,24,12,.55)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(x, 138); g.lineTo(x + 28, 138); g.stroke();
      g.beginPath(); g.moveTo(x + 14, 126); g.lineTo(x + 14, 150); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + 2, 127, 24, 4);
    };
    crate(26, '#a8482c'); crate(62, '#2f6fa8'); crate(98, '#3f8a63');
    // 布棚
    g.save();
    g.beginPath(); g.moveTo(10, 30); g.lineTo(150, 30); g.lineTo(144, 62); g.lineTo(16, 62); g.closePath();
    g.fillStyle = '#f0e6cc'; g.fill(); g.clip();
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#8a6aa8' : '#f0e6cc'; g.fillRect(8 + i * 19, 26, 19, 40); }
    g.restore();
    g.beginPath(); g.moveTo(10, 30); g.lineTo(150, 30); g.lineTo(144, 62); g.lineTo(16, 62); g.closePath(); ink(2.8);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(16, 62); g.lineTo(144, 62); g.stroke();
    // 棚架
    g.fillStyle = '#5a3a22'; g.fillRect(14, 30, 6, 122); g.fillRect(140, 30, 6, 122);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2;
    g.strokeRect(14, 30, 6, 122); g.strokeRect(140, 30, 6, 122);
    // 人物由立繪 sprite 呈現（addNpc 的 owner 參數）
    // 錢箱
    g.fillStyle = '#c79a4b'; g.fillRect(112, 174, 24, 24); ink(2.2, '#7f5b24');
    g.fillStyle = '#ffe08a'; g.font = '900 16px "Microsoft YaHei",sans-serif'; g.textAlign = 'center';
    g.fillText('z', 124, 192);
    return canvasTex(c);
  }

  // 副本入口：直立石拱＋藍色門扉
  function portalArt() {
    const { c, g } = C1(440, 600);
    g.fillStyle = '#6b7280'; g.fillRect(52, 120, 64, 380); g.fillRect(324, 120, 64, 380);
    g.fillRect(44, 104, 352, 42);
    g.fillStyle = '#565e6b'; g.fillRect(44, 500, 352, 34);
    g.strokeStyle = '#8b93a1'; g.lineWidth = 4;
    g.strokeRect(44, 104, 352, 42); g.strokeRect(44, 500, 352, 34);
    g.fillStyle = '#30445c'; g.fillRect(112, 138, 216, 368);
    const grd = g.createLinearGradient(0, 138, 0, 506);
    grd.addColorStop(0, 'rgba(110,200,255,.95)'); grd.addColorStop(.55, 'rgba(70,140,220,.9)'); grd.addColorStop(1, 'rgba(40,90,160,.95)');
    g.fillStyle = grd; g.fillRect(124, 150, 192, 344);
    g.strokeStyle = 'rgba(220,245,255,.75)'; g.lineWidth = 3;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(220, 220 + i * 60, 56 - i * 8, 16, 0, 0, 7); g.stroke(); }
    // 匾額直接畫在可見的頂樑上，避免透明上緣被裁掉
    g.fillStyle = '#c79a4b'; g.fillRect(150, 106, 140, 38);
    g.strokeStyle = '#7a4a20'; g.lineWidth = 2; g.strokeRect(150, 106, 140, 38);
    g.fillStyle = '#fff1c0'; g.font = '900 22px "Microsoft YaHei",sans-serif'; g.textAlign = 'center';
    g.fillText('副本入口', 220, 134);
    return canvasTex(c);
  }
  // 委託人艾蓮：藍袍＋白領＋卷軸＋櫃台
  function clerkArt() {
    const { c, g } = C(320, 520);
    const ink = (w, col) => { g.strokeStyle = col || '#2b2118'; g.lineWidth = w || 3; g.stroke(); };
    // 櫃台
    g.fillStyle = '#a9825a'; g.fillRect(16, 190, 128, 12);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.6; g.strokeRect(16, 190, 128, 12);
    g.fillStyle = '#6b4a2e'; g.fillRect(16, 202, 128, 44);
    g.strokeStyle = '#2b2118'; g.lineWidth = 2.6; g.strokeRect(16, 202, 128, 44);
    g.strokeStyle = 'rgba(45,28,16,.45)'; g.lineWidth = 1.5;
    for (let x = 30; x < 144; x += 15) { g.beginPath(); g.moveTo(x, 203); g.lineTo(x, 245); g.stroke(); }
    g.fillStyle = 'rgba(255,235,200,.13)'; g.fillRect(16, 202, 128, 5);
    // 台上紙卷與墨水瓶
    g.fillStyle = '#f5ead0'; g.fillRect(28, 184, 30, 7); ink(1.6, 'rgba(70,46,22,.6)');
    g.fillStyle = '#2f3f5a'; g.fillRect(112, 178, 12, 13); ink(2);
    // 人物由立繪 sprite 呈現（addNpc 的 owner 參數）
    return canvasTex(c);
  }

  function plateArt(text, col) {
    const { c, g } = C(720, 192);
    g.fillStyle = 'rgba(20,30,46,.68)';
    const r = 36;
    g.beginPath();
    g.moveTo(r, 24); g.arcTo(696, 24, 696, 168, r); g.arcTo(696, 168, 24, 168, r);
    g.arcTo(24, 168, 24, 24, r); g.arcTo(24, 24, 696, 24, r); g.fill();
    g.strokeStyle = col; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#fff';
    g.font = '900 76px "Microsoft YaHei", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 360, 98);
    return canvasTex(c);
  }

  function addNpc(id, name, x, z, art, col, open, sc, owner) {
    const k = sc || 1;
    const R = window.__RO3__;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: art, transparent: true, depthWrite: false, depthTest: false }));
    sp.center.set(0.5, 0);
    sp.scale.set(2.35 * k, 2.35 * (260 / 160) * k, 1);
    sp.position.set(x, R.terrainY(x, z), z);
    sp.renderOrder = 40;
    R.ZONE.group.add(sp);

    const tag = document.createElement('div');
    tag.className = 'plusTag';
    tag.innerHTML = name;
    tag.style.borderColor = '#' + col.toString(16).padStart(6, '0');
    document.body.appendChild(tag);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.12, 32), new THREE.MeshBasicMaterial({
      color: col, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, depthTest: false
    }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, R.terrainY(x, z) + 0.06, z);
    ring.renderOrder = 50;
    R.ZONE.group.add(ring);

    npcs.push({ id, name, x, z, y: sp.position.y, sp, tag, ring, open, tagY: 3.95 * k });
    if (owner) addNpcOwner(x, z, owner, k);
  }

  // 攤位老闆：獨立立繪 sprite（沿用居民那套 AI 立繪）
  function addNpcOwner(x, z, name, k) {
    const R = window.__RO3__;
    npcArtTex(name).then((t) => {
      if (!t || !R.ZONE || !R.ZONE.group) return;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
      sp.center.set(0.5, 0);
      const hh = (2.05 / 0.951) * k; // v70.91 老闆內容高=玩家2.05
      sp.scale.set(hh * 0.696, hh, 1);
      sp.position.set(x, R.terrainY(x, z), z); // v70.91 腳落地不浮空
      sp.renderOrder = 39;
      R.ZONE.group.add(sp);
    });
  }


  /* =========================================================
     v58.0 城鎮生活感：居民走動、守衛巡邏、偶發閒聊
     - 只出現在 prontera；換圖即清除（跟 NPC 同一套生命週期）
     - 兩帧走路圖 + 上下微晃，成本極低
     ========================================================= */
  const rand = (a, b) => a + Math.random() * (b - a);
  const FOLK_STYLE = [
    { c1: '#4a6fa5', c2: '#2b3f5c', h: '#3a2b20', s: '#f0c9a4', v: 1 },
    { c1: '#a35a4a', c2: '#5f3330', h: '#2b1d16', s: '#f4d2b0', v: 0 },
    { c1: '#4f8a63', c2: '#2f5340', h: '#6b4a24', s: '#efc59c', v: 3 },
    { c1: '#8a6aa8', c2: '#4a3766', h: '#241a2e', s: '#f3d3b6', v: 2 },
    { c1: '#c2a24a', c2: '#6d5824', h: '#4a3318', s: '#f6d8b4', v: 5 },
    { c1: '#5c7d9a', c2: '#33485c', h: '#b9a06a', s: '#f0c9a4', v: 4 }
  ];
  const FOLK_TALK = [
    '今天拍賣場又擠爆了。',
    '聽說鐘塔那邊晚上會傳出齒輪聲。',
    '你也是新手冒險者嗎？加油啊。',
    '南門草原的史萊姆最近變多了。',
    '公會有人在找組隊打副本呢。',
    '雜貨商人今天紅水好像便宜了。',
    '剛才看到守衛在追一隻小野豬，笑死。',
    '晚上記得回旅館補體力。'
  ];
  let folk = [], folkNextTalk = 0;

  function folkArt(o, frame) {
    const { c, g } = C1(240, 420);
    const v = (o.v === undefined ? 0 : o.v);
    const ink = (w, col) => { g.strokeStyle = col || '#2b2118'; g.lineWidth = w || 2.6; g.stroke(); };
    // 腳下軟影
    g.fillStyle = 'rgba(0,0,0,.20)';
    g.beginPath(); g.ellipse(120, 400, 52, 14, 0, 0, 7); g.fill();
    const sw = frame ? 14 : -14;

    /* 腿＋鞋 */
    const leg = (x, off) => {
      g.fillStyle = o.c2;
      g.beginPath();
      g.moveTo(x - 13, 262); g.lineTo(x + 13, 262);
      g.lineTo(x + 11 + off * 0.45, 366); g.lineTo(x - 11 + off * 0.45, 366);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(28,20,12,.6)'; g.lineWidth = 2.4; g.stroke();
      // 褲腳反折
      g.fillStyle = 'rgba(255,255,255,.14)';
      g.fillRect(x - 11 + off * 0.42, 352, 22, 12);
      // 鞋
      g.fillStyle = '#4a3524';
      g.beginPath();
      g.moveTo(x - 14 + off * 0.55, 366); g.lineTo(x + 14 + off * 0.55, 366);
      g.lineTo(x + 15 + off * 0.55, 384); g.lineTo(x - 15 + off * 0.55, 384);
      g.closePath(); g.fill(); ink(2.4, '#241a10');
      g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(x - 12 + off * 0.55, 367, 24, 4);
    };
    leg(105, sw);
    leg(135, -sw);

    /* 裙 or 褲 */
    if (v === 1 || v === 3 || v === 5) {
      g.beginPath();
      g.moveTo(94, 236); g.lineTo(146, 236);
      g.lineTo(162, 300); g.lineTo(78, 300); g.closePath();
      g.fillStyle = o.c2; g.fill();
      g.save(); g.clip();
      const sk = g.createLinearGradient(0, 236, 0, 302);
      sk.addColorStop(0, 'rgba(255,255,255,.16)'); sk.addColorStop(1, 'rgba(0,0,0,.30)');
      g.fillStyle = sk; g.fillRect(74, 234, 92, 70);
      g.restore();
      ink(2.6, 'rgba(26,18,12,.7)');
      g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(100 + i * 14, 244); g.lineTo(92 + i * 16, 294); g.stroke(); }
    } else {
      g.fillStyle = o.c2;
      g.beginPath();
      g.moveTo(96, 236); g.lineTo(144, 236); g.lineTo(140, 274); g.lineTo(100, 274); g.closePath();
      g.fill(); ink(2.4, 'rgba(26,18,12,.7)');
    }

    /* 上衣 */
    g.beginPath();
    g.moveTo(86, 186); g.lineTo(154, 186);
    g.lineTo(160, 240); g.lineTo(80, 240); g.closePath();
    g.fillStyle = o.c1; g.fill();
    g.save(); g.clip();
    const tg = g.createLinearGradient(0, 186, 0, 242);
    tg.addColorStop(0, 'rgba(255,255,255,.20)');
    tg.addColorStop(0.45, 'rgba(255,255,255,0)');
    tg.addColorStop(1, 'rgba(0,0,0,.30)');
    g.fillStyle = tg; g.fillRect(78, 184, 84, 60);
    g.restore();
    g.beginPath();
    g.moveTo(86, 186); g.lineTo(154, 186);
    g.lineTo(160, 240); g.lineTo(80, 240); g.closePath();
    ink(2.6, 'rgba(26,18,12,.72)');
    // V 領
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.beginPath(); g.moveTo(112, 186); g.lineTo(128, 186); g.lineTo(120, 206); g.closePath(); g.fill();
    // 腰帶
    g.fillStyle = '#6b5334'; g.fillRect(82, 232, 76, 12);
    g.strokeStyle = 'rgba(30,20,12,.7)'; g.lineWidth = 2.2; g.strokeRect(82, 232, 76, 12);
    g.fillStyle = '#e0b45c'; g.fillRect(114, 232, 12, 12);

    /* 手臂（前後擺） */
    const arm = (x, off, back) => {
      g.fillStyle = back ? o.c2 : o.c1;
      g.beginPath();
      g.moveTo(x - 10, 188); g.lineTo(x + 10, 188);
      g.lineTo(x + 9 + off * 0.55, 252); g.lineTo(x - 9 + off * 0.55, 252);
      g.closePath(); g.fill();
      ink(2.4, 'rgba(26,18,12,.65)');
      // 手
      g.fillStyle = o.s;
      g.beginPath(); g.arc(x + off * 0.55, 260, 10, 0, 7); g.fill();
      ink(2.2, 'rgba(60,40,26,.6)');
    };
    arm(74, -sw, true);
    arm(166, sw, true);

    /* 頭 */
    g.fillStyle = o.s;
    g.beginPath(); g.arc(120, 130, 43, 0, 7); g.fill();
    ink(2.6, 'rgba(70,46,28,.75)');
    // 臉部陰影（右下）
    g.fillStyle = 'rgba(120,80,50,.13)';
    g.beginPath(); g.arc(120, 130, 43, -0.2, 1.9); g.fill();
    // 耳朵
    g.fillStyle = o.s;
    g.beginPath(); g.arc(76, 132, 7, 0, 7); g.fill(); ink(2, 'rgba(70,46,28,.6)');
    g.beginPath(); g.arc(164, 132, 7, 0, 7); g.fill(); ink(2, 'rgba(70,46,28,.6)');

    /* 髮型 */
    g.fillStyle = o.h;
    if (v === 1) { // 馬尾
      g.beginPath(); g.arc(120, 112, 45, Math.PI, 0); g.fill();
      g.beginPath(); g.moveTo(158, 106); g.quadraticCurveTo(192, 140, 172, 196);
      g.quadraticCurveTo(176, 140, 150, 118); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(26,16,10,.6)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#c0392b'; g.beginPath(); g.arc(163, 112, 6, 0, 7); g.fill(); ink(2, '#7a1f16');
    } else if (v === 3 || v === 5) { // 長髮
      g.beginPath(); g.arc(120, 110, 45, Math.PI, 0); g.fill();
      g.beginPath(); g.moveTo(76, 118); g.quadraticCurveTo(58, 190, 74, 236);
      g.lineTo(96, 232); g.quadraticCurveTo(84, 180, 92, 124); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(164, 118); g.quadraticCurveTo(182, 190, 166, 236);
      g.lineTo(144, 232); g.quadraticCurveTo(156, 180, 148, 124); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(26,16,10,.55)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(80, 124); g.quadraticCurveTo(64, 186, 78, 232); g.stroke();
      g.beginPath(); g.moveTo(160, 124); g.quadraticCurveTo(176, 186, 162, 232); g.stroke();
    } else { // 短髮
      g.beginPath(); g.arc(120, 110, 45, Math.PI, 0); g.fill();
      g.beginPath(); g.moveTo(78, 118); g.quadraticCurveTo(74, 150, 84, 162);
      g.quadraticCurveTo(82, 132, 92, 116); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(162, 118); g.quadraticCurveTo(166, 150, 156, 162);
      g.quadraticCurveTo(158, 132, 148, 116); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(26,16,10,.5)'; g.lineWidth = 2;
      g.beginPath(); g.arc(120, 110, 45, Math.PI, 0); g.stroke();
    }

    /* 帽／巾 */
    if (v === 0 || v === 4) {
      g.fillStyle = '#6b4a2e';
      g.beginPath(); g.ellipse(120, 96, 52, 16, 0, 0, 7); g.fill(); ink(2.4);
      g.fillStyle = v === 4 ? '#c9a24a' : '#8a5b31';
      g.beginPath(); g.moveTo(84, 96); g.quadraticCurveTo(120, 46, 156, 96); g.closePath(); g.fill(); ink(2.4);
      g.fillStyle = 'rgba(255,255,255,.22)';
      g.beginPath(); g.moveTo(94, 92); g.quadraticCurveTo(120, 56, 128, 92); g.closePath(); g.fill();
    } else if (v === 2) {
      g.fillStyle = '#c0392b'; g.fillRect(82, 92, 76, 10); ink(2, '#7a1f16');
    }

    /* 眼睛＋眉毛＋嘴 */
    g.fillStyle = '#fbf7ef';
    g.beginPath(); g.ellipse(104, 134, 9, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(136, 134, 9, 10, 0, 0, 7); g.fill();
    g.fillStyle = '#2a1c14';
    g.beginPath(); g.arc(105, 135, 5.4, 0, 7); g.fill();
    g.beginPath(); g.arc(137, 135, 5.4, 0, 7); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(107, 132, 2, 0, 7); g.fill();
    g.beginPath(); g.arc(139, 132, 2, 0, 7); g.fill();
    g.strokeStyle = 'rgba(50,32,20,.75)'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(96, 118); g.quadraticCurveTo(104, 113, 112, 117); g.stroke();
    g.beginPath(); g.moveTo(128, 117); g.quadraticCurveTo(136, 113, 144, 118); g.stroke();
    g.fillStyle = 'rgba(232,120,130,.38)';
    g.beginPath(); g.arc(92, 148, 7, 0, 7); g.fill();
    g.beginPath(); g.arc(148, 148, 7, 0, 7); g.fill();
    g.strokeStyle = '#a35d50'; g.lineWidth = 2;
    g.beginPath(); g.arc(120, 152, 6, 0.35, Math.PI - 0.35); g.stroke();
    return canvasTex(c);
  }

  /* ── v61.4：居民／衛兵改用「參考職業角色風格、AI 生成的專屬精靈圖」── */
  const NPC_ART = {
    // v70.91 格高 = 內容高2.05(玩家同高) / 實測內容佔比，初始即同高不閃大
    woman:    { src: 'assets/char/npc/woman.webp',    h: 2.05 / 0.951 },
    man:      { src: 'assets/char/npc/man.webp',      h: 2.05 / 0.951 },
    elder:    { src: 'assets/char/npc/elder.webp',    h: 2.05 / 0.951 },
    merchant: { src: 'assets/char/npc/merchant.webp', h: 2.05 / 0.951 },
    guard:    { src: 'assets/char/npc/guard.webp',    h: 2.05 / 0.966 },
    girl:     { src: 'assets/char/npc/girl.webp',     h: 2.05 / 0.967 }
  };
  const npcArtCache = {};

  function npcArtTex(name) {
    if (npcArtCache[name]) return npcArtCache[name];
    const info = NPC_ART[name];
    const p = new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        try {
          const cc = document.createElement('canvas');
          cc.width = img.width; cc.height = img.height;
          cc.getContext('2d').drawImage(img, 0, 0);
          res(canvasTex(cc));
        } catch (e) { res(null); }
      };
      img.onerror = () => res(null);
      img.src = info.src;
    });
    npcArtCache[name] = p;
    return p;
  }

  function upgradeFolk(f, name, face) {
    const info = NPC_ART[name];
    if (!info) return;
    npcArtTex(name).then((t) => {
      if (!t || !f.sp) return;
      f.a0 = t; f.a1 = t;
      f.npc = name;
      f.sp.material.map = t;
      f.sp.material.needsUpdate = true;
      f.sp.scale.set(info.h * 0.696 * face, info.h, 1);
    });
  }

  let _folkShadow = null;
  function folkShadowTex() {
    if (_folkShadow) return _folkShadow;
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(64, 32, 2, 64, 32, 62);
    rg.addColorStop(0, 'rgba(70,58,44,0.30)');
    rg.addColorStop(0.55, 'rgba(70,58,44,0.14)');
    rg.addColorStop(1, 'rgba(70,58,44,0)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(64, 32, 62, 30, 0, 0, Math.PI * 2); g.fill();
    _folkShadow = canvasTex(c);
    return _folkShadow;
  }

  function addFolk(x, z, style, speed, route) {
    const R = window.__RO3__;
    if (!R || !R.ZONE || !R.ZONE.group) return;
    const a0 = folkArt(style, 0), a1 = folkArt(style, 1);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: a0, transparent: true, depthWrite: false, depthTest: true }));
    sp.center.set(0.5, 0);
    sp.scale.set(1.42 * (2.16 / 2.5), 2.16, 1); // v70.91 初始即玩家同高
    sp.position.set(x, R.terrainY(x, z), z);
    sp.renderOrder = 36;
    R.ZONE.group.add(sp);
    const sh = new THREE.Sprite(new THREE.SpriteMaterial({ map: folkShadowTex(), transparent: true, depthWrite: false, depthTest: true, opacity: 0.62 }));
    sh.center.set(0.5, 0.5);
    sh.scale.set(1.28, 0.6, 1);
    sh.position.set(x, R.terrainY(x, z) + 0.035, z);
    sh.renderOrder = 30;
    R.ZONE.group.add(sh);
    const rec = { sp, sh, a0, a1, x, z, tx: x, tz: z, speed, wait: Math.random() * 2, route: route || null, ri: 0, frame: 0 };
    folk.push(rec);
    if (style && style.npc) upgradeFolk(rec, style.npc, style.face || 1);
    return rec;
  }

  // v58.2：避開中央水池與副本入口，避免居民「站在水面上」
  function folkSpotFree(x, z, routeOk145) { /* v70.145 routeOk=衛兵路線豁免箱子 */
    if (Math.hypot(x, z - 1) < 5.6) return false;              // v70.146 噴泉統一圓心(0,1)r5.6(推擠同公式),不進水
    if (Math.abs(x) < 2.9 && z > 14.2 && z < 19.0) return false; // 副本入口石拱+台階
    // v70.93 路線A全物件 footprint+邊距:攤位/旅館/商店/委託板/箱子/燈/樹
    var rects = [[3.4,7.4,10.1,14.5],[5.6,9.6,-4.0,1.1],[-12.0,-8.0,-5.1,0.7], /* v70.146 攤棚rect南擴1.5,居民不貼攤棚後 */
                 [-13.6,-8.8,6.5,11.9],[-7.0,-3.8,10.9,13.1]];
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return false;
    }
    var circs = [[-11.6,12.4],[11.8,9.6],[-11.8,-6.4],[11.6,15.4],[-6.4,18.6],[6.4,18.6],
                 [-4.4,6.4],[4.4,6.4],[-4.4,-4.6],[4.4,-4.6],[7.4,4],[-7.4,4],[-6,-6],
                 [-8.8,10.35],[5.4,13.15],[7.6,-1.05]];
    for (var j = 0; j < circs.length; j++) {
      /* v70.145 衛兵路線 x=-8.6/11.5 被箱子(-8.8,10.35)/(11.8,9.6)堵死:
         路線folk豁免這兩箱,其餘淨空照查不穿建築 */
      if (routeOk145 && ((circs[j][0] === -8.8 && circs[j][1] === 10.35) ||
          (circs[j][0] === 11.8 && circs[j][1] === 9.6))) continue;
      if (Math.hypot(x - circs[j][0], z - circs[j][1]) < 1.35) return false;
    }
    /* v70.145 淨空補中央layout樹/燈/長椅(讀__CENTRAL__.layout產生不手抄;
       舊表漏樹(±5.9,20.4)/燈(±4.4,20)/長椅(±4.6,8.6)居民走進樹冠站樹上) */
    var L145 = window.__CENTRAL__ && window.__CENTRAL__.layout;
    if (L145) {
      var sets145 = [[L145.trees, 2.2], [L145.lamps, 0.9], [L145.benches, 1.0]]; /* v70.146 樹淨空按視覺冠幅r2.2xscale(舊1.2只查腳底頭在冠下) */
      for (var s145 = 0; s145 < sets145.length; s145++) {
        var arr145 = sets145[s145][0] || [], r145 = sets145[s145][1];
        for (var k145 = 0; k145 < arr145.length; k145++)
          if (Math.hypot(x - arr145[k145][0], z - arr145[k145][1]) <
              r145 * (s145 === 0 ? (arr145[k145][2] || 1) : 1))
            return false;
      }
    }
    /* v70.143 folkSpotFree補art126/128/129/132道具淨空>=1.2(樹/攤/燈/路牌/井/長椅/花圃/車/噴泉樣張) */
    var circs143 = [[13.5,-4.5],[13.0,5.5],[10.8,7.5],[11.0,10.5],[9.5,1.0],
      [-13.5,-4.5],[13.5,10.5],[-13.5,6.5],[-8.5,-13.5],[8.5,14.5],[-20.5,2.5],[20.5,-3.5],
      [-13.0,5.5],[13.0,-6.5],[-8.0,11.5],
      [5.2,-14],[-5.2,-14],[5.2,-7],[-5.2,-7],[5.2,14],[-5.2,14],[14,5.2],[-14,5.2],[14,-5.2],[-14,-5.2],
      [4.2,-16.5],[-4.2,-16.5],[4.2,16.5],[-4.2,16.5],[16.5,4.2],[-16.5,-4.2],
      [-13.5,-13.5],[7.6,-6.5],
      [-7.5,6.8],[7.5,8.8],[-13.0,14.5],[6.2,-11.0],[13.0,-8.5],[-13.5,-11.5],[13.5,17.5],[-6.2,17.5],
      [17.5,-10.5],[-17.5,-10.5],[17.5,12.5],[-17.5,12.5],[-10.5,-17.5],[10.5,-17.5]];
    /* v70.146 art樹冠淨空r2.2(樹冠寬約4.8,舊circs143一律1.2頭藏冠) */
    var trees146 = [[13.5,-4.5],[-13.5,-4.5],[13.5,10.5],[-13.5,6.5],
      [-8.5,-13.5],[8.5,14.5],[-20.5,2.5],[20.5,-3.5]];
    for (var j3 = 0; j3 < trees146.length; j3++)
      if (Math.hypot(x - trees146[j3][0], z - trees146[j3][1]) < 2.2) return false;
    for (var j2 = 0; j2 < circs143.length; j2++)
      if (Math.hypot(x - circs143[j2][0], z - circs143[j2][1]) < 1.2) return false;
    if (Math.abs(x) > 15.5 || z < -12 || z > 22) return false; // 不走進外圍房屋列
    return true;
  }

  function pickFolkTarget(f) {
    if (f.route) { f.ri = (f.ri + 1) % f.route.length; f.tx = f.route[f.ri][0]; f.tz = f.route[f.ri][1]; f.wait = 0.2; return; }
    for (let i = 0; i < 12; i++) {
      const tx = rand(-14.5, 14.5), tz = rand(-10.5, 21);
      if (folkSpotFree(tx, tz)) { f.tx = tx; f.tz = tz; f.wait = rand(0.6, 2.4); return; }
    }
    f.tx = 0; f.tz = 9; // v70.93 找不到空位回廣場南,不隨機落物件上
    f.wait = rand(0.6, 2.4);
  }

  function buildFolk() {
    // 12 位居民隨機漫步：6 種 AI 生成立繪輪替
    const ROLES = ['woman', 'man', 'merchant', 'elder', 'man', 'woman', 'merchant', 'girl', 'elder', 'woman', 'man', 'girl'];
    for (let i = 0; i < 12; i++) {
      const base = FOLK_STYLE[i % FOLK_STYLE.length];
      const st = Object.assign({}, base, { npc: ROLES[i], face: (i % 4 === 1) ? -1 : 1 });
      // 均勻鋪滿街道兩側，避免全部擠在同一角
      const ANCHORS = [[-7.2, 6.8], [-10.6, 14.8], [-8.2, 16.4], [-3.2, 8.2], [-3.4, 14.6], [-12.2, 2.6],
                       [3.4, 8.6], [9.8, 13.8], [9.4, 4.6], [10.2, 15.8], [13.4, 17.2], [-3.6, 19.6]]; // v70.143 錨點離樹/攤/燈/箱>=1.2
      const A = ANCHORS[i % ANCHORS.length];
      let x = A[0] + rand(-0.9, 0.9), z = A[1] + rand(-0.9, 0.9), guard2 = 0;
      const farFromFolk = () => folk.every((f) => Math.hypot(f.x - x, f.z - z) > 2.1);
      while ((!folkSpotFree(x, z) || !farFromFolk()) && guard2++ < 60) { x = rand(-14, 14); z = rand(-10, 20); }
      /* v70.146 重抽失敗回安全錨,不接受任意點(舊版60次後任意落=進噴水池/樹冠入口) */
      if (!folkSpotFree(x, z)) {
        var safe146 = [[-7.2,6.8],[3.4,8.6],[-3.2,8.2],[9.4,4.6],[0,9]];
        for (var s146 = 0; s146 < safe146.length; s146++)
          if (folkSpotFree(safe146[s146][0], safe146[s146][1])) {
            x = safe146[s146][0]; z = safe146[s146][1]; break; }
      }
      addFolk(x, z, st, rand(0.9, 1.5));
    }
    // 2 位衛兵沿固定路線巡邏
    const guard = { c1: '#9aa7b6', c2: '#3d4a59', h: '#2f3947', s: '#f0c9a4', v: 0, npc: 'guard' };
    // v70.93 衛兵路線避開商店/旅館/攤位/傳送門:西大道與東大道各自往返
    addFolk(-8.6, 3.5, guard, 1.7, [[-8.6, 3.5], [-8.6, 15.5], [-8.6, 3.5]]);
    addFolk(11.5, 14.5, Object.assign({}, guard, { face: -1 }), 1.6, [[11.5, 14.5], [11.5, 3.0], [11.5, 14.5]]);
  }

  function tickFolk(dt, now) {
    window.__TPDBG__ = window.__TPDBG__ || { n: 0, mv: 0, err: 0 };
    window.__TPDBG__.n++;
    if (!folk.length) return;
    const R = window.__RO3__;
    if (!R) return;
    for (let i = 0; i < folk.length; i++) {
      const f = folk[i];
      /* v70.143 居民移動讀folk座標/actor grp:舊本體被central刪(sp.parent=null)
         不再凍結,座標照走central actor跟隨;sp寫入有parent才寫 */
      if (f.wait > 0) {
        f.wait -= dt;
      } else {
        const dx = f.tx - f.x, dz = f.tz - f.z, d = Math.hypot(dx, dz);
        if (d < 0.18) {
          pickFolkTarget(f);
        } else {
          const step = Math.min(d, f.speed * dt);
          /* v70.144 每步查路徑:下一步不淨空先滑軸,兩軸都擋就換目標
             (居民/衛兵路線同查,不穿建築道具不站屋頂樹上;當前已在
             不淨空處則照走逃出不凍結) */
          const nx144 = f.x + (dx / d) * step, nz144 = f.z + (dz / d) * step;
          /* v70.145 居民彼此分離:下一步距他人<1.0先等(已貼近則照走逃出);
             衛兵路線傳routeOk豁免箱子走完整路線 */
          const sep145 = (px, pz) => folk.every((o) => o === f ||
            Math.hypot(o.x - px, o.z - pz) >= 1.0 ||
            Math.hypot(o.x - f.x, o.z - f.z) < 1.0);
          if (!sep145(nx144, nz144)) {
            f.wait = 0.15; /* 讓路不互穿不交錯蓋牌 */
          } else if (folkSpotFree(nx144, nz144, f.route) || !folkSpotFree(f.x, f.z, f.route)) {
            f.x = nx144; f.z = nz144;
          } else if (folkSpotFree(nx144, f.z, f.route) && Math.abs(dx) > 0.01) {
            f.x = nx144;
          } else if (folkSpotFree(f.x, nz144, f.route) && Math.abs(dz) > 0.01) {
            f.z = nz144;
          } else {
            pickFolkTarget(f); /* 擋住換目標,衛兵路線推進下一站折返 */
          }
          window.__TPDBG__.mv++;
          if (f.sp && f.sp.parent) {
            f.sp.material.map = (Math.floor(now / 190) % 2) ? f.a1 : f.a0;
            f.sp.material.needsUpdate = true;
            const sx = Math.abs(f.sp.scale.x) * (dx >= 0 ? 1 : -1);
            f.sp.scale.x = sx;
          }
        }
      }
      /* v70.146 噴水池推擠統一圓心(0,1)r5.6與folkSpotFree同公式
         (舊圓心(0,0)r4.8差1單位把人推進池緣水面) */
      const rad = Math.hypot(f.x, f.z - 1);
      if (rad < 5.6) {
        const k2 = rad < 0.01 ? 1 : (5.6 / rad);
        f.x = rad < 0.01 ? 0 : f.x * k2;
        f.z = rad < 0.01 ? 6.6 : 1 + (f.z - 1) * k2;
        f.wait = 0;
        pickFolkTarget(f);
      }
      if (f.sp && f.sp.parent) {
        f.sp.position.x = f.x;
        f.sp.position.z = f.z;
        f.sp.position.y = R.terrainY(f.x, f.z) + Math.abs(Math.sin(now / 165 + i)) * 0.07;
      }
    }
    if (now > folkNextTalk) {
      folkNextTalk = now + rand(16000, 30000);
      if (window.__CHAT__ && window.__CHAT__.push) {
        window.__CHAT__.push('居民：' + FOLK_TALK[(Math.random() * FOLK_TALK.length) | 0], 'sys');
      }
    }
  }

  function clearFolk() {
    folk.forEach((f) => { if (f.sp && f.sp.parent) f.sp.parent.remove(f.sp); });
    folk = [];
    folkNextTalk = 0;
  }

  function build() {
    if (!window.__QUEST__ || !window.__SHOP__) return;
    addNpc('questboard', '委託板', -5.4, 12.0, boardArt(), 0xffd76a, () => window.__QUEST__.open());
    addNpc('merchant', '雜貨商人', 5.4, 12.0, merchantArt(), 0x7fe0a8, () => window.__SHOP__.open(), 1, 'merchant');
    addNpc('inn', '旅館', -7.6, -2.2, innArt(), 0xffc77a, () => openInn());
    addNpc('daily', '每日商人', 7.6, -2.2, dailyArt(), 0x8fd7ff, () => openDaily(), 1, 'man');
    addNpc('portal', '副本入口', 0, 16.5, portalArt(), 0x9ec8ff, () => openDungeon(), 1.25);
    addNpc('clerk', '委託人艾蓮', -8.8, 9.2, clerkArt(), 0x9ec8ff, () => window.__QUEST__.open(), 1, 'woman');
    buildFolk();
  }

  /* v48.5：把所有城鎮浮動標記從 DOM 徹底移除。
     之前換圖只清 npcs，殘留的 .plusTag 若沒被 remove（例如 tag.parent 已經被
     其他模組改過）就會留在畫面上，換到草原／副本後仍跟著玩家跑。 */
  function purgeTags() {
    try {
      document.querySelectorAll('.plusTag').forEach((el) => {
        el.style.display = 'none';
        if (el.parentNode) el.parentNode.removeChild(el);
      });
    } catch (e) {}
  }

  function clear() {
    clearFolk();
    npcs.forEach((n) => {
      [n.sp, n.ring].forEach((o) => { if (o && o.parent) o.parent.remove(o); });
      if (n.tag && n.tag.parent) n.tag.remove();
    });
    npcs = [];
    purgeTags();
  }

  function uiHint() {
    if (hint) return;
    if (!document.getElementById('plusHintCSS')) {
      const st = document.createElement('style');
      st.id = 'plusHintCSS';
      st.textContent = `
        #plusHint{position:fixed;left:50%;bottom:152px;transform:translateX(-50%);z-index:88;display:none;
          background:rgba(12,24,40,.9);border:1px solid rgba(225,190,110,.45);border-radius:18px;
          padding:6px 16px;color:#ffe9b0;font:12px "Microsoft YaHei",sans-serif;
          box-shadow:0 6px 20px rgba(0,0,0,.35);pointer-events:none}
        #plusHint.on{display:block}
        .plusTag{position:fixed;z-index:87;transform:translate(-50%,-100%);display:none;pointer-events:none;
          background:rgba(12,24,40,.92);border:1px solid #d9b45a;border-radius:10px;
          padding:3px 10px;color:#ffe9b0;font:700 12px "Microsoft YaHei",sans-serif;
          text-shadow:0 1px 2px rgba(0,0,0,.6);box-shadow:0 4px 12px rgba(0,0,0,.35);white-space:nowrap}
      `;
      document.head.appendChild(st);
    }
    hint = document.createElement('div');
    hint.id = 'plusHint';
    document.body.appendChild(hint);
  }

  function nearNpc() {
    const R = window.__RO3__;
    if (!R || !npcs.length) return null;
    const p = R.player;
    let best = null, bd = 1e9;
    npcs.forEach((n) => {
      const d = Math.hypot(p.pos.x - n.x, p.pos.z - n.z);
      if (d < bd) { bd = d; best = n; }
    });
    return bd <= 11 ? best : null;
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now;
    // v48.5：每幀同步地圖。換圖（城鎮→草原／副本）當下就清掉 NPC 與標記，
    // 不再等 700ms 輪詢，也不會出現標記留在新地圖上跟著玩家跑。
    const Rz = window.__RO3__;
    const zid = (Rz && Rz.ZONE && Rz.ZONE.id) || '';
    if (zid !== cur) {
      cur = zid;
      clear();
      if (zid === 'prontera' && window.__QUEST__ && window.__SHOP__) build();
    }
    if (zid !== 'prontera') {
      if (hint) hint.classList.remove('on');
      // v49.3：離開城鎮（副本／草原）時，殘留的 DOM 名牌會凍結在畫面上看起來像「跟著玩家跑」。
      // 這裡直接整批移除，不只設定 display:none。
      npcs.forEach((n) => { if (n.tag && n.tag.parent) n.tag.remove(); });
      purgeTags();
      return;
    }
    if (window.__GPAUSE__ || window.__LOBBY_ON__) {
      if (hint) hint.classList.remove('on');
      npcs.forEach((n) => { if (n.tag) n.tag.style.display = 'none'; });
      return;
    }
    // v58.4：進城當下若 __QUEST__/__SHOP__ 還沒就緒，build() 會提早 return，
    // 之後就不會再補——改成每幀補建一次，避免「城裡沒 NPC、沒居民」。
    if (!npcs.length && window.__QUEST__ && window.__SHOP__) build();
    tickFolk(dt, now);
    if (npcs.length) {
      const R = window.__RO3__;
      npcs.forEach((n, i) => {
        // sprite 已被場景移除（換圖／重建）就不再顯示標記
        if (!n.sp || !n.sp.parent) { if (n.tag) n.tag.style.display = 'none'; return; }
        n.sp.position.y = n.y + Math.sin((now / 1000) * 1.5 + i * 1.7) * 0.08;
        n.ring.material.opacity = 0.35 + Math.abs(Math.sin((now / 1000) * 2 + i)) * 0.35;
        n.ring.rotation.z += dt * 0.5;
        let s = null;
        try { s = R.toScreen(n.x, n.y + n.tagY, n.z); } catch (e) { s = null; }
        if (s && s.visible && s.x > -40 && s.x < window.innerWidth + 40 && s.y > 28 && s.y < window.innerHeight - 20) {
          n.tag.style.display = 'block';
          n.tag.style.left = s.x + 'px';
          n.tag.style.top = s.y + 'px';
        } else {
          n.tag.style.display = 'none';
        }
      });
      const n = nearNpc();
      if (hint) {
        if (n) { hint.innerHTML = '點擊 <b>' + n.name + '</b> 互動'; hint.classList.add('on'); }
        else hint.classList.remove('on');
      }
    } else if (hint) hint.classList.remove('on');
  }

  function loop(now) { requestAnimationFrame(loop); try { tick(now); } catch (e) { window.__TPERR__ = String(e); } }

  function pick(ev) {
    const R = window.__RO3__;
    if (!R || !npcs.length) return null;
    const canvas = document.querySelector('canvas');
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera({ x, y }, R.camera);
    const hit = ray.intersectObjects(npcs.map((n) => n.sp), false);
    if (!hit.length) return null;
    return npcs.find((n) => n.sp === hit[0].object) || null;
  }

  window.addEventListener('pointerdown', (ev) => {
    if (!npcs.length) return;
    if (ev.target && ev.target.tagName !== 'CANVAS') return;
    if (ev.button !== undefined && ev.button !== 0) return;
    const n = pick(ev);
    if (!n) return;
    ev.stopPropagation();
    ev.preventDefault();
    const R = window.__RO3__;
    const p = R.player;
    const d = Math.hypot(p.pos.x - n.x, p.pos.z - n.z);
    if (d > 11) { toast('請先靠近 <b>' + n.name + '</b>（約 11 格內）'); return; }
    if (n.open) n.open();
  }, true);

  function checkZone() {
    const R = window.__RO3__;
    if (!R || !R.ZONE) return;
    const id = R.ZONE.id;
    if (id === cur) return;
    cur = id;
    clear();
    if (id === 'prontera' && window.__QUEST__ && window.__SHOP__) build();
  }

  /* ---------------- 城鎮面板（旅館／每日／副本） ---------------- */
  let panel = null;
  function dayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function goldUI() {
    const P = window.__RO3__ && window.__RO3__.player;
    const el = document.getElementById('uiGold');
    if (el && P) el.textContent = P.gold;
  }
  function giveItem(id, n) {
    const I = window.__ROITEM__;
    if (!I || !I.ITEMS[id]) return false;
    const s = I.INV.find((x) => x.id === id);
    if (s) s.n += n; else I.INV.push({ id, n });
    try { I.refresh(); } catch (e) {}
    return true;
  }
  function closePanel() {
    if (panel) { try { panel.remove(); } catch (e) {} }
    panel = null;
  }
  function openPanel(title, body, mount) {
    closePanel();
    const el = document.createElement('div');
    el.id = 'txPanel';
    el.className = 'on';
    el.innerHTML = '<div class="tx-shell"><div class="tx-head"><b>' + title + '</b>' +
      '<button class="tx-x" aria-label="關閉">×</button></div><div class="tx-body">' + body + '</div></div>';
    document.body.appendChild(el);
    panel = el;
    el.querySelector('.tx-x').addEventListener('click', closePanel);
    el.addEventListener('pointerdown', (e) => { if (e.target === el) closePanel(); });
    if (mount) mount(el);
    return el;
  }
  function innHeal(P, label) {
    P.hp = P.maxHp; P.sp = P.maxSp;
    try {
      const T = window.__TOWN__;
      if (T && T.SAVEPOINT) { T.SAVEPOINT.map = 'prontera'; T.SAVEPOINT.x = -7; T.SAVEPOINT.z = -1; }
    } catch (e) {}
    try { if (window.__SAVE__ && window.__SAVE__.auto) window.__SAVE__.auto(0); } catch (e) {}
    try { if (window.__FX__ && window.__FX__.heal) window.__FX__.heal(P); } catch (e) {}
    goldUI(); closePanel();
    if (label) toast(label);
  }
  function openInn() {
    const P = window.__RO3__ && window.__RO3__.player;
    if (!P) return;
    const cost = 60;
    const night = window.__ATMOS__ && window.__ATMOS__.night;
    const isNight = typeof night === 'number' && night > 0.45;
    const phaseTxt = window.__ATMOS__ ? (isNight ? '現在是夜晚' : '現在是白天') : '';
    openPanel('旅館休息',
      '<div class="tx-note">溫暖的床鋪、壁爐的柴火聲。睡一晚會直接推進到<b>隔天早上</b>，' +
      'HP／SP 全滿，重生點設在普隆德拉。</div>' +
      '<div class="tx-row"><span>現在的時刻</span><b>' + phaseTxt + ' · 第 ' +
      (window.__ATMOS__ ? window.__ATMOS__.day() : 1) + ' 天</b></div>' +
      '<div class="tx-row"><span>睡一晚</span><b>' + cost + ' z</b></div>' +
      '<div class="tx-row"><span>目前金幣</span><b id="txGold">' + P.gold + ' z</b></div>' +
      '<div class="tx-row"><span>目前 HP</span><b>' + Math.round(P.hp) + ' / ' + P.maxHp + '</b></div>' +
      '<button id="innSleep" class="tx-btn">睡一晚 → 隔天早上（補滿 HP／SP）</button>' +
      '<button id="innGo" class="tx-mini" style="margin-top:8px;width:100%;height:34px">只休息（不推進時間，' + cost + 'z）</button>',
      (el) => {
        el.querySelector('#innSleep').addEventListener('click', () => {
          if (P.gold < cost) { toast('金幣不足，需要 <b>' + cost + 'z</b>'); return; }
          P.gold -= cost;
          if (window.__ATMOS__ && window.__ATMOS__.sleep) {
            window.__ATMOS__.sleep(() => {
              innHeal(P, '天亮了 · 第 ' + window.__ATMOS__.day() + ' 天｜HP／SP 已全滿');
            });
          } else {
            innHeal(P, '休息完成：HP／SP 已全滿');
          }
        });
        el.querySelector('#innGo').addEventListener('click', () => {
          if (P.gold < cost) { toast('金幣不足，需要 <b>' + cost + 'z</b>'); return; }
          P.gold -= cost;
          innHeal(P, '休息完成：HP／SP 已全滿，重生點設為普隆德拉');
        });
      });
  }
  function dailyState() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem('roDaily_v1') || 'null'); } catch (e) {}
    if (!d || d.day !== dayKey()) d = { day: dayKey(), bought: {} };
    return d;
  }
  function dailySave(d) { try { localStorage.setItem('roDaily_v1', JSON.stringify(d)); } catch (e) {} }
  function openDaily() {
    const P = window.__RO3__ && window.__RO3__.player;
    if (!P || !window.__SHOP__) return;
    const all = ['redPot', 'bluePot', 'ring', 'boots', 'cap'];
    const seed = dayKey().split('-').reduce((a, b) => a + parseInt(b, 10), 0);
    const ids = [all[seed % all.length], all[(seed + 2) % all.length], all[(seed + 4) % all.length]]
      .filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
    const d = dailyState();
    const rows = ids.map((id) => {
      const it = window.__ROITEM__.ITEMS[id];
      if (!it) return '';
      const base = window.__SHOP__.price(id);
      const pr = Math.max(1, Math.floor(base * 0.8));
      const sold = d.bought[id] ? '已售出' : (pr + ' z');
      return '<div class="tx-row"><span>' + it.name + '</span><b>' + sold + '</b>' +
        (d.bought[id] ? '' : '<button class="tx-mini" data-buy="' + id + '" data-price="' + pr + '">購買</button>') + '</div>';
    }).join('');
    openPanel('每日商人', '<div class="tx-note">每日 3 件精選，八折優惠，每件限購 1 次。</div>' + rows, (el) => {
      el.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.buy, pr = parseInt(b.dataset.price, 10);
        if (d.bought[id]) return;
        if (P.gold < pr) { toast('金幣不足，需要 <b>' + pr + 'z</b>'); return; }
        P.gold -= pr;
        giveItem(id, 1);
        d.bought[id] = 1;
        dailySave(d);
        goldUI(); closePanel(); toast('已購買 <b>' + window.__ROITEM__.ITEMS[id].name + '</b>（-' + pr + 'z）');
      }));
    });
  }
  const DUNGEONS = [
    ['iz_dun03', '海底神殿', 1, 60], ['mag_dun02', '熔岩洞穴', 40, 140],
    ['gl_knt02', '劍士之城遺跡', 45, 150], ['abbey02', '修道院地下', 50, 160],
    ['lhz_dun03', '生體研究所', 60, 180], ['c_tower4', '鐘塔四樓', 70, 200]
  ];
  function openDungeon() {
    const P = window.__RO3__ && window.__RO3__.player;
    if (!P) return;
    const lv = (window.__SAVE__ && window.__SAVE__.PROG && window.__SAVE__.PROG.lv) || 1;
    const DG = window.__DUNGEON__;
    const rows = DUNGEONS.map(([id, name, need, fee]) => {
      const lock = lv < need;
      /* v52：每一列帶出守關 BOSS 與專屬掉落，選副本前就知道要打誰 */
      const info = DG && DG.of ? DG.of(id) : null;
      const kill = info && DG.kills ? DG.kills(id) : 0;
      const sub = info
        ? '<i class="tx-boss">守關 BOSS：' + info.boss.cn + '（Lv.' + info.boss.lv + '）' +
          (kill ? '・已討伐 ' + kill : '') + '</i>' +
          '<i class="tx-drop">專屬：' + (DG.items[info.drop.id] ? DG.items[info.drop.id].name : '—') +
          ' ' + Math.round(info.drop.p * 100) + '%</i>'
        : '';
      return '<div class="tx-row tx-row-dg"><span>' + name + ' <small>Lv.' + need + '</small>' + sub + '</span>' +
        '<b>' + fee + 'z</b>' +
        '<button class="tx-mini" data-dg="' + id + '" data-fee="' + fee + '"' + (lock ? ' disabled' : '') + '>' +
        (lock ? '等級不足' : '前往') + '</button></div>';
    }).join('');
    openPanel('副本入口', '<div class="tx-note">選擇副本並支付入場費，將直接傳送到該地圖。</div>' + rows, (el) => {
      el.querySelectorAll('[data-dg]').forEach((b) => b.addEventListener('click', () => {
        const fee = parseInt(b.dataset.fee, 10);
        if (P.gold < fee) { toast('金幣不足，需要 <b>' + fee + 'z</b>'); return; }
        P.gold -= fee;
        goldUI();
        try { window.__RO3__.warpTo(b.dataset.dg); } catch (e) {}
        closePanel();
        toast('已進入副本：<b>' + b.parentElement.querySelector('span').innerText + '</b>');
      }));
    });
  }
  if (!document.getElementById('txCSS')) {
    const st = document.createElement('style');
    st.id = 'txCSS';
    st.textContent = `
      #txPanel{position:fixed;inset:0;z-index:160;display:flex;align-items:center;justify-content:center;
        background:rgba(4,10,18,.6);backdrop-filter:blur(3px);font-family:"Microsoft YaHei",sans-serif}
      .tx-shell{width:min(420px,92vw);max-height:80vh;overflow:auto;background:linear-gradient(180deg,#16243a,#0d1623);
        border:1px solid rgba(225,190,110,.6);border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.6);color:#eaf2ff}
      .tx-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;
        border-bottom:1px solid rgba(225,190,110,.25);color:#ffe9b0}
      .tx-head b{font-size:15px;letter-spacing:2px}
      .tx-x{background:none;border:0;color:#cfe0f4;font-size:22px;cursor:pointer;line-height:1}
      .tx-body{padding:14px 16px 18px}
      .tx-note{font-size:12px;line-height:1.65;color:#a9bdd6;margin-bottom:12px}
      .tx-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px dashed rgba(150,180,220,.16);font-size:13px}
      .tx-row span{flex:1;color:#dce9fa}.tx-row small{color:#8fa6c2}
      .tx-row-dg{align-items:flex-start;padding:9px 0}
      .tx-row-dg span{display:flex;flex-direction:column;gap:2px}
      .tx-boss{font-style:normal;font-size:11px;color:#ffcf8a}
      .tx-drop{font-style:normal;font-size:10.5px;color:#8fd6ff}
      .tx-row b{color:#ffe2a0;min-width:64px;text-align:right}
      .tx-mini{padding:5px 10px;border-radius:7px;border:1px solid rgba(225,190,110,.55);
        background:rgba(80,60,25,.75);color:#ffe9b0;font-size:12px;cursor:pointer}
      .tx-mini:disabled{opacity:.4;cursor:not-allowed}
      .tx-btn{width:100%;margin-top:14px;padding:10px;border-radius:8px;border:1px solid rgba(225,190,110,.7);
        background:linear-gradient(180deg,#3a2c14,#241a0c);color:#ffe9b0;font:700 14px "Microsoft YaHei",sans-serif;cursor:pointer}
    `;
    document.head.appendChild(st);
  }

  window.__TOWNPLUS__ = {
    npcs: () => npcs.map((n) => ({ id: n.id, name: n.name, x: n.x, z: n.z })),
    folk: () => folk.map((f) => ({ x: +f.x.toFixed(2), z: +f.z.toFixed(2) })),
    npcsRaw: () => npcs, folkRaw: () => folk,
    openInn, openDaily, openDungeon, closePanel,
    daily: { stock: dailyState, price: (id) => Math.max(1, Math.floor((window.__SHOP__ ? window.__SHOP__.price(id) : 0) * 0.8)) },
    rebuild() { clear(); cur = ''; checkZone(); }
  };

  function install() {
    if (!window.__RO3__ || !window.__TOWN__ || !THREE) { setTimeout(install, 500); return; }
    uiHint();
    checkZone();
    setInterval(checkZone, 700);
    requestAnimationFrame(loop);
    window.__TOWNPLUS__.ready = true;
  }
  setTimeout(install, 800);
})();

/* ---- atmos.js ---- */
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
              ready: !!acts[i].bodyTexReady && acts[i].pairVisible143 === true && !acts[i].occludedBy,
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
        ready: !!(fa.bodyTexReady && fa.pairVisible143 === true && !fa.occludedBy),
        line: FOLK_LINE[i % FOLK_LINE.length],
        getPos: (function (a2) { return function () {
          return a2 && a2.sp ? { x: a2.grp.position.x, z: a2.grp.position.z, y: 2.85,
            ready: !!(a2.bodyTexReady && a2.pairVisible143 === true && !a2.occludedBy),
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
;
/* ---- townart.js ---- */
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
;
/* ---- wildart.js ---- */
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
    if (id === 'prt_fild08' || id === 'prontera') return; // v70.61 南門/中央整區重做:野外拼貼不再生成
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
    if (id === 'prontera' || id === 'c_tower4' || !id) { zid = id; clearAll(); dropGrade(); return; }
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
;
