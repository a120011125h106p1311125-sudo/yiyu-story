/* =========================================================================
   AUDIO · 音量控制（獨立模組）
   - BGM 音量滑桿（0–100）與靜音，存 localStorage：roVol_v1
   - 直接調整 __RO3__.BGM.master，換曲後自動重新套用
   ========================================================================= */
(function () {
  'use strict';
  if (window.__AUDIO__) return;
  const LS = 'roVol_v1';
  const S = { bgm: 70, sfx: 85, muted: false };
  let ready = false, panel = null, btn = null;

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (!d) return;
      S.bgm = Math.max(0, Math.min(100, d.bgm | 0));
      if (d.sfx !== undefined) S.sfx = Math.max(0, Math.min(100, d.sfx | 0));
      S.muted = !!d.muted;
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }

  function apply() {
    applySfx();
    const B = window.__RO3__ && window.__RO3__.BGM;
    if (!B || !B.master || !B.master.gain) return false;
    const g = S.muted ? 0.0001 : Math.max(0.0001, 0.34 * (S.bgm / 100));
    try {
      if (B.ctx) {
        const t = B.ctx.currentTime;
        B.master.gain.cancelScheduledValues(t);
        B.master.gain.setValueAtTime(g, t);
      }
      B.master.gain.value = g;
    } catch (e) { try { B.master.gain.value = g; } catch (e2) {} }
    if (B.muted !== S.muted) B.muted = S.muted;
    applySfx();
    return true;
  }
  // v46.0：音效音量（打擊／拾取／升級）
  function applySfx() {
    try {
      const F = window.__SFX__;
      const m = F && F.master && F.master();
      if (!m || !m.gain) return;
      const g = S.muted ? 0.0001 : Math.max(0.0001, 0.32 * (S.sfx / 100));
      m.gain.value = g;
    } catch (e) {}
  }
  function hookPlay() {
    const B = window.__RO3__ && window.__RO3__.BGM;
    if (!B || B.__volHooked) return !!B;
    B.__volHooked = 1;
    const p = B.play;
    B.play = function () {
      const r = p.apply(this, arguments);
      [80, 400, 900, 1500, 2400].forEach((ms) => setTimeout(apply, ms));
      return r;
    };
    return true;
  }

  function css() {
    if (document.getElementById('audCSS')) return;
    const st = document.createElement('style');
    st.id = 'audCSS';
    st.textContent = `
      #audBtn.cb-tool{position:static;width:20px;height:20px;border-radius:5px;font-size:11px;padding:0;line-height:1;
        border:1px solid rgba(140,180,220,.32);background:rgba(30,48,72,.7);color:#cfe0f4;cursor:pointer}
      #audBtn.cb-tool:hover{filter:brightness(1.25)}
      #audPanel{position:fixed;left:50%;transform:translateX(-50%);bottom:122px;z-index:97;width:222px;display:none;
        background:linear-gradient(180deg,#16243a,#0c1522);border:1px solid rgba(140,190,230,.45);
        border-radius:10px;padding:11px 12px;color:#e6f0fc;font-family:"Microsoft YaHei",sans-serif;
        box-shadow:0 12px 32px rgba(0,0,0,.5)}
      #audPanel.on{display:block}
      #audPanel .au-t{font-size:11px;letter-spacing:1.6px;color:#8fa6c2;margin-bottom:8px}
      #audPanel .au-row{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:12px}
      #audPanel input[type=range]{flex:1;height:4px;-webkit-appearance:none;appearance:none;
        background:linear-gradient(90deg,#7fb7e8,#2b4a6b);border-radius:3px;outline:none}
      #audPanel input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:13px;height:13px;
        border-radius:50%;background:#ffe9b0;border:1px solid #8a6a2a;cursor:pointer}
      #audPanel .au-v{min-width:30px;text-align:right;color:#ffe2a0;font-weight:700}
      #audPanel .au-m{width:100%;margin-top:2px;padding:6px;border-radius:7px;cursor:pointer;
        border:1px solid rgba(140,190,230,.5);background:rgba(30,48,72,.8);color:#cfe6ff;font-size:12px}
      @media (max-width:820px), (pointer:coarse){#audPanel{width:min(240px,86vw)}
        #audBtn.cb-tool{width:26px;height:26px;font-size:13px;border-radius:7px}}
    `;
    document.head.appendChild(st);
  }

  function render() {
    if (btn) btn.textContent = S.muted ? '🔇' : '🔊';
    if (!panel) return;
    const r = panel.querySelector('#auRange');
    const v = panel.querySelector('#auVal');
    const m = panel.querySelector('#auMute');
    if (r) r.value = S.bgm;
    if (v) v.textContent = S.bgm;
    const sr = panel.querySelector('#auRange2'), sv = panel.querySelector('#auVal2');
    if (sr) sr.value = S.sfx;
    if (sv) sv.textContent = S.sfx;
    if (m) m.textContent = S.muted ? '解除靜音' : '靜音';
  }

  function anchor() {
    if (!panel) return;
    const d = window.__CHAT__ && window.__CHAT__.dock;
    if (d && d.getBoundingClientRect) {
      const r = d.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.5) {
        panel.style.top = (r.bottom + 8) + 'px';
        panel.style.bottom = 'auto';
        return;
      }
      panel.style.top = '';
      panel.style.bottom = Math.max(120, window.innerHeight - r.top + 8) + 'px';
      return;
    }
    panel.style.top = '';
    panel.style.bottom = '122px';
  }
  function togglePanel() {
    if (!panel) return;
    const on = panel.classList.toggle('on');
    if (on) { anchor(); render(); }
  }

  function build() {
    css();
    if (!btn) {
      const tools = window.__CHAT__ && window.__CHAT__.tools;
      btn = document.createElement('button');
      btn.id = 'audBtn';
      btn.title = '音量（V）';
      if (tools) {
        btn.className = 'cb-tool';
        tools.appendChild(btn);
      } else {
        btn.style.cssText = 'position:fixed;left:60px;bottom:112px;z-index:96;width:40px;height:40px;' +
          'border-radius:50%;border:1px solid rgba(140,190,230,.5);background:rgba(14,24,38,.86);color:#cfe6ff;font-size:15px;cursor:pointer';
        document.body.appendChild(btn);
      }
      btn.addEventListener('click', (e) => { e.stopPropagation(); togglePanel(); });
    }
    if (panel) return;
    panel = document.createElement('div');
    panel.id = 'audPanel';
    panel.innerHTML = '<div class="au-t">音量設定</div>' +
      '<div class="au-row"><span>BGM</span><input id="auRange" type="range" min="0" max="100" step="5" value="' + S.bgm + '">' +
      '<span class="au-v" id="auVal">' + S.bgm + '</span></div>' +
      '<div class="au-row"><span>音效</span><input id="auRange2" type="range" min="0" max="100" step="5" value="' + S.sfx + '">' +
      '<span class="au-v" id="auVal2">' + S.sfx + '</span></div>' +
      '<button class="au-m" id="auMute">' + (S.muted ? '解除靜音' : '靜音') + '</button>';
    document.body.appendChild(panel);
    panel.querySelector('#auRange').addEventListener('input', (e) => {
      S.bgm = parseInt(e.target.value, 10) | 0;
      if (S.muted && S.bgm > 0) S.muted = false;
      save(); apply(); render();
    });
    panel.querySelector('#auRange2').addEventListener('input', (e) => {
      S.sfx = parseInt(e.target.value, 10) | 0;
      if (S.muted && S.sfx > 0) S.muted = false;
      save(); apply(); render();
    });
    panel.querySelector('#auMute').addEventListener('click', () => {
      S.muted = !S.muted; save(); apply(); render();
    });
    document.addEventListener('pointerdown', (e) => {
      if (!panel.classList.contains('on')) return;
      if (panel.contains(e.target) || (btn && btn.contains(e.target))) return;
      panel.classList.remove('on');
    }, true);
  }

  function install() {
    if (!window.__RO3__) { setTimeout(install, 700); return; }
    load(); build(); hookPlay(); apply(); render();
    setInterval(apply, 4000);
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'v' || e.key === 'V') { e.preventDefault(); togglePanel(); }
    });
    ready = true;
    window.__AUDIO__.ready = true;
  }

  window.__AUDIO__ = {
    ready: false, state: S,
    get volume() { return S.bgm; },
    set(v) { S.bgm = Math.max(0, Math.min(100, v | 0)); save(); apply(); render(); },
    setSfx(v) { S.sfx = Math.max(0, Math.min(100, v | 0)); save(); apply(); render(); },
    mute(b) { S.muted = b === undefined ? !S.muted : !!b; save(); apply(); render(); },
    apply
  };
  setTimeout(install, 950);
})();
