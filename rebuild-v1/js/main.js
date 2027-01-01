import { VERSION } from "./version.js?v=v1.3.0";
import { loadImage, loadPriority } from "./asset.js?v=v1.3.0";
import { createEntity, setSheet, playerRows, playAct, tickAnim, entities,
         headOffset, poringHop, monsterFrame, removeMapEntities, countEntities } from "./entity.js?v=v1.3.0";
import { MAPS, MONSTER_TYPES, NPC_TYPES, RARE_DROP, collide, makeCamera,
         AGGRO_R, inSafeZone, portalAt, dropLabelVisible, sanitizePos } from "./scene.js?v=v1.3.0";
import { input, initInput } from "./ui.js?v=v1.3.0";
import { canMove, INVULN_T, MAX_LEVEL, expNeed, statsForLevel, gainExp,
         SKILL, canUseSkill, skillTargets, POTION, REGEN, rollGold,
         buyPotion, usePotion, SELL_PRICES, sellableItems, sellItem,
         SAVE_KEY, serializeSave, parseSave } from "./progress.js?v=v1.3.0";

const cv = document.getElementById("cv");
const ctx = cv.getContext("2d");
const camera = makeCamera();
document.getElementById("version").textContent = VERSION;
const DEBUG = new URLSearchParams(location.search).has("debug");
const $ = (id) => document.getElementById(id);

function resize() {
  const dpr = Math.min(1, devicePixelRatio || 1);
  cv.width = Math.round(innerWidth * dpr);
  cv.height = Math.round(innerHeight * dpr);
  camera.resize(cv.width, cv.height);
}
addEventListener("resize", resize);
resize();

// --- state: one registry, entities belong to exactly one map ---
const player = createEntity("player", {
  name: "初心者", x: MAPS.town.spawn.x, y: MAPS.town.spawn.y, hp: 120, sp: 60,
  cellW: 320, cellH: 256, foot: 239, displayH: 168, rows: playerRows(),
});
let curMap = MAPS.town;
let mapImg = null;
let switching = false, portalCd = 0;
const sheetCache = new Map(); // img name -> ImageBitmap (loaded once)
const floaters = [];
const bag = new Map();        // item name -> count
const dropsByMap = { town: [], field: [] }; // rare drops stay on their map
let dropSeq = 1, dropsImg = null;
const prog = { level: 1, exp: 0, gold: 0 };
let skillCd = 0, sinceHurt = 99, saveT = 0, pendingTalk = null, dlgNpc = null;
const effects = []; // skill ring visuals
let saved = null;
try { saved = parseSave(localStorage.getItem(SAVE_KEY)); } catch { saved = null; }
if (saved) {
  prog.level = saved.level; prog.exp = saved.exp; prog.gold = saved.gold;
  for (const [k, v] of saved.bag) bag.set(k, v);
  const st = statsForLevel(prog.level);
  player.hpMax = st.hpMax; player.spMax = st.spMax;
  player.hp = saved.hp; player.sp = saved.sp;
  if (saved.mapId === "town") {
    const p = sanitizePos(MAPS.town, saved.x, saved.y);
    player.x = p.x; player.y = p.y;
  }
}
function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, serializeSave({
      level: prog.level, exp: prog.exp, gold: prog.gold, bag,
      mapId: curMap.id, x: player.x, y: player.y, hp: player.hp, sp: player.sp }));
  } catch { /* storage unavailable: game continues unsaved */ }
}
addEventListener("visibilitychange", () => { if (document.hidden) saveGame(); });

