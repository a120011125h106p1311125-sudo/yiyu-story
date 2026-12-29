/* =========================================================================
   MOBNAME · v70.54 怪物名牌
   - 每隻存活怪物頭上顯示「名稱 Lv.等級」，小王橘字、MVP 紅字
   - DOM 名牌跟 m.pos 投影（__RO3__.toScreen 數字版），與血條同基準
   - 只顯示近距離（曼哈頓距離 < 30）或目標/仇恨/MVP，遠處隱藏省效能
   - 世界地圖開啟 / 大廳 / 死亡時隱藏；怪物移除時清掉名牌 DOM
   ========================================================================= */
(function () {
  'use strict';
  if (window.__MOBNAME__) return;

  var css = document.createElement('style');
  css.id = 'mobNameCss';
  css.textContent =
    '.mob-name{position:fixed;left:0;top:0;z-index:60;pointer-events:none;' +
    'font:700 10.5px/1.25 "Microsoft YaHei","Noto Sans TC",sans-serif;' + // v70.53 名牌略縮，不遮本體
    'color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.9),0 0 4px rgba(0,0,0,.7);' +
    'white-space:nowrap;transform:translate(-50%,-100%);display:none}' +
    '.mob-name i{font-style:normal;color:#ffe9a8;font-size:10px;margin-left:3px}' +
    '.mob-name.boss{color:#ffb35c;font-size:12px}' +
    '.mob-name.mvp{color:#ff7a8a;font-size:13px}';
  document.head.appendChild(css);

  // 內容 bbox 實測（alpha>40，256格）：cx=內容中心佔格、top=內容頂距圖底佔格
  // 前版 實測 idle0 alpha bbox（毒蘑菇 top 0.828 非舊估 0.87，
  // 舊值名牌浮高/落傘蓋判斷失準；與 visfix MOB_TOP 同表）
  var MOB_GEO = {
    poring: { cx: 0.539, top: 0.758 }, mush: { cx: 0.539, top: 0.828 },
    worm: { cx: 0.518, top: 0.891 }, imp: { cx: 0.516, top: 0.906 },
    wolf: { cx: 0.455, top: 0.934 }, scorp: { cx: 0.537, top: 0.926 },
    clock: { cx: 0.527, top: 0.934 }, keeper: { cx: 0.459, top: 0.957 },
    skel: { cx: 0.527, top: 0.930 }, crab: { cx: 0.539, top: 0.715 },
    egg: { cx: 0.559, top: 0.848 }, xporing: { cx: 0.613, top: 0.711 },
    mvp_stormy: { cx: 0.492, top: 0.973 }, mvp_bishop: { cx: 0.541, top: 0.984 },
    mvp_chronos: { cx: 0.506, top: 0.969 }, mvp_starfall_dragon: { cx: 0.500, top: 0.895 },
    mvp_chaos_rift_lord: { cx: 0.496, top: 0.953 },
    mvp_moonlight: { cx: 0.500, top: 0.950 }, mvp_ifrit: { cx: 0.500, top: 0.950 },
    mvp_lord: { cx: 0.500, top: 0.950 }
  };
  var MOB_GEO_DEFAULT = { cx: 0.52, top: 0.90 };

  function labelOf(m) {
    var d = m.def || {};
    var name = d.full || d.cn || d.name || m.type || '';
    // MVP 的 full 已含 [MVP] 前綴，不重複
    var lv = d.lv || m.lv;
    return { name: name, lv: lv, rank: d.rank || (m.mvpId ? 'mvp' : '') };
  }

  function ensureTag(m) {
    if (m.__nameTag && m.__nameTag.parentNode) return m.__nameTag;
    var el = document.createElement('div');
    el.className = 'mob-name';
    document.body.appendChild(el);
    m.__nameTag = el;
    m.__nameKey = '';
    return el;
  }

  // v70.60 名牌群聚去重疊：舊版每隻獨立定位，怪群圍玩家時名牌
  // 全疊同一列互相遮蓋。改收集後迭代：矩形重疊(寬以 offsetWidth、
  // 高16px)時把較高者上移一列(17px)，最多上移3列；只上移不下移，
  // 保證名牌底永遠在本體內容頂上方、不落入身體。
  function deoverlap(list, obstacles) {
    // 貪婪排位：依原 y 排序逐張放，候選位置先同欄上移(0~3列)、
    // 再左右欄上移，取第一個不與已放名牌重疊者；只上移/橫移。
    // v70.60 obstacles=玩家頭頂/寵物名牌矩形：怪名牌群聚不再壓玩家與寵物
    // (舊版只避怪名牌彼此，整群仍疊在玩家身上)。
    var sorted = list.slice().sort(function (a, b) { return (a.baseY - b.baseY) || (a.x - b.x); });
    var placed = (obstacles || []).slice();
    sorted.forEach(function (t) {
      var baseX = t.x;
      var cols = [0, 1, -1, 2, -2];
      var done = false;
      for (var ci = 0; ci < cols.length && !done; ci++) {
        for (var row = 0; row <= 5 && !done; row++) { // v70.60 群聚名牌最多上移5列
          var cx = baseX + cols[ci] * (t.w + 10);
          var cy = t.baseY - row * 17;
          var hit = placed.some(function (o) {
            return Math.abs(cx - o.x) < (t.w + o.w) / 2 + 4 && Math.abs(cy - o.y) < 17;
          });
          if (!hit) { t.x = cx; t.y = cy; done = true; }
        }
      }
      if (!done) { t.y = t.baseY - 85; }
      placed.push(t);
    });
    return list;
  }

  function tick() {
    requestAnimationFrame(tick);
    var R = window.__RO3__;
    if (!R || !R.G || !R.G.monsters || !R.toScreen) return;
    var wmap = document.getElementById('wmap');
    var hideAll = window.__LOBBY_ON__ || (wmap && wmap.classList.contains('on'));
    var player = R.player;
    var alive = new Set();
    var placed = []; // v70.60 群聚名牌去重疊收集區
    R.G.monsters.forEach(function (m) {
      if (!m || !m.pos) return;
      alive.add(m);
      var el = ensureTag(m);
      var info = labelOf(m);
      var key = info.name + '|' + info.lv + '|' + info.rank;
      if (m.__nameKey !== key) {
        m.__nameKey = key;
        el.className = 'mob-name' + (info.rank === 'mvp' ? ' mvp' : info.rank === 'boss' ? ' boss' : '');
        el.innerHTML = '';
        el.appendChild(document.createTextNode(info.name));
        if (info.lv) {
          var i = document.createElement('i');
          i.textContent = 'Lv.' + info.lv;
          el.appendChild(i);
        }
      }
      var near = true;
      if (player && player.pos) {
        var mdl = Math.abs(m.pos.x - player.pos.x) + Math.abs(m.pos.z - player.pos.z);
        // v70.88 R4 名牌：預設懸停/目標/近距離（曼哈頓<9）才顯示，
        // MVP/世界王常駐；設定切常駐時恢復舊版近距30全顯示
        var r4 = window.__R4__;
        if (r4 && r4.settings.nameplate !== 'always') {
          near = mdl < 9 || (player.target === m) || r4.hoverMob === m ||
            info.rank === 'mvp' || !!m.__wb;
        } else {
          near = mdl < 30 || m.aggro || (player.target === m) || info.rank === 'mvp' || info.rank === 'boss';
        }
      }
      // v70.53 名牌綁本體：圖可用+可見+不透明+尺寸正常+在場景內才露名牌，
      // 本體異常時藏名牌並觸發 visfix 救援，畫面不再只剩名牌
      var bodyOk = false;
      if (m.sprite && m.sprite.material && m.sprite.parent && m.sprite.visible !== false &&
          m.sprite.material.opacity > 0.05 && Math.abs(m.sprite.scale.y) >= 0.5) {
        var bi = m.sprite.material.map && m.sprite.material.map.image;
        bodyOk = !!(bi && ((bi.naturalWidth > 1) || (bi.width > 1 && !bi.src)));
      }
      if (!bodyOk && !m.dead && window.__VISFIX__ && window.__VISFIX__.fixMonsters) {
        var nowMs = Date.now();
        if (!tick._rescueT || nowMs - tick._rescueT > 300) {
          tick._rescueT = nowMs;
          try { window.__VISFIX__.fixMonsters(); } catch (e) {}
        }
      }
      if (hideAll || m.dead || !near || !bodyOk || (m.sprite && m.sprite.visible === false && !m.aggro)) {
        if (el.style.display !== 'none') el.style.display = 'none';
        return;
      }
      var bh = (m.sprite && Math.abs(m.sprite.scale.y)) || m.size || 2;
      var bw = (m.sprite && Math.abs(m.sprite.scale.x)) || bh;
      // 前版 名牌螢幕空間定位（同寵物公式）：舊版世界Y+bh*frac+0.30
      // 經鏡頭俯角38度投影只上移約0.79倍，波利名牌底落在內容頂下方
      // 約0.7單位=身體內；且對 sprite 中心置中，內容中心偏右0.039格
      // (poring/mush 實測 bbox cx=0.539) 看起來偏左。改：名牌底=
      // 位置投影y-(內容頂佔格-錨點)*格高*實測px/單位-6px，水平=
      // 位置投影x+(內容中心佔格-0.5)*格寬*px/單位，置中對齊本體。
      var bx = m.sprite ? m.sprite.position.x : m.pos.x;
      var by = m.sprite ? m.sprite.position.y : m.pos.y;
      var bz = m.sprite ? m.sprite.position.z : m.pos.z;
      var key2 = m.mobKey || m.type;
      var geo = MOB_GEO[key2] || MOB_GEO_DEFAULT;
      var anchorY = (m.sprite && m.sprite.center) ? m.sprite.center.y : 0;
      var s = R.toScreen(bx, by, bz);
      var sx = R.toScreen(bx + 1, by, bz);
      var pxPerUnit = Math.abs(sx.x - s.x);
      if (!isFinite(s.x) || !isFinite(s.y) || s.visible === false || !(pxPerUnit > 0)) {
        if (el.style.display !== 'none') el.style.display = 'none';
        return;
      }
      var tagX = s.x + (geo.cx - 0.5) * bw * pxPerUnit;
      var tagY = s.y - (geo.top - anchorY) * bh * pxPerUnit - 18; // v70.125 名牌底=內容頂上方18px,下方留血條位(血條底=頂上方2px、高5px)貼本體不浮空
      if (tagX < -60 || tagX > window.innerWidth + 60 || tagY < 10 || tagY > window.innerHeight + 40) {
        if (el.style.display !== 'none') el.style.display = 'none';
        return;
      }
      if (el.style.display !== 'block') el.style.display = 'block';
      placed.push({ m: m, el: el, x: tagX, y: tagY, baseX: tagX,
        w: Math.max(46, (el.offsetWidth || 70)), baseY: tagY });
    });
    var obstacles = [];
    if (player && player.sprite && R.toScreen) {
      var ps0 = R.toScreen(player.sprite.position.x, player.sprite.position.y, player.sprite.position.z);
      var psx0 = R.toScreen(player.sprite.position.x + 1, player.sprite.position.y, player.sprite.position.z);
      var pppu0 = Math.abs(psx0.x - ps0.x);
      if (isFinite(ps0.x) && pppu0 > 0) {
        obstacles.push({ x: ps0.x, y: ps0.y - 0.92 * Math.abs(player.sprite.scale.y) * pppu0 - 8, w: 92 });
      }
    }
    var petTagEl = document.getElementById('petTag');
    if (petTagEl && petTagEl.style.display !== 'none') {
      var ptx = parseFloat(petTagEl.style.left), pty = parseFloat(petTagEl.style.top);
      if (isFinite(ptx) && isFinite(pty)) obstacles.push({ x: ptx, y: pty, w: Math.max(60, petTagEl.offsetWidth || 70) });
    }
    deoverlap(placed, obstacles);
    placed.forEach(function (t) {
      // v70.128 同錨點:基準(baseX/baseY)與去重疊後位置一併存給血條同步位移,
      // 名牌每幀更新(原0.6px門檻造成與血條不同幀分離)
      t.m.__tagBaseX = t.baseX != null ? t.baseX : t.x;
      t.m.__tagBaseY = t.baseY;
      t.m.__tagX = t.x; t.m.__tagY = t.y;
      t.el.style.transform = 'translate(' + t.x + 'px,' + t.y + 'px) translate(-50%,-100%)';
    });
    // 清掉已移除怪物的名牌（換圖/重生換實體時不殘留）
    tick._prev = tick._prev || new Set();
    tick._prev.forEach(function (m) {
      if (!alive.has(m) && m.__nameTag && m.__nameTag.parentNode) {
        m.__nameTag.parentNode.removeChild(m.__nameTag);
        m.__nameTag = null;
      }
    });
    tick._prev = alive;
  }
  requestAnimationFrame(tick);
  window.__MOBNAME__ = { version: '70.88', deoverlap: deoverlap };
})();
