// Growth / combat-feel / shop / save rules as pure functions (unit-tested
// in tools/test_v120.mjs). main.js owns state; this module owns the rules.

// Hurt: animation stays visible 0.72s, but movement locks only 0.12s and a
// short invulnerability window stops a surrounding pack from chain-hitting
// the player to death (v1.1.0 field feedback: hurt stun locked movement).
export const HURT_STUN = 0.12;
export const INVULN_T = 0.8;
// Monster respawn (v1.18.0 return: 6s for everything was too fast):
// normal monsters 20s, bosses (guaranteed rare card) 90s.
export const RESPAWN_T = 20;
export const BOSS_RESPAWN_T = 90;
export function respawnTimeFor(typeDef) {
  return typeDef && typeDef.rareChance === 1 ? BOSS_RESPAWN_T : RESPAWN_T;
}
// Dialog reopen guard (v1.18.0 return: tapping near the smith reopened
// the dialog repeatedly). After closing, the same NPC cannot reopen
// until BOTH 1.5s passed AND the player left the talk area (>200);
// leaving clears the guard. state = {key, until, left} | null.
export const DIALOG_COOLDOWN_MS = 1500;
export const DIALOG_LEAVE_R = 200;
export function dialogBlocked(state, npcKey, dist, nowMs) {
  if (!state || state.key !== npcKey) return false;
  if (dist > DIALOG_LEAVE_R) return false; // left the area: guard clears
  return nowMs < state.until || !state.left;
}
export function canMove(act, actT, dead, switching) {
  if (dead || switching) return false;
  if (act === "attack" || act === "cast" || act === "death") return false;
  if (act === "hurt" && actT < HURT_STUN) return false;
  return true;
}

export const MAX_LEVEL = 100; // v1.25.0: Lv cap 95 -> 100 (cap, old saves clamp up)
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

export const SKILL = { name: "旋風斬", sp: 18, cd: 4, radius: 230, dmg: [30, 44] , fx: "slash" };
// Mage skill (v1.7.0): fireball, stronger magic damage, same radius rule
// (never hits far monsters), auto lock-on unaffected (basic attack only).
export const MAGE_SKILL = { name: "火球術", sp: 22, cd: 3, radius: 230, dmg: [42, 58] , fx: "fire" };
// Archer skill (v1.8.0): 散射箭, wider radius but still capped - never
// hits monsters beyond its radius; auto lock-on is basic-attack only.
export const ARCHER_SKILL = { name: "散射箭", sp: 20, cd: 3.5, radius: 300, dmg: [34, 48] , fx: "arrow" };
// v1.9.0 first-job skills: acolyte heal (self, never wasted at full HP),
// thief double strike (single-target burst, radius-capped like the rest),
// brawler palm strike (short radius, heavy hit).
export const ACOLYTE_SKILL = { name: "治癒術", sp: 16, cd: 3, radius: 0, dmg: [0, 0], heal: 90 , fx: "holy" };
export const THIEF_SKILL = { name: "二連擊", sp: 14, cd: 2.5, radius: 215, dmg: [38, 52] , fx: "shadow" };
export const BRAWLER_SKILL = { name: "崩拳", sp: 18, cd: 3.5, radius: 200, dmg: [46, 62] , fx: "fist" };
// v1.11.0 second-job skills. single = lock/nearest target only (never
// AoE); archbishop holy light heals AND damages (see doCast rules).
export const KNIGHT_SKILL = { name: "衝鋒斬", sp: 24, cd: 5, radius: 240, dmg: [58, 76] , fx: "slash" };
export const WIZARD_SKILL = { name: "隕石術", sp: 30, cd: 6, radius: 300, dmg: [70, 95] , fx: "meteor" };
export const HUNTER_SKILL = { name: "鷹眼射擊", sp: 24, cd: 4, radius: 420, dmg: [62, 84], single: true , fx: "arrow" };
export const ARCHBISHOP_SKILL = { name: "聖光術", sp: 26, cd: 5, radius: 260, dmg: [36, 52], heal: 160 , fx: "holy" };
export const ASSASSIN_SKILL = { name: "背刺", sp: 22, cd: 4, radius: 260, dmg: [85, 115], single: true , fx: "shadow" };
export const MONK_SKILL = { name: "金剛拳", sp: 26, cd: 5, radius: 210, dmg: [72, 96] , fx: "fist" };
// v1.13.0 third-job skills (original names; single = lock target only,
// cardinal heal+damage like archbishop, never wasted at full HP alone).
export const LORDKNIGHT_SKILL = { name: "蒼穹裂斬", sp: 32, cd: 6, radius: 260, dmg: [88, 116] , fx: "slash" };
export const WARLOCK_SKILL = { name: "星墜秘法", sp: 38, cd: 7, radius: 320, dmg: [104, 138] , fx: "star" };
export const SNIPER_SKILL = { name: "穿雲狙擊", sp: 30, cd: 5, radius: 460, dmg: [96, 128], single: true , fx: "arrow" };
export const CARDINAL_SKILL = { name: "晨曦聖諭", sp: 34, cd: 6, radius: 280, dmg: [54, 76], heal: 220 , fx: "holy" };
export const CROSSASSASSIN_SKILL = { name: "影襲絕殺", sp: 30, cd: 5, radius: 280, dmg: [124, 164], single: true , fx: "shadow" };
export const CHAMPION_SKILL = { name: "崩山連環掌", sp: 34, cd: 6, radius: 220, dmg: [104, 140] , fx: "fist" };
export function skillForJob(job) {
  return job === "mage" ? MAGE_SKILL : job === "archer" ? ARCHER_SKILL
       : job === "acolyte" ? ACOLYTE_SKILL : job === "thief" ? THIEF_SKILL
       : job === "brawler" ? BRAWLER_SKILL
       : job === "knight" ? KNIGHT_SKILL : job === "wizard" ? WIZARD_SKILL
       : job === "hunter" ? HUNTER_SKILL
       : job === "archbishop" ? ARCHBISHOP_SKILL
       : job === "assassin" ? ASSASSIN_SKILL
       : job === "monk" ? MONK_SKILL
       : job === "lordknight" ? LORDKNIGHT_SKILL
       : job === "warlock" ? WARLOCK_SKILL
       : job === "sniper" ? SNIPER_SKILL
       : job === "cardinal" ? CARDINAL_SKILL
       : job === "crossassassin" ? CROSSASSASSIN_SKILL
       : job === "champion" ? CHAMPION_SKILL : SKILL;
}
// Heal rule: at full HP (or dead) nothing is healed and the caller must
// not spend SP / start the cooldown. Returns HP actually restored.
export function applyHeal(player, skill = ACOLYTE_SKILL) {
  if (player.dead || player.hp >= player.hpMax) return 0;
  const healed = Math.min(skill.heal, player.hpMax - player.hp);
  player.hp += healed;
  return healed;
}
// v1.29.0 RO-style skill grid: learned skills = own job line
// (novice -> 1st -> 2nd -> 3rd), deduped by name. Hotbar config
// (4 slots of skill names) is save-persisted + sanitized here.
export const SKILL_ICONS = { slash: "⚔️", fire: "🔥", arrow: "🏹",
  holy: "✨", shadow: "🌑", fist: "👊", meteor: "☄️", star: "🌟" };
const JOB_LINE = {
  novice: ["novice"], swordsman: ["novice", "swordsman"],
  mage: ["novice", "mage"], archer: ["novice", "archer"],
  acolyte: ["novice", "acolyte"], thief: ["novice", "thief"],
  brawler: ["novice", "brawler"],
  knight: ["novice", "swordsman", "knight"],
  wizard: ["novice", "mage", "wizard"],
  hunter: ["novice", "archer", "hunter"],
  archbishop: ["novice", "acolyte", "archbishop"],
  assassin: ["novice", "thief", "assassin"],
  monk: ["novice", "brawler", "monk"],
  lordknight: ["novice", "swordsman", "knight", "lordknight"],
  warlock: ["novice", "mage", "wizard", "warlock"],
  sniper: ["novice", "archer", "hunter", "sniper"],
  cardinal: ["novice", "acolyte", "archbishop", "cardinal"],
  crossassassin: ["novice", "thief", "assassin", "crossassassin"],
  champion: ["novice", "brawler", "monk", "champion"],
};
export function skillsForJob(job) {
  const seen = new Set(), out = [];
  for (const j of JOB_LINE[job] || ["novice"]) {
    const sk = skillForJob(j);
    if (!seen.has(sk.name)) { seen.add(sk.name); out.push(sk); }
  }
  return out;
}
export function sanitizeHotbar(arr, job) {
  const learned = new Set(skillsForJob(job).map((x) => x.name));
  const out = [null, null, null, null];
  if (Array.isArray(arr))
    for (let i = 0; i < 4; i++)
      if (typeof arr[i] === "string" && learned.has(arr[i])) out[i] = arr[i];
  if (!out.some(Boolean)) out[0] = skillForJob(job).name;
  return out;
}
export function canUseSkill(sp, cdT, skill = SKILL) {
  return cdT <= 0 && sp >= skill.sp;
}
export function skillTargets(px, py, monsters, skill = SKILL) {
  return monsters.filter((m) => !m.dead &&
    Math.hypot(m.x - px, m.y - py) <= skill.radius);
}

