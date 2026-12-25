/* =========================================================================
   MOBILE · 手機虛擬搖桿（獨立模組）
   - 只在觸控裝置或窄螢幕顯示
   - 搖桿直接轉成 WASD 鍵盤事件，沿用原本移動、跑步與碰撞
   ========================================================================= */
(function () {
  'use strict';
  if (window.__MOBILE__) return;

  const KEYS = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd' };
  const state = { KeyW: false, KeyA: false, KeyS: false, KeyD: false };
  let base = null, knob = null, active = false, pid = null;

  function coarse() {
    return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || window.innerWidth <= 820;
  }
  function key(code, on) {
    if (state[code] === on) return;
    state[code] = on;
    try {
      window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', {
        key: KEYS[code], code, bubbles: true, cancelable: true
      }));
    } catch (e) {}
  }
  function releaseAll() { Object.keys(state).forEach((k) => key(k, false)); }

  function css() {
    if (document.getElementById('mobileCSS')) return;
    const st = document.createElement('style');
    st.id = 'mobileCSS';
    st.textContent = `
      #joyBase{position:fixed;left:20px;bottom:260px;z-index:92;width:116px;height:116px;border-radius:50%;
        background:radial-gradient(circle at 50% 50%,rgba(30,52,78,.72),rgba(10,18,30,.62));
        border:2px solid rgba(160,200,240,.34);box-shadow:0 8px 24px rgba(0,0,0,.35);
        touch-action:none;user-select:none;display:none}
      #joyBase.on{display:block}
      #joyKnob{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;
        background:radial-gradient(circle at 36% 30%,#dff3ff,#6196c8 62%,#315b85);
        border:2px solid rgba(235,248,255,.7);box-shadow:0 4px 14px rgba(0,0,0,.4);
        pointer-events:none}
      #joyBase::after{content:"移動";position:absolute;left:50%;bottom:-19px;transform:translateX(-50%);
        font:10px "Microsoft YaHei";color:rgba(220,238,255,.7);white-space:nowrap}
      @media (pointer:coarse) and (max-height:560px){#joyBase{bottom:230px;width:96px;height:96px}}
    `;
    document.head.appendChild(st);
  }

  function build() {
    css();
    base = document.createElement('div');
    base.id = 'joyBase';
    knob = document.createElement('div');
    knob.id = 'joyKnob';
    base.appendChild(knob);
    document.body.appendChild(base);
    base.addEventListener('pointerdown', down);
    base.addEventListener('pointermove', move);
    base.addEventListener('pointerup', up);
    base.addEventListener('pointercancel', up);
    base.addEventListener('lostpointercapture', up);
    base.addEventListener('touchstart', tstart, { passive: false });
    base.addEventListener('touchmove', tmove, { passive: false });
    base.addEventListener('touchend', tend, { passive: false });
    base.addEventListener('touchcancel', tend, { passive: false });
  }

  function center() {
    const r = base.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 - 22 };
  }
  function down(e) {
    if (e.button !== undefined && e.button !== 0) return;
    active = true;
    pid = e.pointerId;
    try { base.setPointerCapture(pid); } catch (err) {}
    moveAt(e.clientX, e.clientY);
    e.preventDefault(); e.stopPropagation();
  }
  function move(e) {
    if (!active || (pid !== null && e.pointerId !== pid)) return;
    moveAt(e.clientX, e.clientY);
    e.preventDefault(); e.stopPropagation();
  }
  function moveAt(cx, cy) {
    const c = center();
    let dx = cx - c.x, dy = cy - c.y;
    const d = Math.hypot(dx, dy);
    if (d > c.r) { dx = dx / d * c.r; dy = dy / d * c.r; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    const nx = dx / c.r, ny = dy / c.r;
    const dead = 0.18;
    // v43.7：搖桿除了四方向鍵，另外輸出類比量，走近走慢、推到底小跑都由它決定
    const J = window.__JOY__ || (window.__JOY__ = { on: false, x: 0, y: 0 });
    J.on = true; J.x = nx; J.y = ny;
    key('KeyA', nx < -dead);
    key('KeyD', nx > dead);
    key('KeyW', ny < -dead);
    key('KeyS', ny > dead);
  }
  function joyClear() {
    const J = window.__JOY__;
    if (J) { J.on = false; J.x = 0; J.y = 0; }
  }
  function up(e) {
    if (pid !== null && e && e.pointerId !== undefined && e.pointerId !== pid) return;
    active = false; pid = null;
    knob.style.transform = 'translate(0,0)';
    joyClear();
    releaseAll();
    if (e) { e.preventDefault(); e.stopPropagation(); }
  }
  function tstart(e) {
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    active = true; pid = null;
    moveAt(t.clientX, t.clientY);
    e.preventDefault(); e.stopPropagation();
  }
  function tmove(e) {
    if (!active) return;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    moveAt(t.clientX, t.clientY);
    e.preventDefault(); e.stopPropagation();
  }
  function tend(e) {
    active = false; pid = null;
    knob.style.transform = 'translate(0,0)';
    releaseAll();
    if (e) { e.preventDefault(); e.stopPropagation(); }
  }

  function loop() {
    requestAnimationFrame(loop);
    if (!base) return;
    const on = coarse() && !window.__LOBBY_ON__ && !window.__GPAUSE__;
    base.classList.toggle('on', !!on);
    if (!on && active) up();
  }

  window.addEventListener('blur', () => { if (active) up(); });
  build();
  requestAnimationFrame(loop);
  window.__MOBILE__ = { show: !!coarse(), release: releaseAll };
})();
