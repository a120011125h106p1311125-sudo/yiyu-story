/* ================================================================== *
 *  MERC · AI 隊友（組隊系統，單機版）v50
 *  - 劍士傭兵：貼身頂怪、重擊、幫主人吃仇恨
 *  - 祭司傭兵：聖屬性遠程、定期治療主人
 *  - 弓箭手傭兵：風屬性遠程輸出，會保持距離
 *  - 契約制：付金幣雇用 10 分鐘，離線時間照算；同時最多 2 名隊友
 *  - 面板：Alt+M 或左下「傭」按鈕；左側常駐隊伍列（HP / 剩餘時間）
 * ================================================================== */
(function () {
  'use strict';
  if (window.__MERC__) return;

  const KEY = 'roMerc_v2';
  const MAX = 2;
  const TYPES = {
    sword: {
      id: 'sword', name: '劍士傭兵', short: '劍傭', tint: 0xcfe4ff, cost: 1200, dur: 600,
      hp: 2600, atk: 130, range: 2.0, speed: 6.8, col: '#9fc6ff', el: 'neutral', role: 'tank',
      desc: '貼身纏住怪物、替主人吃仇恨，每 6 秒一次重斬（1.8 倍）。'
    },
    archer: {
      id: 'archer', name: '弓箭手傭兵', short: '弓傭', tint: 0xd8ffe0, cost: 1400, dur: 600,
      hp: 1800, atk: 155, range: 6.2, speed: 6.4, col: '#b6f0a8', el: 'wind', role: 'dps',
      desc: '風屬性遠程箭，會自己拉開距離；對水／地屬性怪穩定輸出。'
    },
    priest: {
      id: 'priest', name: '祭司傭兵', short: '祭傭', tint: 0xfff2c8, cost: 1600, dur: 600,
      hp: 1600, atk: 105, range: 7.0, speed: 6.2, col: '#ffe9a8', el: 'holy', role: 'healer',
      desc: '聖屬性聖光（剋不死／暗），每 7 秒替主人回復 10% 最大 HP。'
    }
  };

  /* ---- v51：隊友成長（擊殺升級）＋技能強化＋裝備 ---- */
  const PKEY = 'roMercProg_v1';
  const LV_CAP = 10, KILL_PER_LV = 8, SKILL_CAP = 5;
  const WEAPON = [
    { cost: 0, atk: 0, name: '素裝' },
    { cost: 600, atk: 14, name: '精鋼武器' },
    { cost: 1500, atk: 34, name: '名匠武器' }
  ];
  const ARMOR = [
    { cost: 0, hp: 0, name: '素裝' },
    { cost: 600, hp: 0.12, name: '鎖甲' },
    { cost: 1500, hp: 0.28, name: '名匠鎧甲' }
  ];
  const SKILL_META = {
    sword: { name: '重斬', max: SKILL_CAP, desc: (l) => '重斬機率 ' + Math.round((0.28 + 0.05 * l) * 100) + '%、倍率 ' + (1.8 + 0.12 * l).toFixed(2) + '×' },
    archer: { name: '精準射擊', max: SKILL_CAP, desc: (l) => '傷害 +' + Math.round((0.06 * l) * 100) + '%、爆擊率 ' + Math.round((0.10 + 0.05 * l) * 100) + '%' },
    priest: { name: '治療術', max: SKILL_CAP, desc: (l) => '每 ' + (7 - 0.3 * l).toFixed(1) + ' 秒回 ' + ((0.10 + 0.012 * l) * 100).toFixed(1) + '% HP' }
  };
  const skillCost = (l) => 500 + 400 * l;

  let prog = {};
  function loadProg() {
    try { const d = JSON.parse(localStorage.getItem(PKEY) || 'null'); if (d && typeof d === 'object') return d; } catch (e) {}
    return {};
  }
  function saveProg() { try { localStorage.setItem(PKEY, JSON.stringify(prog)); } catch (e) {} }
  function P(t) {
    if (!prog[t] || typeof prog[t] !== 'object') prog[t] = {};
    const o = prog[t];
    o.kills = Math.max(0, o.kills | 0); o.skill = Math.max(0, Math.min(SKILL_CAP, o.skill | 0));
    o.weapon = Math.max(0, Math.min(WEAPON.length - 1, o.weapon | 0));
    o.armor = Math.max(0, Math.min(ARMOR.length - 1, o.armor | 0));
    return o;
  }
  function lvOf(t) { return Math.min(LV_CAP, 1 + Math.floor(P(t).kills / KILL_PER_LV)); }
  function stats(t) {
    const T = TYPES[t], o = P(t), lv = lvOf(t);
    return {
      lv,
      hp: Math.round(T.hp * (1 + 0.08 * (lv - 1) + ARMOR[o.armor].hp)),
      atk: T.atk * (1 + 0.09 * (lv - 1)) + WEAPON[o.weapon].atk,
      range: T.range + (t === 'archer' ? 0.3 * o.weapon : 0),
      skill: o.skill, weapon: o.weapon, armor: o.armor, kills: o.kills
    };
  }

  const R3 = () => window.__RO3__ || null;
  const PL = () => { const r = R3(); return r && r.player; };
  const ZONE = () => { const r = R3(); return r && r.ZONE; };

  let squad = [];          /* [{type,endTs,pos,hp,sprite,...}] */
  let root = null, bodyEl = null, openS = false;
  let hudEl = null;
  let last = performance.now();
  let frames = 0;

  /* ---------------- 存檔 ---------------- */
  function save() {
    try {
      const arr = squad.map((a) => ({ type: a.type, endTs: a.endTs }));
      if (arr.length) localStorage.setItem(KEY, JSON.stringify(arr));
      else localStorage.removeItem(KEY);
    } catch (e) {}
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (Array.isArray(d)) return d.filter((x) => x && x.type && x.endTs > Date.now());
    } catch (e) {}
    return [];
  }

  /* ---------------- 建立 / 移除 ---------------- */
  function spawn(typeId, endTs, quiet) {
    const T = TYPES[typeId];
    const r3 = R3(), p = PL(), z = ZONE();
    if (!T || !r3 || !p || !z) return false;
    if (squad.length >= MAX) return false;
    const slot = squad.length;
    const a = {
      type: typeId, endTs: endTs || (Date.now() + T.dur * 1000), slot,
      pos: new THREE.Vector3(p.pos.x - (1.6 + slot), 0, p.pos.z + 1.2 + slot),
      hp: 1, maxHp: 1, atk: T.atk, range: T.range, cd: 1.2, healCd: 5, swing: 0, cast: 0, face: 1, hurt: 0,
      dir: 'down', role: 'idle', running: false
    };
    const ST = stats(typeId);
    a.maxHp = ST.hp; a.hp = Math.round(ST.hp * 0.85); a.atk = ST.atk; a.range = ST.range;
    a.pos.y = r3.terrainY(a.pos.x, a.pos.z);
    const sp = r3.allySprite(T.tint);
    a.actor = sp;
    z.group.add(sp.sprite);
    a.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: r3.TEX.shadow, transparent: true, depthWrite: false, opacity: 0.5 })
    );
    a.shadow.rotation.x = -Math.PI / 2;
    a.shadow.scale.set(1.5, 0.72, 1);
    a.shadow.renderOrder = 3;
    z.group.add(a.shadow);
    const tag = document.createElement('div');
    tag.className = 'merc-tag';
    tag.innerHTML = T.short;
    tag.style.cssText = 'position:fixed;z-index:18;pointer-events:none;font:10px/1.2 "Microsoft YaHei",sans-serif;' +
      'padding:1px 6px;border-radius:9px;white-space:nowrap;transform:translate(-50%,-100%);' +
      'background:rgba(12,26,44,.72);border:1px solid ' + T.col + ';color:' + T.col + ';text-shadow:0 1px 3px #000;display:none';
    document.body.appendChild(tag);
    a.tag = tag;
    squad.push(a);
    save();
    paintHud();
    if (openS) render();
    if (!quiet) say('<b>' + T.name + '</b> 加入隊伍（10 分鐘）', 1800);
    return true;
  }

  function despawnOne(a, quiet) {
    const i = squad.indexOf(a);
    if (i < 0) return;
    const z = ZONE();
    try {
      if (z && a.actor) z.group.remove(a.actor.sprite);
      if (z && a.shadow) z.group.remove(a.shadow);
    } catch (e) {}
    try { if (a.tag && a.tag.parentNode) a.tag.parentNode.removeChild(a.tag); } catch (e) {}
    squad.splice(i, 1);
    save();
    paintHud();
    if (openS) render();
    if (!quiet) say('<b>' + TYPES[a.type].name + '</b> 契約結束，離開隊伍', 1700);
  }
  function despawn(quiet) {
    squad.slice().forEach((a) => despawnOne(a, true));
    if (!quiet) say('已解散全部隊友', 1400);
  }

  /* ---------------- 僱用 / 解約 ---------------- */
  function hire(typeId) {
    const T = TYPES[typeId];
    const p = PL();
    if (!T || !p) return;
    if (squad.length >= MAX) { say('隊伍已滿（最多 ' + MAX + ' 名隊友）', 1600); return; }
    if (squad.some((a) => a.type === typeId)) { say('同一位隊友不能重複雇用', 1600); return; }
    if (p.gold < T.cost) { say('金幣不足，需要 <b>' + T.cost + '</b>', 1600); return; }
    p.gold -= T.cost;
    const el = document.getElementById('uiGold');
    if (el) el.textContent = p.gold;
    spawn(typeId);
    if (window.__SFX__) window.__SFX__.quest();
  }

  function dismiss(typeId) {
    if (!squad.length) { say('目前沒有隊友', 1200); return; }
    if (typeId) {
      const a = squad.filter((x) => x.type === typeId)[0];
      if (a) despawnOne(a, false);
      return;
    }
    despawn(false);
  }

  /* ---------------- 提示 ---------------- */
  let tEl = null, tT = 0;
  function say(html, ms) {
    if (!tEl) tEl = document.getElementById('toast');
    if (!tEl) return;
    tEl.innerHTML = html;
    tEl.classList.add('on');
    clearTimeout(tT);
    tT = setTimeout(() => tEl.classList.remove('on'), ms || 1600);
  }

  /* ---------------- 每幀 AI ---------------- */
  function pickTarget(a, p, r3) {
    let tgt = p.target;
    if (!tgt || tgt.dead) tgt = null;
    if (tgt) return tgt;
    let best = 1e9;
    const ms = r3.G.monsters;
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i];
      if (m.dead) continue;
      const d = Math.hypot(m.pos.x - a.pos.x, m.pos.z - a.pos.z);
      if (d > 10) continue;
      if (!m.aggro && d > 6) continue;
      const score = d - (m.aggro ? 1.5 : 0);
      if (score < best) { best = score; tgt = m; }
    }
    return tgt;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now;
    frames++;
    if (!squad.length) return;
    const r3 = R3(), p = PL(), z = ZONE();
    if (!r3 || !p || !z) return;

    for (let i = squad.length - 1; i >= 0; i--) {
      const a = squad[i];
      if (!a.actor) continue;
      if (Date.now() > a.endTs) { despawnOne(a, false); continue; }
      const T = TYPES[a.type];
      const spr = a.actor.sprite;
      if (spr.parent !== z.group) z.group.add(spr);

      a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.012 * dt);   /* 緩回血 */
      a.cd = Math.max(0, a.cd - dt);
      a.healCd = Math.max(0, a.healCd - dt);
      a.cast = Math.max(0, a.cast - dt);
      a.hurt = Math.max(0, a.hurt - dt);

      /* 主人死掉 → 退到主人身邊待機 */
      const tgt = p.dead ? null : pickTarget(a, p, r3);

      /* 治療型：主人血少就補 */
      if (a.type === 'priest' && a.healCd <= 0 && p.hp < p.maxHp * 0.82 && !p.dead) {
        a.healCd = 7 - 0.3 * P('priest').skill;
        a.cast = 0.45;
        const heal = Math.round(p.maxHp * (0.10 + 0.012 * P('priest').skill));
        p.hp = Math.min(p.maxHp, p.hp + heal);
        /* v53：RO3 沒有 spawnHeal，改用傷害數字層噴綠字（之前只有訊息列，畫面上看不到補血） */
        try {
          if (window.__POP__ && window.__POP__.spawn && window.THREE) {
            window.__POP__.spawn(new THREE.Vector3(p.pos.x, 2.3, p.pos.z), '+' + heal, 'magic', 0x8dffb0);
          }
        } catch (e) {}
        say('祭司傭兵治療　<b>+' + heal + '</b> HP', 1200);
      }

      /* 站位：坦在前、遠程在後，彼此錯開避免重疊 */
      const side = a.slot === 0 ? -1 : 1;
      const back = T.role === 'tank' ? 1.2 : -2.2;
      let wantX = p.pos.x + side * (1.5 + a.slot * 0.4);
      let wantZ = p.pos.z + back + a.slot * 0.5;
      let attacking = false;

      if (tgt) {
        const d = Math.hypot(tgt.pos.x - a.pos.x, tgt.pos.z - a.pos.z);
        const reach = a.range + 0.6;
        if (d > reach) {
          /* 追目標，但遠程保持在射程邊緣 */
          const keep = T.role === 'tank' ? 1.0 : Math.max(1.2, a.range - 1.4);
          const k = (d - keep) / d;
          wantX = a.pos.x + (tgt.pos.x - a.pos.x) * k;
          wantZ = a.pos.z + (tgt.pos.z - a.pos.z) * k;
        } else {
          attacking = true;
          if (a.cd <= 0) {
            const sk = P(a.type).skill;
            a.cd = a.type === 'sword' ? (1.15 - 0.05 * sk) : (a.type === 'archer' ? 1.3 : 1.5);
            a.swing = 0.28;
            if (a.type === 'priest') a.cast = 0.4;
            let mul;
            if (a.type === 'sword') mul = Math.random() < (0.28 + 0.05 * sk) ? (1.8 + 0.12 * sk) : 1.0;
            else mul = (1.0 + Math.random() * 0.2) * (1 + 0.06 * sk);
            const dmg = Math.round(a.atk * mul * (0.9 + Math.random() * 0.2));
            const col = a.type === 'priest' ? 0xfff0b0 : (a.type === 'archer' ? 0xb6f0a8 : 0xcfe4ff);
            try {
              r3.hitMonster(tgt, dmg, { crit: mul > 1.5, color: col, kb: a.type === 'sword' ? 0.6 : 0.3, el: T.el, merc: a.type });
            } catch (e) {}
          }
        }
      }

      /* 位移 */
      const dx = wantX - a.pos.x, dz = wantZ - a.pos.z;
      const dist = Math.hypot(dx, dz);
      let moving = false;
      if (dist > 0.35) {
        const sp = T.speed * (dist > 4 ? 1.2 : 1);
        const step = Math.min(dist, sp * dt);
        a.pos.x += (dx / dist) * step;
        a.pos.z += (dz / dist) * step;
        moving = true;
        a.face = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > Math.abs(dz) * 1.1) a.dir = dx > 0 ? 'right' : 'left';
        else a.dir = dz > 0 ? 'down' : 'up';
      } else if (attacking && tgt) {
        a.face = tgt.pos.x >= a.pos.x ? 1 : -1;
        if (Math.abs(tgt.pos.z - a.pos.z) > Math.abs(tgt.pos.x - a.pos.x) * 0.8) {
          a.dir = tgt.pos.z > a.pos.z ? 'down' : 'up';
        } else {
          a.dir = tgt.pos.x > a.pos.x ? 'right' : 'left';
        }
      }
      /* 卡太遠（被地形擋住）直接瞬移回來，避免隊友迷路 */
      const far = Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z);
      if (far > 20) {
        a.pos.x = p.pos.x + side * 1.6;
        a.pos.z = p.pos.z + 1.2;
        moving = false;
      }
      a.pos.y = r3.terrainY(a.pos.x, a.pos.z);

      /* 動畫 */
      a.swing = Math.max(0, a.swing - dt);
      let role = 'idle';
      if (a.swing > 0) role = 'attack';
      else if (a.cast > 0) role = 'cast';
      else if (moving) role = 'walk';
      const fps = role === 'walk' ? 9 : role === 'attack' ? 12 : 4;
      a.actor.set(role, a.dir, dt, fps);

      const bob = moving ? Math.abs(Math.sin(now / 120)) * 0.08 : Math.sin(now / 700) * 0.015;
      spr.position.set(a.pos.x, a.pos.y + bob, a.pos.z);
      spr.scale.x = Math.abs(spr.scale.x) * (a.face >= 0 ? 1 : -1);
      if (a.shadow) a.shadow.position.set(a.pos.x, a.pos.y + 0.02, a.pos.z);

      /* 名牌 */
      const tag = a.tag;
      if (tag) {
        const s = r3.toScreen(a.pos.x, a.pos.y + 2.9, a.pos.z);
        if (s && s.x !== undefined) {
          tag.style.display = 'block';
          tag.style.left = s.x + 'px';
          tag.style.top = s.y + 'px';
        } else tag.style.display = 'none';
      }
    }
    hudTick();
  }

  /* ---------------- 擊殺成長 ---------------- */
  function merckill(typeId) {
    if (!TYPES[typeId]) return;
    const o = P(typeId);
    const before = lvOf(typeId);
    o.kills += 1;
    const after = lvOf(typeId);
    saveProg();
    if (after > before) {
      const ST = stats(typeId);
      squad.filter((x) => x.type === typeId).forEach((x) => {
        const add = ST.hp - x.maxHp;
        x.maxHp = ST.hp; x.atk = ST.atk; x.range = ST.range;
        if (add > 0) x.hp = Math.min(x.maxHp, x.hp + add);
      });
      say('<b>' + TYPES[typeId].name + '</b> 升到 Lv.' + after + '（HP／攻擊提升）', 1700);
      if (window.__SFX__ && window.__SFX__.levelup) { try { window.__SFX__.levelup(); } catch (e) {} }
    }
    if (openS) render();
  }

  function upgradeSkill(t) {
    const p = PL(), o = P(t), meta = SKILL_META[t];
    if (!p || !meta) return;
    if (o.skill >= meta.max) { say(meta.name + ' 已滿級', 1300); return; }
    const cost = skillCost(o.skill);
    if (p.gold < cost) { say('金幣不足，需要 <b>' + cost + '</b>', 1500); return; }
    p.gold -= cost;
    const el = document.getElementById('uiGold'); if (el) el.textContent = p.gold;
    o.skill += 1; saveProg();
    squad.filter((x) => x.type === t).forEach((x) => { x.maxHp = stats(t).hp; });
    say('<b>' + meta.name + '</b> 升到 Lv.' + o.skill, 1400);
    if (window.__SFX__ && window.__SFX__.quest) { try { window.__SFX__.quest(); } catch (e) {} }
    render();
  }

  function buyGear(t, slot) {
    const p = PL(), o = P(t);
    const table = slot === 'weapon' ? WEAPON : ARMOR;
    const cur = slot === 'weapon' ? o.weapon : o.armor;
    if (!p) return;
    if (cur >= table.length - 1) { say('已是最高階裝備', 1300); return; }
    const nx = table[cur + 1];
    if (p.gold < nx.cost) { say('金幣不足，需要 <b>' + nx.cost + '</b>', 1500); return; }
    p.gold -= nx.cost;
    const el = document.getElementById('uiGold'); if (el) el.textContent = p.gold;
    if (slot === 'weapon') o.weapon += 1; else o.armor += 1;
    saveProg();
    squad.filter((x) => x.type === t).forEach((x) => {
      const ST = stats(t);
      x.maxHp = ST.hp; x.atk = ST.atk; x.range = ST.range;
      x.hp = Math.min(x.maxHp, x.hp + Math.round(ST.hp * 0.2));
    });
    say('<b>' + TYPES[t].name + '</b> 換上 ' + nx.name, 1400);
    if (window.__SFX__ && window.__SFX__.quest) { try { window.__SFX__.quest(); } catch (e) {} }
    render();
  }

  /* ---------------- 左側隊伍列 ---------------- */
  function paintHud() {
    if (!hudEl) return;
    if (!squad.length) { hudEl.style.display = 'none'; return; }
    hudEl.style.display = 'flex';
    hudEl.innerHTML = squad.map((a, i) => {
      const T = TYPES[a.type];
      const left = Math.max(0, Math.round((a.endTs - Date.now()) / 1000));
      const mm = Math.floor(left / 60), ss = left % 60;
      const pct = Math.max(0, Math.min(100, (a.hp / a.maxHp) * 100));
      return '<div class="mq-row" data-i="' + i + '">' +
        '<span class="mq-n" style="color:' + T.col + '">' + T.short + '</span>' +
        '<span class="mq-lv">L' + lvOf(a.type) + '</span>' +
        '<i class="mq-hp"><s style="width:' + pct.toFixed(0) + '%"></s></i>' +
        '<em class="mq-t">' + mm + ':' + (ss < 10 ? '0' : '') + ss + '</em>' +
        '</div>';
    }).join('');
  }
  let hudAcc = 0;
  function hudTick() {
    hudAcc += 1;
    if (hudAcc % 20) return;
    paintHud();
  }

  /* ---------------- 面板 ---------------- */
  function css() {
    if (document.getElementById('mercCSS')) return;
    const st = document.createElement('style');
    st.id = 'mercCSS';
    st.textContent = `
    #mercBtn{position:fixed;left:14px;bottom:256px;z-index:29;width:40px;height:40px;border-radius:50%;
      border:1px solid rgba(150,200,240,.6);background:rgba(10,24,40,.68);color:#cfe9ff;font-size:15px;
      cursor:pointer;backdrop-filter:blur(4px)}
    #mercBtn:hover{background:rgba(30,60,96,.85)}
    #mercHud{position:fixed;left:50%;top:74px;transform:translateX(-50%);z-index:28;display:none;
      gap:6px;padding:0;font:10.5px/1.3 "Microsoft YaHei",sans-serif}
    #mercHud .mq-row{display:flex;align-items:center;gap:5px;padding:3px 8px;border-radius:999px;
      background:rgba(8,20,34,.66);border:1px solid rgba(120,170,220,.35);backdrop-filter:blur(4px)}
    #mercHud .mq-n{font-weight:700;flex:none;letter-spacing:.5px}
    #mercHud .mq-hp{width:44px;height:5px;border-radius:3px;background:rgba(255,255,255,.16);overflow:hidden;display:block;flex:none}
    #mercHud .mq-hp s{display:block;height:100%;background:linear-gradient(90deg,#57d38c,#9ef0b8)}
    #mercHud .mq-t{font-style:normal;color:#9fb7cf;font-size:9.5px;flex:none}
    #mercHud .mq-lv{font-size:9px;color:#ffe6a8;flex:none}
    #mercPanel{position:fixed;z-index:8650;left:50%;top:50%;width:min(430px,94vw);max-height:82vh;
      transform:translate(-50%,-50%) scale(.96);opacity:0;pointer-events:none;display:flex;flex-direction:column;
      background:linear-gradient(180deg,#f7fbff,#dfe9f6);border:1px solid #8fa8c8;border-radius:10px;
      box-shadow:0 18px 50px rgba(0,0,0,.55);color:#20334c;font-family:"Microsoft YaHei",sans-serif;
      transition:opacity .16s ease,transform .16s ease;overflow:hidden}
    #mercPanel.on{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}
    #mercPanel .mc-head{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid #a8bcd6;
      background:linear-gradient(180deg,#fdfeff,#e2ecf9)}
    #mercPanel .mc-head b{font-size:13.5px;letter-spacing:.08em;color:#1d4b86}
    #mercPanel .mc-x{margin-left:auto;width:24px;height:24px;border:1px solid #94aac6;border-radius:5px;
      background:#fff;color:#3a5b82;cursor:pointer;line-height:1}
    #mercPanel .mc-body{padding:10px 12px 12px;overflow:auto}
    #mercPanel .mc-card{border:1px solid #b7c8dd;border-radius:8px;background:#fff;padding:9px 10px;margin-bottom:9px}
    #mercPanel .mc-card h5{margin:0 0 3px;font-size:12.5px;color:#17416f;display:flex;align-items:center;gap:6px}
    #mercPanel .mc-card h5 em{margin-left:auto;font-style:normal;font-size:11px;color:#7a8fa8}
    #mercPanel .mc-card p{margin:0 0 6px;font-size:11px;line-height:1.6;color:#5a6d84}
    #mercPanel .mc-card p.mc-st{margin:0 0 3px;color:#1d4b86;font-weight:600;font-size:11px}
    #mercPanel .mc-card p.mc-st2{margin:0 0 7px;color:#4a6580;font-size:10.5px;line-height:1.65}
    #mercPanel .mc-btns{display:flex;flex-wrap:wrap;gap:5px}
    #mercPanel .mc-btns button{margin:0}
    #mercPanel .mc-card button{border:1px solid #7f9ec4;border-radius:5px;padding:4px 10px;cursor:pointer;
      font:600 11px/1.3 inherit;color:#14375e;background:linear-gradient(#fdfeff,#dbe7f6)}
    #mercPanel .mc-card button:active{transform:translateY(1px)}
    #mercPanel .mc-now{font-size:11.5px;line-height:1.7;color:#31527a;background:#eef4fc;border:1px dashed #9fb6d2;
      border-radius:7px;padding:7px 9px;margin-bottom:10px}
    #mercPanel .mc-now b{color:#0f3f74}`;
    document.head.appendChild(st);
  }

  function render() {
    if (!bodyEl) return;
    const p = PL();
    const now = Date.now();
    let head = '<div class="mc-now">';
    if (squad.length) {
      head += '隊伍（' + squad.length + ' / ' + MAX + '）：<b>' +
        squad.map((a) => TYPES[a.type].name).join('、') + '</b><br>';
      head += squad.map((a) => {
        const left = Math.max(0, Math.round((a.endTs - now) / 1000));
        return TYPES[a.type].short + ' 契約剩 ' + Math.floor(left / 60) + ' 分 ' + (left % 60 < 10 ? '0' : '') + (left % 60) + ' 秒';
      }).join('　·　');
    } else {
      head += '目前沒有隊友。雇用後會跟著你戰鬥 10 分鐘（可同時帶 2 名）。';
    }
    head += '<br>持有金幣：<b>' + ((p && p.gold) || 0) + '</b></div>';

    const cards = Object.keys(TYPES).map((id) => {
      const T = TYPES[id];
      const ST = stats(id);
      const o = P(id);
      const meta = SKILL_META[id];
      const afford = p && p.gold >= T.cost;
      const owned = squad.some((a) => a.type === id);
      const full = squad.length >= MAX;
      const skMax = o.skill >= meta.max;
      const sCost = skillCost(o.skill);
      const wNext = WEAPON[Math.min(WEAPON.length - 1, o.weapon + 1)];
      const aNext = ARMOR[Math.min(ARMOR.length - 1, o.armor + 1)];
      const wMax = o.weapon >= WEAPON.length - 1, aMax = o.armor >= ARMOR.length - 1;
      return '<div class="mc-card"><h5>' + T.name +
        '<em style="color:' + T.col + '">Lv.' + ST.lv + '　' + T.cost + ' 金幣 / 10 分</em></h5>' +
        '<p>' + T.desc + '</p>' +
        '<p class="mc-st">HP ' + ST.hp + '　攻擊 ' + Math.round(ST.atk) + '　射程 ' + ST.range.toFixed(1) +
        '　擊殺 ' + ST.kills + '（再 ' + (KILL_PER_LV - (ST.kills % KILL_PER_LV)) + ' 隻升級）</p>' +
        '<p class="mc-st2">' + meta.name + ' Lv.' + o.skill + ' — ' + meta.desc(o.skill) + '<br>' +
        '武器　' + WEAPON[o.weapon].name + '　防具　' + ARMOR[o.armor].name + '</p>' +
        '<div class="mc-btns">' +
        '<button data-hire="' + id + '"' + (owned || full || !afford ? ' disabled style="opacity:.5"' : '') + '>' +
        (owned ? '已在隊伍' : full ? '隊伍已滿' : afford ? '雇用' : '金幣不足') + '</button>' +
        '<button data-sk="' + id + '"' + (skMax || (p && p.gold < sCost) ? ' disabled style="opacity:.5"' : '') + '>' +
        (skMax ? '技能滿級' : '技能 Lv.' + (o.skill + 1) + '（' + sCost + '）') + '</button>' +
        '<button data-gear="' + id + '|weapon"' + (wMax || (p && p.gold < wNext.cost) ? ' disabled style="opacity:.5"' : '') + '>' +
        (wMax ? '武器滿階' : '換武器（' + wNext.cost + '）') + '</button>' +
        '<button data-gear="' + id + '|armor"' + (aMax || (p && p.gold < aNext.cost) ? ' disabled style="opacity:.5"' : '') + '>' +
        (aMax ? '防具滿階' : '換防具（' + aNext.cost + '）') + '</button>' +
        (owned ? '<button data-fire="' + id + '">解約</button>' : '') +
        '</div></div>';
    }).join('');

    bodyEl.innerHTML = head + cards +
      '<div style="font-size:10.5px;color:#7a8fa8">契約時間照實際時間計算（離線也會走）。隊友的傷害吃屬性剋制，擊殺的經驗與掉落仍歸你。</div>';
  }

  function build() {
    root = document.createElement('div');
    root.id = 'mercPanel';
    root.innerHTML = '<div class="mc-head"><b>傭兵仲介所</b><button class="mc-x">×</button></div><div class="mc-body"></div>';
    document.body.appendChild(root);
    bodyEl = root.querySelector('.mc-body');
    root.querySelector('.mc-x').addEventListener('click', close);
    bodyEl.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.hire) hire(b.dataset.hire);
      else if (b.dataset.fire) dismiss(b.dataset.fire);
      else if (b.dataset.sk) upgradeSkill(b.dataset.sk);
      else if (b.dataset.gear) { const g = b.dataset.gear.split('|'); buyGear(g[0], g[1]); }
      render();
    });
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  function open() {
    css(); paintBtn();
    if (!root) build();
    openS = true; root.classList.add('on'); render();
  }
  function close() { openS = false; if (root) root.classList.remove('on'); }
  function toggle() { if (openS) close(); else open(); }

  function paintBtn() {
    if (!document.getElementById('mercHud')) {
      hudEl = document.createElement('div');
      hudEl.id = 'mercHud';
      document.body.appendChild(hudEl);
    } else hudEl = document.getElementById('mercHud');
    paintHud();
    if (document.getElementById('mercBtn')) return;
    const b = document.createElement('button');
    b.id = 'mercBtn';
    b.title = '傭兵仲介所（Alt+M）';
    b.textContent = '傭';
    document.body.appendChild(b);
    b.addEventListener('click', toggle);
    window.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'm' || e.key === 'M' || e.code === 'KeyM')) {
        e.preventDefault(); e.stopPropagation(); toggle();
      }
    }, true);
  }

  /* ---------------- 啟動 ---------------- */
  window.__MERC__ = {
    open, close, toggle, hire, dismiss,
    upgradeSkill, buyGear, onKill: merckill,
    stats: (t) => stats(t), prog: (t) => JSON.parse(JSON.stringify(P(t))),
    addKills: (t, n) => { const o = P(t); o.kills += n; saveProg(); if (openS) render(); },
    state: () => squad.map((a) => ({ type: a.type, endTs: a.endTs, left: Math.max(0, a.endTs - Date.now()) })),
    count: () => squad.length,
    debug: () => ({
      frames, n: squad.length,
      list: squad.map((a) => ({
        type: a.type, x: +a.pos.x.toFixed(2), z: +a.pos.z.toFixed(2),
        hp: Math.round(a.hp), cd: +a.cd.toFixed(2), dir: a.dir, role: a.role,
        atk: Math.round(a.atk), range: +a.range.toFixed(2),
        tgtD: (function () { const p = PL(); const t = p && p.target; return t ? +Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z).toFixed(2) : -1; })(),
        tgtHp: (function () { const p = PL(); const t = p && p.target; return t ? Math.round(t.hp) : -1; })()
      }))
    }),
    types: TYPES
  };

  function boot() {
    prog = loadProg();
    css(); paintBtn();
    load().slice(0, MAX).forEach((d) => spawn(d.type, d.endTs, true));
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 1400));
  else setTimeout(boot, 1400);
})();