export const POTION = { name: "紅藥水", heal: 60, price: 15 };
// Exact gold == price CAN buy (v1.5.0 return point). Every purchase /
// craft check and every shop button disabled state goes through here.
export function canAfford(gold, price) { return gold >= price; }
export const REGEN = { hp: 1.5, sp: 3, hpDelay: 3 }; // per second
export function rollGold(range, rand = Math.random) {
  return range[0] + Math.floor(rand() * (range[1] - range[0] + 1));
}
// state = {gold, bag:Map}; returns {ok, reason}
export function buyPotion(state) {
  if (!canAfford(state.gold, POTION.price)) return { ok: false, reason: "金幣不足" };
  state.gold -= POTION.price;
  state.bag.set(POTION.name, (state.bag.get(POTION.name) || 0) + 1);
  return { ok: true };
}
// Sell prices (gold). Rare card is worth a lot - UI confirms before selling.
export const SELL_PRICES = { "黏黏果凍": 3, "小羽毛": 4, "兔毛球": 6,
                             "苔芽葉": 5, "菇傘片": 6, "蟹殼片": 8,
                             "星輝卡片": 120, "紅藥水": 7,
                             "練習木劍": 16, "鐵製短劍": 56, "星紋騎士劍": 152,
                             "粗布衣": 14, "皮革背心": 48, "鎖子甲": 136,
                             "森紋長劍": 260, "苔紋法袍": 232,
                             "蘆葦穗": 14, "潮汐鉗": 22, "霧燈芯": 26,
                             "礁岩甲片": 90,
                             "潮汐長劍": 560, "紫晶法杖": 600,
                             "翠羽長弓": 540, "晨光權杖": 520,
                             "影襲雙匕": 580, "烈焰拳套": 560,
                             "潮鱗甲": 440, "深藍法袍": 420,
                             "鋼紋板甲": 560,
                             "霧松尾毛": 24, "澗蟹鉗": 36, "松螢粉": 42,
                             "霧瀑猿毛": 160,
                             "霧松長劍": 920, "瀑晶法杖": 980,
                             "松羽長弓": 900, "晨霧權杖": 880,
                             "霧影雙匕": 960, "巨猿拳套": 920,
                             "松鱗甲": 760, "霧溪法袍": 720,
                             "高地板甲": 940,
                             "霜狼牙": 38, "霧蛾翼": 52, "石靈符片": 60,
                             "霧龍鱗": 260,
                             "霜瀑長劍": 1280, "霧瀑法杖": 1360,
                             "松濤長弓": 1240, "晨瀑權杖": 1220,
                             "霧龍雙匕": 1340, "龍爪拳套": 1280,
                             "龍鱗甲": 1080, "霧瀑法袍": 1020,
                             "瀑石板甲": 1320,
                             "雪狐尾毛": 48, "冰蛾翼": 64, "嶺石晶片": 74,
                             "冰龍鱗": 340,
                             "熔蜥燼鱗": 72, "硫磺蛾翼": 88, "谷石晶片": 96, "炎龍鱗": 520,
                             "熔晶長劍": 2240, "熔霧法杖": 2360, "玄武長弓": 2160,
                             "晨焰權杖": 2080, "黑曜雙匕": 2280, "熔岩拳套": 2240,
                             "炎龍鱗甲": 1880, "熔谷法袍": 1760, "黑鋼板甲": 2280,
                             "冰晶長劍": 1720, "霜嶺法杖": 1820,
                             "雪松長弓": 1660, "晨雪權杖": 1620,
                             "冰龍雙匕": 1780, "霜龍拳套": 1720,
                             "冰龍鱗甲": 1440, "雪嶺法袍": 1360,
                             "霜鋼板甲": 1760,
                             "星砂狐尾毛": 88, "隕石蛾翼": 106,
                             "原石星晶片": 116, "星龍鱗": 640,
                             "星晶長劍": 2880, "星霧法杖": 3040,
                             "星木長弓": 2780, "星光權杖": 2680,
                             "星霧雙匕": 2940, "星晶拳套": 2880,
                             "星龍鱗甲": 2420, "星霧法袍": 2280,
                             "星鋼板甲": 2940,
                             "霧海狐尾毛": 110, "雲霧蛾翼": 132,
                             "古樹靈核": 145, "霧海龍鱗": 780,
                             "霧海長劍": 3680, "雲霧法杖": 3880,
                             "霧海長弓": 3560, "霧光權杖": 3440,
                             "霧海雙匕": 3760, "霧海拳套": 3680,
                             "霧龍鱗甲": 3080, "霧海法袍": 2920,
                             "霧鋼板甲": 3760,
                             "雲海狐尾毛": 135, "霧雲蛾翼": 160,
                             "嵐海狐尾毛": 150, "霧嵐蛾翼": 175,
                             "觀嵐靈核": 190, "嵐海龍鱗": 1020,
                             "觀雲靈核": 175, "雲海龍鱗": 940,
                             "雲海長劍": 4600, "雲晶法杖": 4840,
                             "雲海長弓": 4440, "雲光權杖": 4280,
                             "雲海雙匕": 4680, "雲海拳套": 4600,
                             "雲龍鱗甲": 3840, "雲海法袍": 3640,
                              "雲鋼板甲": 4680,
                             "嵐海長劍": 5680, "嵐晶法杖": 5960,
                             "嵐海長弓": 5480, "嵐光權杖": 5280,
                             "嵐海雙匕": 5760, "嵐海拳套": 5680,
                             "嵐龍鱗甲": 4760, "嵐海法袍": 4520,
                             "嵐鋼板甲": 5760,
                             "瀾海狐尾毛": 168, "霧瀾蛾翼": 195,
                             "觀瀾靈核": 212, "瀾海龍鱗": 1120,
                             "瀾海長劍": 7000, "瀾晶法杖": 7360,
                             "瀾海長弓": 6760, "瀾光權杖": 6520,
                             "瀾海雙匕": 7120, "瀾海拳套": 7000,
                             "瀾龍鱗甲": 5880, "瀾海法袍": 5560,
                             "瀾鋼板甲": 7120,
                             "瀾海東狐尾毛": 182, "霧瀾東蛾翼": 210,
                             "觀瀾東靈核": 230, "瀾海東龍鱗": 1240,
                             "瀾東長劍": 7760, "瀾東晶法杖": 8160,
                             "瀾東長弓": 7480, "瀾東光權杖": 7240,
                             "瀾東雙匕": 7920, "瀾東拳套": 7760,
                             "瀾東龍鱗甲": 6520, "瀾東法袍": 6160,
                             "瀾東鋼板甲": 7920,
                             "瀾海北狐尾毛": 198, "霧瀾北蛾翼": 228,
                             "觀瀾北靈核": 250, "瀾海北龍鱗": 1360,
                             "瀾北長劍": 8560, "瀾北晶法杖": 8960,
                             "瀾北長弓": 8280, "瀾北光權杖": 8040,
                             "瀾北雙匕": 8720, "瀾北拳套": 8560,
                             "瀾北龍鱗甲": 7320, "瀾北法袍": 6960,
                             "瀾北鋼板甲": 8720,
                             "瀾海極狐尾毛": 215, "霧極蛾翼": 245,
                             "觀極靈核": 270, "瀾海極龍鱗": 1480,
                             "瀾極長劍": 9360, "瀾極晶法杖": 9760,
                             "瀾極長弓": 9080, "瀾極光權杖": 8840,
                             "瀾極雙匕": 9520, "瀾極拳套": 9360,
                             "瀾極龍鱗甲": 8120, "瀾極法袍": 7760,
                             "瀾極鋼板甲": 9520,
                             "瀾海天狐尾毛": 235, "霧天蛾翼": 265,
                             "觀天靈核": 295, "瀾海天龍鱗": 1620,
                             "瀾天長劍": 10200, "瀾天晶法杖": 10320,
                             "瀾天長弓": 10080, "瀾天光權杖": 10000,
                             "瀾天雙匕": 10240, "瀾天拳套": 10160,
                             "瀾天龍鱗甲": 9920, "瀾天法袍": 9680,
                             "瀾天鋼板甲": 10080,
                             "瀾海星狐尾毛": 255, "霧星蛾翼": 285,
                             "觀星靈核": 315, "瀾海星龍鱗": 1750,
                             "瀾星長劍": 11040, "瀾星晶法杖": 11160,
                             "瀾星長弓": 10920, "瀾星光權杖": 10840,
                             "瀾星雙匕": 11080, "瀾星拳套": 11000,
                             "瀾星龍鱗甲": 10760, "瀾星法袍": 10520,
                             "瀾星鋼板甲": 10920 };
// v1.29.0 RO-style bag grid: categorize every bag entry for the
// 裝備/消耗/卡片/材料 tabs. Pure + save-format unchanged (bag Map).
export const BAG_TABS = [
  { id: "equip", label: "裝備" }, { id: "use", label: "消耗" },
  { id: "card", label: "卡片" }, { id: "mat", label: "材料" },
];
export function bagCategory(name) {
  if (EQUIPMENT.some((e) => e.name === name)) return "equip";
  if (name === POTION.name) return "use";
  if (name === "星輝卡片") return "card";
  return "mat";
}
export function bagItems(bag) {
  return [...bag.entries()].filter(([, c]) => c > 0)
    .map(([name, count]) => ({ name, count, cat: bagCategory(name),
      equip: EQUIPMENT.find((e) => e.name === name) || null,
      sellPrice: SELL_PRICES[name] ?? null }))
    .sort((a, b) => a.cat.localeCompare(b.cat) ||
      a.name.localeCompare(b.name, "zh-Hant"));
}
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
// v1.29.0: potion heal 60 + 4/level above 1 (Lv80 = 376, Lv100 =
// 456; was 2/level) -- v1.28.0 return: Lv100 drank 27 potions vs a
// gate-camping boss and still died. No cooldown; one potion now
// out-heals ~8 boss hits (boss dmg capped 56, scene.js).
export const potionHeal = (level = 1) =>
  POTION.heal + Math.max(0, Math.min(MAX_LEVEL, level) - 1) * 4;
export function usePotion(state, player, level = 1) {
  const n = state.bag.get(POTION.name) || 0;
  if (n <= 0) return { ok: false, reason: "沒有紅藥水" };
  if (player.dead) return { ok: false, reason: "倒下時不能喝藥水" };
  if (player.hp >= player.hpMax) return { ok: false, reason: "HP 已滿" };
  const healed = Math.min(potionHeal(level), player.hpMax - player.hp);
  player.hp += healed;
  if (n === 1) state.bag.delete(POTION.name); else state.bag.set(POTION.name, n - 1);
  return { ok: true, healed };
}

