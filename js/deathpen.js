/* =========================================================================
   DEATHPEN · 死亡懲罰與復活點（v64.0）
   - 倒下：依等級扣經驗與金幣（低等級保護），顯示死亡畫面
   - 復活：一律回到「儲存的重生點」（卡普拉可重新綁定）
   - 記錄死亡次數 / 最長生存，存 localStorage：roDeath_v1
   ========================================================================= */
(function () {
  'use strict';
  if (window.__DEATH__) return;

  const LS = 'roDeath_v1';
  const S = { v: 1, deaths: 0, last: null, goldLost: 0, expLost: 0 };

  let overlay = null, hideT = 0;

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(LS) || 'null');
      if (d) { S.deaths = d.deaths | 0; S.last = d.last || null; S.goldLost = d.goldLost | 0; S.expLost = d.expLost | 0; }
    } catch (e) {}
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }

  function toast(t, ms) {
    if (window.__TOAST_FN__) { window.__TOAST_FN__(t, ms || 2400); return; }
    if (window.__CHAT__) window.__CHAT__.push(t, 'quest');
  }

  function mapName(id) {
    try {
      if (window.__QUEST__ && window.__QUEST__.mapName) {
        const n = window.__QUEST__.mapName(id);
        if (n) return n;
      }
    } catch (e) {}
    return id || '未知之地';
  }

  function point() {
    const sp = window.__SAVEPOINT__;
    if (!sp || !sp.map) return { map: 'prontera', x: 0, z: 9, name: mapName('prontera') };
    return { map: sp.map, x: sp.x, z: sp.z, name: mapName(sp.map) };
  }

  /* ---- 倒下：計算並扣掉懲罰 ---- */
  function onDeath() {
    const P = window.__SAVE__ && window.__SAVE__.PROG;
    const p = window.__RO3__ && window.__RO3__.player;
    const now = Date.now();
    if (S._at && now - S._at < 800) return S._res || null;   // 同一秒重複觸發只算一次
    S._at = now;
    const res = { lv: P ? P.lv : 1, exp: 0, gold: 0, soft: false, deaths: 0, name: '' };

    if (P && p) {
      const lv = P.lv || 1;
      const soft = lv < 10;                       // 新手保護：不扣金幣，經驗只扣 1%
      const need = (window.__SAVE__ && window.__SAVE__.need) ? window.__SAVE__.need(lv) : 100;
      let expLoss = Math.round(need * (soft ? 0.01 : 0.03));
      expLoss = Math.min(expLoss, Math.max(0, P.exp | 0));
      const goldLoss = soft ? 0 : Math.min(Math.round(p.gold * 0.02), 3000);

      P.exp = Math.max(0, (P.exp | 0) - expLoss);
      p.gold = Math.max(0, p.gold - goldLoss);

      res.exp = expLoss; res.gold = goldLoss; res.soft = soft;
      S.deaths++; S.expLost += expLoss; S.goldLost += goldLoss;
      S.last = { at: Date.now(), map: (window.__RO3__.ZONE && window.__RO3__.ZONE.id) || '' };
      save();
      try { if (window.__RO3__.player) window.__RO3__.player.hp = 0; } catch (e) {}
      if (window.__TOWN__ && window.__TOWN__.refreshGold) { try { window.__TOWN__.refreshGold(); } catch (e) {} }
      const el = document.getElementById('uiGold');
      if (el) el.textContent = p.gold;
    }
    res.deaths = S.deaths;
    res.name = point().name;
    S._res = res;
    show(res);
    return res;
  }

  function onRespawn() {
    hide();
    const pt = point();
    toast('你在 <b>' + pt.name + '</b> 醒來（重生點）', 2200);
    if (window.__SAVE__) window.__SAVE__.auto(300);
  }

  /* ---- 死亡畫面 ---- */
  function build() {
    const css = document.createElement('style');
    css.textContent = `
    #deathOv{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;
      pointer-events:none;opacity:1}
    #deathOv .dv-bg{position:absolute;inset:0;
      background:radial-gradient(ellipse at 50% 45%,rgba(90,0,0,.10) 0%,rgba(60,0,0,.55) 55%,rgba(16,0,0,.88) 100%)}
    #deathOv .dv-card{position:relative;opacity:1;text-align:center;padding:18px 30px 20px;border-radius:16px;
      background:linear-gradient(180deg,rgba(30,8,8,.92),rgba(10,4,4,.96));
      border:1px solid rgba(226,110,110,.55);box-shadow:0 24px 70px rgba(0,0,0,.7),0 0 40px rgba(180,40,40,.25) inset;
      transform:scale(1)}
    #deathOv .dv-t{font-size:26px;font-weight:900;letter-spacing:6px;color:#ffb3b3;text-shadow:0 0 18px rgba(220,60,60,.6)}
    #deathOv .dv-s{font-size:12px;color:#d69a9a;margin-top:6px;letter-spacing:1px}
    #deathOv .dv-p{display:flex;gap:14px;justify-content:center;margin-top:14px;font-size:13px}
    #deathOv .dv-p b{display:block;font-size:17px;font-weight:900;color:#ffd9a0;margin-top:2px}
    #deathOv .dv-p span{font-size:11px;color:#b98c8c}
    #deathOv .dv-w{margin-top:14px;font-size:11px;color:#9a7a7a;line-height:1.6}
    @media (max-width:560px){
      #deathOv .dv-t{font-size:21px;letter-spacing:4px}
      #deathOv .dv-card{padding:14px 20px 16px;margin:0 14px}
    }`;
    document.head.appendChild(css);

    overlay = document.createElement('div');
    overlay.id = 'deathOv';
    document.body.appendChild(overlay);
  }

  function show(r) {
    if (!overlay) build();
    const pen = [];
    if (r.exp > 0) pen.push('<div><span>損失經驗</span><b>-' + r.exp + '</b></div>');
    if (r.gold > 0) pen.push('<div><span>損失金幣</span><b>-' + r.gold + ' z</b></div>');
    if (!pen.length) pen.push('<div><span>損失</span><b>無</b></div>');
    /* 每次都重建內容：內容變更才會讓 GPU 合成器提交新層（純 display/class 切換在部分環境不重繪） */
    overlay.innerHTML =
      '<div class="dv-bg"></div>' +
      '<div class="dv-card">' +
      '  <div class="dv-t">你　倒　下　了</div>' +
      '  <div class="dv-s">第 ' + r.deaths + ' 次倒下' + (r.soft ? '　·　新手保護中' : '') + '</div>' +
      '  <div class="dv-p">' + pen.join('') + '</div>' +
      '  <div class="dv-w">重生點：<b style="color:#ffd9a0">' + r.name + '</b><br>' +
      '    經驗與金幣不會歸零，但別讓它變成習慣。（重生點可在卡普拉職員重新綁定）</div>' +
      '</div>';
    /* 部分 GPU 合成器不會主動提交新層：用兩次微幅不透明度變化強制重繪 */
    overlay.style.willChange = 'opacity';
    overlay.style.opacity = '0.999';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (overlay) overlay.style.opacity = '';
      });
    });
    clearTimeout(hideT);
    hideT = setTimeout(hide, 3400);
  }
  function hide() { if (!overlay) return; clearTimeout(hideT); overlay.innerHTML = ''; }

  /* ---- 重生點綁定（給卡普拉面板／系統選單用） ---- */
  function bindHere() {
    const p = window.__RO3__ && window.__RO3__.player;
    const sp = window.__SAVEPOINT__;
    const z = window.__RO3__ && window.__RO3__.ZONE;
    if (!p || !sp) return null;
    sp.map = (z && z.id) || sp.map;
    sp.x = p.pos.x; sp.z = p.pos.z;
    if (window.__SAVE__) window.__SAVE__.auto(200);
    toast('已將 <b>' + mapName(sp.map) + '</b> 設為重生點', 1800);
    return { map: sp.map, x: sp.x, z: sp.z };
  }

  function install() {
    if (!window.__RO3__ || !window.__SAVE__) { setTimeout(install, 500); return; }
    load();
    build();
    if (!window.__SAVEPOINT__) {
      // 主程式尚未匯出時，先用本地備援，等主程式接手
      window.__SAVEPOINT__ = window.__SAVEPOINT__ || { map: 'prontera', x: 0, z: 9 };
    }
    window.__DEATH__ = {
      ready: true, state: S,
      onDeath, onRespawn, show, hide, bindHere, point,
      get deaths() { return S.deaths; },
      info() {
        const pt = point();
        return { deaths: S.deaths, expLost: S.expLost, goldLost: S.goldLost, map: pt.map, x: pt.x, z: pt.z, name: pt.name };
      },
      snap() { return JSON.parse(JSON.stringify(S)); },
      restore(d) { if (!d) return; S.deaths = d.deaths | 0; S.expLost = d.expLost | 0; S.goldLost = d.goldLost | 0; S.last = d.last || null; save(); }
    };
  }

  window.__DEATH__ = window.__DEATH__ || { ready: false };
  setTimeout(install, 600);
})();
