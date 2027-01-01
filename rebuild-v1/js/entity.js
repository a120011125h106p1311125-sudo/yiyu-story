// Single entity factory + single state source. Every on-screen body
// (player / NPC / monster) is created here and nowhere else.
let nextId = 1;
export const entities = new Map(); // single registry, keyed by unique id
const byKey = new Map();           // spawn key -> entity (dedupe guard)

export function createEntity(kind, opts) {
  if (opts.key && byKey.has(opts.key)) return byKey.get(opts.key);
  const e = {
    id: nextId++, kind, key: opts.key || null, mapId: opts.mapId || null,
    type: opts.type || null, home: opts.home || { x: opts.x, y: opts.y },
    headOffs: opts.headOffs || null,
    name: opts.name, x: opts.x, y: opts.y,
    dir: opts.dir || "down", act: "idle", frame: 0, actT: 0,
    hp: opts.hp, hpMax: opts.hp, sp: opts.sp ?? 0, spMax: opts.sp ?? 0,
    sheet: opts.sheet || null,       // ImageBitmap once the real art arrives
    cellW: opts.cellW, cellH: opts.cellH, foot: opts.foot,
    displayH: opts.displayH,         // world units tall (cell scaled uniformly)
    rows: opts.rows,                 // {dir: {act: [row, count, fps]}}
    visible: !!opts.sheet,           // hidden until real art, never a placeholder
    dead: false, flashT: 0, invulnT: 0, hopT: Math.random() * 2, aggroT: 0,
  };
  entities.set(e.id, e);
  if (e.key) byKey.set(e.key, e);
  return e;
}

// Map switch: despawn every entity of the old map (player has mapId null
// and survives), so no NPC/monster/nameplate can leak across maps or
// accumulate over repeated switches.
export function removeMapEntities(mapId) {
  for (const e of [...entities.values()]) {
    if (e.mapId === mapId) {
      entities.delete(e.id);
      if (e.key) byKey.delete(e.key);
    }
  }
}
export function countEntities(kind, mapId) {
  let n = 0;
  for (const e of entities.values())
    if ((!kind || e.kind === kind) && (!mapId || e.mapId === mapId)) n++;
  return n;
}

export function setSheet(e, img) { e.sheet = img; e.visible = true; }

// Player standard sheet: 8 cols x 24 rows, cell 320x256, body 224, foot 239.
// Per direction 6 rows: idle4 / walk8 / attack4 / cast6 / hurt2 / death6.
export function playerRows() {
  const dirs = ["down", "left", "right", "up"];
  const acts = [["idle", 4, 6], ["walk", 8, 10], ["attack", 4, 12],
                ["cast", 6, 10], ["hurt", 2, 2.8], ["death", 6, 7]];
  const rows = {};
  dirs.forEach((d, di) => {
    rows[d] = {};
    acts.forEach(([a, n, fps], ai) => { rows[d][a] = [di * 6 + ai, n, fps]; });
  });
  return rows;
}

export function playAct(e, act) {
  if (e.act === act && act !== "attack" && act !== "cast") return;
  e.act = act; e.actT = 0; e.frame = 0;
}

const ONESHOT = new Set(["attack", "cast", "hurt", "death"]);
export function tickAnim(e, dt) {
  const spec = e.rows[e.dir]?.[e.act] || e.rows.down.idle;
  const [, count, fps] = spec;
  e.actT += dt;
  const f = Math.floor(e.actT * fps);
  if (ONESHOT.has(e.act)) {
    e.frame = Math.min(f, count - 1);
    if (f >= count && e.act !== "death") playAct(e, "idle");
  } else {
    e.frame = f % count;
  }
}

// Nameplate anchor (world units above feet, before camera scale).
// Death frames lie down, so the plate follows the body down instead of
// hovering at standing height; poring squash frame is shorter too.
export const DEATH_HEAD_OFF = [168, 168, 140, 110, 62, 61];
export function headOffset(e) {
  // Poring body top is 75 (tall) / 55 (squash) world units; anchor 8 below
  // the top so the HP bar bottom sits a fixed 4 units above the body in
  // both frames (bar bottom = headY - 12), never drifting with the hop.
  if (e.kind === "monster")
    return e.headOffs ? e.headOffs[Math.min(e.frame, e.headOffs.length - 1)]
                      : (e.frame === 1 ? 47 : 67);
  if (e.act === "death") return DEATH_HEAD_OFF[Math.min(e.frame, 5)];
  return e.displayH;
}

// Poring hop and squash frame share one phase: tall frame while airborne,
// squash frame at landing, so body, shadow gap and nameplate stay in sync
// (previously frame fps and hop frequency differed and drifted apart).
export function poringHop(hopT) { return Math.max(0, Math.sin(hopT * 4.4)); }
export function poringFrame(hopT) { return Math.sin(hopT * 4.4) > 0.25 ? 0 : 1; }
// 4-frame monsters share the hop phase: stand -> airborne -> squash -> hop
export function monsterFrame(hopT, count) {
  if (count <= 2) return poringFrame(hopT);
  const ph = ((hopT * 4.4) / (Math.PI * 2)) % 1;
  return ph < 0.18 ? 0 : ph < 0.45 ? 1 : ph < 0.68 ? 2 : 3;
}