function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 1800);
}
function syncHud() {
  $("hpFill").style.transform = `scaleX(${Math.max(0, player.hp) / player.hpMax})`;
  $("spFill").style.transform = `scaleX(${Math.max(0, player.sp) / player.spMax})`;
  $("hpText").textContent = `${Math.max(0, Math.ceil(player.hp))} / ${player.hpMax}`;
  $("spText").textContent = `${Math.floor(player.sp)} / ${player.spMax}`;
  $("mapName").textContent = curMap.name;
  $("lvText").textContent = `Lv.${prog.level}`;
  const need = prog.level >= MAX_LEVEL ? 0 : expNeed(prog.level);
  $("expFill").style.transform = `scaleX(${need ? prog.exp / need : 1})`;
  $("expText").textContent = need ? `EXP ${prog.exp} / ${need}` : "EXP MAX";
  const items = [...bag.entries()].map(([n, c]) => `${n}×${c}`).join("　");
  $("bag").textContent = `🪙 ${prog.gold}　🎒 ${items || "背包是空的"}`;
  $("potionCount").textContent = `×${bag.get(POTION.name) || 0}`;
  const cd = Math.ceil(skillCd);
  const btn = $("btnCast");
  const label = cd > 0 ? `${SKILL.name} ${cd}` : SKILL.name;
  if (btn.textContent !== label) btn.textContent = label;
  btn.classList.toggle("cd", cd > 0 || player.sp < SKILL.sp);
}
function ensureSheet(imgName, apply) {
  if (sheetCache.has(imgName)) { apply(sheetCache.get(imgName)); return; }
  loadImage(`assets/${imgName}?v=${VERSION}`).then((img) => {
    sheetCache.set(imgName, img); apply(img);
  }).catch(() => {});
}
// Spawn only the current map's NPCs/monsters (unique keys, registry dedupe);
// entities stay hidden until their real sheet arrives.
function spawnMap(map) {
  for (const n of map.npcs) {
    const e = createEntity("npc", {
      key: n.key, mapId: map.id, type: n.type, name: n.name, x: n.x, y: n.y,
      hp: 999, cellW: 256, cellH: 256, foot: 239, displayH: 168,
      rows: { down: { idle: [0, 4, 3] } },
    });
    ensureSheet(NPC_TYPES[n.type].img, (img) => { if (entities.has(e.id)) setSheet(e, img); });
  }
  for (const m of map.monsters) {
    const t = MONSTER_TYPES[m.type];
    const e = createEntity("monster", {
      key: m.key, mapId: map.id, type: m.type, name: t.name, x: m.x, y: m.y,
      home: { x: m.x, y: m.y }, hp: t.hp, headOffs: t.headOffs,
      cellW: 256, cellH: 192, foot: 175, displayH: 96,
      rows: { down: { idle: [0, t.headOffs.length, 4] } },
    });
    e.aggroT = 4;
    ensureSheet(t.img, (img) => { if (entities.has(e.id)) setSheet(e, img); });
  }
}
const monsters = () => [...entities.values()].filter((e) => e.kind === "monster");

// Map switch: load target art first (real progress, current map stays drawn
// behind the overlay, never black), then despawn old map + spawn new map.
async function switchMap(toId, arrive) {
  if (switching) return;
  switching = true;
  const target = MAPS[toId];
  const fill = $("loadFill"), text = $("loadText");
  try {
    if (!sheetCache.has(target.img)) {
      $("loading").hidden = false;
      let shown = 0;
      const img = await loadImage(`assets/${target.img}?v=${VERSION}`, (got, total) => {
        if (total) shown = Math.max(shown, Math.min(1, got / total));
        fill.style.width = `${Math.round(shown * 100)}%`;
        text.textContent = `前往${target.name} ${Math.round(shown * 100)}%`;
      });
      sheetCache.set(target.img, img);
      fill.style.width = "100%";
      text.textContent = `前往${target.name} 100%`;
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 100)));
      $("loading").hidden = true;
    }
    removeMapEntities(curMap.id);
    floaters.length = 0;
    curMap = target;
    mapImg = sheetCache.get(target.img);
    const ap = sanitizePos(curMap, arrive.x, arrive.y);
    player.x = ap.x; player.y = ap.y;
    input.target = null;
    portalCd = 1.2;
    spawnMap(curMap);
    camera.follow(player, curMap);
    syncHud();
    saveGame();
    toast(curMap.name);
  } catch (err) {
    $("loading").hidden = true;
    toast("切圖失敗，請再試一次");
    console.error(err);
  }
  switching = false;
}

