/* =========================================================================
   CHATLOG · 系統訊息流 + 系統工具列（獨立模組）
   - 底部中央細長訊息條（預設收合，只顯示最後一條），點擊展開最近 60 條
   - 工具列：🏆 成就、🔊 音量（由 achieve.js / audio.js 掛入）
   - 快捷鍵 L 收合
   ========================================================================= */
(function () {
  'use strict';
  if (window.__CHAT__) return;
  const MAX = 60;
  const LOG = [];
  let dock = null, box = null, listEl = null, toolsEl = null, tickEl = null;
  let folded = false, ready = false;
  const KB = 'roChatFold_v1';

  function css() {
    if (document.getElementById('chatCSS')) return;
    const st = document.createElement('style');
    st.id = 'chatCSS';
    st.textContent = `
      #chatDock{position:fixed;left:12px;transform:none;bottom:26px;width:min(300px,26vw);
        z-index:88;display:flex;flex-direction:column;align-items:stretch;font-family:"Microsoft YaHei",sans-serif;
        opacity:.66;transition:opacity .25s}
      #chatDock.dim{opacity:.42}
      #chatDock:hover,#chatDock.open{opacity:1}
      #chatBox{display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(12,22,36,.9),rgba(8,14,24,.94));
        border:1px solid rgba(120,160,210,.3);border-radius:9px;overflow:hidden;
        box-shadow:0 8px 24px rgba(0,0,0,.38);transition:max-height .16s}
      #chatBox .cb-head{display:flex;align-items:center;gap:5px;padding:3px 7px;cursor:pointer;
        background:rgba(255,255,255,.05);border-bottom:1px solid rgba(120,160,210,.14);min-height:24px}
      #chatBox .cb-head b{font-size:9px;letter-spacing:1.4px;color:#8fa6c2;font-weight:700;flex:none}
      #chatBox .cb-tick{flex:1;min-width:0;font-size:10.5px;color:#b9cbe0;white-space:nowrap;overflow:hidden;
        text-overflow:ellipsis;padding-left:4px}
      #chatBox .cb-tick.none{color:#5f748c}
      #chatBox .cb-tools{display:flex;align-items:center;gap:3px;flex:none}
      #chatBox .cb-tool{width:20px;height:20px;padding:0;line-height:1;border-radius:5px;cursor:pointer;
        border:1px solid rgba(140,180,220,.32);background:rgba(30,48,72,.7);color:#cfe0f4;font-size:11px}
      #chatBox .cb-tool:hover{filter:brightness(1.25)}
      #chatBox .cb-fold{font-style:normal;font-size:9px;color:#7f93a9;flex:none;padding:0 2px}
      #chatBox .cb-list{overflow-y:auto;padding:0 8px;max-height:0;scrollbar-width:thin}
      #chatBox.open .cb-list{max-height:148px;padding:5px 8px 6px}
      #chatBox .cb-list::-webkit-scrollbar{width:5px}
      #chatBox .cb-list::-webkit-scrollbar-thumb{background:rgba(140,180,220,.28);border-radius:3px}
      #chatBox .cb-l{font-size:11px;line-height:1.55;color:#b9cbe0;word-break:break-all}
      #chatBox .cb-l b{color:#ffe2a0;font-weight:700}
      #chatBox .cb-l.kill{color:#c8bce6}
      #chatBox .cb-l.boss{color:#ffb499}
      #chatBox .cb-l.loot{color:#9fe0b8}
      #chatBox .cb-l.quest{color:#9fd0ff}
      #chatBox .cb-l.sys{color:#8ba0b8}
      @media (max-width:820px), (pointer:coarse){
        #chatDock{left:8px;right:8px;width:auto;transform:none;bottom:auto;
          top:calc(116px + env(safe-area-inset-top))}
        #chatBox .cb-list{max-height:0;padding:0 9px}
        #chatBox.open .cb-list{max-height:96px;padding:5px 9px 6px}
        #chatBox .cb-tick{font-size:10px}
        #chatBox .cb-tool{width:26px;height:26px;font-size:13px;border-radius:7px}
        #chatBox .cb-head{min-height:28px;padding:3px 9px}
      }
    `;
    document.head.appendChild(st);
  }

  function paint(txt, kind) {
    if (!listEl) return;
    const d = document.createElement('div');
    d.className = 'cb-l ' + (kind || 'sys');
    d.innerHTML = txt;
    listEl.appendChild(d);
    while (listEl.children.length > MAX) listEl.removeChild(listEl.firstChild);
    listEl.scrollTop = listEl.scrollHeight;
  }
  function setTick(txt, kind) {
    if (!tickEl) return;
    tickEl.textContent = String(txt || '').replace(/<[^>]+>/g, '');
    tickEl.className = 'cb-tick ' + (kind || 'sys');
  }

  function build() {
    css();
    if (dock) return;
    dock = document.createElement('div');
    dock.id = 'chatDock';
    dock.innerHTML =
      '<div id="chatBox"><div class="cb-head"><b>訊息</b><span class="cb-tick none">—</span>' +
      '<span class="cb-tools"></span><i class="cb-fold">▲</i></div><div class="cb-list"></div></div>';
    document.body.appendChild(dock);
    box = dock.querySelector('#chatBox');
    listEl = dock.querySelector('.cb-list');
    toolsEl = dock.querySelector('.cb-tools');
    tickEl = dock.querySelector('.cb-tick');
    dock.querySelector('.cb-head').addEventListener('click', (e) => {
      if (e.target.closest('.cb-tool')) return;
      toggleFold();
    });
    try {
      const v = localStorage.getItem(KB);
      if (v === '1') { box.classList.add('open'); dock.querySelector('.cb-fold').textContent = '▼'; }
    } catch (e) {}
    LOG.slice(-MAX).forEach((m) => paint(m.t, m.k));
    if (LOG.length) setTick(LOG[LOG.length - 1].t, LOG[LOG.length - 1].k);
  }
  function toggleFold() {
    if (!box) return;
    const open = box.classList.toggle('open');
    dock.querySelector('.cb-fold').textContent = open ? '▼' : '▲';
    try { localStorage.setItem(KB, open ? '1' : '0'); } catch (e) {}
    if (open) listEl.scrollTop = listEl.scrollHeight;
  }

  function push(txt, kind) {
    const t = String(txt || '');
    if (!t) return;
    LOG.push({ t, k: kind || 'sys' });
    if (LOG.length > MAX) LOG.shift();
    paint(t, kind);
    setTick(t, kind);
    // v57.7：有新訊息亮 6 秒，之後自動變淡，不再一直擋住畫面
    try {
      if (dock) {
        dock.classList.remove('dim');
        clearTimeout(dock.__dimT);
        dock.__dimT = setTimeout(function () {
          if (dock && !(box && box.classList.contains('open'))) dock.classList.add('dim');
        }, 6000);
      }
    } catch (e) {}
  }

  /* ---------------- 事件掛鉤 ---------------- */
  function hookSave() {
    const SA = window.__SAVE__;
    if (!SA || SA.__chatHooked) return !!SA;
    SA.__chatHooked = true;
    const ge = SA.gainExp;
    SA.gainExp = function (n) {
      const before = (SA.PROG && SA.PROG.lv) || 1;
      const r = ge ? ge.apply(this, arguments) : undefined;
      const after = (SA.PROG && SA.PROG.lv) || 1;
      if (after > before) push('⭐ <b>等級提升</b>　Lv.' + before + ' → Lv.' + after, 'quest');
      return r;
    };
  }
  function hookToast() {
    const T = window.toast;
    if (typeof T !== 'function' || T.__chatWrapped) return;
    const w = function (html, ms) {
      try {
        const tmp = document.createElement('div');
        tmp.innerHTML = String(html || '');
        push((tmp.textContent || '').slice(0, 80), 'sys');
      } catch (e) {}
      return T.apply(this, arguments);
    };
    w.__chatWrapped = 1;
    window.toast = w;
  }
  let lastZone = '';
  function tick() {
    const R = window.__RO3__;
    if (!R) return;
    hookToast();
    const z = R.ZONE && R.ZONE.id;
    if (z && z !== lastZone) {
      if (lastZone) push('抵達 ' + (R.ZONE.name || z), 'sys');
      lastZone = z;
    }
  }

  function install() {
    if (!window.__RO3__ || !window.__SAVE__) { setTimeout(install, 700); return; }
    build();
    hookSave();
    push('歡迎回到奕語物語，祝你狩獵順利。', 'sys');
    setInterval(tick, 1200);
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.key === 'l' || e.key === 'L') { e.preventDefault(); toggleFold(); }
    });
    ready = true;
    window.__CHAT__.ready = true;
  }

  window.__CHAT__ = {
    ready: false, log: LOG, push, setTick,
    sys: (t) => push(t, 'sys'),
    clear() { LOG.length = 0; if (listEl) listEl.innerHTML = ''; if (tickEl) { tickEl.textContent = '—'; tickEl.className = 'cb-tick none'; } },
    toggle: toggleFold,
    open() { if (box && !box.classList.contains('open')) toggleFold(); },
    get tools() { return toolsEl; },
    get dock() { return dock; }
  };
  setTimeout(install, 850);
})();