// --- equipment: weapon/armor, 3 tiers each (v1.4.0) ---
// state = {gold, bag:Map, equip:{weapon,armor}}; names are original.
export const EQUIPMENT = [
  { name: "練習木劍", slot: "weapon", icon: 0, atk: 4, def: 0, price: 40 },
  { name: "鐵製短劍", slot: "weapon", icon: 1, atk: 9, def: 0, price: 140 },
  { name: "星紋騎士劍", slot: "weapon", icon: 2, atk: 16, def: 0, price: 380 },
  { name: "粗布衣", slot: "armor", icon: 3, atk: 0, def: 2, price: 35 },
  { name: "皮革背心", slot: "armor", icon: 4, atk: 0, def: 5, price: 120 },
  { name: "鎖子甲", slot: "armor", icon: 5, atk: 0, def: 9, price: 340 },
  // forest tier (v1.7.0): sold by 阿金, crafted by 巴魯 from 南林 drops
  { name: "森紋長劍", slot: "weapon", icon: 6, atk: 22, def: 0, price: 650 },
  { name: "苔紋法袍", slot: "armor", icon: 7, atk: 0, def: 13, price: 580 },
  // east-bank tier (v1.14.0, Lv25-40): 6 weapons (one per job line) +
  // 3 armors; sold by 阿金/老周, mid pieces crafted by 巴魯.
  { name: "潮汐長劍", slot: "weapon", icon: 8, atk: 32, def: 0, price: 1400 },
  { name: "紫晶法杖", slot: "weapon", icon: 9, atk: 34, def: 0, price: 1500 },
  { name: "翠羽長弓", slot: "weapon", icon: 10, atk: 31, def: 0, price: 1350 },
  { name: "晨光權杖", slot: "weapon", icon: 11, atk: 30, def: 0, price: 1300 },
  { name: "影襲雙匕", slot: "weapon", icon: 12, atk: 33, def: 0, price: 1450 },
  { name: "烈焰拳套", slot: "weapon", icon: 13, atk: 32, def: 0, price: 1400 },
  { name: "潮鱗甲", slot: "armor", icon: 14, atk: 0, def: 17, price: 1100 },
  { name: "深藍法袍", slot: "armor", icon: 15, atk: 0, def: 16, price: 1050 },
  { name: "鋼紋板甲", slot: "armor", icon: 16, atk: 0, def: 20, price: 1400 },
  // highland tier (v1.16.0, Lv40-55): 6 weapons (one per job line) +
  // 3 armors; sold by 獵戶小霧/阿金, mid pieces crafted by 巴魯.
  { name: "霧松長劍", slot: "weapon", icon: 17, atk: 43, def: 0, price: 2300 },
  { name: "瀑晶法杖", slot: "weapon", icon: 18, atk: 45, def: 0, price: 2450 },
  { name: "松羽長弓", slot: "weapon", icon: 19, atk: 42, def: 0, price: 2250 },
  { name: "晨霧權杖", slot: "weapon", icon: 20, atk: 41, def: 0, price: 2200 },
  { name: "霧影雙匕", slot: "weapon", icon: 21, atk: 44, def: 0, price: 2400 },
  { name: "巨猿拳套", slot: "weapon", icon: 22, atk: 43, def: 0, price: 2300 },
  { name: "松鱗甲", slot: "armor", icon: 23, atk: 0, def: 23, price: 1900 },
  { name: "霧溪法袍", slot: "armor", icon: 24, atk: 0, def: 22, price: 1800 },
  { name: "高地板甲", slot: "armor", icon: 25, atk: 0, def: 26, price: 2350 },
  // mistfall tier (v1.17.0, Lv50-60): 6 weapons + 3 armors; sold by
  // 鐵匠老岩/阿金, mid pieces crafted by 老岩 from 北麓 drops.
  { name: "霜瀑長劍", slot: "weapon", icon: 26, atk: 54, def: 0, price: 3200 },
  { name: "霧瀑法杖", slot: "weapon", icon: 27, atk: 56, def: 0, price: 3400 },
  { name: "松濤長弓", slot: "weapon", icon: 28, atk: 53, def: 0, price: 3100 },
  { name: "晨瀑權杖", slot: "weapon", icon: 29, atk: 52, def: 0, price: 3050 },
  { name: "霧龍雙匕", slot: "weapon", icon: 30, atk: 55, def: 0, price: 3350 },
  { name: "龍爪拳套", slot: "weapon", icon: 31, atk: 54, def: 0, price: 3200 },
  { name: "龍鱗甲", slot: "armor", icon: 32, atk: 0, def: 30, price: 2700 },
  { name: "霧瀑法袍", slot: "armor", icon: 33, atk: 0, def: 28, price: 2550 },
  { name: "瀑石板甲", slot: "armor", icon: 34, atk: 0, def: 32, price: 3300 },
  // snowridge tier (v1.18.0, Lv55-65): 6 weapons + 3 armors; sold by
  // 鐵匠老松/阿金, mid pieces crafted by 老松 from 雪霧嶺 drops.
  { name: "冰晶長劍", slot: "weapon", icon: 35, atk: 65, def: 0, price: 4300 },
  { name: "霜嶺法杖", slot: "weapon", icon: 36, atk: 67, def: 0, price: 4550 },
  { name: "雪松長弓", slot: "weapon", icon: 37, atk: 64, def: 0, price: 4150 },
  { name: "晨雪權杖", slot: "weapon", icon: 38, atk: 63, def: 0, price: 4050 },
  { name: "冰龍雙匕", slot: "weapon", icon: 39, atk: 66, def: 0, price: 4450 },
  { name: "霜龍拳套", slot: "weapon", icon: 40, atk: 65, def: 0, price: 4300 },
  { name: "冰龍鱗甲", slot: "armor", icon: 41, atk: 0, def: 36, price: 3600 },
  { name: "雪嶺法袍", slot: "armor", icon: 42, atk: 0, def: 34, price: 3400 },
  { name: "霜鋼板甲", slot: "armor", icon: 43, atk: 0, def: 38, price: 4400 },
  // lavavalley tier (v1.19.0, Lv60-70): sold by 鐵匠老岩漿
  { name: "熔晶長劍", slot: "weapon", icon: 44, atk: 76, def: 0, price: 5600 },
  { name: "熔霧法杖", slot: "weapon", icon: 45, atk: 78, def: 0, price: 5900 },
  { name: "玄武長弓", slot: "weapon", icon: 46, atk: 75, def: 0, price: 5400 },
  { name: "晨焰權杖", slot: "weapon", icon: 47, atk: 74, def: 0, price: 5200 },
  { name: "黑曜雙匕", slot: "weapon", icon: 48, atk: 77, def: 0, price: 5700 },
  { name: "熔岩拳套", slot: "weapon", icon: 49, atk: 76, def: 0, price: 5600 },
  { name: "炎龍鱗甲", slot: "armor", icon: 50, atk: 0, def: 42, price: 4700 },
  { name: "熔谷法袍", slot: "armor", icon: 51, atk: 0, def: 40, price: 4400 },
  { name: "黑鋼板甲", slot: "armor", icon: 52, atk: 0, def: 44, price: 5700 },
  // starplain tier (v1.20.0, Lv65-75): sold by 鐵匠老星岩
  { name: "星晶長劍", slot: "weapon", icon: 53, atk: 87, def: 0, price: 7200 },
  { name: "星霧法杖", slot: "weapon", icon: 54, atk: 89, def: 0, price: 7600 },
  { name: "星木長弓", slot: "weapon", icon: 55, atk: 86, def: 0, price: 6950 },
  { name: "星光權杖", slot: "weapon", icon: 56, atk: 85, def: 0, price: 6700 },
  { name: "星霧雙匕", slot: "weapon", icon: 57, atk: 88, def: 0, price: 7350 },
  { name: "星晶拳套", slot: "weapon", icon: 58, atk: 87, def: 0, price: 7200 },
  { name: "星龍鱗甲", slot: "armor", icon: 59, atk: 0, def: 48, price: 6050 },
  { name: "星霧法袍", slot: "armor", icon: 60, atk: 0, def: 46, price: 5700 },
  { name: "星鋼板甲", slot: "armor", icon: 61, atk: 0, def: 50, price: 7350 },
  // mistplain tier (v1.21.0, Lv70-80): sold by 鐵匠老海岩
  { name: "霧海長劍", slot: "weapon", icon: 62, atk: 98, def: 0, price: 9200 },
  { name: "雲霧法杖", slot: "weapon", icon: 63, atk: 100, def: 0, price: 9700 },
  { name: "霧海長弓", slot: "weapon", icon: 64, atk: 97, def: 0, price: 8900 },
  { name: "霧光權杖", slot: "weapon", icon: 65, atk: 96, def: 0, price: 8600 },
  { name: "霧海雙匕", slot: "weapon", icon: 66, atk: 99, def: 0, price: 9400 },
  { name: "霧海拳套", slot: "weapon", icon: 67, atk: 98, def: 0, price: 9200 },
  { name: "霧龍鱗甲", slot: "armor", icon: 68, atk: 0, def: 54, price: 7700 },
  { name: "霧海法袍", slot: "armor", icon: 69, atk: 0, def: 52, price: 7300 },
  { name: "霧鋼板甲", slot: "armor", icon: 70, atk: 0, def: 56, price: 9400 },
  // cloudplain tier (v1.22.0, Lv75-85): sold by 鐵匠老雲岩
  { name: "雲海長劍", slot: "weapon", icon: 71, atk: 109, def: 0, price: 11500 },
  { name: "雲晶法杖", slot: "weapon", icon: 72, atk: 111, def: 0, price: 12100 },
  { name: "雲海長弓", slot: "weapon", icon: 73, atk: 108, def: 0, price: 11100 },
  { name: "雲光權杖", slot: "weapon", icon: 74, atk: 107, def: 0, price: 10700 },
  { name: "雲海雙匕", slot: "weapon", icon: 75, atk: 110, def: 0, price: 11700 },
  { name: "雲海拳套", slot: "weapon", icon: 76, atk: 109, def: 0, price: 11500 },
  { name: "雲龍鱗甲", slot: "armor", icon: 77, atk: 0, def: 60, price: 9600 },
  { name: "雲海法袍", slot: "armor", icon: 78, atk: 0, def: 58, price: 9100 },
  { name: "雲鋼板甲", slot: "armor", icon: 79, atk: 0, def: 62, price: 11700 },
  // windplain tier (v1.23.0, Lv80-90): sold by 鐵匠老嵐岩
  { name: "嵐海長劍", slot: "weapon", icon: 80, atk: 120, def: 0, price: 14200 },
  { name: "嵐晶法杖", slot: "weapon", icon: 81, atk: 122, def: 0, price: 14900 },
  { name: "嵐海長弓", slot: "weapon", icon: 82, atk: 119, def: 0, price: 13700 },
  { name: "嵐光權杖", slot: "weapon", icon: 83, atk: 118, def: 0, price: 13200 },
  { name: "嵐海雙匕", slot: "weapon", icon: 84, atk: 121, def: 0, price: 14400 },
  { name: "嵐海拳套", slot: "weapon", icon: 85, atk: 120, def: 0, price: 14200 },
  { name: "嵐龍鱗甲", slot: "armor", icon: 86, atk: 0, def: 66, price: 11900 },
  { name: "嵐海法袍", slot: "armor", icon: 87, atk: 0, def: 64, price: 11300 },
  { name: "嵐鋼板甲", slot: "armor", icon: 88, atk: 0, def: 68, price: 14400 },
  // surgeplain tier (v1.24.0, Lv85-95): sold by 鐵匠老瀾岩
  { name: "瀾海長劍", slot: "weapon", icon: 89, atk: 131, def: 0, price: 17500 },
  { name: "瀾晶法杖", slot: "weapon", icon: 90, atk: 133, def: 0, price: 18400 },
  { name: "瀾海長弓", slot: "weapon", icon: 91, atk: 130, def: 0, price: 16900 },
  { name: "瀾光權杖", slot: "weapon", icon: 92, atk: 129, def: 0, price: 16300 },
  { name: "瀾海雙匕", slot: "weapon", icon: 93, atk: 132, def: 0, price: 17800 },
  { name: "瀾海拳套", slot: "weapon", icon: 94, atk: 131, def: 0, price: 17500 },
  { name: "瀾龍鱗甲", slot: "armor", icon: 95, atk: 0, def: 72, price: 14700 },
  { name: "瀾海法袍", slot: "armor", icon: 96, atk: 0, def: 70, price: 13900 },
  { name: "瀾鋼板甲", slot: "armor", icon: 97, atk: 0, def: 74, price: 17800 },
  // surgeeast tier (v1.25.0, Lv90-100): sold by 鐵匠老東岩
  { name: "瀾東長劍", slot: "weapon", icon: 98, atk: 142, def: 0, price: 19400 },
  { name: "瀾東晶法杖", slot: "weapon", icon: 99, atk: 144, def: 0, price: 20400 },
  { name: "瀾東長弓", slot: "weapon", icon: 100, atk: 141, def: 0, price: 18700 },
  { name: "瀾東光權杖", slot: "weapon", icon: 101, atk: 140, def: 0, price: 18100 },
  { name: "瀾東雙匕", slot: "weapon", icon: 102, atk: 143, def: 0, price: 19800 },
  { name: "瀾東拳套", slot: "weapon", icon: 103, atk: 142, def: 0, price: 19400 },
  { name: "瀾東龍鱗甲", slot: "armor", icon: 104, atk: 0, def: 78, price: 16300 },
  { name: "瀾東法袍", slot: "armor", icon: 105, atk: 0, def: 76, price: 15400 },
  { name: "瀾東鋼板甲", slot: "armor", icon: 106, atk: 0, def: 80, price: 19800 },
  // surgenorth tier (v1.26.0, Lv95-100): sold by 鐵匠老北岩
  { name: "瀾北長劍", slot: "weapon", icon: 107, atk: 152, def: 0, price: 21400 },
  { name: "瀾北晶法杖", slot: "weapon", icon: 108, atk: 154, def: 0, price: 22400 },
  { name: "瀾北長弓", slot: "weapon", icon: 109, atk: 151, def: 0, price: 20700 },
  { name: "瀾北光權杖", slot: "weapon", icon: 110, atk: 150, def: 0, price: 20100 },
  { name: "瀾北雙匕", slot: "weapon", icon: 111, atk: 153, def: 0, price: 21800 },
  { name: "瀾北拳套", slot: "weapon", icon: 112, atk: 152, def: 0, price: 21400 },
  { name: "瀾北龍鱗甲", slot: "armor", icon: 113, atk: 0, def: 84, price: 18300 },
  { name: "瀾北法袍", slot: "armor", icon: 114, atk: 0, def: 82, price: 17400 },
  { name: "瀾北鋼板甲", slot: "armor", icon: 115, atk: 0, def: 86, price: 21800 },
  // surgepeak tier (v1.27.0, Lv98-100): sold by 鐵匠老環岩
  { name: "瀾極長劍", slot: "weapon", icon: 116, atk: 162, def: 0, price: 23400 },
  { name: "瀾極晶法杖", slot: "weapon", icon: 117, atk: 164, def: 0, price: 24400 },
  { name: "瀾極長弓", slot: "weapon", icon: 118, atk: 161, def: 0, price: 22700 },
  { name: "瀾極光權杖", slot: "weapon", icon: 119, atk: 160, def: 0, price: 22100 },
  { name: "瀾極雙匕", slot: "weapon", icon: 120, atk: 163, def: 0, price: 23800 },
  { name: "瀾極拳套", slot: "weapon", icon: 121, atk: 162, def: 0, price: 23400 },
  { name: "瀾極龍鱗甲", slot: "armor", icon: 122, atk: 0, def: 90, price: 20300 },
  { name: "瀾極法袍", slot: "armor", icon: 123, atk: 0, def: 88, price: 19400 },
  { name: "瀾極鋼板甲", slot: "armor", icon: 124, atk: 0, def: 92, price: 23800 },
  // surgesky tier (v1.28.0, Lv99-100): sold by 鐵匠老天岩
  { name: "瀾天長劍", slot: "weapon", icon: 125, atk: 168, def: 0, price: 25500 },
  { name: "瀾天晶法杖", slot: "weapon", icon: 126, atk: 170, def: 0, price: 25800 },
  { name: "瀾天長弓", slot: "weapon", icon: 127, atk: 167, def: 0, price: 25200 },
  { name: "瀾天光權杖", slot: "weapon", icon: 128, atk: 166, def: 0, price: 25000 },
  { name: "瀾天雙匕", slot: "weapon", icon: 129, atk: 169, def: 0, price: 25600 },
  { name: "瀾天拳套", slot: "weapon", icon: 130, atk: 168, def: 0, price: 25400 },
  { name: "瀾天龍鱗甲", slot: "armor", icon: 131, atk: 0, def: 96, price: 24800 },
  { name: "瀾天法袍", slot: "armor", icon: 132, atk: 0, def: 94, price: 24200 },
  { name: "瀾天鋼板甲", slot: "armor", icon: 133, atk: 0, def: 98, price: 25200 },
  // surgestar tier (v1.29.0, Lv100): sold by 鐵匠老璇岩
  { name: "瀾星長劍", slot: "weapon", icon: 134, atk: 174, def: 0, price: 27600 },
  { name: "瀾星晶法杖", slot: "weapon", icon: 135, atk: 176, def: 0, price: 27900 },
  { name: "瀾星長弓", slot: "weapon", icon: 136, atk: 173, def: 0, price: 27300 },
  { name: "瀾星光權杖", slot: "weapon", icon: 137, atk: 172, def: 0, price: 27100 },
  { name: "瀾星雙匕", slot: "weapon", icon: 138, atk: 175, def: 0, price: 27700 },
  { name: "瀾星拳套", slot: "weapon", icon: 139, atk: 174, def: 0, price: 27500 },
  { name: "瀾星龍鱗甲", slot: "armor", icon: 140, atk: 0, def: 102, price: 26900 },
  { name: "瀾星法袍", slot: "armor", icon: 141, atk: 0, def: 100, price: 26300 },
  { name: "瀾星鋼板甲", slot: "armor", icon: 142, atk: 0, def: 104, price: 27300 },
];
export const equipByName = (name) => EQUIPMENT.find((e) => e.name === name) || null;
// Blacksmith crafts the low tier from monster drops + gold.
export const CRAFT_RECIPES = [
  { name: "練習木劍", gold: 20, materials: { "黏黏果凍": 3 } },
  { name: "粗布衣", gold: 15, materials: { "小羽毛": 3 } },
  { name: "森紋長劍", gold: 200, materials: { "蟹殼片": 5, "苔芽葉": 3 } },
  { name: "苔紋法袍", gold: 180, materials: { "菇傘片": 5, "苔芽葉": 3 } },
  // east-bank mid tier crafted by 巴魯 from 東岸 drops (v1.14.0)
  { name: "潮汐長劍", gold: 450, materials: { "潮汐鉗": 4, "蘆葦穗": 3 } },
  { name: "潮鱗甲", gold: 380, materials: { "潮汐鉗": 3, "霧燈芯": 2 } },
  // highland mid tier crafted by 巴魯 from 高地 drops (v1.16.0)
  { name: "霧松長劍", gold: 700, materials: { "霧松尾毛": 4, "澗蟹鉗": 3 } },
  { name: "松鱗甲", gold: 620, materials: { "澗蟹鉗": 3, "松螢粉": 2 } },
  // mistfall mid tier crafted by 老岩 from 北麓 drops (v1.17.0)
  { name: "霜瀑長劍", gold: 950, materials: { "霜狼牙": 4, "石靈符片": 3 } },
  { name: "龍鱗甲", gold: 850, materials: { "石靈符片": 3, "霧蛾翼": 2 } },
  // snowridge mid tier crafted by 老松 from 雪霧嶺 drops (v1.18.0)
  { name: "冰晶長劍", gold: 1250, materials: { "雪狐尾毛": 4, "嶺石晶片": 3 } },
  { name: "冰龍鱗甲", gold: 1100, materials: { "嶺石晶片": 3, "冰蛾翼": 2 } },
  { name: "熔晶長劍", gold: 1600, materials: { "熔蜥燼鱗": 4, "谷石晶片": 3 } },
  { name: "炎龍鱗甲", gold: 1450, materials: { "谷石晶片": 3, "硫磺蛾翼": 2 } },
  // starplain mid tier crafted by 老星岩 from 星霧原 drops (v1.20.0)
  { name: "星晶長劍", gold: 2050, materials: { "星砂狐尾毛": 4, "原石星晶片": 3 } },
  { name: "星龍鱗甲", gold: 1850, materials: { "原石星晶片": 3, "隕石蛾翼": 2 } },
  // mistplain mid tier crafted by 老海岩 from 霧海原 drops (v1.21.0)
  { name: "霧海長劍", gold: 2600, materials: { "霧海狐尾毛": 4, "古樹靈核": 3 } },
  { name: "霧龍鱗甲", gold: 2350, materials: { "古樹靈核": 3, "雲霧蛾翼": 2 } },
  // cloudplain mid tier crafted by 老雲岩 from 雲海原 drops (v1.22.0)
  { name: "雲海長劍", gold: 3200, materials: { "雲海狐尾毛": 4, "觀雲靈核": 3 } },
  { name: "雲龍鱗甲", gold: 2900, materials: { "觀雲靈核": 3, "霧雲蛾翼": 2 } },
  // windplain mid tier crafted by 老嵐岩 from 嵐海原 drops (v1.23.0)
  { name: "嵐海長劍", gold: 3900, materials: { "嵐海狐尾毛": 4, "觀嵐靈核": 3 } },
  { name: "嵐龍鱗甲", gold: 3550, materials: { "觀嵐靈核": 3, "霧嵐蛾翼": 2 } },
  // surgeplain mid tier crafted by 老瀾岩 from 瀾海原 drops (v1.24.0)
  { name: "瀾海長劍", gold: 4700, materials: { "瀾海狐尾毛": 4, "觀瀾靈核": 3 } },
  { name: "瀾龍鱗甲", gold: 4300, materials: { "觀瀾靈核": 3, "霧瀾蛾翼": 2 } },
  // surgeeast mid tier crafted by 老東岩 from 瀾海東原 drops (v1.25.0)
  { name: "瀾東長劍", gold: 5200, materials: { "瀾海東狐尾毛": 4, "觀瀾東靈核": 3 } },
  { name: "瀾東龍鱗甲", gold: 4800, materials: { "觀瀾東靈核": 3, "霧瀾東蛾翼": 2 } },
  // surgenorth mid tier crafted by 老北岩 from 瀾海北原 drops (v1.26.0)
  { name: "瀾北長劍", gold: 5800, materials: { "瀾海北狐尾毛": 4, "觀瀾北靈核": 3 } },
  { name: "瀾北龍鱗甲", gold: 5400, materials: { "觀瀾北靈核": 3, "霧瀾北蛾翼": 2 } },
  // surgepeak mid tier crafted by 老環岩 from 瀾海極原 drops (v1.27.0)
  { name: "瀾極長劍", gold: 6400, materials: { "瀾海極狐尾毛": 4, "觀極靈核": 3 } },
  { name: "瀾極龍鱗甲", gold: 6000, materials: { "觀極靈核": 3, "霧極蛾翼": 2 } },
  // surgesky mid tier crafted by 老天岩 from 瀾海天原 drops (v1.28.0)
  { name: "瀾天長劍", gold: 7000, materials: { "瀾海天狐尾毛": 4, "觀天靈核": 3 } },
  { name: "瀾天龍鱗甲", gold: 6800, materials: { "瀾海天龍鱗": 2, "霧天蛾翼": 4 } },
  // surgestar tier crafted by 老璇岩 from 瀾海星原 drops (v1.29.0)
  { name: "瀾星長劍", gold: 7600, materials: { "瀾海星狐尾毛": 4, "觀星靈核": 3 } },
  { name: "瀾星龍鱗甲", gold: 7400, materials: { "瀾海星龍鱗": 2, "霧星蛾翼": 4 } },
];
export function equipStats(equip) {
  let atk = 0, def = 0;
  for (const slot of ["weapon", "armor"]) {
    const e = equip?.[slot] ? equipByName(equip[slot]) : null;
    if (e) { atk += e.atk; def += e.def; }
  }
  return { atk, def };
}
export function buyEquipment(state, name) {
  const e = equipByName(name);
  if (!e) return { ok: false, reason: "沒有這件裝備" };
  if (!canAfford(state.gold, e.price)) return { ok: false, reason: "金幣不足" };
  state.gold -= e.price;
  state.bag.set(name, (state.bag.get(name) || 0) + 1);
  return { ok: true };
}
export function craftEquipment(state, name) {
  const r = CRAFT_RECIPES.find((c) => c.name === name);
  if (!r) return { ok: false, reason: "巴魯還不會打造這件" };
  if (!canAfford(state.gold, r.gold)) return { ok: false, reason: "金幣不足" };
  for (const [m, n] of Object.entries(r.materials))
    if ((state.bag.get(m) || 0) < n) return { ok: false, reason: `材料不足（需要${m}×${n}）` };
  state.gold -= r.gold;
  for (const [m, n] of Object.entries(r.materials)) {
    const left = state.bag.get(m) - n;
    if (left <= 0) state.bag.delete(m); else state.bag.set(m, left);
  }
  state.bag.set(name, (state.bag.get(name) || 0) + 1);
  return { ok: true };
}
// Equip from bag; the previously worn piece returns to the bag (never
// duplicated, never lost). Unequip returns it to the bag too.
export function equipItem(state, name) {
  const e = equipByName(name);
  if (!e) return { ok: false, reason: "這不是裝備" };
  if ((state.bag.get(name) || 0) <= 0) return { ok: false, reason: "背包裡沒有這件裝備" };
  const n = state.bag.get(name);
  if (n === 1) state.bag.delete(name); else state.bag.set(name, n - 1);
  const old = state.equip[e.slot];
  if (old) state.bag.set(old, (state.bag.get(old) || 0) + 1);
  state.equip[e.slot] = name;
  return { ok: true, replaced: old || null };
}
export function unequipItem(state, slot) {
  const old = state.equip[slot];
  if (!old) return { ok: false, reason: "這個部位沒有裝備" };
  state.equip[slot] = null;
  state.bag.set(old, (state.bag.get(old) || 0) + 1);
  return { ok: true };
}
// Armor DEF is flat reduction, always at least 1 damage through.
export function damageTaken(raw, def) { return Math.max(1, raw - def); }

