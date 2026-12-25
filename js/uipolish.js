/* =========================================================================
   UIPOLISH · v48.5 UI 整理（獨立模組）
   1. 左上「操作說明」面板可收合（記住狀態、小螢幕預設收合），不再整片壓在畫面上
   2. 面板限高＋內部滾動，短螢幕不會撞到底部快捷列
   3. 統一浮動面板的毛玻璃／描邊，降低遮擋感
   ========================================================================= */
(function () {
  'use strict';
  if (window.__UIPOLISH__) return;
  const LS = 'roPanelFold';

  function css() {
    if (document.getElementById('uipCSS')) return;
    const st = document.createElement('style');
    st.id = 'uipCSS';
    st.textContent = `
      /* 說明面板：可收合＋限高＋滾動 */
      #hud .panel{max-height:calc(100vh - 232px);overflow:auto;backdrop-filter:blur(6px);
        transition:max-height .18s ease,padding .18s ease}
      #hud .panel::-webkit-scrollbar{width:6px}
      #hud .panel::-webkit-scrollbar-thumb{background:rgba(225,190,110,.35);border-radius:3px}
      #hud .panel h1{position:sticky;top:0;z-index:2;background:linear-gradient(180deg,rgba(18,32,52,.98),rgba(18,32,52,.88));
        display:flex;align-items:center;gap:8px}
      #hud .panel h1 .pf-tog{margin-left:auto;flex:0 0 auto;border:1px solid rgba(225,190,110,.45);
        background:rgba(60,46,20,.7);color:#ffe9b0;font:700 11px/1 "Microsoft YaHei",sans-serif;
        border-radius:7px;padding:4px 8px;cursor:pointer;letter-spacing:.5px}
      #hud .panel h1 .pf-tog:hover{background:rgba(90,68,26,.85)}
      #hud .panel.folded{max-height:none;overflow:hidden}
      #hud .panel.folded .row{display:none}
      #hud .panel.folded h1{border-bottom:0}
      #hud .panel.folded{margin-bottom:0}

      /* 小螢幕：名牌與提示不要壓到快捷列 */
      @media (max-height:700px){
        #hud .panel{max-height:calc(100vh - 190px);font-size:11px}
        #hud .panel .row{padding:3px 0}
      }

      /* ===== v54：寬螢幕／平板橫向排版 =====
         1. 說明面板標題不換行（之前 1024 寬標題折成兩行，金幣列被擠到卡片外面）
         2. 收合時連金幣列一起收，卡片才會真的變矮
         3. MVP 雷達限高可滾動，右下寵物／公會提示改貼底部，不再壓在雷達上
         4. 聊天列與冒險指引改成同一水平帶，互不重疊 */
      @media (min-width:821px){
        #hud .panel{width:286px}
        #hud .panel h1{white-space:nowrap;font-size:12.5px}
        #hud .panel h1 .pf-tog{padding:3px 7px;font-size:10px;letter-spacing:0}
        #hud .panel.folded .foot{display:none}
        #mvpRadar{max-height:calc(100vh - 330px);overflow-y:auto;overscroll-behavior:contain}
        #mvpRadar::-webkit-scrollbar{width:6px}
        #mvpRadar::-webkit-scrollbar-thumb{background:rgba(225,190,110,.4);border-radius:3px}
        #petChip{right:16px;bottom:100px}
        #guildBtn{right:16px;bottom:146px}
        #chatDock{left:12px;transform:none;bottom:92px;width:min(300px,28vw)}
        body.guide-on #chatDock{left:12px;width:min(280px,26vw)}
        #guideBar{bottom:96px;left:50%;transform:translateX(-50%);width:min(420px,50vw)}
      }
      @media (min-width:821px) and (max-height:720px){
        #mvpRadar{max-height:calc(100vh - 268px)}
        #petChip{right:16px;bottom:90px}
        #guildBtn{right:16px;bottom:134px}
        #chatDock{bottom:84px}
      }
    `;
    document.head.appendChild(st);
  }

  function foldState(on) {
    try { localStorage.setItem(LS, on ? '1' : '0'); } catch (e) {}
  }
  function readState() {
    try { const v = localStorage.getItem(LS); return v === null ? null : v === '1'; } catch (e) { return null; }
  }

  let panelEl = null, togEl = null, folded = false;

  function apply(on) {
    folded = !!on;
    if (!panelEl) return;
    panelEl.classList.toggle('folded', folded);
    if (togEl) togEl.textContent = folded ? '展開 ▾' : '收合 ▴';
  }

  function toggle() {
    apply(!folded);
    foldState(folded);
  }

  /* v54：寬螢幕右側有「轉職神殿」按鈕，公會／寵物提示原本固定 bottom 值會直接壓在上面。
     改成量測轉職按鈕的實際位置，把它們疊在按鈕上方。 */
  let stackTimer = 0;
  function stackRightChips() {
    if (window.innerWidth < 821) return;
    const anchor = document.getElementById('jobChip') || document.getElementById('jobBtn');
    const g = document.getElementById('guildBtn');
    const p = document.getElementById('petChip');
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    if (!r.height) return;
    let bottom = Math.round(window.innerHeight - r.top + 8);
    [g, p].forEach((el) => {
      if (!el || el.style.display === 'none') return;
      el.style.right = '16px';
      el.style.bottom = bottom + 'px';
      bottom += Math.round(el.offsetHeight || 26) + 8;
    });
  }
  function fitPanel() {
    const panel = document.querySelector('#hud .panel');
    if (!panel) return;
    if (window.innerWidth < 821) { panel.style.maxHeight = ''; return; }
    const gb = document.getElementById('guideBar');
    const on = gb && gb.classList.contains('on');
    if (!on) { panel.style.maxHeight = ''; return; }
    const pt = panel.getBoundingClientRect().top;
    const gt = gb.getBoundingClientRect().top;
    panel.style.maxHeight = Math.max(150, Math.round(gt - pt - 14)) + 'px';
  }

  function watchChips() {
    clearInterval(stackTimer);
    stackTimer = setInterval(() => { stackRightChips(); fitPanel(); }, 1500);
    window.addEventListener('resize', () => setTimeout(stackRightChips, 120));
    setTimeout(() => { stackRightChips(); fitPanel(); }, 800);
    setTimeout(() => { stackRightChips(); fitPanel(); }, 2600);
  }

  function install() {
    panelEl = document.querySelector('#hud .panel');
    if (!panelEl) { setTimeout(install, 500); return; }
    css();
    const h1 = panelEl.querySelector('h1');
    if (h1 && !h1.querySelector('.pf-tog')) {
      togEl = document.createElement('button');
      togEl.className = 'pf-tog';
      togEl.type = 'button';
      togEl.textContent = '收合 ▴';
      h1.appendChild(togEl);
      togEl.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
      h1.style.cursor = 'pointer';
      h1.addEventListener('click', (e) => { if (e.target === togEl) return; toggle(); });
    }
    // 預設：使用者選過就照他的；沒選過則小螢幕先收起來，桌面保持展開
    watchChips();
    const saved = readState();
    const small = window.innerHeight < 780 || window.innerWidth < 1000;
    apply(saved === null ? small : saved);
    window.addEventListener('resize', () => {
      if (!panelEl) return;
      // 只有使用者沒手動設定時，才跟著視窗大小自動切
      if (readState() !== null) return;
      apply(window.innerHeight < 780 || window.innerWidth < 1000);
    });
    window.__UIPOLISH__.ready = true;
  }

  window.__UIPOLISH__ = {
    ready: false,
    fold: (on) => { apply(on === undefined ? true : on); foldState(folded); },
    isFolded: () => folded
  };
  setTimeout(install, 900);
})();
