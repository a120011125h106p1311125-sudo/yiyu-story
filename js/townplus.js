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
                       [3.4, 8.6], [9.8, 13.8], [9.4, 4.6], [10.2, 15.8], [13.4, 17.2], [-3.6, 19.6]]; // v70.93 避開商店/攤位/箱子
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
      /* v70.143 移動不依賴已被刪舊本體,座標照走actor跟隨 */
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
          // v70.96 sheet居民由npcart切幀:舊版每190ms把map換回單圖又鏡像
          // 翻面,與sheet方向列打架=幀錯誤/複製人閃爍。sheet居民不換圖不翻面。
          if (f.sp && f.sp.parent) {
            if (!f.npc) {
              f.sp.material.map = (Math.floor(now / 190) % 2) ? f.a1 : f.a0;
              f.sp.material.needsUpdate = true;
              f.sp.scale.x = Math.abs(f.sp.scale.x) * (dx >= 0 ? 1 : -1);
            } else if (f.sp.scale.x < 0) f.sp.scale.x = Math.abs(f.sp.scale.x);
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
      if (f.sh) { f.sh.position.x = f.x; f.sh.position.z = f.z; f.sh.position.y = R.terrainY(f.x, f.z) + 0.035; } // v70.96 影子跟隨
    }
    // v70.125 NPC分離:舊版居民移動無兩兩分離,南門/中央居民疊一起
    for (let i = 0; i < folk.length; i++) for (let j = i + 1; j < folk.length; j++) {
      const a = folk[i], b = folk[j];
      let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d >= 1.6) continue;
      if (d < 0.01) { dx = (i % 2 ? 1 : -1); dz = 0.3; d = Math.hypot(dx, dz); }
      const push = (1.6 - d) / 2, ux = dx / d, uz = dz / d;
      const ax = a.x - ux * push, az = a.z - uz * push;
      const bx = b.x + ux * push, bz = b.z + uz * push;
      if (!R.pointBlocked || !R.pointBlocked(ax, az, 0.55)) { a.x = ax; a.z = az; }
      if (!R.pointBlocked || !R.pointBlocked(bx, bz, 0.55)) { b.x = bx; b.z = bz; }
      if (a.sp) { a.sp.position.x = a.x; a.sp.position.z = a.z; }
      if (b.sp) { b.sp.position.x = b.x; b.sp.position.z = b.z; }
      if (a.sh) { a.sh.position.x = a.x; a.sh.position.z = a.z; }
      if (b.sh) { b.sh.position.x = b.x; b.sh.position.z = b.z; }
    }
    if (now > folkNextTalk) {
      folkNextTalk = now + rand(16000, 30000);
      if (window.__CHAT__ && window.__CHAT__.push) {
        window.__CHAT__.push('居民：' + FOLK_TALK[(Math.random() * FOLK_TALK.length) | 0], 'sys');
      }
    }
  }

  function clearFolk() {
    folk.forEach((f) => { if (f.sp && f.sp.parent) f.sp.parent.remove(f.sp); if (f.sh && f.sh.parent) f.sh.parent.remove(f.sh); }); // v70.96 影子一併清除不累積黑斑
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