function faceToward(e, tx, ty) {
  const dx = tx - e.x, dy = ty - e.y;
  e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
}
function nearestMonster(range) {
  let best = null, bd = range;
  for (const m of monsters()) {
    if (m.dead) continue;
    const d = Math.hypot(m.x - player.x, m.y - player.y);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}
function addBag(name) { bag.set(name, (bag.get(name) || 0) + 1); syncHud(); }
function applyLevelUps(gained) {
  if (!gained) return;
  const st = statsForLevel(prog.level);
  player.hpMax = st.hpMax; player.spMax = st.spMax;
  player.hp = player.hpMax; player.sp = player.spMax; // level up: full restore
  floaters.push({ x: player.x, y: player.y - 215, text: "LEVEL UP!", t: 0, color: "#ffd34d" });
  toast(`升級！Lv.${prog.level}　HP/SP 全回復`);
}
function killMonster(m) {
  const t = MONSTER_TYPES[m.type];
  m.dead = true; m.respawnT = 6;
  addBag(t.drop.name); // normal drop: auto-pick into bag
  const gold = rollGold(t.gold);
  prog.gold += gold;
  floaters.push({ x: m.x, y: m.y - 130, text: `${t.drop.name} +1`, t: 0, color: "#ffe27a" });
  floaters.push({ x: m.x, y: m.y - 100, text: `金幣 +${gold}`, t: 0, color: "#ffd34d" });
  if (Math.random() < RARE_DROP.chance) // rare: stays on ground, label near only
    dropsByMap[curMap.id].push({ id: dropSeq++, mapId: curMap.id, x: m.x + 26, y: m.y + 14,
                                 icon: RARE_DROP.icon, name: RARE_DROP.name });
  const gained = gainExp(prog, t.exp);
  if (gained) applyLevelUps(gained);
  else toast(`打倒${t.name}！經驗值 +${t.exp}`);
  syncHud(); saveGame();
}
function hitMonster(m, dmg) {
  if (!m || m.dead || !entities.has(m.id)) return;
  m.hp -= dmg; m.flashT = 0.15;
  floaters.push({ x: m.x, y: m.y - 110, text: String(dmg), t: 0, color: "#fff" });
  if (m.hp <= 0) killMonster(m);
}
function doAttack() {
  if (player.dead || player.act === "attack" || switching) return;
  const m = nearestMonster(300);
  if (m) faceToward(player, m.x, m.y);
  playAct(player, "attack");
  setTimeout(() => { const t = nearestMonster(215); if (t) hitMonster(t, 16 + statsForLevel(prog.level).atkBonus + Math.floor(Math.random() * 11)); }, 170);
}
function doCast() { // 旋風斬: AoE around player, cast anim 6 frames
  if (player.dead || player.act === "cast" || switching || dlgNpc) return;
  if (skillCd > 0) { toast(`${SKILL.name} 冷卻中 ${Math.ceil(skillCd)} 秒`); return; }
  if (!canUseSkill(player.sp, skillCd)) { toast("SP 不足"); return; }
  player.sp -= SKILL.sp; skillCd = SKILL.cd; syncHud();
  const m = nearestMonster(420);
  if (m) faceToward(player, m.x, m.y);
  playAct(player, "cast");
  setTimeout(() => {
    effects.push({ x: player.x, y: player.y, t: 0 });
    for (const t of skillTargets(player.x, player.y, monsters()))
      hitMonster(t, SKILL.dmg[0] + statsForLevel(prog.level).atkBonus +
                    Math.floor(Math.random() * (SKILL.dmg[1] - SKILL.dmg[0] + 1)));
  }, 420);
}
function hurtPlayer(dmg) {
  if (player.dead || player.invulnT > 0) return;
  player.hp -= dmg; player.invulnT = INVULN_T; sinceHurt = 0;
  floaters.push({ x: player.x, y: player.y - 185, text: String(dmg), t: 0, color: "#ff6b6b" });
  syncHud();
  if (player.hp <= 0) {
    player.dead = true; playAct(player, "death");
    setTimeout(() => { $("revive").hidden = false; }, 1100);
  } else playAct(player, "hurt");
}
$("btnPotion").addEventListener("click", () => {
  const r = usePotion({ gold: prog.gold, bag }, player);
  if (!r.ok) { toast(r.reason); return; }
  floaters.push({ x: player.x, y: player.y - 195, text: `+${r.healed}`, t: 0, color: "#7dff8a" });
  syncHud(); saveGame();
});
const NPC_LINES = {
  guard: "洛德拉城很安全。中央廣場往南過橋就是城門傳送光圈，可以去洛德拉南郊；那邊的怪會圍攻，記得帶紅藥水、被圍就跑出來。",
  resident: "歡迎光臨小葵的攤位！可以跟我買紅藥水（回復 60 HP），打怪掉的東西也能賣給我換金幣喔。",
  merchant: "我是商人阿金！紅藥水有賣，背包裡的掉落物我也收，星輝卡片可是高價收購喔。",
  blacksmith: "我是鐵匠巴魯，這座鍛造坊是我的。裝備打造還在準備中，先去南郊練練身手吧。",
  residentMale: "中央廣場變大了，教堂、旅店、市場、鍛造坊都在周邊，慢慢逛吧。",
};
const SHOP_TYPES = new Set(["resident", "merchant"]);
let pendingSell = null; // item name awaiting sell confirmation
function renderSellList() {
  const box = $("dlgSell");
  box.innerHTML = "";
  const items = sellableItems(bag);
  if (!items.length) {
    box.innerHTML = '<div class="sell-empty">背包沒有可賣的物品</div>';
    return;
  }
  for (const it of items) {
    const row = document.createElement("div");
    row.className = "sell-row";
    const rare = it.name === RARE_DROP.name;
    row.innerHTML = `<span>${it.name} ×${it.count}</span><span class="sell-price">${it.price} 金幣</span>`;
    const btn = document.createElement("button");
    if (pendingSell === it.name) {
      btn.textContent = rare ? "⚠ 確認賣出稀有卡片？" : "確認賣出？";
      btn.className = "sell-confirm";
      btn.addEventListener("click", () => {
        const state = { gold: prog.gold, bag };
        const r = sellItem(state, it.name);
        prog.gold = state.gold; pendingSell = null;
        $("dlgInfo").textContent = r.ok
          ? `賣出${it.name}，金幣 +${r.price}（你有 ${prog.gold}）` : r.reason;
        if (r.ok) { syncHud(); saveGame(); }
        renderSellList();
      });
      const cancel = document.createElement("button");
      cancel.textContent = "取消";
      cancel.addEventListener("click", () => { pendingSell = null; renderSellList(); });
      row.append(btn, cancel);
    } else {
      btn.textContent = "賣出";
      btn.addEventListener("click", () => { pendingSell = it.name; renderSellList(); });
      row.append(btn);
    }
    box.append(row);
  }
}
function openDialog(npc) {
  dlgNpc = npc; input.target = null; pendingTalk = null;
  faceToward(player, npc.x, npc.y);
  $("dlgName").textContent = npc.name;
  $("dlgText").textContent = NPC_LINES[npc.type] || "你好！";
  const isShop = SHOP_TYPES.has(npc.type);
  $("dlgShop").hidden = !isShop;
  $("dlgSellWrap").hidden = !isShop;
  pendingSell = null;
  if (isShop) renderSellList();
  $("dlgInfo").textContent = isShop
    ? `你的金幣 ${prog.gold}　紅藥水 ×${bag.get(POTION.name) || 0}` : "";
  $("dialog").hidden = false;
}
function closeDialog() { dlgNpc = null; $("dialog").hidden = true; }
$("btnDlgClose").addEventListener("click", closeDialog);
$("btnBuy").addEventListener("click", () => {
  const state = { gold: prog.gold, bag };
  const r = buyPotion(state);
  prog.gold = state.gold;
  $("dlgInfo").textContent = r.ok
    ? `買到紅藥水！你的金幣 ${prog.gold}　紅藥水 ×${bag.get(POTION.name) || 0}`
    : `${r.reason}（紅藥水 ${POTION.price} 金幣，你有 ${prog.gold}）`;
  if (r.ok) { syncHud(); saveGame(); renderSellList(); }
});
$("btnAtk").addEventListener("click", doAttack);
$("btnCast").addEventListener("click", doCast);
$("btnRevive").addEventListener("click", async () => {
  player.hp = player.hpMax; player.sp = player.spMax;
  player.dead = false; player.dir = "down";
  playAct(player, "idle"); $("revive").hidden = true; syncHud(); saveGame();
  if (curMap.id !== "town") await switchMap("town", MAPS.town.spawn);
  else { player.x = MAPS.town.spawn.x; player.y = MAPS.town.spawn.y; }
  for (const m of monsters()) { m.x = m.home.x; m.y = m.home.y; m.aggroT = 3; }
});
if (DEBUG) {
  $("debug").hidden = false;
  document.querySelectorAll("#debug button").forEach((b) =>
    b.addEventListener("click", () => {
      const a = b.dataset.act;
      if (a === "attack") doAttack();
      else if (a === "cast") doCast();
      else if (a === "hurt") { player.invulnT = 0; hurtPlayer(8); }
      else if (a === "death") { player.invulnT = 0; hurtPlayer(9999); }
      else if (a === "exp") { applyLevelUps(gainExp(prog, 50)); syncHud(); saveGame(); }
      else if (a === "clearsave") {
        try { localStorage.removeItem(SAVE_KEY); } catch {}
        toast("存檔已清除（重新整理生效）");
      }
    }));
}
// Tap a visible rare-drop label to pick it up (label only shows when near)
function onTapWorld(wx, wy) {
  for (const e of entities.values()) {
    if (e.kind !== "npc" || !e.visible) continue;
    if (Math.hypot(e.x - wx, e.y - 80 - wy) < 100) {
      if (Math.hypot(e.x - player.x, e.y - player.y) <= 300) openDialog(e);
      else { pendingTalk = e.key; input.target = { x: e.x, y: e.y + 60 }; }
      return;
    }
  }
  const drops = dropsByMap[curMap.id];
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    const pd = Math.hypot(d.x - player.x, d.y - player.y);
    if (dropLabelVisible(pd) && Math.hypot(d.x - wx, d.y - 46 - wy) < 95) {
      if (pd <= 300) {
        drops.splice(i, 1);
        addBag(d.name);
        floaters.push({ x: d.x, y: d.y - 80, text: `${d.name} +1`, t: 0, color: "#ffd34d" });
        toast(`撿到${d.name}！`);
        input.target = null;
      } else input.target = { x: d.x, y: d.y };
      return;
    }
  }
}

