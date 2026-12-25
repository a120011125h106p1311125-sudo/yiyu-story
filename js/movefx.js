/* =========================================================================
   MOVEFX · 移動細節（獨立模組）
   - 跑步時腳下揚塵；停下後自然消散
   - 不影響移動、不新增碰撞
   ========================================================================= */
(function () {
  'use strict';
  if (window.__MOVEFX__) return;

  let tex = null;
  let pool = [];
  let next = 0;
  let acc = 0;
  let last = performance.now();

  function dustTex() {
    if (tex) return tex;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    grd.addColorStop(0, 'rgba(225,210,175,.55)');
    grd.addColorStop(.55, 'rgba(210,190,150,.28)');
    grd.addColorStop(1, 'rgba(200,180,140,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(32, 32, 30, 0, 6.28); g.fill();
    tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }

  function spawn(x, y, z, big) {
    const R = window.__RO3__;
    if (!R || !R.ZONE) return;
    let s = pool.find((p) => !p.life);
    if (!s) {
      s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: dustTex(), transparent: true, depthWrite: false, opacity: 0
      }));
      s.renderOrder = 6;
      pool.push(s);
    }
    if (!s.parent) R.ZONE.group.add(s);
    s.position.set(x + (Math.random() - 0.5) * 0.5, y + 0.04, z + (Math.random() - 0.5) * 0.3);
    const k = big ? 1.0 : 0.7;
    s.scale.set(k, k * 0.72, 1);
    s.material.opacity = 0.5;
    s.userData.life = big ? 0.65 : 0.5;
    s.userData.max = s.userData.life;
    s.userData.vy = 0.05;
    s.userData.vx = (Math.random() - 0.5) * 0.25;
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now;
    const R = window.__RO3__;
    if (!R || !R.player) return;

    pool.forEach((s) => {
      if (!s.userData.life) { s.visible = false; return; }
      s.visible = true;
      s.userData.life -= dt;
      const t = Math.max(0, s.userData.life / s.userData.max);
      s.material.opacity = 0.5 * t;
      s.position.y += s.userData.vy * dt;
      s.position.x += s.userData.vx * dt;
      const k = (0.7 + (1 - t) * 0.55) * (s.userData.max > 0.6 ? 1.35 : 1);
      s.scale.set(k, k * 0.72, 1);
      if (s.userData.life <= 0) { s.userData.life = 0; s.visible = false; }
    });

    if (window.__LOBBY_ON__ || window.__GPAUSE__) return;
    const p = R.player;
    if (!(p.running && p.actualMoved)) { acc = 0; return; }
    acc += dt;
    if (acc < 0.07) return;
    acc = 0;
    const back = p.sheetRole === 'walk' ? 0.35 : 0;
    spawn(p.pos.x, R.terrainY(p.pos.x, p.pos.z), p.pos.z - back, true);
    if (Math.random() < 0.5) spawn(p.pos.x, R.terrainY(p.pos.x, p.pos.z), p.pos.z - back, false);
  }

  function loop(now) { requestAnimationFrame(loop); try { tick(now); } catch (e) {} }

  function stash() {
    pool.forEach((s) => { s.userData.life = 0; if (s.parent) s.parent.remove(s); });
  }

  function install() {
    if (!window.__RO3__ || !THREE) { setTimeout(install, 500); return; }
    requestAnimationFrame(loop);
    window.__MOVEFX__ = { dust: spawn, clear: stash, ready: true };
  }
  setTimeout(install, 900);
})();