// --- quests: guard field patrol (v1.4.0) + forest quests (v1.7.0) ---
export const QUEST = { name: "南郊巡邏委託", need: 10, minLevel: 1, mapId: "field",
                       rewardGold: 120, rewardItem: "紅藥水", rewardCount: 3 };
// v1.7.0: guard's forest hunt + merchant's mushroom-cap collection.
export const QUEST2 = { name: "南林清剿委託", need: 12, minLevel: 1, mapId: "forest",
                        rewardGold: 220, rewardItem: "紅藥水", rewardCount: 5 };
export const QUEST3 = { name: "菇傘片收集", need: 5, minLevel: 1, item: "菇傘片",
                        rewardGold: 180, rewardItem: "紅藥水", rewardCount: 2 };
// v1.8.0: guard's crab hunt, chains the forest (one-time, like the rest).
export const QUEST4 = { name: "溪石蟹討伐", need: 8, minLevel: 1, mapId: "forest",
                        monsterType: "crab",
                        rewardGold: 300, rewardItem: "紅藥水", rewardCount: 6 };
// Kill quest variant that only counts one monster type on the quest map.
// v1.9.0: Lanxi guard's forest sweep, chains the new town (one-time).
export const QUEST5 = { name: "嵐溪鎮巡守委託", need: 12, minLevel: 15, mapId: "forest",
                        rewardGold: 420, rewardItem: "紅藥水", rewardCount: 8 };
// v1.10.0 Lanxi quests: merchant crab-shell collection + resident's
// crab hunt (both one-time, save-persisted, old saves default to none).
export const QUEST6 = { name: "蟹殼片收集", need: 6, minLevel: 15, item: "蟹殼片",
                        rewardGold: 520, rewardItem: "紅藥水", rewardCount: 6 };
export const QUEST7 = { name: "溪邊清剿委託", need: 10, minLevel: 15, mapId: "forest",
                        monsterType: "crab",
                        rewardGold: 600, rewardItem: "紅藥水", rewardCount: 10 };
// v1.12.0 new quests (one-time, save-persisted, old saves default none)
export const QUEST8 = { name: "南林深巡委託", need: 15, minLevel: 1, mapId: "forest",
                        rewardGold: 750, rewardItem: "紅藥水", rewardCount: 12 };
export const QUEST9 = { name: "苔芽葉收集", need: 6, minLevel: 15, item: "苔芽葉",
                        rewardGold: 650, rewardItem: "紅藥水", rewardCount: 8 };
// v1.13.0 new quests (one-time, save-persisted, old saves default none)
export const QUEST10 = { name: "南林終巡委託", need: 18, minLevel: 1, mapId: "forest",
                        rewardGold: 900, rewardItem: "紅藥水", rewardCount: 15 };
export const QUEST11 = { name: "蟹殼精收集", need: 8, minLevel: 15, item: "蟹殼片",
                        rewardGold: 850, rewardItem: "紅藥水", rewardCount: 10 };
// v1.14.0 east-bank quests (one-time, save-persisted, old saves none)
export const QUEST12 = { name: "東岸清剿委託", need: 15, minLevel: 35, mapId: "eastbank",
                        rewardGold: 1100, rewardItem: "紅藥水", rewardCount: 15 };
export const QUEST13 = { name: "礁岩巨龜討伐", need: 1, minLevel: 35, mapId: "eastbank",
                        monsterType: "turtle",
                        rewardGold: 1500, rewardItem: "紅藥水", rewardCount: 20 };
export const QUEST14 = { name: "蘆葦穗收集", need: 8, minLevel: 35, item: "蘆葦穗",
                        rewardGold: 1000, rewardItem: "紅藥水", rewardCount: 12 };
// v1.15.0 new quests (one-time, save-persisted, old saves default none)
export const QUEST15 = { name: "東岸深巡委託", need: 20, minLevel: 35, mapId: "eastbank",
                        rewardGold: 1400, rewardItem: "紅藥水", rewardCount: 18 };
export const QUEST16 = { name: "霧燈芯收集", need: 8, minLevel: 35, item: "霧燈芯",
                        rewardGold: 1300, rewardItem: "紅藥水", rewardCount: 15 };
// v1.16.0 highland quests (one-time, save-persisted, old saves none)
export const QUEST17 = { name: "高地清剿委託", need: 18, minLevel: 45, mapId: "highland",
                        rewardGold: 1800, rewardItem: "紅藥水", rewardCount: 20 };
export const QUEST18 = { name: "霧瀑巨猿討伐", need: 1, minLevel: 45, mapId: "highland",
                        monsterType: "ape",
                        rewardGold: 2400, rewardItem: "紅藥水", rewardCount: 25 };
export const QUEST19 = { name: "松螢粉收集", need: 8, minLevel: 45, item: "松螢粉",
                        rewardGold: 1700, rewardItem: "紅藥水", rewardCount: 18 };
// v1.17.0 northfoot quests (one-time, save-persisted, old saves none)
export const QUEST20 = { name: "北麓清剿委託", need: 20, minLevel: 50, mapId: "northfoot",
                        rewardGold: 2600, rewardItem: "紅藥水", rewardCount: 25 };