function update(dt) {
  portalCd = Math.max(0, portalCd - dt);
  skillCd = Math.max(0, skillCd - dt);
  sinceHurt += dt;
  saveT += dt;
  if (saveT > 5) { saveT = 0; saveGame(); }
  if (pendingTalk) {
    const npc = [...entities.values()].find((e) => e.key === pendingTalk);
    if (!npc) pendingTalk = null;
    else if (Math.hypot(npc.x - player.x, npc.y - player.y) <= 240) openDialog(npc);
  }
  let mx = 0, my = 0;
  if (!dlgNpc && canMove(player.act, player.actT, player.dead, switching)) {
    if (input.x || input.y) { mx = input.x; my = input.y; }
    else if (input.target) {
      const dx = input.target.x - player.x, dy = input.target.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d < 8) input.target = null;
      else if (Math.abs(dx) < 4) { mx = 0; my = Math.sign(dy); }
      else if (Math.abs(dy) < 4) { mx = Math.sign(dx); my = 0; }
      else { mx = dx / d; my = dy / d; }
    }
  }
  if (mx || my) {
    player.x += mx * 265 * dt; collide(player, curMap);
    player.y += my * 265 * dt; collide(player, curMap);
    player.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? "right" : "left")
                                               : (my > 0 ? "down" : "up");
    // hurt animation stays visible while escaping; walk takes over after it
    if (player.act !== "walk" && player.act !== "hurt") playAct(player, "walk");
  } else if (player.act === "walk") playAct(player, "idle");
  collide(player, curMap);
  player.invulnT = Math.max(0, player.invulnT - dt);
  if (!player.dead) {
    player.sp = Math.min(player.spMax, player.sp + dt * REGEN.sp);
    if (sinceHurt > REGEN.hpDelay)
      player.hp = Math.min(player.hpMax, player.hp + dt * REGEN.hp);
  }
  for (let i = effects.length - 1; i >= 0; i--) {
    effects[i].t += dt;
    if (effects[i].t > 0.45) effects.splice(i, 1);
  }
  syncHud();

  if (!player.dead && !switching && portalCd <= 0) {
    const p = portalAt(curMap, player.x, player.y);
    if (p) switchMap(p.to, p.arrive);
  }

  const safe = inSafeZone(player.x, player.y, curMap);
  for (const m of monsters()) {
    const t = MONSTER_TYPES[m.type];
    if (m.dead) {
      m.respawnT -= dt;
      if (m.respawnT <= 0) {
        m.dead = false; m.hp = m.hpMax;
        m.x = m.home.x; m.y = m.home.y; m.aggroT = 3;
      }
      continue;
    }
    m.hopT += dt;
    m.aggroT = Math.max(0, m.aggroT - dt);
    const dx = player.x - m.x, dy = player.y - m.y;
    const d = Math.hypot(dx, dy);
    const hop = poringHop(m.hopT);
    const leash = Math.hypot(m.home.x - m.x, m.home.y - m.y) > 560;
    if (!player.dead && !safe && !leash && m.aggroT <= 0 && d < AGGRO_R && d > 78) {
      m.x += (dx / d) * t.speed * hop * dt;
      m.y += (dy / d) * t.speed * hop * dt;
      collide(m, curMap);
    } else if (safe || player.dead || leash || d >= AGGRO_R) {
      const hx = m.home.x - m.x, hy = m.home.y - m.y;
      const hd = Math.hypot(hx, hy);
      if (hd > 12) {
        m.x += (hx / hd) * t.speed * hop * dt;
        m.y += (hy / hd) * t.speed * hop * dt;
        collide(m, curMap);
      }
    }
    if (d <= 82 && !player.dead && !safe && m.aggroT <= 0)
      hurtPlayer(t.dmg[0] + Math.floor(Math.random() * (t.dmg[1] - t.dmg[0] + 1)));
  }
  for (const e of entities.values()) {
    tickAnim(e, dt);
    if (e.kind === "monster") e.frame = monsterFrame(e.hopT, e.headOffs.length);
    e.flashT = Math.max(0, e.flashT - dt);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    floaters[i].t += dt; floaters[i].y -= 55 * dt;
    if (floaters[i].t > 0.9) floaters.splice(i, 1);
  }
  camera.follow(player, curMap);
  if (DEBUG) $("dbgInfo").textContent =
    `${curMap.id} x=${player.x.toFixed(0)} y=${player.y.toFixed(0)} dir=${player.dir} act=${player.act} f=${player.frame} npc=${countEntities("npc")} mon=${countEntities("monster")} drops=${dropsByMap[curMap.id].length}`;
}

