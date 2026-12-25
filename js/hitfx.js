/* =========================================================================
   HITFX · 打擊數字開關/上限＋玩家受擊閃爍＋南門守衛台詞（v70.73）
   盤點：傷害浮字（__POP__ 拋物線跳字：普攻/技能/暴擊爆炸框/MISS/
   玩家受傷 hurt 紅字/治療）與怪受擊閃爍（hitFlash+hurt 幀+擠壓+火花）
   已存在，不重做。本模組補：
   1. 浮字開關（預設開，☰ 選單切換，存 yiyuHitFx_v1）＋同屏上限 48
      （滿時丟棄非暴擊/非受傷的普通數字，暴擊/受傷/總計優先保留）。
   2. 玩家本體受擊閃紅（顯示層 material.color，節流 120ms，
      不設 null、不動 render 管線；怪閃爍已有不重做）。
   3. 南門守衛台詞：點守衛（±4.2,-18.4）給一句話，不被傳送區吃掉
      （capture 攔截、stopPropagation 不觸發點地移動）；不動整圖/本體。
   ========================================================================= */
(function () {
  'use strict';
  if (window.__HITFX__) return;
  var LS = 'yiyuHitFx_v1', CAP = 48;
  var cfg = { num: true, flash: true };
  try {
    var d = JSON.parse(localStorage.getItem(LS) || 'null');
    if (d) { cfg.num = d.num !== false; cfg.flash = d.flash !== false; }
  } catch (e) {}
  function saveCfg() { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) {} }
  var stats = { spawned: 0, droppedCap: 0, droppedOff: 0, guardTalks: 0 };

  function toast(txt) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = txt; el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('on'); }, 2600);
  }

  /* ---- 1. 浮字開關＋上限：包 __POP__.spawn ---- */
  function wrapPop() {
    var POP = window.__POP__;
    if (!POP || !POP.spawn) return false;
    if (POP.__hitfxWrapped) return true;
    var orig = POP.spawn;
    POP.spawn = function (worldPos, text, kind, color) {
      var important = kind === 'crit' || kind === 'hurt' || kind === 'sum';
      if (!cfg.num && !important) { stats.droppedOff++; return; }
      if (!cfg.num && important && kind !== 'hurt') { stats.droppedOff++; return; }
      /* 開關關閉時只保留玩家受傷紅字（保命資訊），其餘全關 */
      var live = (POP.nums && POP.nums.length) || 0;
      if (live >= CAP && !important) { stats.droppedCap++; return; }
      stats.spawned++;
      return orig.apply(this, arguments);
    };
    POP.__hitfxWrapped = true;
    return true;
  }

  /* ---- 2. 玩家受擊閃紅（material.color 顯示層） ---- */
  var lastFlash = 0, flashUntil = 0, prevHurtT = 0;
  function tickFlash() {
    var R = window.__RO3__, p = R && R.player;
    if (!p || !p.sprite || !p.sprite.material) return;
    var now = performance.now();
    var hurtT = p.hurtT || 0;
    if (cfg.flash && hurtT > prevHurtT + 0.05 && now - lastFlash >= 120) {
      lastFlash = now; flashUntil = now + 140;
    }
    prevHurtT = hurtT;
    var mat = p.sprite.material;
    if (mat.color) {
      if (now < flashUntil) mat.color.setHex(0xff6a6a);
      else if (mat.color.getHex && mat.color.getHex() === 0xff6a6a) mat.color.setHex(0xffffff);
    }
  }

  /* ---- 3. 南門守衛台詞 ---- */
  var LINES = [
    '🛡️ <b>普隆德拉守衛</b>：往北穿過城門就是中央廣場，委託板在那裡。',
    '🛡️ <b>普隆德拉守衛</b>：南門外綠芽史萊姆溫馴得很，新手先拿牠們練手。',
    '🛡️ <b>普隆德拉守衛</b>：受傷了記得喝紅水，卡普拉小姐在城裡能幫你存檔。',
    '🛡️ <b>普隆德拉守衛</b>：Job Lv.10 就能去轉職神殿，別忘了選個好職業。'
  ];
  var lineI = 0;
  function onPointerDown(e) {
    try {
      var R = window.__RO3__;
      if (!R || !R.ZONE || R.ZONE.id !== 'prt_fild08' || window.__LOBBY_ON__) return;
      if (e.target && e.target.closest && e.target.closest('#metaMenu,.panel,#dailyPanel,#wbPanel,button,input,textarea')) return;
      var guards = [[-4.2, 1.1, -18.4], [4.2, 1.1, -18.4]];
      for (var i = 0; i < guards.length; i++) {
        var s = R.toScreen(guards[i][0], guards[i][1], guards[i][2]);
        if (!s.visible) continue;
        var dx = e.clientX - s.x, dy = e.clientY - s.y;
        if (dx * dx + dy * dy <= 55 * 55) {
          e.stopPropagation(); e.preventDefault();
          toast(LINES[lineI % LINES.length]); lineI++;
          stats.guardTalks++;
          return;
        }
      }
    } catch (err) {}
  }

  /* ---- ☰ 選單開關 ---- */
  var btn = null;
  function paintBtn() {
    if (btn) btn.innerHTML = (window.__UIICON__ ? window.__UIICON__('hitfx', '💥') : '<i>💥</i>') + '打擊數字：' + (cfg.num ? '開' : '關');
  }
  function bindMenu() {
    var menu = document.getElementById('metaMenu');
    if (menu && !btn) {
      btn = document.createElement('button');
      btn.id = 'hitfxEntry';
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        cfg.num = !cfg.num; cfg.flash = cfg.num; saveCfg(); paintBtn();
        toast('打擊數字與受擊閃爍：<b>' + (cfg.num ? '開' : '關（保留受傷紅字）') + '</b>');
      });
      menu.appendChild(btn);
      paintBtn();
    }
  }

  function install() {
    if (!wrapPop() || !window.__RO3__) { setTimeout(install, 600); return; }
    window.addEventListener('pointerdown', onPointerDown, true);
    setInterval(function () { bindMenu(); tickFlash(); }, 120);
    bindMenu();
  }
  window.__HITFX__ = {
    cfg: cfg, stats: stats, cap: CAP,
    toggle: function () { cfg.num = !cfg.num; cfg.flash = cfg.num; saveCfg(); paintBtn(); return cfg.num; },
    snap: function () { return { num: cfg.num, flash: cfg.flash, cap: CAP, stats: Object.assign({}, stats) }; }
  };
  setTimeout(install, 900);
})();
