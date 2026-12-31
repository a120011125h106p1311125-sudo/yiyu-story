/* v70.160 六項批:消耗品統一/RO確認框/輪詢隱藏暫停(須早載) */
(function () {
  'use strict';
  /* ---- 4. 輪詢量測+隱藏暫停:只攔 <=250ms 守衛輪詢,>250ms(存檔等)不動 ---- */
  var stats = { registered: 0, fast: 0, skippedHidden: 0, byDelay: {} };
  var origSI = window.setInterval;
  if (origSI && !window.__POLL160__) {
    window.setInterval = function (fn, delay) {
      var args = Array.prototype.slice.call(arguments, 2);
      var d = +delay || 0;
      stats.registered++; stats.byDelay[d] = (stats.byDelay[d] || 0) + 1;
      if (d > 0 && d <= 250) stats.fast++;
      var wrapped = function () {
        if (d > 0 && d <= 250 && typeof document !== 'undefined' && document.hidden) {
          stats.skippedHidden++; return;
        }
        return fn.apply(this, args);
      };
      return origSI.call(window, wrapped, delay);
    };
  }
  window.__POLL160__ = function () { return JSON.parse(JSON.stringify(stats)); };

  /* ---- 3. RO 風確認框 ---- */
  window.__CONFIRM160__ = function (msg, onYes, opts) {
    opts = opts || {};
    var old = document.getElementById('confirm160');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var box = document.createElement('div');
    box.id = 'confirm160';
    box.style.cssText = 'position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;background:rgba(20,16,8,.45)';
    var card = document.createElement('div');
    card.style.cssText = 'max-width:min(86vw,380px);background:linear-gradient(#fff8e7,#f3e3bd);border:2px solid #8a6d3b;border-radius:12px;padding:18px 20px;box-shadow:0 8px 30px rgba(0,0,0,.35);font:15px/1.6 sans-serif;color:#3a2c14;text-align:center';
    var text = document.createElement('div'); text.textContent = msg;
    var row = document.createElement('div');
    row.style.cssText = 'margin-top:16px;display:flex;gap:12px;justify-content:center';
    var no = document.createElement('button'); no.textContent = '取消';
    var yes = document.createElement('button'); yes.textContent = '確定';
    var btn = 'min-width:96px;min-height:44px;border-radius:8px;border:1px solid #8a6d3b;font-size:15px;cursor:pointer;';
    no.style.cssText = btn + 'background:#fffdf5;color:#3a2c14';
    yes.style.cssText = btn + (opts.danger ? 'background:#b03a2e;color:#fff' : 'background:#5b8c3e;color:#fff');
    function close() { if (box.parentNode) box.parentNode.removeChild(box); document.removeEventListener('keydown', onKey, true); }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }
    no.addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    var armed = false;
    yes.addEventListener('click', function () {
      if (opts.double && !armed) {
        armed = true; text.textContent = '再次確認：' + msg; yes.textContent = '真的確定';
        return;
      }
      close(); if (onYes) onYes();
    });
    document.addEventListener('keydown', onKey, true);
    row.appendChild(no); row.appendChild(yes);
    card.appendChild(text); card.appendChild(row); box.appendChild(card);
    document.body.appendChild(box);
    if (no.focus) no.focus();
    return box;
  };

  /* ---- 1. 消耗品統一(背包雙擊與快捷欄共用) ---- */
  var EFFECTS = {
    redPot: { hp: 150 }, bluePot: { sp: 80 }, apple: { hp: 30 },
    yfruit: { full: true }, flyWing: { warp: true }
  };
  window.__USE160__ = function (id) {
    var fx = EFFECTS[id];
    if (!fx) return false;
    var R = window.__ROITEM__, G = window.__RO3__;
    if (!R || !G || !G.player || G.player.dead) return false;
    var slot = null;
    for (var i = 0; i < R.INV.length; i++) if (R.INV[i].id === id && R.INV[i].n > 0) { slot = R.INV[i]; break; }
    if (!slot) return false;
    var p = G.player, healed = 0, sp = 0;
    /* v70.162 同步素質上限,保留 HP/SP 絕對值不按比例縮放(舊 maxHp 壓低根除) */
    var hpBefore162 = p.hp, spBefore162 = p.sp, maxBefore162 = p.maxHp, derivedMax163 = null;
    try {
      /* v70.163 只讀 derived 上限,不呼叫 apply()(比例填滿+render 例外會跳過還原) */
      if (window.__ROSTAT__ && window.__ROSTAT__.derived) {
        var d163 = window.__ROSTAT__.derived();
        if (d163 && d163.maxHp > 0) { derivedMax163 = d163.maxHp; p.maxHp = d163.maxHp; }
        if (d163 && d163.maxSp > 0) p.maxSp = d163.maxSp;
        p.hp = Math.min(p.maxHp, hpBefore162);
        p.sp = Math.min(p.maxSp, spBefore162);
      }
    } catch (e) { derivedMax163 = 'err:' + (e && e.message); }
    /* v70.176 上限下限:公式 900/300 起跳,低於此是舊存檔壞值,回復不被假上限封頂 */
    if (p.maxHp < 900) p.maxHp = 900;
    if (p.maxSp < 300) p.maxSp = 300;
    /* v70.179 單一權威:滿血/滿SP不扣藥水,擋下提示 */
    if ((fx.hp && !fx.sp && p.hp >= p.maxHp) || (fx.sp && !fx.hp && p.sp >= p.maxSp)) {
      try {
        var t179 = document.createElement('div');
        t179.textContent = (fx.hp ? 'HP 已滿' : 'SP 已滿') + '（' + Math.round(fx.hp ? p.hp : p.sp) + ' / ' + Math.round(fx.hp ? p.maxHp : p.maxSp) + '），未使用';
        t179.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:1300;background:rgba(40,30,10,.92);color:#ffe9a8;padding:8px 16px;border-radius:10px;font:700 16px sans-serif;pointer-events:none';
        document.body.appendChild(t179);
        setTimeout(function () { if (t179.parentNode) t179.parentNode.removeChild(t179); }, 2000);
      } catch (e) {}
      window.__LASTUSE162__ = { id: id, hpBefore: p.hp, maxHp: p.maxHp, hpAfter: p.hp, healed: 0, blockedFull: true };
      return true;
    }
    if (fx.warp) {
      var M = G.WORLD_MAPS && G.ZONE ? G.WORLD_MAPS[G.ZONE.id] : null;
      var r = G.boundRect ? G.boundRect(M) : null;
      if (!r) return false;
      var placed = false;
      for (var t = 0; t < 80 && !placed; t++) {
        var x = r.x0 + Math.random() * (r.x1 - r.x0);
        var z = r.z0 + Math.random() * (r.z1 - r.z0);
        if (Math.hypot(x - p.pos.x, z - p.pos.z) < 5) continue;
        if (G.pointBlocked && G.pointBlocked(x, z, 0.62)) continue;
        p.pos.x = x; p.pos.z = z; placed = true;
      }
      if (!placed) return false;
      p.goal = null; p.moveTarget = null; p.target = null;
    } else {
      var wantHp = fx.full ? p.maxHp - p.hp : Math.min(fx.hp || 0, p.maxHp - p.hp);
      var wantSp = fx.full ? p.maxSp - p.sp : Math.min(fx.sp || 0, p.maxSp - p.sp);
      /* v70.161 滿血也必使用必扣(RO原行為),回復封頂 */
      healed = Math.max(0, Math.round(wantHp)); sp = Math.max(0, Math.round(wantSp));
      p.hp += healed; p.sp += sp;
    }
    slot.n -= 1;
    if (slot.n <= 0) R.INV.splice(R.INV.indexOf(slot), 1);
    var hpAfter176 = p.hp, spAfter176 = p.sp, maxAfter176 = p.maxHp;
    if (R.refresh) R.refresh();
    /* v70.176 refresh 內的 apply 按比例縮放可能把回復吃掉,寫回回復後數值 */
    if (p.hp < hpAfter176) p.hp = hpAfter176;
    if (p.sp < spAfter176) p.sp = spAfter176;
    if (p.maxHp < maxAfter176) p.maxHp = maxAfter176;
    if (G.spawnNumber && typeof THREE !== 'undefined') {
      if (healed > 0) G.spawnNumber(new THREE.Vector3(p.pos.x, 2.6, p.pos.z), '+' + healed, 'heal');
      else if (fx.hp || fx.full) G.spawnNumber(new THREE.Vector3(p.pos.x, 2.6, p.pos.z), 'HP 已滿', 'heal');
      if (sp > 0) G.spawnNumber(new THREE.Vector3(p.pos.x, 2.2, p.pos.z), '+' + sp, 'spmana');
      else if (fx.sp) G.spawnNumber(new THREE.Vector3(p.pos.x, 2.2, p.pos.z), 'SP 已滿', 'spmana');
    }
    /* v70.178 用藥後守住血量3秒+畫面明示,定案真回血 */
    (function () {
      var keepHp = p.hp, keepMax = p.maxHp, until = Date.now() + 3000;
      var iv = setInterval(function () {
        if (Date.now() > until) { clearInterval(iv); return; }
        if (p.hp < keepHp) p.hp = keepHp;
        if (p.maxHp < keepMax) p.maxHp = keepMax;
      }, 100);
      try {
        var t = document.createElement('div');
        t.textContent = (healed > 0 ? '+' + healed + ' HP' : 'HP 已滿') + '（' + Math.round(hpBefore162) + '→' + Math.round(p.hp) + ' / ' + Math.round(p.maxHp) + '）';
        t.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:1300;background:rgba(20,40,20,.9);color:#b6ffb6;padding:8px 16px;border-radius:10px;font:700 16px sans-serif;pointer-events:none';
        document.body.appendChild(t);
        setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2500);
      } catch (e) {}
    })();
    window.__LASTUSE162__ = { id: id, hpBefore: hpBefore162, maxHpBefore: maxBefore162, derivedMax: derivedMax163,
      maxHp: p.maxHp, hpAfter: p.hp, healed: healed, sp: sp,
      left: (function () { var n = 0; R.INV.forEach(function (x) { if (x.id === id) n += x.n; }); return n; })() };
    return true;
  };
  /* v70.177 素質欄 HP/SP 數字即時刷新:面板只在開啟時 render,用藥後數字停舊值看起來沒回血 */
  setInterval(function () {
    try {
      var p = window.__RO3__ && window.__RO3__.player;
      if (!p) return;
      document.querySelectorAll('.vit-row.hp em').forEach(function (hp) { hp.textContent = Math.round(p.hp) + ' / ' + Math.round(p.maxHp); });
      document.querySelectorAll('.vit-row.sp em').forEach(function (sp) { sp.textContent = Math.round(p.sp) + ' / ' + Math.round(p.maxSp); });
    } catch (e) {}
  }, 300);
})();
/* v70.179 螢幕方向鍵:按住移動(手機/工具皆可),放開停 */
(function () {
  function build() {
    if (document.getElementById('dpad179') || !document.body) return;
    var pad = document.createElement('div');
    pad.id = 'dpad179';
    pad.style.cssText = 'position:fixed;left:12px;bottom:96px;z-index:900;display:grid;grid-template-columns:44px 44px 44px;grid-template-rows:44px 44px 44px;gap:2px;opacity:.75';
    var dirs = [['', ''], ['up', '▲'], ['', ''], ['left', '◀'], ['down', '▼'], ['right', '▶'], ['', ''], ['', ''], ['', '']];
    dirs.forEach(function (d) {
      var b = document.createElement('button');
      b.textContent = d[1];
      b.style.cssText = 'border-radius:10px;border:1px solid rgba(120,90,40,.6);background:rgba(255,248,231,.85);font-size:16px;touch-action:none;' + (d[0] ? '' : 'visibility:hidden');
      if (d[0]) {
        /* v70.180 點按切換:點一下開始走再點停,長按也行 */
        b.addEventListener('click', function (e) {
          e.preventDefault();
          if (!window.__KEYMV__) return;
          var cur = window.__KEYMV__[d[0]];
          window.__KEYMV__.up = window.__KEYMV__.down = window.__KEYMV__.left = window.__KEYMV__.right = false;
          window.__KEYMV__[d[0]] = !cur;
          pad.querySelectorAll('button').forEach(function (x) { x.style.background = 'rgba(255,248,231,.85)'; });
          if (!cur) b.style.background = '#b6ffb6';
        });
      }
      pad.appendChild(b);
    });
    document.body.appendChild(pad);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
/* v70.181 畫面攻擊鈕:點一下鎖最近的怪自動打 */
(function () {
  function build() {
    if (document.getElementById('atk181') || !document.body) return;
    var b = document.createElement('button');
    b.id = 'atk181'; b.textContent = '⚔ 攻擊';
    b.style.cssText = 'position:fixed;right:16px;bottom:110px;z-index:900;min-width:76px;min-height:52px;border-radius:14px;border:1px solid rgba(120,60,40,.7);background:rgba(255,240,225,.9);font:700 16px sans-serif;touch-action:none';
    b.addEventListener('click', function (e) {
      e.preventDefault();
      if (window.__RO3__ && window.__RO3__.attackNearest) window.__RO3__.attackNearest();
    });
    document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
/* v70.183 死亡畫面(自動重生 2.6s 期間明示)+直式按鈕避讓 */
(function () {
  var st = document.createElement('style');
  st.textContent = '@media (orientation:portrait){#dpad179{z-index:5!important;pointer-events:none!important;left:calc(50% - 64px)!important;bottom:88px!important;transform:scale(.82)!important;transform-origin:bottom center!important}#atk181{z-index:5!important;bottom:210px!important;right:12px!important}}' +
    '#death183{position:fixed;inset:0;z-index:950;display:none;align-items:center;justify-content:center;background:rgba(20,8,8,.55);pointer-events:none}' +
    '#death183 div{background:rgba(255,244,230,.96);border:2px solid #b98a3e;border-radius:16px;padding:22px 34px;text-align:center;font:700 20px sans-serif;color:#5a3d16}';
  (document.head || document.documentElement).appendChild(st);
  function build() {
    if (!document.body || document.getElementById('death183')) return;
    var d = document.createElement('div'); d.id = 'death183';
    d.innerHTML = '<div>你被擊倒了…<br><span style="font-size:15px">正在回到重生點</span></div>';
    document.body.appendChild(d);
    setInterval(function () {
      var dead = !!(window.__RO3__ && window.__RO3__.player && window.__RO3__.player.dead);
      d.style.display = dead ? 'flex' : 'none';
    }, 200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();

try{var st=document.createElement('style');st.textContent='#hud .panel{display:block!important;pointer-events:auto!important;cursor:pointer;max-height:82vh;overflow:auto;position:fixed!important;left:50%!important;transform:translateX(-50%)!important;top:64px!important;width:min(520px,92vw)!important;z-index:2147483645!important}#hud .panel:not(.open232) .row,#hud .panel:not(.open232) .foot{display:none!important}#skillBtn{position:fixed!important;left:auto!important;right:18px!important;top:120px!important;bottom:auto!important;z-index:2147483647!important;pointer-events:auto!important}#roSkill{position:fixed!important;left:calc(50% - 173px)!important;top:70px!important;z-index:2147483647!important;pointer-events:auto!important}#hud .panel button{pointer-events:auto!important}';document.head.appendChild(st);}catch(e){}

/* v70.230 NPC不重複:同名功能NPC只留一份 */
setInterval(function(){try{var tp=window.__TOWNPLUS__;if(!tp)return;['npcsRaw'].forEach(function(k){if(!tp[k])return;var seen={};(tp[k]()||[]).forEach(function(n){var key=n.id||n.name||n.label;if(!key)return;if(seen[key]){if(n.sp)n.sp.visible=false;if(n.tag)n.tag.style.display='none';if(n.ring)n.ring.visible=false;}else seen[key]=1;});});}catch(e){}},600);

/* v70.232 說明可點開收合+NPC本體必顯 */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#helpToggle754');var panel=document.querySelector('#hud .panel');if(b&&panel){e.preventDefault();e.stopPropagation();panel.classList.toggle('open232');panel.style.setProperty('display','block','important');}var h=e.target.closest&&e.target.closest('#hud .panel h1');if(h)h.parentNode.classList.toggle('open232');},true);setInterval(function(){var b=document.getElementById('helpToggle754');if(b){b.style.zIndex='2147483647';b.style.pointerEvents='auto';b.style.top='76px';}},500);

/* v70.243 說明鈕自建面板保證可開 */
setInterval(function(){var b=document.getElementById('helpToggle754');if(!b||b.__h243)return;b.__h243=1;b.style.cssText+=';position:fixed!important;top:76px!important;right:18px!important;z-index:2147483647!important;pointer-events:auto!important';
b.addEventListener('click',function(e){e.preventDefault();e.stopImmediatePropagation();var d=document.getElementById('help243');if(!d){d=document.createElement('div');d.id='help243';d.style.cssText='position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:2147483646;background:#fff8e7;color:#333;padding:16px;border-radius:12px;max-width:520px;width:90%;box-shadow:0 8px 30px rgba(0,0,0,.35);font-size:15px;line-height:1.7';d.innerHTML='<b>操作說明</b><br>點地面移動，點怪物攻擊；普通掉落自動撿，稀有掉落近距離顯示標籤、點標籤拾取。<br>技能按鈕在右上，點開可看技能列表。';document.body.appendChild(d);}else d.style.display=d.style.display==='none'?'block':'none';},true);},400);

/* v70.244 中央只留central NPC,隱藏townplus重複本體名牌 */
setInterval(function(){try{var T=window.__TOWNPLUS__;if(!T)return;(T.npcsRaw()||[]).forEach(function(n){if(n.sp)n.sp.visible=false;if(n.tag)n.tag.style.display='none';if(n.ring)n.ring.visible=false;if(n.ownerSp)n.ownerSp.visible=false;});}catch(e){}},500);

/* v70.245 全域NPC名牌去重+說明鈕touch */
setInterval(function(){try{var seen={};document.querySelectorAll('.plusTag').forEach(function(t){var k=t.textContent.trim();if(seen[k])t.style.display='none';seen[k]=1;});}catch(e){}},500);
setInterval(function(){try{var b=document.getElementById('helpToggle754');if(b&&!b.__t245){b.__t245=1;b.style.pointerEvents='auto';b.addEventListener('touchend',function(e){e.preventDefault();b.click();},{passive:false});}}catch(e){}},400);

/* v70.246 隱藏舊居民名牌避免重複浮空 */
setInterval(function(){try{document.querySelectorAll('.npc-name130,.npc-name131').forEach(function(t){t.style.display='none';});}catch(e){}},300);

/* v70.253 說明面板寬度強制 */
setInterval(function(){var p=document.querySelector('#hud .panel');if(p){p.style.setProperty('width','min(520px,92vw)','important');p.style.setProperty('left','50%','important');p.style.setProperty('transform','translateX(-50%)','important');p.style.setProperty('position','fixed','important');p.style.setProperty('top','64px','important');}},400);

/* v70.257 全寬說明條隱藏 */
setInterval(function(){document.querySelectorAll('div').forEach(function(d){if(d.children.length<3&&d.textContent&&d.textContent.indexOf('操作說明 · RO')===0&&d.offsetWidth>innerWidth*0.8)d.style.display='none';});},500);

/* v70.259 說明黑條隱藏+守衛無牌隱藏 */
setInterval(function(){try{var p=document.querySelector('#hud .panel');if(p&&!p.classList.contains('open232'))p.style.setProperty('display','none','important');document.querySelectorAll('div').forEach(function(d){if(d.textContent&&d.textContent.indexOf('操作說明')===0&&d.offsetWidth>innerWidth*0.7&&!d.id)d.style.display='none';});}catch(e){}},300);

/* v70.261 說明面板預設全隱藏,僅open時顯示 */
try{var st2=document.createElement('style');st2.textContent='#hud .panel{display:none!important}#hud .panel.open232{display:block!important;width:min(520px,92vw)!important}';document.head.appendChild(st2);}catch(e){}
