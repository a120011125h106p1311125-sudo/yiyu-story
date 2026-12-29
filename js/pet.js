/* =========================================================================
   PET · v70.54 冒險搭檔（獨立模組）
   - 波利寵物跟隨、自動撿取 2 格內掉落物
   - P 鍵或右下角按鈕可召回／召喚
   ========================================================================= */
(function () {
  'use strict';
  if (window.__PET__) return;

  let pet = null;
  let tag = null;
  let chip = null;
  let on = true;
  let last = performance.now();
  let nextPick = 0;
  let bob = 0;

  try { on = localStorage.getItem('roPet_v1') !== '0'; } catch (e) {}

  function art() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.scale(2, 2);
    // 果凍身體
    const grd = g.createRadialGradient(58, 50, 8, 64, 64, 58);
    grd.addColorStop(0, '#b9f5a6');
    grd.addColorStop(.55, '#6fd06a');
    grd.addColorStop(1, '#3d9a45');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(64, 15);
    g.bezierCurveTo(102, 15, 118, 43, 114, 78);
    g.bezierCurveTo(110, 111, 86, 122, 64, 122);
    g.bezierCurveTo(42, 122, 18, 111, 14, 78);
    g.bezierCurveTo(10, 43, 26, 15, 64, 15);
    g.fill();
    // 高光
    g.fillStyle = 'rgba(235,255,225,.55)';
    g.beginPath(); g.ellipse(43, 42, 15, 11, -0.6, 0, 6.28); g.fill();
    g.fillStyle = 'rgba(235,255,225,.35)';
    g.beginPath(); g.ellipse(86, 39, 7, 5, -0.4, 0, 6.28); g.fill();
    // 眼睛
    g.fillStyle = '#1f2b1d';
    g.beginPath(); g.ellipse(46, 68, 8, 11, 0, 0, 6.28); g.fill();
    g.beginPath(); g.ellipse(82, 68, 8, 11, 0, 0, 6.28); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(43, 63, 3, 0, 6.28); g.fill();
    g.beginPath(); g.arc(79, 63, 3, 0, 6.28); g.fill();
    // 腮紅
    g.fillStyle = 'rgba(240,120,120,.55)';
    g.beginPath(); g.arc(32, 86, 6, 0, 6.28); g.fill();
    g.beginPath(); g.arc(96, 86, 6, 0, 6.28); g.fill();
    // 嘴
    g.strokeStyle = '#23402a'; g.lineWidth = 2;
    g.beginPath(); g.arc(64, 86, 10, 0.2, Math.PI - 0.2); g.stroke();
    // 底部陰影
    g.fillStyle = 'rgba(20,50,20,.18)';
    g.beginPath(); g.ellipse(64, 120, 24, 5, 0, 0, 6.28); g.fill();

    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }

  function ui() {
    if (document.getElementById('petCSS')) return;
    const st = document.createElement('style');
    st.id = 'petCSS';
    st.textContent = `
      #petChip{position:fixed;right:18px;bottom:262px;z-index:90;display:flex;align-items:center;gap:7px;
        background:rgba(12,24,40,.88);border:1px solid rgba(140,225,150,.5);border-radius:12px;
        padding:5px 10px;color:#d7ffd7;font:12px "Microsoft YaHei";cursor:pointer;
        box-shadow:0 6px 18px rgba(0,0,0,.3);user-select:none}
      #petChip.off{opacity:.5;border-color:rgba(120,150,120,.35);color:#9fb49f}
      #petChip b{color:#8dff95;font-size:12px}
      #petChip .dot{width:7px;height:7px;border-radius:50%;background:#7dff84;box-shadow:0 0 7px #7dff84}
      #petTag{position:fixed;z-index:87;transform:translate(-50%,-100%);pointer-events:none;
        background:rgba(12,24,40,.9);border:1px solid rgba(140,225,150,.55);border-radius:9px;
        padding:2px 8px;color:#d8ffd8;font:700 11px "Microsoft YaHei";white-space:nowrap;display:none}
    `;
    document.head.appendChild(st);

    chip = document.createElement('div');
    chip.id = 'petChip';
    chip.innerHTML = '<span class="dot"></span><b>波利</b><span>跟隨中</span>';
    document.body.appendChild(chip);
    chip.addEventListener('click', () => toggle());

    tag = document.createElement('div');
    tag.id = 'petTag';
    tag.textContent = '波利';
    document.body.appendChild(tag);
  }

  function toggle() {
    on = !on;
    try { localStorage.setItem('roPet_v1', on ? '1' : '0'); } catch (e) {}
    if (pet) pet.visible = on;
    if (!on && tag) tag.style.display = 'none';
    if (chip) {
      chip.classList.toggle('off', !on);
      chip.querySelector('span:last-child').textContent = on ? '跟隨中' : '已召回';
    }
    if (on && pet && window.__RO3__) {
      pet.position.set(window.__RO3__.player.pos.x + 1.2, window.__RO3__.terrainY(0, 0), window.__RO3__.player.pos.z + 0.6);
    }
  }

  function spawnPet() {
    const R = window.__RO3__;
    if (!R || pet) return;
    pet = new THREE.Sprite(new THREE.SpriteMaterial({ map: art(), transparent: true, depthWrite: false, depthTest: false }));
    pet.center.set(.5, 0);
    pet.scale.set(1.05, 1.05, 1);
    pet.renderOrder = 100 + R.player.pos.z; /* v70.146 單一權威:parent固定scene+renderOrder100+z只此處寫 */
    pet.visible = on;
    (R.scene || R.ZONE.group).add(pet); /* v70.146 不掛ZONE.group,換圖teardown不dispose */
    pet.position.set(R.player.pos.x + 1.3, R.terrainY(R.player.pos.x, R.player.pos.z), R.player.pos.z + 0.5);
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now;
    const R = window.__RO3__;
    if (!R || !R.ZONE) return;
    if (!pet) spawnPet();
    if (!pet) return;

    if (R.scene && pet.parent !== R.scene) { R.scene.add(pet); } /* v70.146 parent固定scene,不再與visfix拉鋸 */
    // v70.54 本體守衛：位置 NaN 拉回玩家身邊、map 不可用時還原 canvas 本體
    if (!isFinite(pet.position.x) || !isFinite(pet.position.y) || !isFinite(pet.position.z)) {
      pet.position.set(R.player.pos.x + 1.15, R.player.pos.y, R.player.pos.z + 0.55);
    }
    if (pet.material && (!pet.material.map || !pet.material.map.image ||
        (!(pet.material.map.image.naturalWidth > 1) && !(pet.material.map.image.width > 1)))) {
      if (!pet.userData.__canvasMap) pet.userData.__canvasMap = art();
      pet.material.map = pet.userData.__canvasMap;
      pet.material.needsUpdate = true;
    }
    const paused = !!(window.__GPAUSE__ || window.__LOBBY_ON__);
    pet.visible = on && !paused;
    pet.renderOrder = 100 + pet.position.z; /* v70.146 單一寫入,不被道具100+z蓋掉 */
    /* v70.146 chip讀本體可見真值:跟隨中必有本體在玩家身邊 */
    if (chip) {
      const bodyOk146 = !!(on && pet.visible && pet.parent &&
        pet.material && pet.material.map && pet.material.map.image &&
        (pet.material.map.image.naturalWidth > 1 || pet.material.map.image.width > 1));
      const txt146 = bodyOk146 ? '跟隨中' : (on ? '召喚中' : '已召回');
      const span146 = chip.querySelector('span:last-child');
      if (span146 && span146.textContent !== txt146) span146.textContent = txt146;
      chip.classList.toggle('off', !bodyOk146);
    }
    if (tag) tag.style.display = 'none';
    if (paused || !on) return;

    const p = R.player, pp = pet.position;
    const dx = p.pos.x + 1.55 - pp.x, dz = p.pos.z + 0.95 - pp.z;
    const d = Math.hypot(dx, dz);
    if (d > 7) { pp.x = p.pos.x + 1.15; pp.z = p.pos.z + 0.55; }
    else if (d > 0.05) {
      const k = Math.min(1, dt * (d > 2.5 ? 7.5 : 4.2));
      pp.x += dx * k; pp.z += dz * k;
    }
    bob += dt * 3.4;
    pp.y = R.terrainY(pp.x, pp.z) + Math.abs(Math.sin(bob)) * 0.1;
    const squash = 1 + Math.sin(bob * 2) * 0.035;
    pet.scale.set(1.05 * squash, 1.05 / squash, 1);

    // 前版 名牌螢幕空間定位（與 visfix positionPetTag 同公式）：
    // 名牌底=位置投影y-(內容頂佔格0.76-錨點+0.13)*格高1.9*px/單位-6px，
    // 水平置中內容中心（bbox cx=0.539，舊版對 sprite 中心偏左）。
    // 錨點符號：center.y 負值抬高 sprite，+0.13 才使內容底貼地。
    const s = R.toScreen(pp.x, pp.y, pp.z);
    const sx = R.toScreen(pp.x + 1, pp.y, pp.z);
    const pxPerUnit = Math.abs(sx.x - s.x);
    const petImg = pet.material && pet.material.map && pet.material.map.image;
    const isArt = !!(petImg && petImg.src);
    const topFrac = isArt ? 0.76 : 0.89;
    const cxFrac = isArt ? 0.539 : 0.5;
    const anchorY = pet.center ? pet.center.y : 0;
    const tagX = s.x + (cxFrac - 0.5) * Math.abs(pet.scale.x) * pxPerUnit;
    const tagY = s.y - (topFrac - anchorY) * Math.abs(pet.scale.y) * pxPerUnit - 6;
    if (tag && s.visible && pxPerUnit > 0 && tagX > -30 && tagX < innerWidth + 30 && tagY > 30) {
      tag.style.display = 'block';
      tag.style.left = tagX + 'px';
      tag.style.top = tagY + 'px';
    }

    // 自動撿取 2 格內掉落
    if (now > nextPick && window.__LOOT__ && R.G && R.G.loots) {
      nextPick = now + 900;
      const l = R.G.loots.find((it) => !it.taken && Math.hypot(it.x - pp.x, it.z - pp.z) < 2.0);
      if (l) {
        try {
          window.__LOOT__.pick(l);
          l.taken = true;
          if (l.sprite && l.sprite.parent) l.sprite.parent.remove(l.sprite);
        } catch (e) {}
      }
    }
  }

  function loop(now) { requestAnimationFrame(loop); try { tick(now); } catch (e) {} }

  function install() {
    if (!window.__RO3__ || !THREE) { setTimeout(install, 500); return; }
    ui();
    spawnPet();
    requestAnimationFrame(loop);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' && !e.ctrlKey && !e.metaKey && !e.altKey) toggle();
    });
    window.__PET__ = { toggle, get on() { return on; }, ready: true, sprite: () => pet };
  }
  setTimeout(install, 1000);
})();