export const QUEST21 = { name: "霧瀑古龍討伐", need: 1, minLevel: 50, mapId: "northfoot",
                        monsterType: "mistdragon",
                        rewardGold: 3400, rewardItem: "紅藥水", rewardCount: 30 };
export const QUEST22 = { name: "霧蛾翼收集", need: 8, minLevel: 50, item: "霧蛾翼",
                        rewardGold: 2400, rewardItem: "紅藥水", rewardCount: 22 };
// v1.18.0 snowridge quests (one-time, save-persisted, old saves none)
export const QUEST23 = { name: "雪嶺清剿委託", need: 22, minLevel: 55, mapId: "snowridge",
                        rewardGold: 3200, rewardItem: "紅藥水", rewardCount: 35 };
export const QUEST24 = { name: "雪嶺冰龍討伐", need: 1, minLevel: 55, mapId: "snowridge",
                        monsterType: "icedragon",
                        rewardGold: 4200, rewardItem: "紅藥水", rewardCount: 40 };
export const QUEST25 = { name: "冰蛾翼收集", need: 8, minLevel: 55, item: "冰蛾翼",
                        rewardGold: 3000, rewardItem: "紅藥水", rewardCount: 28 };
export const QUEST26 = { name: "熔谷清剿委託", need: 24, minLevel: 60, mapId: "lavavalley",
                        rewardGold: 4000, rewardItem: "紅藥水", rewardCount: 45 };
export const QUEST27 = { name: "熔谷炎龍討伐", need: 1, minLevel: 60, mapId: "lavavalley",
                        monsterType: "firedragon",
                        rewardGold: 5400, rewardItem: "紅藥水", rewardCount: 50 };
export const QUEST28 = { name: "硫磺蛾翼收集", need: 8, minLevel: 60, item: "硫磺蛾翼",
                        rewardGold: 3800, rewardItem: "紅藥水", rewardCount: 38 };
// v1.20.0 starplain quests (one-time, save-persisted, old saves none)
export const QUEST29 = { name: "星原清剿委託", need: 26, minLevel: 65, mapId: "starplain",
                        rewardGold: 5000, rewardItem: "紅藥水", rewardCount: 55 };
export const QUEST30 = { name: "星霧巨龍討伐", need: 1, minLevel: 65, mapId: "starplain",
                        monsterType: "stardragon",
                        rewardGold: 6800, rewardItem: "紅藥水", rewardCount: 60 };
export const QUEST31 = { name: "隕石蛾翼收集", need: 8, minLevel: 65, item: "隕石蛾翼",
                        rewardGold: 4700, rewardItem: "紅藥水", rewardCount: 45 };
// v1.21.0 mistplain quests (one-time, save-persisted, old saves none)
export const QUEST32 = { name: "霧海清剿委託", need: 28, minLevel: 70, mapId: "mistplain",
                        rewardGold: 6200, rewardItem: "紅藥水", rewardCount: 65 };
export const QUEST33 = { name: "霧海巨龍討伐", need: 1, minLevel: 70, mapId: "mistplain",
                        monsterType: "mistseadragon",
                        rewardGold: 8400, rewardItem: "紅藥水", rewardCount: 70 };
export const QUEST34 = { name: "雲霧蛾翼收集", need: 8, minLevel: 70, item: "雲霧蛾翼",
                        rewardGold: 5900, rewardItem: "紅藥水", rewardCount: 55 };
// v1.22.0 cloudplain quests (one-time, save-persisted, old saves none)
export const QUEST35 = { name: "雲海清剿委託", need: 30, minLevel: 75, mapId: "cloudplain",
                        rewardGold: 7200, rewardItem: "紅藥水", rewardCount: 75 };
export const QUEST36 = { name: "雲海巨龍討伐", need: 1, minLevel: 75, mapId: "cloudplain",
                        monsterType: "clouddragon",
                        rewardGold: 9800, rewardItem: "紅藥水", rewardCount: 80 };
export const QUEST37 = { name: "霧雲蛾翼收集", need: 8, minLevel: 75, item: "霧雲蛾翼",
                        rewardGold: 6800, rewardItem: "紅藥水", rewardCount: 65 };
// v1.23.0 windplain quests (one-time, save-persisted, old saves none)
export const QUEST38 = { name: "嵐海清剿委託", need: 32, minLevel: 80, mapId: "windplain",
                        rewardGold: 8200, rewardItem: "紅藥水", rewardCount: 85 };
export const QUEST39 = { name: "嵐海巨龍討伐", need: 1, minLevel: 80, mapId: "windplain",
                        monsterType: "winddragon",
                        rewardGold: 11200, rewardItem: "紅藥水", rewardCount: 90 };
export const QUEST40 = { name: "霧嵐蛾翼收集", need: 8, minLevel: 80, item: "霧嵐蛾翼",
                        rewardGold: 7600, rewardItem: "紅藥水", rewardCount: 70 };
// v1.24.0 surgeplain quests (one-time, save-persisted, old saves none)
export const QUEST41 = { name: "瀾海清剿委託", need: 34, minLevel: 85, mapId: "surgeplain",
                        rewardGold: 9200, rewardItem: "紅藥水", rewardCount: 95 };
export const QUEST42 = { name: "瀾海巨龍討伐", need: 1, minLevel: 85, mapId: "surgeplain",
                        monsterType: "surgedragon",
                        rewardGold: 12800, rewardItem: "紅藥水", rewardCount: 100 };
export const QUEST43 = { name: "霧瀾蛾翼收集", need: 8, minLevel: 85, item: "霧瀾蛾翼",
                        rewardGold: 8500, rewardItem: "紅藥水", rewardCount: 80 };
// v1.25.0 surgeeast quests (one-time, save-persisted, old saves none)
export const QUEST44 = { name: "瀾海東清剿委託", need: 36, minLevel: 90, mapId: "surgeeast",
                        rewardGold: 10200, rewardItem: "紅藥水", rewardCount: 100 };
export const QUEST45 = { name: "瀾海東巨龍討伐", need: 1, minLevel: 90, mapId: "surgeeast",
                        monsterType: "eastdragon",
                        rewardGold: 14200, rewardItem: "紅藥水", rewardCount: 110 };
export const QUEST46 = { name: "霧瀾東蛾翼收集", need: 8, minLevel: 90, item: "霧瀾東蛾翼",
                        rewardGold: 9400, rewardItem: "紅藥水", rewardCount: 90 };
// v1.26.0 surgenorth quests (one-time, save-persisted, old saves none)
export const QUEST47 = { name: "瀾海北清剿委託", need: 40, minLevel: 95, mapId: "surgenorth",
                        rewardGold: 11400, rewardItem: "紅藥水", rewardCount: 110 };
export const QUEST48 = { name: "瀾海北巨龍討伐", need: 1, minLevel: 95, mapId: "surgenorth",
                        monsterType: "northdragon",
                        rewardGold: 15600, rewardItem: "紅藥水", rewardCount: 120 };
export const QUEST49 = { name: "霧瀾北蛾翼收集", need: 8, minLevel: 95, item: "霧瀾北蛾翼",
                        rewardGold: 10400, rewardItem: "紅藥水", rewardCount: 100 };
// v1.27.0 surgepeak quests (one-time, save-persisted, old saves none)
export const QUEST50 = { name: "瀾海極清剿委託", need: 40, minLevel: 98, mapId: "surgepeak",
                        rewardGold: 12400, rewardItem: "紅藥水", rewardCount: 120 };
export const QUEST51 = { name: "瀾海極巨龍討伐", need: 1, minLevel: 98, mapId: "surgepeak",
                        monsterType: "peakdragon",
                        rewardGold: 16800, rewardItem: "紅藥水", rewardCount: 130 };
export const QUEST52 = { name: "霧極蛾翼收集", need: 8, minLevel: 98, item: "霧極蛾翼",
                        rewardGold: 11400, rewardItem: "紅藥水", rewardCount: 110 };
// v1.28.0 surgesky quests (one-time, save-persisted, old saves none)
export const QUEST53 = { name: "瀾海天清剿委託", need: 40, minLevel: 99, mapId: "surgesky",
                        rewardGold: 13500, rewardItem: "紅藥水", rewardCount: 130 };
export const QUEST54 = { name: "瀾海天巨龍討伐", need: 1, minLevel: 99, mapId: "surgesky",
                        monsterType: "skydragon",
                        rewardGold: 18200, rewardItem: "紅藥水", rewardCount: 140 };
export const QUEST55 = { name: "霧天蛾翼收集", need: 8, minLevel: 99, item: "霧天蛾翼",
                        rewardGold: 12400, rewardItem: "紅藥水", rewardCount: 120 };
// v1.29.0 surgestar quests (one-time, save-persisted, old saves none)
export const QUEST56 = { name: "瀾海星清剿委託", need: 40, minLevel: 100, mapId: "surgestar",
                        rewardGold: 14600, rewardItem: "紅藥水", rewardCount: 140 };
export const QUEST57 = { name: "瀾海星巨龍討伐", need: 1, minLevel: 100, mapId: "surgestar",
                        monsterType: "astraldragon",
                        rewardGold: 19600, rewardItem: "紅藥水", rewardCount: 150 };
export const QUEST58 = { name: "霧星蛾翼收集", need: 8, minLevel: 100, item: "霧星蛾翼",
                        rewardGold: 13400, rewardItem: "紅藥水", rewardCount: 130 };
export function questKillType(quest, mapId, monsterType, def = QUEST4) {
  if (monsterType !== def.monsterType) return null;
  return questKill(quest, mapId, def, monsterType);
}
export function acceptQuest(quest, def = null, level = MAX_LEVEL) {
  if (def && level < (def.minLevel || 1))
    return { ok: false, reason: `要 Lv.${def.minLevel} 才能接${def.name}` };
  if (quest.status === "active") return { ok: false, reason: "委託進行中" };
  if (quest.status === "done") return { ok: false, reason: "委託已完成" };
  quest.status = "active"; quest.kills = 0;
  return { ok: true };
}
// Only kills on the quest map while active count; returns progress
// info. v1.29.0 (return: 清剿 stuck 1/34): also bind the monster
// type -- def.monsterType for hunts, else allowedTypes (the quest
// map's own monster types, passed by main.js) for culls, so a kill
// of the wrong type/map can never silently eat or fake a count.
export function questKill(quest, mapId, def = QUEST,
                          monsterType = null, allowedTypes = null) {
  if (quest.status !== "active" || mapId !== def.mapId) return null;
  if (def.monsterType && monsterType !== def.monsterType) return null;
  if (!def.monsterType && allowedTypes && monsterType &&
      !allowedTypes.has(monsterType)) return null;
  quest.kills = Math.min(def.need, quest.kills + 1);
  return { kills: quest.kills, need: def.need, complete: quest.kills >= def.need };
}
export function claimQuest(state, quest, def = QUEST) {
  if (quest.status === "done") return { ok: false, reason: "獎勵已領過" };
  if (quest.status !== "active" || quest.kills < def.need)
    return { ok: false, reason: "委託還沒完成" };
  quest.status = "done";
  state.gold += def.rewardGold;
  state.bag.set(def.rewardItem,
    (state.bag.get(def.rewardItem) || 0) + def.rewardCount);
  return { ok: true, gold: def.rewardGold,
           item: def.rewardItem, count: def.rewardCount };
}
// Collection quest: turn in `need` of def.item from the bag (deducted).
export function claimCollectQuest(state, quest, def = QUEST3) {
  if (quest.status === "done") return { ok: false, reason: "獎勵已領過" };
  if (quest.status !== "active") return { ok: false, reason: "還沒接下收集委託" };
  const have = state.bag.get(def.item) || 0;
  if (have < def.need)
    return { ok: false, reason: `${def.item}還不夠（${have} / ${def.need}）` };
  const left = have - def.need;
  if (left <= 0) state.bag.delete(def.item); else state.bag.set(def.item, left);
  quest.status = "done";
  state.gold += def.rewardGold;
  state.bag.set(def.rewardItem,
    (state.bag.get(def.rewardItem) || 0) + def.rewardCount);
  return { ok: true, gold: def.rewardGold,
           item: def.rewardItem, count: def.rewardCount };
}

