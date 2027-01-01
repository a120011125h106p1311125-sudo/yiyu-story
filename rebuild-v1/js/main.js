import { VERSION } from "./version.js?v=v1.1.0";
import { loadImage, loadPriority } from "./asset.js?v=v1.1.0";
import { createEntity, setSheet, playerRows, playAct, tickAnim, entities,
         headOffset, poringHop, monsterFrame, removeMapEntities, countEntities } from "./entity.js?v=v1.1.0";
import { WORLD, MAPS, MONSTER_TYPES, NPC_TYPES, RARE_DROP, collide, makeCamera,
         AGGRO_R, inSafeZone, portalAt, dropLabelVisible } from "./scene.js?v=v1.1.0";
import { input, initInput } from "./ui.js?v=v1.1.0";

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
  const items = [...bag.entries()].map(([n, c]) => `${n}×${c}`).join("　");
  $("bag").textContent = items ? `🎒 ${items}` : "🎒 背包是空的";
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
    player.x = arrive.x; player.y = arrive.y;
    input.target = null;
    portalCd = 1.2;
    spawnMap(curMap);
    camera.follow(player);
    syncHud();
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
function killMonster(m) {
  const t = MONSTER_TYPES[m.type];
  m.dead = true; m.respawnT = 6;
  addBag(t.drop.name); // normal drop: auto-pick into bag
  floaters.push({ x: m.x, y: m.y - 130, text: `${t.drop.name} +1`, t: 0, color: "#ffe27a" });
  if (Math.random() < RARE_DROP.chance) // rare: stays on ground, label near only
    dropsByMap[curMap.id].push({ id: dropSeq++, mapId: curMap.id, x: m.x + 26, y: m.y + 14,
                                 icon: RARE_DROP.icon, name: RARE_DROP.name });
  toast(`打倒${t.name}！經驗值 +${t.exp}`);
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
  setTimeout(() => { const t = nearestMonster(215); if (t) hitMonster(t, 16 + Math.floor(Math.random() * 11)); }, 170);
}
function doCast() {
  if (player.dead || player.act === "cast" || switching) return;
  if (player.sp < 10) { toast("SP 不足"); return; }
  player.sp -= 10; syncHud();
  const m = nearestMonster(420);
  if (m) faceToward(player, m.x, m.y);
  playAct(player, "cast");
  setTimeout(() => { const t = nearestMonster(380); if (t) hitMonster(t, 24 + Math.floor(Math.random() * 13)); }, 420);
}
function hurtPlayer(dmg) {
  if (player.dead || player.invulnT > 0) return;
  player.hp -= dmg; player.invulnT = 1;
  floaters.push({ x: player.x, y: player.y - 185, text: String(dmg), t: 0, color: "#ff6b6b" });
  syncHud();
  if (player.hp <= 0) {
    player.dead = true; playAct(player, "death");
    setTimeout(() => { $("revive").hidden = false; }, 1100);
  } else playAct(player, "hurt");
}
$("btnAtk").addEventListener("click", doAttack);
$("btnCast").addEventListener("click", doCast);
$("btnRevive").addEventListener("click", async () => {
  player.hp = player.hpMax; player.sp = player.spMax;
  player.dead = false; player.dir = "down";
  playAct(player, "idle"); $("revive").hidden = true; syncHud();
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
    }));
}
// Tap a visible rare-drop label to pick it up (label only shows when near)
function onTapWorld(wx, wy) {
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
  const busy = ["attack", "cast", "hurt", "death"].includes(player.act);
  let mx = 0, my = 0;
  if (!busy && !player.dead && !switching) {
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
    player.x += mx * 265 * dt;
    player.y += my * 265 * dt;
    player.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? "right" : "left")
                                               : (my > 0 ? "down" : "up");
    if (player.act !== "walk") playAct(player, "walk");
  } else if (player.act === "walk") playAct(player, "idle");
  collide(player, curMap);
  player.invulnT = Math.max(0, player.invulnT - dt);
  player.sp = Math.min(player.spMax, player.sp + dt * 2.5);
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
  camera.follow(player);
  if (DEBUG) $("dbgInfo").textContent =
    `${curMap.id} x=${player.x.toFixed(0)} y=${player.y.toFixed(0)} dir=${player.dir} act=${player.act} f=${player.frame} npc=${countEntities("npc")} mon=${countEntities("monster")} drops=${dropsByMap[curMap.id].length}`;
}

function drawEntity(e) {
  if (!e.visible || (e.kind === "monster" && e.dead)) return;
  const [sx, sy] = camera.toScreen(e.x, e.y);
  const s = camera.scale;
  const scale = (e.displayH / e.cellH) * s;
  const w = e.cellW * scale, h = e.cellH * scale;
  ctx.fillStyle = "rgba(0,0,0,.32)";
  ctx.beginPath();
  ctx.ellipse(sx, sy + 4 * s, (e.kind === "monster" ? 30 : 36) * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();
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
  ctx.fillStyle = "rgba(0,0,0,.28)";
  ctx.beginPath(); ctx.ellipse(sx, sy + 3 * s, 20 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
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
    ctx.drawImage(mapImg, tx, ty, WORLD.w * camera.scale, WORLD.h * camera.scale);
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
    syncHud();
    initInput(cv, camera, onTapWorld);
    camera.follow(player);
    requestAnimationFrame(loop);
    ensureSheet("drops.webp", (img) => { dropsImg = img; });
    // background preload (not first-screen): field + its monsters
    for (const name of ["field.webp", "chick.webp", "rabbit.webp"])
      ensureSheet(name, () => {});
  } catch (err) {
    text.textContent = "載入失敗，請重新整理";
    console.error(err);
  }
})();
