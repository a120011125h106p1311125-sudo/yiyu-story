import { VERSION } from "./version.js?v=v1.0.2";
import { loadImage, loadPriority } from "./asset.js?v=v1.0.2";
import { createEntity, setSheet, playerRows, playAct, tickAnim, entities, headOffset, poringHop, poringFrame } from "./entity.js?v=v1.0.2";
import { WORLD, collide, makeCamera, SPAWN, PORING_HOME, AGGRO_R, inSafeZone } from "./scene.js?v=v1.0.2";
import { input, initInput } from "./ui.js?v=v1.0.2";

const cv = document.getElementById("cv");
const ctx = cv.getContext("2d");
const camera = makeCamera();
document.getElementById("version").textContent = VERSION;
const DEBUG = new URLSearchParams(location.search).has("debug");

function resize() {
  const dpr = Math.min(1, devicePixelRatio || 1); // DPR cap 1 for mobile perf
  cv.width = Math.round(innerWidth * dpr);
  cv.height = Math.round(innerHeight * dpr);
  camera.resize(cv.width, cv.height);
}
addEventListener("resize", resize);
resize();

// --- entities (single factory, single state source) ---
const player = createEntity("player", {
  name: "初心者", x: SPAWN.x, y: SPAWN.y, hp: 120, sp: 60,
  cellW: 320, cellH: 256, foot: 239, displayH: 168, rows: playerRows(),
});
const guard = createEntity("npc", {
  name: "普隆德拉守衛", x: 720, y: 820, hp: 999,
  cellW: 256, cellH: 256, foot: 239, displayH: 168,
  rows: { down: { idle: [0, 4, 3] } },
});
const poring = createEntity("monster", {
  name: "波利", x: PORING_HOME.x, y: PORING_HOME.y, hp: 60,
  cellW: 256, cellH: 192, foot: 175, displayH: 96,
  rows: { down: { idle: [0, 2, 2.2] } },
});
let townImg = null;
const floaters = []; // damage numbers

const $ = (id) => document.getElementById(id);
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 1600);
}
function syncHud() {
  $("hpFill").style.transform = `scaleX(${Math.max(0, player.hp) / player.hpMax})`;
  $("spFill").style.transform = `scaleX(${Math.max(0, player.sp) / player.spMax})`;
  $("hpText").textContent = `${Math.max(0, Math.ceil(player.hp))} / ${player.hpMax}`;
  $("spText").textContent = `${Math.floor(player.sp)} / ${player.spMax}`;
}