// --- quest guide (v1.11.0 return: Lv25 Lanxi quests could not be
// found). Every quest names where/who to accept+report and the route;
// main.js draws ! / ? markers over those NPCs and the quest panel
// tracks (auto-walk same map, route hint + auto-walk on arrival
// across maps). Coordinates resolve from scene NPC keys in main.js.
export const QUEST_GUIDES = [
  { id: "quest", def: QUEST, npcKey: "town:guard", npcName: "洛德拉守衛",
    mapId: "town", mapName: "洛德拉城", route: "洛德拉城中央廣場找守衛" },
  { id: "quest2", def: QUEST2, npcKey: "town:guard", npcName: "洛德拉守衛",
    mapId: "town", mapName: "洛德拉城", route: "洛德拉城中央廣場找守衛" },
  { id: "quest3", def: QUEST3, npcKey: "town:merchant", npcName: "商人阿金",
    mapId: "town", mapName: "洛德拉城", route: "洛德拉城市場找商人阿金" },
  { id: "quest4", def: QUEST4, npcKey: "town:guard", npcName: "洛德拉守衛",
    mapId: "town", mapName: "洛德拉城", route: "洛德拉城中央廣場找守衛" },
  { id: "quest5", def: QUEST5, npcKey: "lanxi:guard", npcName: "嵐溪守衛小嵐",
    mapId: "lanxi", mapName: "嵐溪鎮",
    route: "洛德拉城往南→洛德拉南郊往南→洛德拉南林往南→嵐溪鎮廣場找小嵐" },
  { id: "quest6", def: QUEST6, npcKey: "lanxi:merchant", npcName: "商人老周",
    mapId: "lanxi", mapName: "嵐溪鎮",
    route: "洛德拉城往南→洛德拉南郊往南→洛德拉南林往南→嵐溪鎮市集找老周" },
  { id: "quest7", def: QUEST7, npcKey: "lanxi:resident", npcName: "漁家小汀",
    mapId: "lanxi", mapName: "嵐溪鎮",
    route: "洛德拉城往南→洛德拉南郊往南→洛德拉南林往南→嵐溪鎮溪邊找小汀" },
  { id: "quest8", def: QUEST8, npcKey: "town:guard", npcName: "洛德拉守衛",
    mapId: "town", mapName: "洛德拉城", route: "洛德拉城中央廣場找守衛" },
  { id: "quest9", def: QUEST9, npcKey: "lanxi:resident", npcName: "漁家小汀",
    mapId: "lanxi", mapName: "嵐溪鎮",
    route: "洛德拉城往南→洛德拉南郊往南→洛德拉南林往南→嵐溪鎮溪邊找小汀" },
  { id: "quest10", def: QUEST10, npcKey: "town:guard", npcName: "洛德拉守衛",
    mapId: "town", mapName: "洛德拉城", route: "洛德拉城中央廣場找守衛" },
  { id: "quest11", def: QUEST11, npcKey: "lanxi:merchant", npcName: "商人老周",
    mapId: "lanxi", mapName: "嵐溪鎮",
    route: "洛德拉城往南→洛德拉南郊往南→洛德拉南林往南→嵐溪鎮市集找老周" },
  { id: "quest12", def: QUEST12, npcKey: "lanxi:guard", npcName: "嵐溪守衛小嵐",
    mapId: "lanxi", mapName: "嵐溪鎮",
    route: "嵐溪鎮往東→嵐溪東岸打怪，再回嵐溪鎮廣場找小嵐" },
  { id: "quest13", def: QUEST13, npcKey: "lanxi:guard", npcName: "嵐溪守衛小嵐",
    mapId: "lanxi", mapName: "嵐溪鎮",
    route: "嵐溪鎮往東→嵐溪東岸渡口打礁岩巨龜，再回嵐溪鎮廣場找小嵐" },
  { id: "quest14", def: QUEST14, npcKey: "lanxi:resident", npcName: "漁家小汀",
    mapId: "lanxi", mapName: "嵐溪鎮",
    route: "嵐溪鎮往東→嵐溪東岸蘆葦小妖掉蘆葦穗，再回嵐溪鎮溪邊找小汀" },
  { id: "quest15", def: QUEST15, npcKey: "lanxi:guard", npcName: "嵐溪守衛小嵐",
    mapId: "lanxi", mapName: "嵐溪鎮",
    route: "嵐溪鎮往東→嵐溪東岸打怪，再回嵐溪鎮廣場找小嵐" },
  { id: "quest16", def: QUEST16, npcKey: "lanxi:merchant", npcName: "商人老周",
    mapId: "lanxi", mapName: "嵐溪鎮",
    route: "嵐溪鎮往東→嵐溪東岸霧燈水母掉霧燈芯，再回嵐溪鎮市集找老周" },
  { id: "quest17", def: QUEST17, npcKey: "highland:guide", npcName: "嚮導阿嵐",
    mapId: "highland", mapName: "霧溪高地",
    route: "嵐溪東岸往北→霧溪高地營地找嚮導阿嵐接清剿" },
  { id: "quest18", def: QUEST18, npcKey: "highland:guide", npcName: "嚮導阿嵐",
    mapId: "highland", mapName: "霧溪高地",
    route: "霧溪高地過木橋到東岸打霧瀑巨猿，再回營地找嚮導阿嵐" },
  { id: "quest19", def: QUEST19, npcKey: "highland:hunter", npcName: "獵戶小霧",
    mapId: "highland", mapName: "霧溪高地",
    route: "霧溪高地松螢蛾掉松螢粉，再回營地找獵戶小霧" },
  { id: "quest20", def: QUEST20, npcKey: "mistfall:resident", npcName: "居民小霧溪",
    mapId: "mistfall", mapName: "霧瀑鎮",
    route: "霧溪高地往北→霧瀑鎮市集找小霧溪接清剿，再往北去霧瀑北麓" },
  { id: "quest21", def: QUEST21, npcKey: "mistfall:resident", npcName: "居民小霧溪",
    mapId: "mistfall", mapName: "霧瀑鎮",
    route: "霧瀑鎮往北→霧瀑北麓古龍巢打霧瀑古龍，再回霧瀑鎮找小霧溪" },
  { id: "quest22", def: QUEST22, npcKey: "mistfall:innkeeper", npcName: "旅店老闆小瀑",
    mapId: "mistfall", mapName: "霧瀑鎮",
    route: "霧瀑北麓瀑霧蛾掉霧蛾翼，再回霧瀑鎮旅店找小瀑" },
  { id: "quest23", def: QUEST23, npcKey: "snowpost:resident", npcName: "居民小嶺",
    mapId: "snowpost", mapName: "雪嶺驛",
    route: "霧瀑北麓往北→雪霧嶺往北→雪嶺驛廣場找小嶺接清剿，再回雪霧嶺" },
  { id: "quest24", def: QUEST24, npcKey: "snowpost:resident", npcName: "居民小嶺",
    mapId: "snowpost", mapName: "雪嶺驛",
    route: "雪嶺驛往南→雪霧嶺打雪嶺冰龍，再回雪嶺驛找小嶺" },
  { id: "quest25", def: QUEST25, npcKey: "snowpost:innkeeper", npcName: "驛站老闆小雪",
    mapId: "snowpost", mapName: "雪嶺驛",
    route: "雪霧嶺冰晶蛾掉冰蛾翼，再回雪嶺驛驛站找小雪" },
  { id: "quest26", def: QUEST26, npcKey: "lavapost:resident", npcName: "居民小熔",
    mapId: "lavapost", mapName: "熔谷驛",
    route: "雪嶺驛往北→熔霧谷往北→熔谷驛廣場找小熔接清剿，再回熔霧谷" },
  { id: "quest27", def: QUEST27, npcKey: "lavapost:resident", npcName: "居民小熔",
    mapId: "lavapost", mapName: "熔谷驛",
    route: "熔谷驛往南→熔霧谷打熔谷炎龍，再回熔谷驛找小熔" },
  { id: "quest28", def: QUEST28, npcKey: "lavapost:innkeeper", npcName: "驛站老闆小焰",
    mapId: "lavapost", mapName: "熔谷驛",
    route: "熔霧谷硫磺蛾掉硫磺蛾翼，再回熔谷驛驛站找小焰" },
  { id: "quest29", def: QUEST29, npcKey: "starpost:resident", npcName: "居民小原",
    mapId: "starpost", mapName: "星霧驛",
    route: "熔谷驛往北→星霧原往北→星霧驛廣場找小原接清剿，再回星霧原" },
  { id: "quest30", def: QUEST30, npcKey: "starpost:resident", npcName: "居民小原",
    mapId: "starpost", mapName: "星霧驛",
    route: "星霧驛往南→星霧原打星霧巨龍，再回星霧驛找小原" },
  { id: "quest31", def: QUEST31, npcKey: "starpost:innkeeper", npcName: "驛站老闆小星",
    mapId: "starpost", mapName: "星霧驛",
    route: "星霧原隕石蛾掉隕石蛾翼，再回星霧驛驛站找小星" },
  { id: "quest32", def: QUEST32, npcKey: "mistpost:resident", npcName: "居民小霧嵐",
    mapId: "mistpost", mapName: "霧海驛",
    route: "星霧驛往北→霧海原往北→霧海驛廣場找小霧嵐接清剿，再回霧海原" },
  { id: "quest33", def: QUEST33, npcKey: "mistpost:resident", npcName: "居民小霧嵐",
    mapId: "mistpost", mapName: "霧海驛",
    route: "霧海驛往南→霧海原古樹祭壇前打霧海巨龍，再回霧海驛找小霧嵐" },
  { id: "quest34", def: QUEST34, npcKey: "mistpost:innkeeper", npcName: "驛站老闆小海",
    mapId: "mistpost", mapName: "霧海驛",
    route: "霧海原雲霧蛾掉雲霧蛾翼，再回霧海驛驛站找小海" },
  { id: "quest35", def: QUEST35, npcKey: "cloudpost:resident", npcName: "居民小朵",
    mapId: "cloudpost", mapName: "雲海驛",
    route: "霧海驛往北→雲海原往北→雲海驛廣場找小朵接清剿，再回雲海原" },
  { id: "quest36", def: QUEST36, npcKey: "cloudpost:resident", npcName: "居民小朵",
    mapId: "cloudpost", mapName: "雲海驛",
    route: "雲海驛往南→雲海原觀雲台前打雲海巨龍，再回雲海驛找小朵" },
  { id: "quest37", def: QUEST37, npcKey: "cloudpost:innkeeper", npcName: "驛站老闆小雲",
    mapId: "cloudpost", mapName: "雲海驛",
    route: "雲海原霧雲蛾掉霧雲蛾翼，再回雲海驛驛站找小雲" },
  { id: "quest38", def: QUEST38, npcKey: "windpost:resident", npcName: "居民小晴",
    mapId: "windpost", mapName: "嵐海驛",
    route: "雲海驛往北→嵐海原往北→嵐海驛廣場找小晴接清剿，再回嵐海原" },
  { id: "quest39", def: QUEST39, npcKey: "windpost:resident", npcName: "居民小晴",
    mapId: "windpost", mapName: "嵐海驛",
    route: "嵐海驛往南→嵐海原觀嵐台前打嵐海巨龍，再回嵐海驛找小晴" },
  { id: "quest40", def: QUEST40, npcKey: "windpost:innkeeper", npcName: "驛站老闆小嵐",
    mapId: "windpost", mapName: "嵐海驛",
    route: "嵐海原霧嵐蛾掉霧嵐蛾翼，再回嵐海驛驛站找小嵐" },
  { id: "quest41", def: QUEST41, npcKey: "surgepost:resident", npcName: "居民小汐",
    mapId: "surgepost", mapName: "瀾海驛",
    route: "嵐海驛往北→瀾海原往北→瀾海驛廣場找小汐接清剿，再回瀾海原" },
  { id: "quest42", def: QUEST42, npcKey: "surgepost:resident", npcName: "居民小汐",
    mapId: "surgepost", mapName: "瀾海驛",
    route: "瀾海驛往南→瀾海原觀瀾台前打瀾海巨龍，再回瀾海驛找小汐" },
  { id: "quest43", def: QUEST43, npcKey: "surgepost:innkeeper", npcName: "驛站老闆小瀾",
    mapId: "surgepost", mapName: "瀾海驛",
    route: "瀾海原霧瀾蛾掉霧瀾蛾翼，再回瀾海驛驛站找小瀾" },
  { id: "quest44", def: QUEST44, npcKey: "surgeeastpost:resident", npcName: "居民小澪",
    mapId: "surgeeastpost", mapName: "瀾海東驛",
    route: "瀾海驛往北→瀾海東原往北→瀾海東驛廣場找小澪接清剿，再回瀾海東原" },
  { id: "quest45", def: QUEST45, npcKey: "surgeeastpost:resident", npcName: "居民小澪",
    mapId: "surgeeastpost", mapName: "瀾海東驛",
    route: "瀾海東驛往南→瀾海東原觀瀾東台前打瀾海東巨龍，再回瀾海東驛找小澪" },
  { id: "quest46", def: QUEST46, npcKey: "surgeeastpost:innkeeper", npcName: "驛站老闆小東",
    mapId: "surgeeastpost", mapName: "瀾海東驛",
    route: "瀾海東原霧瀾東蛾掉霧瀾東蛾翼，再回瀾海東驛驛站找小東" },
  { id: "quest47", def: QUEST47, npcKey: "surgenorthpost:resident", npcName: "居民小北",
    mapId: "surgenorthpost", mapName: "瀾海北驛",
    route: "瀾海東驛往北→瀾海北原往北→瀾海北驛中層街找小北接清剿，再回瀾海北原" },
  { id: "quest48", def: QUEST48, npcKey: "surgenorthpost:resident", npcName: "居民小北",
    mapId: "surgenorthpost", mapName: "瀾海北驛",
    route: "瀾海北驛往南→瀾海北原觀北台前打瀾海北巨龍，再回瀾海北驛找小北" },
  { id: "quest49", def: QUEST49, npcKey: "surgenorthpost:innkeeper", npcName: "驛站老闆小嶺北",
    mapId: "surgenorthpost", mapName: "瀾海北驛",
    route: "瀾海北原霧瀾北蛾掉霧瀾北蛾翼，再回瀾海北驛下層驛站找小嶺北" },
  { id: "quest50", def: QUEST50, npcKey: "surgepeakpost:resident", npcName: "居民小漪",
    mapId: "surgepeakpost", mapName: "瀾海極驛",
    route: "瀾海北驛往北→瀾海極原往北→瀾海極驛環形棧道找小漪接清剿，再回瀾海極原" },
  { id: "quest51", def: QUEST51, npcKey: "surgepeakpost:resident", npcName: "居民小漪",
    mapId: "surgepeakpost", mapName: "瀾海極驛",
    route: "瀾海極驛往南→瀾海極原觀極台前打瀾海極巨龍，再回瀾海極驛找小漪" },
  { id: "quest52", def: QUEST52, npcKey: "surgepeakpost:innkeeper", npcName: "驛站老闆小環",
    mapId: "surgepeakpost", mapName: "瀾海極驛",
    route: "瀾海極原霧極蛾掉霧極蛾翼，再回瀾海極驛環形棧道驛站找小環" },
  { id: "quest53", def: QUEST53, npcKey: "surgeskypost:resident", npcName: "居民小霄",
    mapId: "surgeskypost", mapName: "瀾海天驛",
    route: "瀾海極驛往北→瀾海天原往北→瀾海天驛三層高台找小霄接清剿，再回瀾海天原" },
  { id: "quest54", def: QUEST54, npcKey: "surgeskypost:resident", npcName: "居民小霄",
    mapId: "surgeskypost", mapName: "瀾海天驛",
    route: "瀾海極驛往北→瀾海天原往北→瀾海天驛三層高台找小霄接討伐，再回瀾海天原打瀾海天巨龍" },
  { id: "quest55", def: QUEST55, npcKey: "surgeskypost:innkeeper", npcName: "驛站老闆小天",
    mapId: "surgeskypost", mapName: "瀾海天驛",
    route: "瀾海極驛往北→瀾海天原霧天蛾掉霧天蛾翼，再往北到瀾海天驛驛站找小天" },
  { id: "quest56", def: QUEST56, npcKey: "surgestarpost:resident", npcName: "居民小曜",
    mapId: "surgestarpost", mapName: "瀾海星驛",
    route: "瀾海天驛往北→瀾海星原往北→瀾海星驛星環廣場找小曜接清剿，再回瀾海星原" },
  { id: "quest57", def: QUEST57, npcKey: "surgestarpost:resident", npcName: "居民小曜",
    mapId: "surgestarpost", mapName: "瀾海星驛",
    route: "瀾海星驛往南→瀾海星原東邊打瀾海星巨龍，再回瀾海星驛找小曜" },
  { id: "quest58", def: QUEST58, npcKey: "surgestarpost:innkeeper", npcName: "驛站老闆小璇",
    mapId: "surgestarpost", mapName: "瀾海星驛",
    route: "瀾海星原霧星蛾掉霧星蛾翼，再往北到瀾海星驛驛站找小璇" },
];
export function questGuideState(states, bag, level = MAX_LEVEL) {
  return QUEST_GUIDES.filter((g) => {
    const q = states[g.id] || { status: "none", kills: 0 };
    // v1.19.0: not-yet-unlocked quests are invisible in panel/markers;
    // already active/done quests stay visible at any level.
    return q.status !== "none" || level >= (g.def.minLevel || 1);
  }).map((g) => {
    const q = states[g.id] || { status: "none", kills: 0 };
    const have = g.def.item ? (bag.get(g.def.item) || 0) : q.kills;
    const ready = q.status === "active" && have >= g.def.need;
    const status = q.status === "done" ? "done" : ready ? "ready"
      : q.status === "active" ? "active" : "available";
    const marker = status === "ready" ? "?" : status === "available" ? "!"
      : status === "active" ? "…" : "";
    return { ...g, status, marker, minLevel: g.def.minLevel || 1,
             have: Math.min(have, g.def.need),
             need: g.def.need,
             label: `${g.def.name}｜${g.mapName}・${g.npcName}` };
  });
}

