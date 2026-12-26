/* =========================================================================
   MOBILEUX · 手機操作層（獨立模組）
   - 只在 pointer:coarse 或寬度 ≤820 啟用
   - 右下三大圓鈕：攻擊 / 紅水 / 藍水
   - 右上畫質 chip；安全區與 HUD 重排
   ========================================================================= */
(function () {
  'use strict';
  if (window.__MOBILEUX__) return;
  const coarse = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || innerWidth <= 820;
  const QNAME = { high: '高', mid: '中', low: '低' };
  let ready = false, enabled = false;

  function css() {
    if (document.getElementById('muxCSS')) return;
    const st = document.createElement('style');
    st.id = 'muxCSS';
    st.textContent = `
      #mobActions{position:fixed;right:calc(14px + env(safe-area-inset-right));bottom:calc(96px + env(safe-area-inset-bottom));
        z-index:135;display:none;flex-direction:column;gap:10px;align-items:flex-end;touch-action:none}
      #mobActions.on{display:flex}
      .ma-btn{width:62px;height:62px;border-radius:50%;border:2px solid rgba(225,190,110,.7);
        background:radial-gradient(circle at 35% 30%,rgba(80,110,150,.95),rgba(16,28,45,.92));
        color:#ffe9b0;font:700 12px "Microsoft YaHei",sans-serif;display:flex;flex-direction:column;
        align-items:center;justify-content:center;gap:2px;box-shadow:0 6px 18px rgba(0,0,0,.45);cursor:pointer;
        -webkit-user-select:none;user-select:none;touch-action:manipulation}
      .ma-btn:active{transform:scale(.94);filter:brightness(1.15)}
      .ma-btn b{font-size:17px;line-height:1}
      .ma-btn.attack{border-color:rgba(255,150,120,.85);background:radial-gradient(circle at 35% 30%,rgba(150,60,45,.95),rgba(45,18,14,.92))}
      .ma-btn.pot-red{border-color:rgba(255,120,120,.7)}
      .ma-btn.pot-blue{border-color:rgba(120,180,255,.7)}
      #qChip{position:fixed;right:calc(12px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));z-index:136;
        display:none;padding:7px 11px;border-radius:999px;border:1px solid rgba(225,190,110,.6);
        background:rgba(12,22,36,.86);color:#ffe9b0;font:700 12px "Microsoft YaHei",sans-serif;cursor:pointer}
      #qChip.on{display:block}
      @media (max-width:820px), (pointer:coarse) {
        #hotbar{top:calc(196px + env(safe-area-inset-top))!important;bottom:auto!important;transform:translateX(-50%) scale(.42)!important;transform-origin:top center}
        #lvchip{left:calc(10px + env(safe-area-inset-left))!important;right:auto!important;top:calc(158px + env(safe-area-inset-top))!important;transform:scale(.92);transform-origin:top left}
        #qChip{left:auto!important;right:calc(10px + env(safe-area-inset-right))!important;top:calc(158px + env(safe-area-inset-top))!important}
        #joyBase{bottom:calc(28px + env(safe-area-inset-bottom))!important}
        #questTrack{top:calc(96px + env(safe-area-inset-top))!important;bottom:auto!important;height:auto!important;
          max-height:112px;overflow:hidden;max-width:58vw}
        /* v70.113 手機UI整理:公會/波利移左上小籤,不擋畫面中間 */
        #guildBtn{left:calc(10px + env(safe-area-inset-left))!important;right:auto!important;top:calc(104px + env(safe-area-inset-top))!important;bottom:auto!important;padding:3px 8px!important;font-size:11px!important;opacity:.92}
        #petChip{left:calc(10px + env(safe-area-inset-left))!important;right:auto!important;top:calc(132px + env(safe-area-inset-top))!important;bottom:auto!important;padding:3px 8px!important;font-size:11px!important;opacity:.92}
        #mvpRadar{top:calc(52px + env(safe-area-inset-top))!important;right:calc(8px + env(safe-area-inset-right))!important;width:148px!important;max-width:148px!important;opacity:.94}
        #bountyChip{top:calc(10px + env(safe-area-inset-top))!important}
        #chatDock{top:calc(210px + env(safe-area-inset-top))!important;opacity:.88}
        #hotbar{top:calc(238px + env(safe-area-inset-top))!important}
        #jobChip,#jobBtn{display:none!important}
        /* v45.0：左下三顆（背包／角色／技能）原本互相疊在一起，改成等距往上排 */
        #statBtn{left:calc(12px + env(safe-area-inset-left))!important;
          bottom:calc(126px + env(safe-area-inset-bottom))!important}
        #bagBtn{left:calc(12px + env(safe-area-inset-left))!important;
          bottom:calc(174px + env(safe-area-inset-bottom))!important}
        #skillBtn{left:calc(12px + env(safe-area-inset-left))!important;
          bottom:calc(222px + env(safe-area-inset-bottom))!important}
        #bestiBtn{left:calc(12px + env(safe-area-inset-left))!important;
          bottom:calc(270px + env(safe-area-inset-bottom))!important}
        #mercBtn{left:calc(12px + env(safe-area-inset-left))!important;
          bottom:calc(318px + env(safe-area-inset-bottom))!important}
        #achBtn,#audioBtn{left:calc(60px + env(safe-area-inset-left))!important;}
        #audioBtn{bottom:calc(174px + env(safe-area-inset-bottom))!important}
        #achBtn{bottom:calc(126px + env(safe-area-inset-bottom))!important}
        /* v44.9：⚙ 系統鈕原本壓在藍水按鈕底下，改移到攻擊鈕上方 */
        #sysBtn{right:calc(14px + env(safe-area-inset-right))!important;
          bottom:calc(314px + env(safe-area-inset-bottom))!important}
        #sysMenu{bottom:calc(356px + env(safe-area-inset-bottom))!important;
          right:calc(14px + env(safe-area-inset-right))!important}
        #saveTip{right:calc(14px + env(safe-area-inset-right))!important;
          bottom:calc(366px + env(safe-area-inset-bottom))!important}
        #plusHint{bottom:calc(248px + env(safe-area-inset-bottom))!important}
        #guideBar{bottom:calc(400px + env(safe-area-inset-bottom))!important}
      }
    `;
    document.head.appendChild(st);
  }

  function act(label) {
    if (label === 'attack') { try { window.__RO3__.attackNearest(); } catch (e) {} }
    else if (label === 'red') { try { window.__HOTBAR__.use(5); } catch (e) {} }
    else if (label === 'blue') { try { window.__HOTBAR__.use(6); } catch (e) {} }
  }

  function ui() {
    css();
    if (!document.getElementById('mobActions')) {
      const box = document.createElement('div');
      box.id = 'mobActions';
      box.innerHTML =
        '<button class="ma-btn attack" data-act="attack"><b>⚔</b>攻擊</button>' +
        '<button class="ma-btn pot-red" data-act="red"><b>🧪</b>紅水</button>' +
        '<button class="ma-btn pot-blue" data-act="blue"><b>💧</b>藍水</button>';
      document.body.appendChild(box);
      box.querySelectorAll('.ma-btn').forEach((b) => {
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
        b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); act(b.dataset.act); });
      });
    }
    if (!document.getElementById('qChip')) {
      const q = document.createElement('button');
      q.id = 'qChip';
      q.textContent = '畫質 高';
      document.body.appendChild(q);
      q.addEventListener('click', () => {
        const cur = localStorage.getItem('roQual') || 'high';
        const next = cur === 'high' ? 'mid' : cur === 'mid' ? 'low' : 'high';
        localStorage.setItem('roQual', next);
        localStorage.setItem('roQualUser', '1');
        try { window.__RO3__.setQuality(next); } catch (e) {}
        q.textContent = '畫質 ' + QNAME[next];
        if (window.__PERF__) window.__PERF__.quality = next;
      });
    }
    // 同步目前畫質
    const cur = localStorage.getItem('roQual') || 'high';
    const chip = document.getElementById('qChip');
    if (chip) chip.textContent = '畫質 ' + (QNAME[cur] || '高');
  }

  function isMobile() {
    return (window.matchMedia && matchMedia('(pointer:coarse)').matches) || innerWidth <= 820;
  }
  function adapt() {
    const box = document.getElementById('mobActions');
    const chip = document.getElementById('qChip');
    const on = isMobile();
    if (box) box.classList.toggle('on', on);
    if (chip) chip.classList.toggle('on', on);
    enabled = on;
    window.__MOBILEUX__.enabled = on;
  }
  function install() {
    if (!window.__RO3__) { setTimeout(install, 600); return; }
    ready = true;
    if (coarse) ui();
    adapt();
    try { window.__RO3__.setQuality(localStorage.getItem('roQual') || 'high'); } catch (e) {}
    window.__MOBILEUX__.ready = true;
    addEventListener('resize', adapt, { passive: true });
    if (window.matchMedia) {
      try { matchMedia('(pointer:coarse)').addEventListener('change', adapt); } catch (e) {}
    }
  }

  window.__MOBILEUX__ = {
    ready: false, enabled: false,
    get quality() { return localStorage.getItem('roQual') || 'high'; },
    setQuality(q) {
      localStorage.setItem('roQual', q);
      try { window.__RO3__.setQuality(q); } catch (e) {}
      const chip = document.getElementById('qChip');
      if (chip) chip.textContent = '畫質 ' + (QNAME[q] || '高');
    },
    cycle() { const cur = this.quality; this.setQuality(cur === 'high' ? 'mid' : cur === 'mid' ? 'low' : 'high'); }
  };
  setTimeout(install, 900);
})();
