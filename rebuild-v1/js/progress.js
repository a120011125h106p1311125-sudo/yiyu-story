// Growth / combat-feel / shop / save rules as pure functions (unit-tested
// in tools/test_v120.mjs). main.js owns state; this module owns the rules.

// Hurt: animation stays visible 0.72s, but movement locks only 0.12s and a
// short invulnerability window stops a surrounding pack from chain-hitting
// the player to death (v1.1.0 field feedback: hurt stun locked movement).
export const HURT_STUN = 0.12;
export const INVULN_T = 0.8;
export function canMove(act, actT, dead, switching) {
  if (dead || switching) return false;
  if (act === "attack" || act === "cast" || act === "death") return false;
  if (act === "hurt" && actT < HURT_STUN) return false;
  return true;
}

export const MAX_LEVEL = 10;
export function expNeed(lv) { return Math.round(40 * Math.pow(lv, 1.5)); }
export function statsForLevel(lv) {
  return { hpMax: 120 + (lv - 1) * 18, spMax: 60 + (lv - 1) * 6,
           atkBonus: (lv - 1) * 2 };
}
// prog = {level, exp}; returns how many levels were gained.
export function gainExp(prog, amount) {
  if (prog.level >= MAX_LEVEL) { prog.exp = 0; return 0; }
  prog.exp += amount;
  let gained = 0;
  while (prog.level < MAX_LEVEL && prog.exp >= expNeed(prog.level)) {
    prog.exp -= expNeed(prog.level);
    prog.level++; gained++;
  }
  if (prog.level >= MAX_LEVEL) prog.exp = 0;
  return gained;
}

export const SKILL = { name: "旋風斬", sp: 18, cd: 4, radius: 230, dmg: [30, 44] };
export function canUseSkill(sp, cdT) { return cdT <= 0 && sp >= SKILL.sp; }
export function skillTargets(px, py, monsters) {
  return monsters.filter((m) => !m.dead &&
    Math.hypot(m.x - px, m.y - py) <= SKILL.radius);
}

export const POTION = { name: "紅藥水", heal: 60, price: 15 };
export const REGEN = { hp: 1.5, sp: 3, hpDelay: 3 }; // per second
export function rollGold(range, rand = Math.random) {
  return range[0] + Math.floor(rand() * (range[1] - range[0] + 1));
}
// state = {gold, bag:Map}; returns {ok, reason}
export function buyPotion(state) {
  if (state.gold < POTION.price) return { ok: false, reason: "金幣不足" };
  state.gold -= POTION.price;
  state.bag.set(POTION.name, (state.bag.get(POTION.name) || 0) + 1);
  return { ok: true };
}
// Sell prices (gold). Rare card is worth a lot - UI confirms before selling.
export const SELL_PRICES = { "黏黏果凍": 3, "小羽毛": 4, "兔毛球": 6,
                             "星輝卡片": 120, "紅藥水": 7 };
export function sellableItems(bag) {
  return [...bag.entries()].filter(([n, c]) => c > 0 && SELL_PRICES[n] != null)
    .map(([name, count]) => ({ name, count, price: SELL_PRICES[name] }));
}
// state = {gold, bag:Map}; sells ONE item. Confirmation lives in the UI.
export function sellItem(state, name) {
  const price = SELL_PRICES[name];
  if (price == null) return { ok: false, reason: "這個不能賣" };
  const n = state.bag.get(name) || 0;
  if (n <= 0) return { ok: false, reason: "背包裡沒有這個物品" };
  if (n === 1) state.bag.delete(name); else state.bag.set(name, n - 1);
  state.gold += price;
  return { ok: true, price };
}
export function usePotion(state, player) {
  const n = state.bag.get(POTION.name) || 0;
  if (n <= 0) return { ok: false, reason: "沒有紅藥水" };
  if (player.dead) return { ok: false, reason: "倒下時不能喝藥水" };
  if (player.hp >= player.hpMax) return { ok: false, reason: "HP 已滿" };
  const healed = Math.min(POTION.heal, player.hpMax - player.hp);
  player.hp += healed;
  if (n === 1) state.bag.delete(POTION.name); else state.bag.set(POTION.name, n - 1);
  return { ok: true, healed };
}

// --- localStorage save: validate + clamp everything, bad data -> null ---
export const SAVE_KEY = "yiyu-rebuild-save-v1";
const clamp = (v, lo, hi, dflt) =>
  Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt;
export function serializeSave(s) {
  return JSON.stringify({ v: 1, level: s.level, exp: s.exp, gold: s.gold,
    bag: Object.fromEntries(s.bag), mapId: s.mapId,
    x: Math.round(s.x), y: Math.round(s.y),
    hp: Math.round(s.hp), sp: Math.round(s.sp) });
}
export function parseSave(raw) {
  if (!raw || typeof raw !== "string") return null;
  let o;
  try { o = JSON.parse(raw); } catch { return null; }
  if (!o || typeof o !== "object" || o.v !== 1) return null;
  const level = Math.round(clamp(o.level, 1, MAX_LEVEL, 1));
  const st = statsForLevel(level);
  const bag = new Map();
  if (o.bag && typeof o.bag === "object")
    for (const [k, v] of Object.entries(o.bag))
      if (typeof k === "string" && k.length <= 20 && Number.isFinite(v) && v > 0)
        bag.set(k, Math.min(999, Math.floor(v)));
  return {
    level,
    exp: level >= MAX_LEVEL ? 0 : Math.floor(clamp(o.exp, 0, expNeed(level) - 1, 0)),
    gold: Math.floor(clamp(o.gold, 0, 999999, 0)),
    bag,
    mapId: o.mapId === "field" ? "field" : "town",
    x: clamp(o.x, 110, 2922, 1536),
    y: clamp(o.y, 270, 1660, 1120),
    hp: clamp(o.hp, 1, st.hpMax, st.hpMax),
    sp: clamp(o.sp, 0, st.spMax, st.spMax),
  };
}