// --- job change: novice -> swordsman / mage at Lv5 via the guard ---
// (swordsman v1.6.0, mage v1.7.0.) Only the current job sheet is loaded
// on cold open (never two job sheets). One-way: no repeat, no switching.
export const JOBS = {
  novice: { name: "初心者", img: "novice.webp", atkBonus: 0, skillBonus: 0 },
  swordsman: { name: "劍士", img: "swordsman.webp", atkBonus: 6, skillBonus: 6 },
  mage: { name: "法師", img: "mage.webp", atkBonus: 2, skillBonus: 14 },
  // v1.8.0 archer formal job change (sample sheet from v1.7.0)
  archer: { name: "弓箭手", img: "archer.webp", atkBonus: 4, skillBonus: 10 },
  // v1.9.0: first-job set complete (sample sheets from v1.8.0)
  acolyte: { name: "服事", img: "acolyte.webp", atkBonus: 2, skillBonus: 8 },
  thief: { name: "盜賊", img: "thief.webp", atkBonus: 5, skillBonus: 8 },
  brawler: { name: "拳師", img: "brawler.webp", atkBonus: 6, skillBonus: 8 },
  // v1.11.0 second jobs formal (sample sheets v1.9.0/v1.10.0), Lv15,
  // each only from its own first-job line (no line jumping).
  knight: { name: "騎士", img: "knight.webp", atkBonus: 12, skillBonus: 14, tier: 2, from: "swordsman" },
  wizard: { name: "巫師", img: "wizard.webp", atkBonus: 5, skillBonus: 26, tier: 2, from: "mage" },
  hunter: { name: "獵人", img: "hunter.webp", atkBonus: 9, skillBonus: 20, tier: 2, from: "archer" },
  archbishop: { name: "大主教", img: "archbishop.webp", atkBonus: 5, skillBonus: 18, tier: 2, from: "acolyte" },
  assassin: { name: "刺客", img: "assassin.webp", atkBonus: 11, skillBonus: 18, tier: 2, from: "thief" },
  monk: { name: "武僧", img: "monk.webp", atkBonus: 12, skillBonus: 18, tier: 2, from: "brawler" },
  // v1.13.0 third jobs formal (sample sheets v1.12.0), Lv25, each only
  // from its own second-job line (no line jumping, one-way).
  lordknight: { name: "領主騎士", img: "lordknight.webp", atkBonus: 18, skillBonus: 22, tier: 3, from: "knight" },
  warlock: { name: "超魔導士", img: "warlock.webp", atkBonus: 8, skillBonus: 38, tier: 3, from: "wizard" },
  sniper: { name: "狙擊手", img: "sniper.webp", atkBonus: 14, skillBonus: 30, tier: 3, from: "hunter" },
  cardinal: { name: "樞機主教", img: "cardinal.webp", atkBonus: 8, skillBonus: 26, tier: 3, from: "archbishop" },
  crossassassin: { name: "十字刺客", img: "crossassassin.webp", atkBonus: 17, skillBonus: 26, tier: 3, from: "assassin" },
  champion: { name: "武術宗師", img: "champion.webp", atkBonus: 18, skillBonus: 26, tier: 3, from: "monk" },
};
export const SECOND_JOB_LEVEL = 15;
// Third-job sheets (v1.12.0 samples, formal jobs v1.13.0). The debug
// preview list stays for sheet inspection; it never writes the save.
export const THIRD_JOB_PREVIEWS = [
  { id: "lordknight", name: "領主騎士", img: "lordknight.webp", from: "knight" },
  { id: "warlock", name: "超魔導士", img: "warlock.webp", from: "wizard" },
  { id: "sniper", name: "狙擊手", img: "sniper.webp", from: "hunter" },
  { id: "cardinal", name: "樞機主教", img: "cardinal.webp", from: "archbishop" },
  { id: "crossassassin", name: "十字刺客", img: "crossassassin.webp", from: "assassin" },
  { id: "champion", name: "武術宗師", img: "champion.webp", from: "monk" },
];
export const SECOND_JOB_FOR = { swordsman: "knight", mage: "wizard",
  archer: "hunter", acolyte: "archbishop", thief: "assassin",
  brawler: "monk" };
export const THIRD_JOB_LEVEL = 25;
export const THIRD_JOB_FOR = { knight: "lordknight", wizard: "warlock",
  hunter: "sniper", archbishop: "cardinal", assassin: "crossassassin",
  monk: "champion" };
export function jobRank(job) {
  return job === "novice" ? 0 : JOBS[job]?.tier ? JOBS[job].tier
    : JOBS[job] ? 1 : 0;
}
export const JOB_CHANGE_LEVEL = 5;
export function sanitizeJob(v) { return JOBS[v] ? v : "novice"; }
// prog = {level, job}. Novice Lv5 -> any first job (six); first job
// Lv15 -> only its own second job; second job Lv25 -> only its own
// third job (six lines, no jumping, one-way).
export function jobChange(prog, target = "swordsman") {
  if (!JOBS[target] || target === "novice")
    return { ok: false, reason: "沒有這個職業" };
  const cur = sanitizeJob(prog.job);
  if (JOBS[target].tier === 2 || JOBS[target].tier === 3) {
    const needLv = JOBS[target].tier === 3 ? THIRD_JOB_LEVEL : SECOND_JOB_LEVEL;
    const tierName = JOBS[target].tier === 3 ? "三轉" : "二轉";
    if (cur !== JOBS[target].from)
      return { ok: false, reason: `只有${JOBS[JOBS[target].from].name}能轉職${JOBS[target].name}（你現在是${JOBS[cur].name}）` };
    if (prog.level < needLv)
      return { ok: false, reason: `要 Lv.${needLv} 才能${tierName}${JOBS[target].name}（你 Lv.${prog.level}）` };
  } else {
    if (cur !== "novice")
      return { ok: false, reason: `已經是${JOBS[cur].name}了，不能再轉職` };
    if (prog.level < JOB_CHANGE_LEVEL)
      return { ok: false, reason: `要 Lv.${JOB_CHANGE_LEVEL} 才能轉職（你 Lv.${prog.level}）` };
  }
  prog.job = target;
  return { ok: true };
}
// v1.7.0 job-save hardening (v1.6.0 return: job change did not stick).
// Job change is one-way, so a save must NEVER downgrade a changed job
// back to novice -- a stale tab / stale in-memory state periodically
// auto-saving would otherwise overwrite the job change. main.js runs
// every save through here against the currently stored save.
export function mergeJobForSave(storedRaw, progJob) {
  const stored = parseSave(storedRaw);
  const next = sanitizeJob(progJob);
  if (!stored || stored.job === next) return next;
  // never downgrade (second -> first/novice, first -> novice) and
  // never side-grade to another line from a stale tab; only the
  // stored job's own evolution may replace it.
  if (SECOND_JOB_FOR[stored.job] === next) return next;
  if (THIRD_JOB_FOR[stored.job] === next) return next;
  if (jobRank(stored.job) >= jobRank(next) && stored.job !== "novice")
    return stored.job;
  return next;
}
// v1.19.0 level-save hardening: a stale tab/state auto-saving must
// never downgrade level/exp either (Lv55 -> 50 -> 60 across loads).
// The higher progression always wins; equal level keeps higher exp.
export function mergeProgressForSave(storedRaw, prog) {
  const level = Math.round(clamp(prog.level, 1, MAX_LEVEL, 1));
  const exp = level >= MAX_LEVEL ? 0
    : Math.floor(clamp(prog.exp, 0, expNeed(level) - 1, 0));
  const stored = parseSave(storedRaw);
  if (!stored) return { level, exp };
  if (stored.level > level) return { level: stored.level, exp: stored.exp };
  if (stored.level === level && stored.exp > exp)
    return { level, exp: stored.exp };
  return { level, exp };
}
// v1.29.0 quest-save hardening (return: 清剿 count stuck 1/34):
// like job/level, a stale tab's periodic auto-save must never roll
// quest status/kills back. Per quest the higher status rank wins
// (done > active > none) and kills take the max. main.js runs every
// save through here and writes the merged states back to memory.
export const QUEST_IDS = ["quest",
  ...Array.from({ length: 57 }, (_, i) => `quest${i + 2}`)];
