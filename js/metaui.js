/* =========================================================================
   METAUI · 商店 / 懸賞 / 成就 / 稱號 的統一入口（v64.0）
   - 左側只加一顆「☰」工具鈕（不與既有 7 顆快捷鈕打架），點開列出入口
   - 系統選單（⚙）加入 4 個入口（手機主要走這裡）
   - 快捷鍵：Alt+H 商店　Alt+Q 懸賞　Alt+K 成就　T 稱號（Alt+B 圖鑑/Alt+W 倉庫為原版，v70.37 起由本檔唯一仲裁防重複開啟）
   ========================================================================= */
(function () {
  'use strict';
  if (window.__METAUI__) return;

  /* v70.82 R2 UI 圖示：AI 生圖 24 枚 RO 風圖示（assets/ui/icon-*.webp，
     母檔 ui-icons-sheet-master-v7081.webp 保留於工作區）；載入失敗
     onerror 換回原 emoji，文字標籤永遠保留、不空白。 */
  window.__UIICON__ = function (name, emoji) {
    return '<img class="ui-ic" src="assets/ui/icon-' + name + '.webp?v=783" alt="" ' +
      'onerror="this.outerHTML=\'<i>' + emoji + '</i>\'">';
  };
  (function () {
    var st = document.createElement('style');
    st.textContent = '.ui-ic{width:20px;height:20px;object-fit:contain;vertical-align:-5px;' +
      'pointer-events:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}';
    document.head.appendChild(st);
  })();

  const ITEMS = [
    ['shop', '🛒', '雜貨商店', () => call('__SHOP__', 'open', '商店尚未就緒')],
    ['bounty', '📜', '每日懸賞', () => call('__BOUNTY__', 'open', '懸賞尚未就緒')],
    ['prestige', '🏛', '威望商店', () => call('__REPSHOP__', 'open', '威望商店尚未就緒')],
    ['dungeon', '🏰', '副本難度', () => call('__DIF__', 'open', '副本尚未就緒')],
    ['worldboss', '👑', '世界王', () => call('__WB__', 'open', '世界王尚未就緒')],
    ['pet', '🐾', '寵物', () => call('__PETX__', 'open', '寵物尚未就緒')],
    ['collect', '📖', '收集冊', () => call('__COL__', 'toggle', '收集冊尚未就緒')],
    ['achieve', '🏆', '成就・圖鑑', () => call('__ACH__', 'toggle', '成就尚未就緒')],
    ['title', '🏅', '稱號', () => call('__TITLE__', 'toggle', '稱號尚未就緒')]
  ];

  function call(mod, fn, failMsg) {
    const M = window[mod];
    if (M && typeof M[fn] === 'function') { try { M[fn](); return; } catch (e) {} }
    if (window.__TOAST_FN__) window.__TOAST_FN__(failMsg, 1600);
  }

  function css() {
    const s = document.createElement('style');
    s.id = 'metaCss';
    s.textContent = `
    #metaBtn{position:fixed;left:60px;bottom:112px;z-index:29;width:40px;height:40px;border-radius:50%;
      border:1px solid rgba(226,190,110,.65);background:rgba(20,16,8,.72);color:#ffe9b0;font-size:16px;
      cursor:pointer;backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;
      box-shadow:0 4px 14px rgba(0,0,0,.35)}
    #metaBtn:hover{background:rgba(60,44,16,.9)}
    #metaMenu{position:fixed;left:108px;bottom:112px;z-index:44;display:none;flex-wrap:wrap;gap:5px;
      width:246px;padding:7px;border-radius:12px;background:linear-gradient(180deg,rgba(18,32,52,.97),rgba(10,20,34,.98));
      border:1px solid rgba(226,190,110,.45);box-shadow:0 16px 40px rgba(0,0,0,.55)}
    #metaMenu.on{display:flex}
    #metaMenu button{display:flex;align-items:center;gap:6px;flex:1 1 calc(50% - 5px);justify-content:center;
      padding:8px 6px;border-radius:8px;font-size:12px;font-weight:800;color:#e6f0ff;background:rgba(255,255,255,.05);
      border:1px solid rgba(150,190,240,.22);cursor:pointer;white-space:nowrap}
    #metaMenu button:hover{background:rgba(90,140,200,.28);border-color:rgba(160,210,255,.5)}
    #metaMenu button i{font-style:normal;font-size:14px}
    @media (max-width:620px){
      #metaBtn{left:14px;bottom:calc(122px + env(safe-area-inset-bottom));width:34px;height:34px;font-size:14px}
      #metaMenu{left:8px;right:8px;width:auto;bottom:calc(170px + env(safe-area-inset-bottom));
        padding:8px;gap:6px;max-height:min(46vh,340px);overflow:auto}
      #metaMenu button{flex:1 1 calc(50% - 6px);font-size:11.5px;padding:9px 4px}
    }`;
    document.head.appendChild(s);
  }

  let menuEl = null, btnEl = null;

  function dock() {
    if (document.getElementById('metaBtn')) return;
    btnEl = document.createElement('button');
    btnEl.id = 'metaBtn';
    btnEl.textContent = '☰';
    btnEl.title = '商店・懸賞・成就・稱號';
    document.body.appendChild(btnEl);

    menuEl = document.createElement('div');
    menuEl.id = 'metaMenu';
    menuEl.innerHTML = ITEMS.map(([ic, emo, txt], i) =>
      '<button data-i="' + i + '">' + window.__UIICON__(ic, emo) + txt + '</button>').join('');
    document.body.appendChild(menuEl);

    const shut = () => menuEl.classList.remove('on');
    btnEl.addEventListener('click', (e) => { e.stopPropagation(); menuEl.classList.toggle('on'); });
    menuEl.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      shut();
      const it = ITEMS[+b.dataset.i];
      if (it) it[3]();
    });
    document.addEventListener('click', (e) => {
      if (e.target !== btnEl && !menuEl.contains(e.target)) shut();
    });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
  }

  function menu() {
    const box = document.getElementById('sysMenu');
    if (!box) return;
    // v70.35 Alt+O 等標示重複：sysMenu 可能被重建或 menu() 被多次呼叫，
    // 先清掉同名舊按鈕再注入，保證每個入口只出現一次。
    // v70.37：舊標示（商店Alt+B/世界王Alt+W）直接移除，不再與新標示並存重複；
    // 其餘入口以「名稱」去重（不看快捷鍵後綴），同名只留一個。
    const obsolete = ['雜貨商店（Alt+B）','世界王（Alt+W）'];
    const bases = ['雜貨商店','每日懸賞','威望商店','副本難度','世界王','寵物','收集冊','成就・魔物圖鑑','稱號'];
    let seen = {};
    box.querySelectorAll('button').forEach((b) => {
      const t = (b.textContent || '').trim();
      if (obsolete.some((l) => t.indexOf(l) >= 0)) { b.remove(); return; }
      const hit = bases.find((l) => t.indexOf(l) >= 0);
      if (!hit) return;
      if (seen[hit]) b.remove(); else seen[hit] = b;
    });
    if (box.dataset.meta && seen['收集冊'] && seen['雜貨商店'] && seen['世界王']) return;
    box.dataset.meta = '1';
    const foot = box.querySelector('.sm-foot');
    const rows = [
      ['shop', '🛒', '雜貨商店（Alt+H）', () => call('__SHOP__', 'open', '商店尚未就緒')],
      ['bounty', '📜', '每日懸賞（Alt+Q）', () => call('__BOUNTY__', 'open', '懸賞尚未就緒')],
      ['prestige', '🏛', '威望商店（Alt+R）', () => call('__REPSHOP__', 'open', '威望商店尚未就緒')],
      ['dungeon', '🏰', '副本難度（Alt+D）', () => call('__DIF__', 'open', '副本尚未就緒')],
      ['worldboss', '👑', '世界王（Alt+X）', () => call('__WB__', 'open', '世界王尚未就緒')],
      ['pet', '🐾', '寵物（Alt+F）', () => call('__PETX__', 'open', '寵物尚未就緒')],
      ['collect', '📖', '收集冊（Alt+O）', () => call('__COL__', 'toggle', '收集冊尚未就緒')],
      ['achieve', '🏆', '成就・魔物圖鑑（J）', () => call('__ACH__', 'toggle', '成就尚未就緒')],
      ['title', '🏅', '稱號（T）', () => call('__TITLE__', 'toggle', '稱號尚未就緒')]
    ];
    rows.forEach(([ic, emo, label, fn]) => {
      if (Array.from(box.querySelectorAll('button')).some((x) => (x.textContent || '').trim() === label)) return;
      const b = document.createElement('button');
      b.innerHTML = window.__UIICON__(ic, emo) + ' ' + label;
      b.addEventListener('click', () => { box.classList.remove('on'); fn(); });
      if (foot) box.insertBefore(b, foot); else box.appendChild(b);
    });
  }

  let keysOn = false;
  function keys() {
    if (keysOn) return; keysOn = true;
    // v70.36 Alt+B/W 重複開啟：codex+bestiary 都綁 Alt+B、app 倉庫綁 Alt+W，
    // 且都用 capture+stopPropagation（擋不住同 target 其他 listener），
    // 一按就圖鑑+資料表+商店／倉庫+世界王同時開。本檔 script 在 worldplus
    // 之前載入，立即註冊成為第一個 capture listener，stopImmediatePropagation
    // 唯一仲裁：Alt+B=圖鑑、Alt+W=倉庫（照操作說明），商店改 Alt+H、世界王改 Alt+X。
    window.addEventListener('keydown', (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const k = (e.key || '').toLowerCase() || ((e.code || '').replace(/^Key/, '').toLowerCase());
      if (e.repeat) { // 長按重複觸發：擋下不切換，也別讓後面 listener 重複開啟
        if ('bwhxqkrdf o'.replace(' ','').indexOf(k) >= 0) {
          e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        }
        return;
      }
      const hit = (fn) => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); fn(); };
      if (k === 'b') hit(() => { if (window.__CODEX__) call('__CODEX__', 'toggle', '圖鑑尚未就緒'); else call('__BESTIARY__', 'toggle', '圖鑑尚未就緒'); });
      else if (k === 'w') hit(() => call('__TOWN__', 'toggleStore', '倉庫尚未就緒'));
      else if (k === 'h') hit(() => call('__SHOP__', 'open', '商店尚未就緒'));
      else if (k === 'x') hit(() => call('__WB__', 'open', '世界王尚未就緒'));
      else if (k === 'q') hit(() => call('__BOUNTY__', 'open', '懸賞尚未就緒'));
      else if (k === 'k') hit(() => call('__ACH__', 'toggle', '成就尚未就緒'));
      else if (k === 'r') hit(() => call('__REPSHOP__', 'open', '威望商店尚未就緒'));
      else if (k === 'd') hit(() => call('__DIF__', 'open', '副本尚未就緒'));
      else if (k === 'f') hit(() => call('__PETX__', 'open', '寵物尚未就緒'));
      else if (k === 'o') hit(() => call('__COL__', 'toggle', '收集冊尚未就緒')); // v70.38 Alt+O 對稱開關
    }, true);
  }
  keys();

  function install() {
    if (!window.__RO3__) { setTimeout(install, 500); return; }
    if (!document.getElementById('metaCss')) css();
    dock();
    menu();
    keys();
    window.__METAUI__ = { ready: true, dock, menu };
  }

  window.__METAUI__ = window.__METAUI__ || { ready: false, dock, menu };
  setTimeout(install, 900);
  setTimeout(() => { try { menu(); } catch (e) {} }, 4000);
  setInterval(() => { try { menu(); } catch (e) {} }, 3000);
})();