function softShadow(sx, sy, rx, ry) {
  ctx.save();
  ctx.translate(sx, sy); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.25, 0, 0, rx);
  g.addColorStop(0, "rgba(0,0,0,.18)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawEntity(e) {
  if (!e.visible || (e.kind === "monster" && e.dead)) return;
  const [sx, sy] = camera.toScreen(e.x, e.y);
  const s = camera.scale;
  const scale = (e.displayH / e.cellH) * s;
  const w = e.cellW * scale, h = e.cellH * scale;
  softShadow(sx, sy + 4 * s, (e.kind === "monster" ? 30 : 36) * s, 9 * s);
  const spec = e.rows[e.dir]?.[e.act] || e.rows.down.idle;
  let hopY = 0;
  if (e.kind === "monster") hopY = -poringHop(e.hopT) * MONSTER_TYPES[e.type].hopAmp * s;
  let shakeX = 0;
  if (e.kind === "player" && e.act === "hurt" && !e.dead)
    shakeX = Math.sin(e.actT * 55) * 4 * s * Math.max(0, 1 - e.actT / 0.72);
  ctx.save();
  if (e.flashT > 0) ctx.filter = "brightness(2.2) saturate(.4)";
  if (e.kind === "player" && e.act === "hurt" && !e.dead)
    ctx.filter = "brightness(1.6) saturate(2) hue-rotate(-18deg)";
  else if (e.kind === "player" && e.invulnT > 0 && !e.dead)
    ctx.globalAlpha = 0.82 + 0.18 * Math.sin(performance.now() / 45);
  ctx.drawImage(e.sheet, e.frame * e.cellW, spec[0] * e.cellH, e.cellW, e.cellH,
                sx - w / 2 + shakeX, sy - e.foot * scale + hopY, w, h);
  ctx.restore();
  const headY = sy - headOffset(e) * s + hopY;
  ctx.font = `800 ${Math.round(17 * s)}px "PingFang TC","Microsoft JhengHei",sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = 4 * s; ctx.strokeStyle = "rgba(0,0,0,.55)";
  ctx.strokeText(e.name, sx, headY - 26 * s);
  ctx.fillStyle = e.kind === "monster" ? "#ffd9d9" : "#ffffff";
  ctx.fillText(e.name, sx, headY - 26 * s);
  const bw = 74 * s, bh = 8 * s, bx = sx - bw / 2;
  const bar = (y, frac, color) => {
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(bx - 1, y - 1, bw + 2, bh + 2);
    ctx.fillStyle = color; ctx.fillRect(bx, y, bw * Math.max(0, Math.min(1, frac)), bh);
  };
  bar(headY - 20 * s, e.hp / e.hpMax, e.kind === "monster" ? "#ff5a5a" : "#4ade5a");
  if (e.kind === "player") bar(headY - 10 * s, e.sp / e.spMax, "#4aa8ff");
}

function drawDrop(d) {
  const [sx, sy] = camera.toScreen(d.x, d.y);
  const s = camera.scale;
  const bob = Math.sin(performance.now() / 300 + d.id) * 3 * s;
  softShadow(sx, sy + 3 * s, 20 * s, 6 * s);
  if (dropsImg)
    ctx.drawImage(dropsImg, d.icon * 128, 0, 128, 128, sx - 26 * s, sy - 52 * s + bob, 52 * s, 52 * s);
  const pd = Math.hypot(d.x - player.x, d.y - player.y);
  if (dropLabelVisible(pd)) { // near: label; far: hidden
    ctx.font = `800 ${Math.round(15 * s)}px "PingFang TC","Microsoft JhengHei",sans-serif`;
    ctx.textAlign = "center";
    const tw = ctx.measureText(d.name).width + 18 * s;
    ctx.fillStyle = "rgba(60,40,0,.72)";
    ctx.beginPath(); ctx.roundRect(sx - tw / 2, sy - 88 * s + bob, tw, 24 * s, 8 * s); ctx.fill();
    ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = 1.5 * s; ctx.stroke();
    ctx.fillStyle = "#ffe9a8";
    ctx.fillText(d.name, sx, sy - 71 * s + bob);
  }
}

function draw() {
  ctx.fillStyle = "#79a85e";
  ctx.fillRect(0, 0, cv.width, cv.height);
  if (mapImg) {
    const [tx, ty] = camera.toScreen(0, 0);
    ctx.drawImage(mapImg, tx, ty, curMap.w * camera.scale, curMap.h * camera.scale);
  }
  // portal glow + destination label
  const p = curMap.portal;
  const [px, py] = camera.toScreen(p.x, p.y);
  const s = camera.scale;
  const pulse = 0.55 + 0.25 * Math.sin(performance.now() / 350);
  ctx.fillStyle = `rgba(90,180,255,${pulse * 0.5})`;
  ctx.beginPath(); ctx.ellipse(px, py, p.r * s, p.r * 0.42 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(190,230,255,${pulse})`; ctx.lineWidth = 3 * s; ctx.stroke();
  ctx.font = `800 ${Math.round(16 * s)}px "PingFang TC","Microsoft JhengHei",sans-serif`;
  ctx.textAlign = "center"; ctx.lineWidth = 4 * s; ctx.strokeStyle = "rgba(0,0,0,.55)";
  const dest = `→ ${MAPS[p.to].name}`;
  ctx.strokeText(dest, px, py - p.r * 0.42 * s - 10 * s);
  ctx.fillStyle = "#dff2ff"; ctx.fillText(dest, px, py - p.r * 0.42 * s - 10 * s);

  for (const fx of effects) {
    const [fx2, fy2] = camera.toScreen(fx.x, fx.y);
    const r = SKILL.radius * s * Math.min(1, fx.t / 0.3);
    ctx.strokeStyle = `rgba(140,220,255,${0.85 * (1 - fx.t / 0.45)})`;
    ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.ellipse(fx2, fy2, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const sorted = [...entities.values()].sort((a, b) => a.y - b.y);
  for (const d of dropsByMap[curMap.id]) drawDrop(d);
  for (const e of sorted) drawEntity(e);
  ctx.textAlign = "center";
  for (const f of floaters) {
    const [sx, sy] = camera.toScreen(f.x, f.y);
    ctx.font = `900 ${Math.round(24 * camera.scale)}px sans-serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,0,0,.6)";
    ctx.strokeText(f.text, sx, sy);
    ctx.fillStyle = f.color; ctx.fillText(f.text, sx, sy);
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

// Boot: town + player sheet gate entry (first screen unchanged); everything
// else streams after entry, field art preloaded in background for switching.
(async () => {
  const fill = $("loadFill"), text = $("loadText");
  try {
    let shown = 0;
    const townUrl = `assets/town.webp?v=${VERSION}`;
    const noviceUrl = `assets/novice.webp?v=${VERSION}`;
    const imgs = await loadPriority([townUrl, noviceUrl], (p) => {
      shown = Math.max(shown, Math.min(1, p));
      fill.style.width = `${Math.round(shown * 100)}%`;
      text.textContent = `載入中 ${Math.round(shown * 100)}%`;
    });
    fill.style.width = "100%";
    text.textContent = "載入中 100%";
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 120)));
    sheetCache.set("town.webp", imgs[townUrl]);
    mapImg = imgs[townUrl];
    setSheet(player, imgs[noviceUrl]);
    $("loading").hidden = true;
    $("hud").hidden = false;
    spawnMap(curMap);
    collide(player, curMap);
    syncHud();
    initInput(cv, camera, onTapWorld);
    camera.follow(player, curMap);
    requestAnimationFrame(loop);
    if (saved && saved.mapId === "field")
      switchMap("field", { x: saved.x, y: saved.y }); // progress overlay, no black screen
    else if (saved) toast(`歡迎回來！Lv.${prog.level}`);
    // potion icon: lazy after entry, not part of the first screen
    $("potionIcon").src = `assets/potion.webp?v=${VERSION}`;
    $("dlgPotionIcon").src = `assets/potion.webp?v=${VERSION}`;
    ensureSheet("drops.webp", (img) => { dropsImg = img; });
    // background preload (not first-screen): field + its monsters
    for (const name of ["field.webp", "chick.webp", "rabbit.webp"])
      ensureSheet(name, () => {});
  } catch (err) {
    text.textContent = "載入失敗，請重新整理";
    console.error(err);
  }
})();