export function mergeQuestsForSave(storedRaw, states) {
  const stored = parseSave(storedRaw);
  const rank = { none: 0, active: 1, done: 2 };
  const out = {};
  for (const id of QUEST_IDS) {
    const cur = states[id] || { status: "none", kills: 0 };
    const old = stored ? stored[id] : null;
    if (!old) { out[id] = { status: cur.status, kills: cur.kills }; continue; }
    const status = rank[old.status] > rank[cur.status]
      ? old.status : cur.status;
    out[id] = { status,
      kills: status === "none" ? 0 : Math.max(cur.kills || 0, old.kills || 0) };
  }
  return out;
}
export function verifySavedProgress(storedRaw, expected) {
  const stored = parseSave(storedRaw);
  return !!stored && stored.level === expected.level &&
         stored.exp === expected.exp;
}
// Read-back check after writing a save: the stored job must match.
export function verifySavedJob(storedRaw, expectedJob) {
  const stored = parseSave(storedRaw);
  return !!stored && stored.job === sanitizeJob(expectedJob);
}

// --- auto lock-on (v1.6.0, mobile-simple): attack locks the nearest
// monster, faces it and auto-approaches into attack range; when it dies
// the next nearest is locked, far away releases. Skill stays radius-only.
export const LOCK_RANGE = 420;    // acquire range
export const LOCK_RELEASE = 560;  // keep current lock up to here
export const ATTACK_RANGE = 215;  // basic attack hits within this
export const ARCHER_ATTACK_RANGE = 380; // archer shoots from afar (v1.8.0)
export function attackRangeForJob(job) {
  return job === "archer" || job === "hunter" || job === "sniper"
    ? ARCHER_ATTACK_RANGE : ATTACK_RANGE;
}
// monsters: [{key,x,y,dead}]; current = locked monster or null.
// Keeps the current lock while alive and within release range, else
// picks the nearest living monster within acquire range, else null.
export function pickLockTarget(px, py, monsters, current) {
  const dist = (m) => Math.hypot(m.x - px, m.y - py);
  if (current && !current.dead && dist(current) <= LOCK_RELEASE) return current;
  let best = null, bd = LOCK_RANGE;
  for (const m of monsters) {
    if (m.dead) continue;
    const d = dist(m);
    if (d <= bd) { bd = d; best = m; }
  }
  return best;
}

// --- localStorage save: validate + clamp everything, bad data -> null ---
export const SAVE_KEY = "yiyu-rebuild-save-v1";
const clamp = (v, lo, hi, dflt) =>
  Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt;
export function serializeSave(s) {
  return JSON.stringify({ v: 1, level: s.level, exp: s.exp, gold: s.gold,
    bag: Object.fromEntries(s.bag), mapId: s.mapId,
    x: Math.round(s.x), y: Math.round(s.y),
    hp: Math.round(s.hp), sp: Math.round(s.sp),
    job: sanitizeJob(s.job),
    equip: s.equip || { weapon: null, armor: null },
    quest: s.quest || { status: "none", kills: 0 },
    quest2: s.quest2 || { status: "none", kills: 0 },
    quest3: s.quest3 || { status: "none", kills: 0 },
    quest4: s.quest4 || { status: "none", kills: 0 },
    quest5: s.quest5 || { status: "none", kills: 0 },
    quest6: s.quest6 || { status: "none", kills: 0 },
    quest7: s.quest7 || { status: "none", kills: 0 },
    quest8: s.quest8 || { status: "none", kills: 0 },
    quest9: s.quest9 || { status: "none", kills: 0 },
    quest10: s.quest10 || { status: "none", kills: 0 },
    quest11: s.quest11 || { status: "none", kills: 0 },
    quest12: s.quest12 || { status: "none", kills: 0 },
    quest13: s.quest13 || { status: "none", kills: 0 },
    quest14: s.quest14 || { status: "none", kills: 0 },
    quest15: s.quest15 || { status: "none", kills: 0 },
    quest16: s.quest16 || { status: "none", kills: 0 },
    quest17: s.quest17 || { status: "none", kills: 0 },
    quest18: s.quest18 || { status: "none", kills: 0 },
    quest19: s.quest19 || { status: "none", kills: 0 },
    quest20: s.quest20 || { status: "none", kills: 0 },
    quest21: s.quest21 || { status: "none", kills: 0 },
    quest22: s.quest22 || { status: "none", kills: 0 },
    quest23: s.quest23 || { status: "none", kills: 0 },
    quest24: s.quest24 || { status: "none", kills: 0 },
    quest25: s.quest25 || { status: "none", kills: 0 },
    quest26: s.quest26 || { status: "none", kills: 0 },
    quest27: s.quest27 || { status: "none", kills: 0 },
    quest28: s.quest28 || { status: "none", kills: 0 },
    quest29: s.quest29 || { status: "none", kills: 0 },
    quest30: s.quest30 || { status: "none", kills: 0 },
    quest31: s.quest31 || { status: "none", kills: 0 },
    quest32: s.quest32 || { status: "none", kills: 0 },
    quest33: s.quest33 || { status: "none", kills: 0 },
    quest34: s.quest34 || { status: "none", kills: 0 },
    quest35: s.quest35 || { status: "none", kills: 0 },
    quest36: s.quest36 || { status: "none", kills: 0 },
    quest37: s.quest37 || { status: "none", kills: 0 },
    quest38: s.quest38 || { status: "none", kills: 0 },
    quest39: s.quest39 || { status: "none", kills: 0 },
    quest40: s.quest40 || { status: "none", kills: 0 },
    quest41: s.quest41 || { status: "none", kills: 0 },
    quest42: s.quest42 || { status: "none", kills: 0 },
    quest43: s.quest43 || { status: "none", kills: 0 },
    quest44: s.quest44 || { status: "none", kills: 0 },
    quest45: s.quest45 || { status: "none", kills: 0 },
    quest46: s.quest46 || { status: "none", kills: 0 },
    quest47: s.quest47 || { status: "none", kills: 0 },
    quest48: s.quest48 || { status: "none", kills: 0 },
    quest49: s.quest49 || { status: "none", kills: 0 },
    quest50: s.quest50 || { status: "none", kills: 0 },
    quest51: s.quest51 || { status: "none", kills: 0 },
    quest52: s.quest52 || { status: "none", kills: 0 },
    quest53: s.quest53 || { status: "none", kills: 0 },
    quest54: s.quest54 || { status: "none", kills: 0 },
    quest55: s.quest55 || { status: "none", kills: 0 },
    quest56: s.quest56 || { status: "none", kills: 0 },
    quest57: s.quest57 || { status: "none", kills: 0 },
    quest58: s.quest58 || { status: "none", kills: 0 },
    hotbar: s.hotbar || [null, null, null, null] });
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
  const equip = { weapon: null, armor: null };
  if (o.equip && typeof o.equip === "object")
    for (const slot of ["weapon", "armor"]) {
      const e = equipByName(o.equip[slot]);
      if (e && e.slot === slot) equip[slot] = e.name;
    }
  const parseQuest = (q, def) => {
    const out = { status: "none", kills: 0 };
    if (q && typeof q === "object" &&
        ["none", "active", "done"].includes(q.status)) {
      out.status = q.status;
      out.kills = out.status === "none" ? 0
        : Math.floor(clamp(q.kills, 0, def.need, 0));
    }
    return out;
  };
  const quest = parseQuest(o.quest, QUEST);
  const quest2 = parseQuest(o.quest2, QUEST2);
  const quest3 = parseQuest(o.quest3, QUEST3);
  const quest4 = parseQuest(o.quest4, QUEST4);
  const quest5 = parseQuest(o.quest5, QUEST5);
  const quest6 = parseQuest(o.quest6, QUEST6);
  const quest7 = parseQuest(o.quest7, QUEST7);
  const quest8 = parseQuest(o.quest8, QUEST8);
  const quest9 = parseQuest(o.quest9, QUEST9);
  const quest10 = parseQuest(o.quest10, QUEST10);
  const quest11 = parseQuest(o.quest11, QUEST11);
  const quest12 = parseQuest(o.quest12, QUEST12);
  const quest13 = parseQuest(o.quest13, QUEST13);
  const quest14 = parseQuest(o.quest14, QUEST14);
  const quest15 = parseQuest(o.quest15, QUEST15);
  const quest16 = parseQuest(o.quest16, QUEST16);
  const quest17 = parseQuest(o.quest17, QUEST17);
  const quest18 = parseQuest(o.quest18, QUEST18);
  const quest19 = parseQuest(o.quest19, QUEST19);
  const quest20 = parseQuest(o.quest20, QUEST20);
  const quest21 = parseQuest(o.quest21, QUEST21);
  const quest22 = parseQuest(o.quest22, QUEST22);
  const quest23 = parseQuest(o.quest23, QUEST23);
  const quest24 = parseQuest(o.quest24, QUEST24);
  const quest25 = parseQuest(o.quest25, QUEST25);
  const quest26 = parseQuest(o.quest26, QUEST26);
  const quest27 = parseQuest(o.quest27, QUEST27);
  const quest28 = parseQuest(o.quest28, QUEST28);
  const quest29 = parseQuest(o.quest29, QUEST29);
  const quest30 = parseQuest(o.quest30, QUEST30);
  const quest31 = parseQuest(o.quest31, QUEST31);
  const quest32 = parseQuest(o.quest32, QUEST32);
  const quest33 = parseQuest(o.quest33, QUEST33);
  const quest34 = parseQuest(o.quest34, QUEST34);
  const quest35 = parseQuest(o.quest35, QUEST35);
  const quest36 = parseQuest(o.quest36, QUEST36);
  const quest37 = parseQuest(o.quest37, QUEST37);
  const quest38 = parseQuest(o.quest38, QUEST38);
  const quest39 = parseQuest(o.quest39, QUEST39);
  const quest40 = parseQuest(o.quest40, QUEST40);
  const quest41 = parseQuest(o.quest41, QUEST41);
  const quest42 = parseQuest(o.quest42, QUEST42);
  const quest43 = parseQuest(o.quest43, QUEST43);
  const quest44 = parseQuest(o.quest44, QUEST44);
  const quest45 = parseQuest(o.quest45, QUEST45);
  const quest46 = parseQuest(o.quest46, QUEST46);
  const quest47 = parseQuest(o.quest47, QUEST47);
  const quest48 = parseQuest(o.quest48, QUEST48);
  const quest49 = parseQuest(o.quest49, QUEST49);
  const quest50 = parseQuest(o.quest50, QUEST50);
  const quest51 = parseQuest(o.quest51, QUEST51);
  const quest52 = parseQuest(o.quest52, QUEST52);
  const quest53 = parseQuest(o.quest53, QUEST53);
  const quest54 = parseQuest(o.quest54, QUEST54);
  const quest55 = parseQuest(o.quest55, QUEST55);
  const quest56 = parseQuest(o.quest56, QUEST56);
  const quest57 = parseQuest(o.quest57, QUEST57);
  const quest58 = parseQuest(o.quest58, QUEST58);
  const hotbar = sanitizeHotbar(o.hotbar, sanitizeJob(o.job));
  return {
    hotbar,
    equip, quest, quest2, quest3, quest4, quest5, quest6, quest7, quest8,
    quest9, quest10, quest11, quest12, quest13, quest14, quest15, quest16,
    quest17, quest18, quest19, quest20, quest21, quest22,
    quest23, quest24, quest25, quest26, quest27, quest28,
    quest29, quest30, quest31, quest32, quest33, quest34,
    quest35, quest36, quest37, quest38, quest39, quest40, quest41, quest42, quest43, quest44, quest45, quest46, quest47, quest48, quest49, quest50, quest51, quest52, quest53, quest54, quest55, quest56, quest57, quest58,
    job: sanitizeJob(o.job),
    level,
    exp: level >= MAX_LEVEL ? 0 : Math.floor(clamp(o.exp, 0, expNeed(level) - 1, 0)),
    gold: Math.floor(clamp(o.gold, 0, 999999, 0)),
    bag,
    mapId: ["field", "forest", "lanxi", "eastbank", "highland",
            "mistfall", "northfoot", "snowridge", "snowpost", "lavavalley", "lavapost",
            "starplain", "starpost", "mistplain", "mistpost",
            "cloudplain", "cloudpost", "windplain", "windpost",
            "surgeplain", "surgepost",
            "surgeeast", "surgeeastpost",
            "surgenorth", "surgenorthpost",
            "surgepeak", "surgepeakpost",
            "surgesky", "surgeskypost",
            "surgestar", "surgestarpost"].includes(o.mapId)
      ? o.mapId : "town",
    x: clamp(o.x, 110, 2922, 1536),
    y: clamp(o.y, 250, 1660, 1120),
    hp: clamp(o.hp, 1, st.hpMax, st.hpMax),
    sp: clamp(o.sp, 0, st.spMax, st.spMax),
  };
}