const DIRS = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
function faceToward(e, tx, ty) {
  const dx = tx - e.x, dy = ty - e.y;
  e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
}
function hitPoring(dmg) {
  if (poring.dead) return;
  poring.hp -= dmg; poring.flashT = 0.15;
  floaters.push({ x: poring.x, y: poring.y - 110, text: String(dmg), t: 0, color: "#fff" });
  if (poring.hp <= 0) {
    poring.dead = true; poring.respawnT = 5;
    toast("打倒波利！經驗值 +12");
  }
}
function doAttack() {
  if (player.dead || player.act === "attack") return;
  if (!poring.dead && Math.hypot(poring.x - player.x, poring.y - player.y) < 300)
    faceToward(player, poring.x, poring.y);
  playAct(player, "attack");
  setTimeout(() => {
    if (!poring.dead && Math.hypot(poring.x - player.x, poring.y - player.y) < 215)
      hitPoring(16 + Math.floor(Math.random() * 11));
  }, 170);
}
function doCast() {
  if (player.dead || player.act === "cast") return;
  if (player.sp < 10) { toast("SP 不足"); return; }
  player.sp -= 10; syncHud();
  if (!poring.dead && Math.hypot(poring.x - player.x, poring.y - player.y) < 420)
    faceToward(player, poring.x, poring.y);
  playAct(player, "cast");
  setTimeout(() => {
    if (!poring.dead && Math.hypot(poring.x - player.x, poring.y - player.y) < 380)
      hitPoring(24 + Math.floor(Math.random() * 13));
  }, 420);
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
$("btnRevive").addEventListener("click", () => {
  player.hp = player.hpMax; player.sp = player.spMax;
  player.x = SPAWN.x; player.y = SPAWN.y; player.dead = false; player.dir = "down";
  poring.x = PORING_HOME.x; poring.y = PORING_HOME.y; poring.aggroT = 3;
  playAct(player, "idle"); $("revive").hidden = true; syncHud();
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

function update(dt) {
  // player movement (locked while acting / dead)
  const busy = ["attack", "cast", "hurt", "death"].includes(player.act);
  let mx = 0, my = 0;
  if (!busy && !player.dead) {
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
    const speed = 265;
    player.x += mx * speed * dt;
    player.y += my * speed * dt;
    player.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? "right" : "left")
                                               : (my > 0 ? "down" : "up");
    if (player.act !== "walk") playAct(player, "walk");
  } else if (player.act === "walk") playAct(player, "idle");
  collide(player);
  player.invulnT = Math.max(0, player.invulnT - dt);
  player.sp = Math.min(player.spMax, player.sp + dt * 2.5);
  syncHud();

  // poring: hop toward player when near, bump = hurt
  if (poring.dead) {
    poring.respawnT -= dt;
    if (poring.respawnT <= 0) {
      poring.dead = false; poring.hp = poring.hpMax;
      poring.x = PORING_HOME.x; poring.y = PORING_HOME.y; poring.aggroT = 3;
    }
  } else {
    poring.hopT += dt;
    poring.aggroT = Math.max(0, poring.aggroT - dt);
    const dx = player.x - poring.x, dy = player.y - poring.y;
    const d = Math.hypot(dx, dy);
    const safe = inSafeZone(player.x, player.y);
    const hop = poringHop(poring.hopT);
    if (!player.dead && !safe && poring.aggroT <= 0 && d < AGGRO_R && d > 78) {
      poring.x += (dx / d) * 95 * hop * dt;
      poring.y += (dy / d) * 95 * hop * dt;
      collide(poring);
    } else if (safe || player.dead) {
      // player in safe zone / dead: hop back home, never camp the spawn
      const hx = PORING_HOME.x - poring.x, hy = PORING_HOME.y - poring.y;
      const hd = Math.hypot(hx, hy);
      if (hd > 12) {
        poring.x += (hx / hd) * 95 * hop * dt;
        poring.y += (hy / hd) * 95 * hop * dt;
        collide(poring);
      }
    }
    if (d <= 82 && !player.dead && !safe && poring.aggroT <= 0)
      hurtPlayer(6 + Math.floor(Math.random() * 5));
  }
  for (const e of entities.values()) {
    tickAnim(e, dt);
    if (e.kind === "monster") e.frame = poringFrame(e.hopT);
    e.flashT = Math.max(0, e.flashT - dt);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    floaters[i].t += dt; floaters[i].y -= 55 * dt;
    if (floaters[i].t > 0.9) floaters.splice(i, 1);
  }
  camera.follow(player);
  if (DEBUG) $("dbgInfo").textContent =
    `x=${player.x.toFixed(0)} y=${player.y.toFixed(0)} dir=${player.dir} act=${player.act} f=${player.frame}`;
}

function drawEntity(e) {
  if (!e.visible || (e.kind === "monster" && e.dead)) return;
  const [sx, sy] = camera.toScreen(e.x, e.y);
  const s = camera.scale;
  const scale = (e.displayH / e.cellH) * s;
  const w = e.cellW * scale, h = e.cellH * scale;
  // soft shadow ellipse at feet
  ctx.fillStyle = "rgba(0,0,0,.32)";
  ctx.beginPath();
  ctx.ellipse(sx, sy + 4 * s, (e.kind === "monster" ? 30 : 36) * s, 9 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  const spec = e.rows[e.dir]?.[e.act] || e.rows.down.idle;
  const row = spec[0];
  let hopY = 0;
  if (e.kind === "monster") hopY = -poringHop(e.hopT) * 16 * s;
  let shakeX = 0;
  if (e.kind === "player" && e.act === "hurt" && !e.dead)
    shakeX = Math.sin(e.actT * 55) * 4 * s * Math.max(0, 1 - e.actT / 0.72);
  ctx.save();
  if (e.flashT > 0) ctx.filter = "brightness(2.2) saturate(.4)";
  if (e.kind === "player" && e.act === "hurt" && !e.dead)
    ctx.filter = "brightness(1.6) saturate(2) hue-rotate(-18deg)";
  else if (e.kind === "player" && e.invulnT > 0 && !e.dead)
    ctx.globalAlpha = 0.82 + 0.18 * Math.sin(performance.now() / 45);
  ctx.drawImage(e.sheet, e.frame * e.cellW, row * e.cellH, e.cellW, e.cellH,
                sx - w / 2 + shakeX, sy - e.foot * scale + hopY, w, h);
  ctx.restore();
  // nameplate, centered above head
  const headY = sy - headOffset(e) * s + hopY;
  ctx.font = `800 ${Math.round(17 * s)}px "PingFang TC","Microsoft JhengHei",sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = 4 * s; ctx.strokeStyle = "rgba(0,0,0,.55)";
  const label = e.kind === "player" ? `${e.name}` : e.name;
  ctx.strokeText(label, sx, headY - 26 * s);
  ctx.fillStyle = e.kind === "monster" ? "#ffd9d9" : "#ffffff";
  ctx.fillText(label, sx, headY - 26 * s);
  // HP/SP bars
  const bw = 74 * s, bh = 8 * s, bx = sx - bw / 2;
  const bar = (y, frac, color) => {
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(bx - 1, y - 1, bw + 2, bh + 2);
    ctx.fillStyle = color; ctx.fillRect(bx, y, bw * Math.max(0, Math.min(1, frac)), bh);
  };
  bar(headY - 20 * s, e.hp / e.hpMax, e.kind === "monster" ? "#ff5a5a" : "#4ade5a");
  if (e.kind === "player") bar(headY - 10 * s, e.sp / e.spMax, "#4aa8ff");
}

function draw() {
  ctx.fillStyle = "#79a85e";
  ctx.fillRect(0, 0, cv.width, cv.height);
  if (townImg) {
    const [tx, ty] = camera.toScreen(0, 0);
    ctx.drawImage(townImg, tx, ty, WORLD.w * camera.scale, WORLD.h * camera.scale);
  }
  const sorted = [...entities.values()].sort((a, b) => a.y - b.y);
  for (const e of sorted) drawEntity(e);
  ctx.textAlign = "center";
  for (const f of floaters) {
    const [sx, sy] = camera.toScreen(f.x, f.y);
    ctx.font = `900 ${Math.round(26 * camera.scale)}px sans-serif`;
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

// boot: town + player sheet gate entry with real progress; NPC/monster stream after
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
    townImg = imgs[townUrl];
    setSheet(player, imgs[noviceUrl]);
    $("loading").hidden = true;
    $("hud").hidden = false;
    syncHud();
    initInput(cv, camera);
    camera.follow(player);
    requestAnimationFrame(loop);
    loadImage(`assets/guard.webp?v=${VERSION}`).then((img) => setSheet(guard, img)).catch(() => {});
    poring.aggroT = 4;
    loadImage(`assets/poring.webp?v=${VERSION}`).then((img) => setSheet(poring, img)).catch(() => {});
  } catch (err) {
    text.textContent = "載入失敗，請重新整理";
    console.error(err);
  }
})();
