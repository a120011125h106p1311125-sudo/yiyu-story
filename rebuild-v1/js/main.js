import { VERSION } from "./version.js?v=v1.29.0";
import { loadImage, loadPriority } from "./asset.js?v=v1.29.0";
import { createEntity, setSheet, playerRows, playAct, tickAnim, entities,
         headOffset, poringHop, monsterFrame, removeMapEntities, countEntities } from "./entity.js?v=v1.29.0";
import { MAPS, MONSTER_TYPES, NPC_TYPES, RARE_DROP, collide, makeCamera,
         AGGRO_R, BOSS_LEASH_R, BOSS_AGGRO_R, bossPortalClear, portalRoute, TALK_RANGE, inSafeZone, portalTrigger, portalRearmed,
         arrivePoint, dropLabelVisible, tryMove, npcObstacles,
         PLAYER_R, MONSTER_R,
         sanitizePos, findPath, drawOrder, plateOccluded, occludingForeground, inMonsterZone } from "./scene.js?v=v1.29.0";
import { input, initInput } from "./ui.js?v=v1.29.0";
import { canMove, INVULN_T, MAX_LEVEL, expNeed, statsForLevel, gainExp,
         SKILL, skillForJob, skillsForJob, SKILL_ICONS, sanitizeHotbar, canUseSkill, skillTargets, applyHeal, POTION, REGEN, rollGold,
         canAfford, buyPotion, usePotion, SELL_PRICES, sellableItems, sellItem, BAG_TABS, bagItems,
         EQUIPMENT, CRAFT_RECIPES, equipStats, buyEquipment, craftEquipment,
         equipItem, unequipItem, damageTaken,
         QUEST, QUEST2, QUEST3, QUEST4, QUEST5, QUEST6, QUEST7, QUEST8, QUEST9,
         QUEST10, QUEST11, QUEST12, QUEST13, QUEST14, QUEST15, QUEST16,
         QUEST17, QUEST18, QUEST19, QUEST20, QUEST21, QUEST22,
         QUEST23, QUEST24, QUEST25, QUEST26, QUEST27, QUEST28,
         QUEST29, QUEST30, QUEST31, QUEST32, QUEST33, QUEST34,
         QUEST35, QUEST36, QUEST37, QUEST38, QUEST39, QUEST40,
         QUEST41, QUEST42, QUEST43,
         QUEST44, QUEST45, QUEST46,
         QUEST47, QUEST48, QUEST49,
         QUEST50, QUEST51, QUEST52,
         QUEST53, QUEST54, QUEST55,
         QUEST56, QUEST57, QUEST58,
         respawnTimeFor, dialogBlocked,
         DIALOG_COOLDOWN_MS, DIALOG_LEAVE_R, acceptQuest, questKill, questKillType,
         claimQuest, claimCollectQuest, questGuideState,
         JOBS, JOB_CHANGE_LEVEL, SECOND_JOB_LEVEL, SECOND_JOB_FOR,
         THIRD_JOB_LEVEL, THIRD_JOB_FOR, THIRD_JOB_PREVIEWS,
         jobChange, sanitizeJob,
         mergeJobForSave, verifySavedJob, mergeProgressForSave, mergeQuestsForSave,
         verifySavedProgress,
         LOCK_RANGE, LOCK_RELEASE, ATTACK_RANGE, attackRangeForJob,
         pickLockTarget,
         SAVE_KEY, serializeSave, parseSave } from "./progress.js?v=v1.29.0";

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
let switching = false, portalCd = 0, portalArmed = true; // anti-bounce v1.8.0
const sheetCache = new Map(); // img name -> ImageBitmap (loaded once)
const floaters = [];
const bag = new Map();        // item name -> count
const dropsByMap = { town: [], field: [], forest: [], lanxi: [], eastbank: [], highland: [], mistfall: [], northfoot: [], snowridge: [], snowpost: [], lavavalley: [], lavapost: [], starplain: [], starpost: [], mistplain: [], mistpost: [], cloudplain: [], cloudpost: [], windplain: [], windpost: [], surgeplain: [], surgepost: [], surgeeast: [], surgeeastpost: [], surgenorth: [], surgenorthpost: [], surgepeak: [], surgepeakpost: [], surgesky: [], surgeskypost: [], surgestar: [], surgestarpost: [] }; // rare drops stay on their map
let dropSeq = 1, dropsImg = null;
const prog = { level: 1, exp: 0, gold: 0, job: "novice" };
const equip = { weapon: null, armor: null };
const quest = { status: "none", kills: 0 };
const quest2 = { status: "none", kills: 0 }; // 南林清剿 (v1.7.0)
const quest3 = { status: "none", kills: 0 }; // 菇傘片收集 (v1.7.0)
const quest4 = { status: "none", kills: 0 }; // 溪石蟹討伐 (v1.8.0)
const quest5 = { status: "none", kills: 0 }; // 嵐溪鎮巡守 (v1.9.0)
const quest6 = { status: "none", kills: 0 }; // 蟹殼片收集 (v1.10.0)
const quest7 = { status: "none", kills: 0 }; // 溪邊清剿
const quest8 = { status: "none", kills: 0 }; // 南林深巡 (v1.12.0)
const quest9 = { status: "none", kills: 0 }; // 苔芽葉收集 (v1.12.0)
const quest10 = { status: "none", kills: 0 }; // 南林終巡 (v1.13.0)
const quest11 = { status: "none", kills: 0 }; // 蟹殼精收集 (v1.13.0)
const quest12 = { status: "none", kills: 0 }; // 東岸清剿 (v1.14.0)
const quest13 = { status: "none", kills: 0 }; // 礁岩巨龜討伐 (v1.14.0)
const quest14 = { status: "none", kills: 0 }; // 蘆葦穗收集 (v1.14.0)
const quest15 = { status: "none", kills: 0 }; // 東岸深巡 (v1.15.0)
const quest16 = { status: "none", kills: 0 }; // 霧燈芯收集 (v1.15.0)
const quest17 = { status: "none", kills: 0 }; // 高地清剿 (v1.16.0)
const quest18 = { status: "none", kills: 0 }; // 霧瀑巨猿討伐 (v1.16.0)
const quest19 = { status: "none", kills: 0 }; // 松螢粉收集 (v1.16.0)
const quest20 = { status: "none", kills: 0 }; // 北麓清剿 (v1.17.0)
const quest21 = { status: "none", kills: 0 }; // 霧瀑古龍討伐 (v1.17.0)
const quest22 = { status: "none", kills: 0 }; // 霧蛾翼收集 (v1.17.0)
const quest23 = { status: "none", kills: 0 }; // 雪嶺清剿 (v1.19.0)
const quest24 = { status: "none", kills: 0 }; // 雪嶺冰龍討伐 (v1.19.0)
const quest25 = { status: "none", kills: 0 }; // 冰蛾翼收集 (v1.18.0)
const quest26 = { status: "none", kills: 0 }; // 熔谷清剿 (v1.19.0)
const quest27 = { status: "none", kills: 0 }; // 熔谷炎龍討伐 (v1.19.0)
const quest28 = { status: "none", kills: 0 }; // 硫磺蛾翼收集 (v1.19.0)
const quest29 = { status: "none", kills: 0 }; // 星原清剿 (v1.20.0)
const quest30 = { status: "none", kills: 0 }; // 星霧巨龍討伐 (v1.20.0)
const quest31 = { status: "none", kills: 0 }; // 隕石蛾翼收集 (v1.20.0)
const quest32 = { status: "none", kills: 0 }; // 霧海清剿 (v1.21.0)
const quest33 = { status: "none", kills: 0 }; // 霧海巨龍討伐 (v1.21.0)
const quest34 = { status: "none", kills: 0 }; // 雲霧蛾翼收集 (v1.21.0)
const quest35 = { status: "none", kills: 0 }; // 雲海清剿 (v1.27.0)
const quest36 = { status: "none", kills: 0 }; // 雲海巨龍討伐 (v1.27.0)
const quest37 = { status: "none", kills: 0 }; // 霧雲蛾翼收集 (v1.27.0)
const quest38 = { status: "none", kills: 0 }; // 嵐海清剿 (v1.27.0)
const quest39 = { status: "none", kills: 0 }; // 嵐海巨龍討伐 (v1.27.0)
const quest40 = { status: "none", kills: 0 }; // 霧嵐蛾翼收集 (v1.27.0)
const quest41 = { status: "none", kills: 0 }; // 瀾海清剿 (v1.27.0)
const quest42 = { status: "none", kills: 0 }; // 瀾海巨龍討伐 (v1.27.0)
const quest43 = { status: "none", kills: 0 }; // 霧瀾蛾翼收集 (v1.27.0)
const quest44 = { status: "none", kills: 0 }; // 瀾海東清剿 (v1.27.0)
const quest45 = { status: "none", kills: 0 }; // 瀾海東巨龍討伐 (v1.27.0)
const quest46 = { status: "none", kills: 0 }; // 霧瀾東蛾翼收集 (v1.25.0)
const quest47 = { status: "none", kills: 0 }; // 瀾海北清剿 (v1.27.0)
const quest48 = { status: "none", kills: 0 }; // 瀾海北巨龍討伐 (v1.27.0)
const quest49 = { status: "none", kills: 0 }; // 霧瀾北蛾翼收集 (v1.26.0)
const quest50 = { status: "none", kills: 0 }; // 瀾海極清剿 (v1.27.0)
const quest51 = { status: "none", kills: 0 }; // 瀾海極巨龍討伐 (v1.27.0)
const quest52 = { status: "none", kills: 0 }; // 霧極蛾翼收集 (v1.27.0)
const quest53 = { status: "none", kills: 0 }; // 瀾海天清剿 (v1.28.0)
const quest54 = { status: "none", kills: 0 }; // 瀾海天巨龍討伐 (v1.28.0)
const quest55 = { status: "none", kills: 0 }; // 霧天蛾翼收集 (v1.28.0)
const quest56 = { status: "none", kills: 0 }; // 瀾海星清剿 (v1.29.0)
const quest57 = { status: "none", kills: 0 }; // 瀾海星巨龍討伐 (v1.29.0)
const quest58 = { status: "none", kills: 0 }; // 霧星蛾翼收集 (v1.29.0)
const gearState = () => ({ gold: prog.gold, bag, equip });
const questStates = () => ({ quest, quest2, quest3, quest4, quest5,
                             quest6, quest7, quest8, quest9, quest10, quest11, quest12, quest13, quest14,
                             quest15, quest16, quest17, quest18, quest19, quest20, quest21, quest22,
                             quest23, quest24, quest25, quest26, quest27, quest28,
                             quest29, quest30, quest31, quest32, quest33, quest34,
                             quest35, quest36, quest37, quest38, quest39, quest40,
                             quest41, quest42, quest43,
                             quest44, quest45, quest46,
                             quest47, quest48, quest49, quest50, quest51, quest52,
                             quest53, quest54, quest55, quest56, quest57, quest58 });
const questGuides = () => questGuideState(questStates(), bag, prog.level);
function guideNpcPos(g) {
  const n = MAPS[g.mapId].npcs.find((x) => x.key === g.npcKey);
  return n ? { x: n.x, y: n.y } : null;
}
function autoWalkToGuide(g) {
  const pos = guideNpcPos(g);
  if (!pos || g.mapId !== curMap.id) return false;
  pendingTalk = g.npcKey;
  input.target = { x: pos.x, y: pos.y + 60 };
  toast(`追蹤：${g.def.name} → ${g.npcName}`);
  return true;
}
function trackGuide(g) {
  trackedGuideId = g.id;
  $("questPanel").hidden = true;
  // v1.29.0 quest auto-hunt (owner: 任務要打怪按自動巡路會帶你去
  // 打怪): an active, unfinished kill/collect quest auto-paths to
  // the monster area (cross-map via portal BFS), locks and fights
  // until the count is enough, then heads back to the NPC. Manual
  // move/tap cancels any time.
  if (g.status === "active") {
    autoHuntId = g.id;
    toast(`自動巡路：${g.def.name} ${g.have} / ${g.need}（手動移動可中斷）`);
    return;
  }
  autoHuntId = null;
  if (g.mapId === curMap.id) autoWalkToGuide(g);
  else {
    const portal = portalRoute(MAPS, curMap.id, g.mapId);
    if (portal) { pendingTalk = g.npcKey;
      input.target = { x: portal.x, y: portal.y };
      toast(`追蹤${g.def.name}：${g.route}`); }
    else toast(`追蹤${g.def.name}：${g.route}（到${g.mapName}自動前往）`);
  }
}
let autoHuntId = null; // quest auto-hunt guide id (v1.29.0)
function huntPlan(g) {
  // where/what to fight for an active guide
  if (g.def.monsterType)
    return { mapId: g.def.mapId, types: new Set([g.def.monsterType]) };
  if (g.def.item) {
    const type = Object.keys(MONSTER_TYPES)
      .find((t) => MONSTER_TYPES[t].drop.name === g.def.item);
    const map = Object.values(MAPS)
      .find((m) => m.monsters.some((x) => x.type === type));
    return map ? { mapId: map.id, types: new Set([type]) } : null;
  }
  const map = MAPS[g.def.mapId];
  return map ? { mapId: map.id,
    types: new Set(map.monsters.map((x) => x.type)) } : null;
}
function routeToward(mapId) {
  const portal = portalRoute(MAPS, curMap.id, mapId);
  if (!portal) return false;
  if (!input.target ||
      Math.hypot(input.target.x - portal.x, input.target.y - portal.y) > 40)
    input.target = { x: portal.x, y: portal.y };
  return true;
}
function tickAutoHunt() {
  if (!autoHuntId || player.dead || dlgNpc || switching) return;
  if (input.x || input.y) { // manual move interrupts
    autoHuntId = null; trackedGuideId = null; pendingAttack = false;
    toast("已中斷自動巡路"); return;
  }
  const g = questGuides().find((x) => x.id === autoHuntId);
  if (!g || g.status === "done") { autoHuntId = null; return; }
  if (g.status === "ready") { // count enough: stop, head back to NPC
    autoHuntId = null; pendingAttack = false;
    toast(`${g.def.name}數量夠了！回${g.mapName}找${g.npcName}回報`);
    if (g.mapId === curMap.id) autoWalkToGuide(g);
    else routeToward(g.mapId);
    return;
  }
  const plan = huntPlan(g);
  if (!plan) { autoHuntId = null; return; }
  if (curMap.id !== plan.mapId) { // cross-map: portal BFS pathing
    if (!routeToward(plan.mapId)) {
      autoHuntId = null;
      toast(`自動巡路：${g.route}`);
    }
    return;
  }
  const cands = monsters().filter((m) => !m.dead && plan.types.has(m.type));
  const small = cands.filter((m) => MONSTER_TYPES[m.type].rareChance !== 1);
  const pool = small.length ? small : cands;
  if (!pool.length) { // all dead: wait at nearest home for respawn
    const homes = curMap.monsters.filter((x) => plan.types.has(x.type));
    if (homes.length) {
      const h = homes.reduce((a, b) =>
        Math.hypot(a.x - player.x, a.y - player.y) <
        Math.hypot(b.x - player.x, b.y - player.y) ? a : b);
      if (Math.hypot(h.x - player.x, h.y - player.y) > 160)
        input.target = { x: h.x, y: h.y };
    }
    return;
  }
  const m = pool.reduce((a, b) =>
    Math.hypot(a.x - player.x, a.y - player.y) <
    Math.hypot(b.x - player.x, b.y - player.y) ? a : b);
  lockKey = m.key; pendingAttack = true; // lock + auto-approach + swing
}
function renderQuestPanel() {
  const box = $("questList");
  box.innerHTML = "";
  for (const g of questGuides()) {
    const d = document.createElement("div");
    d.className = "eq-row" + (g.status === "done" ? " quest-done" : "");
    const stateText = g.status === "done" ? "已完成"
      : g.status === "ready" ? `可回報 ${g.have} / ${g.need}`
      : g.status === "active" ? `進行中 ${g.have} / ${g.need}`
      : "可接取";
    d.innerHTML = `<span class="grow">${g.marker ? g.marker + " " : ""}${g.label}<br><small>${stateText}｜${g.route}</small></span>`;
    const b = document.createElement("button");
    b.textContent = g.status === "done" ? "已完成"
      : g.status === "active" ? "自動巡路打怪" : "追蹤前往";
    b.disabled = g.status === "done";
    b.addEventListener("click", () => trackGuide(g));
    d.append(b); box.append(d);
  }
}
let skillCd = 0, sinceHurt = 99, saveT = 0, pendingTalk = null, dlgNpc = null;
const skillCds = {}; // per-skill cooldowns (v1.29.0 skill grid)
let hotbarT = 0;
let hotbar = [null, null, null, null]; // saved skill hotbar config
let dlgGuard = null; // v1.19.0: closed dialog cannot reopen until cooldown + leave
let lockKey = null, pendingAttack = false; // auto lock-on (v1.6.0)
let trackedGuideId = null; // quest tracking (v1.13.0)
const lockTarget = () => lockKey
  ? [...entities.values()].find((e) => e.key === lockKey) || null : null;
// auto-walk: A* waypoints around collision (v1.4.0), recomputed when the
// click target changes; stuck detection repaths once, then gives up.
let walkPath = [], walkTargetKey = null, stuckT = 0, stuckX = 0, stuckY = 0, repaths = 0;
const effects = []; // skill FX visuals (v1.15.0 per-kind, drawn behind
// entities/plates so they never cover the body or float over roofs)
const FX_COLORS = { slash: "#bfe8ff", fire: "#ff8a3d", arrow: "#ffe27a",
  holy: "#fff3b0", shadow: "#b48cff", fist: "#ffb36b",
  meteor: "#ff6b4a", star: "#9fd8ff" };
function pushFx(kind, x, y, tx, ty, radius) {
  if (effects.length > 60) effects.splice(0, effects.length - 60);
  effects.push({ kind, x, y, tx, ty, radius, t: 0, dur: 0.55,
                 seed: Math.random() * 6.28 });
}
let saved = null;
try { saved = parseSave(localStorage.getItem(SAVE_KEY)); } catch { saved = null; }
if (saved) {
  prog.level = saved.level; prog.exp = saved.exp; prog.gold = saved.gold;
  prog.job = sanitizeJob(saved.job);
  hotbar = sanitizeHotbar(saved.hotbar, prog.job);
  player.name = JOBS[prog.job].name;
  Object.assign(equip, saved.equip); Object.assign(quest, saved.quest);
  Object.assign(quest2, saved.quest2); Object.assign(quest3, saved.quest3);
  Object.assign(quest4, saved.quest4); Object.assign(quest5, saved.quest5);
  Object.assign(quest6, saved.quest6); Object.assign(quest7, saved.quest7);
  Object.assign(quest8, saved.quest8); Object.assign(quest9, saved.quest9);
  Object.assign(quest10, saved.quest10); Object.assign(quest11, saved.quest11);
  Object.assign(quest12, saved.quest12);
  Object.assign(quest13, saved.quest13);
  Object.assign(quest14, saved.quest14);
  Object.assign(quest15, saved.quest15);
  Object.assign(quest16, saved.quest16);
  Object.assign(quest17, saved.quest17);
  Object.assign(quest18, saved.quest18);
  Object.assign(quest19, saved.quest19);
  Object.assign(quest20, saved.quest20);
  Object.assign(quest21, saved.quest21);
  Object.assign(quest22, saved.quest22);
  Object.assign(quest23, saved.quest23);
  Object.assign(quest24, saved.quest24);
  Object.assign(quest25, saved.quest25);
  Object.assign(quest26, saved.quest26);
  Object.assign(quest27, saved.quest27);
  Object.assign(quest28, saved.quest28);
  Object.assign(quest29, saved.quest29);
  Object.assign(quest30, saved.quest30);
  Object.assign(quest31, saved.quest31);
  Object.assign(quest32, saved.quest32);
  Object.assign(quest33, saved.quest33);
  Object.assign(quest34, saved.quest34);
  Object.assign(quest35, saved.quest35);
  Object.assign(quest36, saved.quest36);
  Object.assign(quest37, saved.quest37);
  Object.assign(quest38, saved.quest38);
  Object.assign(quest39, saved.quest39);
  Object.assign(quest40, saved.quest40);
  Object.assign(quest41, saved.quest41);
  Object.assign(quest42, saved.quest42);
  Object.assign(quest43, saved.quest43);
  Object.assign(quest44, saved.quest44);
  Object.assign(quest45, saved.quest45);
  Object.assign(quest46, saved.quest46);
  Object.assign(quest47, saved.quest47);
  Object.assign(quest48, saved.quest48);
  Object.assign(quest49, saved.quest49);
  Object.assign(quest50, saved.quest50);
  Object.assign(quest51, saved.quest51);
  Object.assign(quest52, saved.quest52);
  Object.assign(quest53, saved.quest53);
  Object.assign(quest54, saved.quest54);
  Object.assign(quest55, saved.quest55);
  Object.assign(quest56, saved.quest56);
  Object.assign(quest57, saved.quest57);
  Object.assign(quest58, saved.quest58);
  for (const [k, v] of saved.bag) bag.set(k, v);
  const st = statsForLevel(prog.level);
  player.hpMax = st.hpMax; player.spMax = st.spMax;
  player.hp = saved.hp; player.sp = saved.sp;
  if (saved.mapId === "town") {
    const p = sanitizePos(MAPS.town, saved.x, saved.y);
    player.x = p.x; player.y = p.y;
  }
}
// Save with job-downgrade protection (v1.7.0): job change is one-way, so
// a stale tab/state auto-saving must never overwrite a changed job back
// to novice (v1.6.0 return point). Returns true when the stored save
// verifiably holds the current job (read-back check).
function saveGame() {
  try {
    const storedRaw = localStorage.getItem(SAVE_KEY);
    const job = mergeJobForSave(storedRaw, prog.job);
    const merged = mergeProgressForSave(storedRaw, prog);
    if (merged.level !== prog.level || merged.exp !== prog.exp) {
      prog.level = merged.level; prog.exp = merged.exp;
      const st = statsForLevel(prog.level);
      player.hpMax = st.hpMax; player.spMax = st.spMax;
      player.hp = Math.min(player.hp, player.hpMax);
      player.sp = Math.min(player.sp, player.spMax);
    }
    // v1.29.0: quest status/kills never roll back on auto-save
    const mergedQuests = mergeQuestsForSave(storedRaw, questStates());
    for (const [id, st] of Object.entries(mergedQuests))
      Object.assign(questStates()[id], st);
    localStorage.setItem(SAVE_KEY, serializeSave({
      level: prog.level, exp: prog.exp, gold: prog.gold, bag, equip,
      quest, quest2, quest3, quest4, quest5, quest6, quest7, quest8, quest9,
      quest10, quest11, quest12, quest13, quest14, quest15, quest16,
      quest17, quest18, quest19, quest20, quest21, quest22,
      quest23, quest24, quest25, quest26, quest27, quest28,
      quest29, quest30, quest31, quest32, quest33, quest34,
      quest35, quest36, quest37, quest38, quest39, quest40,
      quest41, quest42, quest43,
      quest44, quest45, quest46,
      quest47, quest48, quest49, quest50, quest51, quest52,
      quest53, quest54, quest55, quest56, quest57, quest58, job, hotbar,
      mapId: curMap.id, x: player.x, y: player.y, hp: player.hp, sp: player.sp }));
    const written = localStorage.getItem(SAVE_KEY);
    return verifySavedJob(written, job) &&
           verifySavedProgress(written, prog);
  } catch { return false; /* storage unavailable: game continues unsaved */ }
}
addEventListener("visibilitychange", () => { if (document.hidden) saveGame(); });

function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 1800);
}
const hudCache = new Map();
function setText(id, v) {
  if (hudCache.get(id) === v) return;
  hudCache.set(id, v); $(id).textContent = v;
}
function setTransform(id, v) {
  const k = id + ":t";
  if (hudCache.get(k) === v) return;
  hudCache.set(k, v); $(id).style.transform = v;
}
function syncHud() {
  setTransform("hpFill", `scaleX(${(Math.max(0, player.hp) / player.hpMax).toFixed(3)})`);
  setTransform("spFill", `scaleX(${(Math.max(0, player.sp) / player.spMax).toFixed(3)})`);
  setText("hpText", `${Math.max(0, Math.ceil(player.hp))} / ${player.hpMax}`);
  setText("spText", `${Math.floor(player.sp)} / ${player.spMax}`);
  setText("mapName", curMap.name);
  setText("lvText", `Lv.${prog.level}`);
  const need = prog.level >= MAX_LEVEL ? 0 : expNeed(prog.level);
  setTransform("expFill", `scaleX(${(need ? prog.exp / need : 1).toFixed(3)})`);
  setText("expText", need ? `EXP ${prog.exp} / ${need}` : "EXP MAX");
  const items = [...bag.entries()].map(([n, c]) => `${n}×${c}`).join("　");
  setText("bag", `🪙 ${prog.gold}　🎒 ${items || "背包是空的"}`);
  setText("potionCount", `×${bag.get(POTION.name) || 0}`);
  const chip = $("questChip");
  const chips = [];
  if (quest.status === "active")
    chips.push(quest.kills >= QUEST.need
      ? `📜 ${QUEST.name}完成！找守衛回報`
      : `📜 ${QUEST.name} ${quest.kills} / ${QUEST.need}`);
  if (quest2.status === "active")
    chips.push(quest2.kills >= QUEST2.need
      ? `📜 ${QUEST2.name}完成！找守衛回報`
      : `📜 ${QUEST2.name} ${quest2.kills} / ${QUEST2.need}`);
  if (quest3.status === "active")
    chips.push(`📜 ${QUEST3.name} ${Math.min(bag.get(QUEST3.item) || 0, QUEST3.need)} / ${QUEST3.need}（找阿金）`);
  if (quest4.status === "active")
    chips.push(quest4.kills >= QUEST4.need
      ? `📜 ${QUEST4.name}完成！找守衛回報`
      : `📜 ${QUEST4.name} ${quest4.kills} / ${QUEST4.need}`);
  if (quest5.status === "active")
    chips.push(quest5.kills >= QUEST5.need
      ? `📜 ${QUEST5.name}完成！找嵐溪守衛小嵐回報`
      : `📜 ${QUEST5.name} ${quest5.kills} / ${QUEST5.need}`);
  if (quest6.status === "active")
    chips.push(`📜 ${QUEST6.name} ${Math.min(bag.get(QUEST6.item) || 0, QUEST6.need)} / ${QUEST6.need}（找老周）`);
  if (quest7.status === "active")
    chips.push(quest7.kills >= QUEST7.need
      ? `📜 ${QUEST7.name}完成！找小汀回報`
      : `📜 ${QUEST7.name} ${quest7.kills} / ${QUEST7.need}`);
  if (quest8.status === "active")
    chips.push(quest8.kills >= QUEST8.need
      ? `📜 ${QUEST8.name}完成！找守衛回報`
      : `📜 ${QUEST8.name} ${quest8.kills} / ${QUEST8.need}`);
  if (quest9.status === "active")
    chips.push(`📜 ${QUEST9.name} ${Math.min(bag.get(QUEST9.item) || 0, QUEST9.need)} / ${QUEST9.need}（找小汀）`);
  if (quest10.status === "active")
    chips.push(quest10.kills >= QUEST10.need
      ? `📜 ${QUEST10.name}完成！找守衛回報`
      : `📜 ${QUEST10.name} ${quest10.kills} / ${QUEST10.need}`);
  if (quest11.status === "active")
    chips.push(`📜 ${QUEST11.name} ${Math.min(bag.get(QUEST11.item) || 0, QUEST11.need)} / ${QUEST11.need}（找老周）`);
  if (quest12.status === "active")
    chips.push(quest12.kills >= QUEST12.need
      ? `📜 ${QUEST12.name}完成！找嵐溪守衛小嵐回報`
      : `📜 ${QUEST12.name} ${quest12.kills} / ${QUEST12.need}`);
  if (quest13.status === "active")
    chips.push(quest13.kills >= QUEST13.need
      ? `📜 ${QUEST13.name}完成！找嵐溪守衛小嵐回報`
      : `📜 ${QUEST13.name} ${quest13.kills} / ${QUEST13.need}`);
  if (quest14.status === "active")
    chips.push(`📜 ${QUEST14.name} ${Math.min(bag.get(QUEST14.item) || 0, QUEST14.need)} / ${QUEST14.need}（找小汀）`);
  if (quest15.status === "active")
    chips.push(quest15.kills >= QUEST15.need
      ? `📜 ${QUEST15.name}完成！找嵐溪守衛小嵐回報`
      : `📜 ${QUEST15.name} ${quest15.kills} / ${QUEST15.need}`);
  if (quest16.status === "active")
    chips.push(`📜 ${QUEST16.name} ${Math.min(bag.get(QUEST16.item) || 0, QUEST16.need)} / ${QUEST16.need}（找老周）`);
  if (quest17.status === "active")
    chips.push(quest17.kills >= QUEST17.need
      ? `📜 ${QUEST17.name}完成！找嚮導阿嵐回報`
      : `📜 ${QUEST17.name} ${quest17.kills} / ${QUEST17.need}`);
  if (quest18.status === "active")
    chips.push(quest18.kills >= QUEST18.need
      ? `📜 ${QUEST18.name}完成！找嚮導阿嵐回報`
      : `📜 ${QUEST18.name} ${quest18.kills} / ${QUEST18.need}`);
  if (quest19.status === "active")
    chips.push(`📜 ${QUEST19.name} ${Math.min(bag.get(QUEST19.item) || 0, QUEST19.need)} / ${QUEST19.need}（找獵戶小霧）`);
  if (quest20.status === "active")
    chips.push(quest20.kills >= QUEST20.need
      ? `📜 ${QUEST20.name}完成！找小霧溪回報`
      : `📜 ${QUEST20.name} ${quest20.kills} / ${QUEST20.need}`);
  if (quest21.status === "active")
    chips.push(quest21.kills >= QUEST21.need
      ? `📜 ${QUEST21.name}完成！找小霧溪回報`
      : `📜 ${QUEST21.name} ${quest21.kills} / ${QUEST21.need}`);
  if (quest22.status === "active")
    chips.push(`📜 ${QUEST22.name} ${Math.min(bag.get(QUEST22.item) || 0, QUEST22.need)} / ${QUEST22.need}（找旅店小瀑）`);
  if (quest23.status === "active")
    chips.push(quest23.kills >= QUEST23.need
      ? `📜 ${QUEST23.name}完成！找小嶺回報`
      : `📜 ${QUEST23.name} ${quest23.kills} / ${QUEST23.need}`);
  if (quest24.status === "active")
    chips.push(quest24.kills >= QUEST24.need
      ? `📜 ${QUEST24.name}完成！找小嶺回報`
      : `📜 ${QUEST24.name} ${quest24.kills} / ${QUEST24.need}`);
  if (quest25.status === "active")
    chips.push(`📜 ${QUEST25.name} ${Math.min(bag.get(QUEST25.item) || 0, QUEST25.need)} / ${QUEST25.need}（找驛站小雪）`);
  if (quest26.status === "active")
    chips.push(quest26.kills >= QUEST26.need
      ? `📜 ${QUEST26.name}完成！找小熔回報`
      : `📜 ${QUEST26.name} ${quest26.kills} / ${QUEST26.need}`);
  if (quest27.status === "active")
    chips.push(quest27.kills >= QUEST27.need
      ? `📜 ${QUEST27.name}完成！找小熔回報`
      : `📜 ${QUEST27.name} ${quest27.kills} / ${QUEST27.need}`);
  if (quest28.status === "active")
    chips.push(`📜 ${QUEST28.name} ${Math.min(bag.get(QUEST28.item) || 0, QUEST28.need)} / ${QUEST28.need}（找驛站小焰）`);
  if (quest29.status === "active")
    chips.push(quest29.kills >= QUEST29.need
      ? `📜 ${QUEST29.name}完成！找小原回報`
      : `📜 ${QUEST29.name} ${quest29.kills} / ${QUEST29.need}`);
  if (quest30.status === "active")
    chips.push(quest30.kills >= QUEST30.need
      ? `📜 ${QUEST30.name}完成！找小原回報`
      : `📜 ${QUEST30.name} ${quest30.kills} / ${QUEST30.need}`);
  if (quest31.status === "active")
    chips.push(`📜 ${QUEST31.name} ${Math.min(bag.get(QUEST31.item) || 0, QUEST31.need)} / ${QUEST31.need}（找驛站小星）`);
  if (quest32.status === "active")
    chips.push(quest32.kills >= QUEST32.need
      ? `📜 ${QUEST32.name}完成！找小霧嵐回報`
      : `📜 ${QUEST32.name} ${quest32.kills} / ${QUEST32.need}`);
  if (quest33.status === "active")
    chips.push(quest33.kills >= QUEST33.need
      ? `📜 ${QUEST33.name}完成！找小霧嵐回報`
      : `📜 ${QUEST33.name} ${quest33.kills} / ${QUEST33.need}`);
  if (quest34.status === "active")
    chips.push(`📜 ${QUEST34.name} ${Math.min(bag.get(QUEST34.item) || 0, QUEST34.need)} / ${QUEST34.need}（找驛站小海）`);
  if (quest35.status === "active")
    chips.push(quest35.kills >= QUEST35.need
      ? `📜 ${QUEST35.name}完成！找小朵回報`
      : `📜 ${QUEST35.name} ${quest35.kills} / ${QUEST35.need}`);
  if (quest36.status === "active")
    chips.push(quest36.kills >= QUEST36.need
      ? `📜 ${QUEST36.name}完成！找小朵回報`
      : `📜 ${QUEST36.name} ${quest36.kills} / ${QUEST36.need}`);
  if (quest37.status === "active")
    chips.push(`📜 ${QUEST37.name} ${Math.min(bag.get(QUEST37.item) || 0, QUEST37.need)} / ${QUEST37.need}（找驛站小雲）`);
  if (quest38.status === "active")
    chips.push(quest38.kills >= QUEST38.need
      ? `📜 ${QUEST38.name}完成！找小晴回報`
      : `📜 ${QUEST38.name} ${quest38.kills} / ${QUEST38.need}`);
  if (quest39.status === "active")
    chips.push(quest39.kills >= QUEST39.need
      ? `📜 ${QUEST39.name}完成！找小晴回報`
      : `📜 ${QUEST39.name} ${quest39.kills} / ${QUEST39.need}`);
  if (quest40.status === "active")
    chips.push(`📜 ${QUEST40.name} ${Math.min(bag.get(QUEST40.item) || 0, QUEST40.need)} / ${QUEST40.need}（找驛站小嵐）`);
  if (quest41.status === "active")
    chips.push(quest41.kills >= QUEST41.need
      ? `📜 ${QUEST41.name}完成！找小汐回報`
      : `📜 ${QUEST41.name} ${quest41.kills} / ${QUEST41.need}`);
  if (quest42.status === "active")
    chips.push(quest42.kills >= QUEST42.need
      ? `📜 ${QUEST42.name}完成！找小汐回報`
      : `📜 ${QUEST42.name} ${quest42.kills} / ${QUEST42.need}`);
  if (quest43.status === "active")
    chips.push(`📜 ${QUEST43.name} ${Math.min(bag.get(QUEST43.item) || 0, QUEST43.need)} / ${QUEST43.need}（找驛站小瀾）`);
  if (quest44.status === "active")
    chips.push(quest44.kills >= QUEST44.need
      ? `📜 ${QUEST44.name}完成！找小澪回報`
      : `📜 ${QUEST44.name} ${quest44.kills} / ${QUEST44.need}`);
  if (quest45.status === "active")
    chips.push(quest45.kills >= QUEST45.need
      ? `📜 ${QUEST45.name}完成！找小澪回報`
      : `📜 ${QUEST45.name} ${quest45.kills} / ${QUEST45.need}`);
  if (quest46.status === "active")
    chips.push(`📜 ${QUEST46.name} ${Math.min(bag.get(QUEST46.item) || 0, QUEST46.need)} / ${QUEST46.need}（找驛站小東）`);
  if (quest47.status === "active")
    chips.push(quest47.kills >= QUEST47.need
      ? `📜 ${QUEST47.name}完成！找小北回報`
      : `📜 ${QUEST47.name} ${quest47.kills} / ${QUEST47.need}`);
  if (quest48.status === "active")
    chips.push(quest48.kills >= QUEST48.need
      ? `📜 ${QUEST48.name}完成！找小北回報`
      : `📜 ${QUEST48.name} ${quest48.kills} / ${QUEST48.need}`);
  if (quest49.status === "active")
    chips.push(`📜 ${QUEST49.name} ${Math.min(bag.get(QUEST49.item) || 0, QUEST49.need)} / ${QUEST49.need}（找驛站小嶺北）`);
  if (quest50.status === "active")
    chips.push(quest50.kills >= QUEST50.need
      ? `📜 ${QUEST50.name}完成！找小漪回報`
      : `📜 ${QUEST50.name} ${quest50.kills} / ${QUEST50.need}`);
  if (quest51.status === "active")
    chips.push(quest51.kills >= QUEST51.need
      ? `📜 ${QUEST51.name}完成！找小漪回報`
      : `📜 ${QUEST51.name} ${quest51.kills} / ${QUEST51.need}`);
  if (quest52.status === "active")
    chips.push(`📜 ${QUEST52.name} ${Math.min(bag.get(QUEST52.item) || 0, QUEST52.need)} / ${QUEST52.need}（找驛站小環）`);
  if (quest53.status === "active")
    chips.push(quest53.kills >= QUEST53.need
      ? `📜 ${QUEST53.name}完成！找小霄回報`
      : `📜 ${QUEST53.name} ${quest53.kills} / ${QUEST53.need}`);
  if (quest54.status === "active")
    chips.push(quest54.kills >= QUEST54.need
      ? `📜 ${QUEST54.name}完成！找小霄回報`
      : `📜 ${QUEST54.name} ${quest54.kills} / ${QUEST54.need}`);
  if (quest55.status === "active")
    chips.push(`📜 ${QUEST55.name} ${Math.min(bag.get(QUEST55.item) || 0, QUEST55.need)} / ${QUEST55.need}（找驛站小天）`);
  if (quest56.status === "active")
    chips.push(quest56.kills >= QUEST56.need
      ? `📜 ${QUEST56.name}完成！找小曜回報`
      : `📜 ${QUEST56.name} ${quest56.kills} / ${QUEST56.need}`);
  if (quest57.status === "active")
    chips.push(quest57.kills >= QUEST57.need
      ? `📜 ${QUEST57.name}完成！找小曜回報`
      : `📜 ${QUEST57.name} ${quest57.kills} / ${QUEST57.need}`);
  if (quest58.status === "active")
    chips.push(`📜 ${QUEST58.name} ${Math.min(bag.get(QUEST58.item) || 0, QUEST58.need)} / ${QUEST58.need}（找驛站小璇）`);
  chip.hidden = !chips.length;
  if (chips.length) setText("questChip", chips.join("　｜　"));
  const skill = skillForJob(prog.job);
  const cd = Math.ceil(skillCd);
  const btn = $("btnCast");
  const label = cd > 0 ? `${skill.name} ${cd}` : skill.name;
  if (btn.textContent !== label) btn.textContent = label;
  btn.classList.toggle("cd", cd > 0 || player.sp < skill.sp);
}
function ensureSheet(imgName, apply) {
  if (sheetCache.has(imgName)) { apply(sheetCache.get(imgName)); return; }
  loadImage(`assets/${imgName}?v=${VERSION}`).then((img) => {
    sheetCache.set(imgName, img); apply(img);
  }).catch(() => { // one retry, never silently keep the wrong sheet
    loadImage(`assets/${imgName}?v=${VERSION}&r=1`).then((img) => {
      sheetCache.set(imgName, img); apply(img);
    }).catch(() => {});
  });
}
function loadSheetAsync(imgName) {
  if (sheetCache.has(imgName)) return Promise.resolve(sheetCache.get(imgName));
  return loadImage(`assets/${imgName}?v=${VERSION}`)
    .catch(() => loadImage(`assets/${imgName}?v=${VERSION}&r=1`))
    .then((img) => { sheetCache.set(imgName, img); return img; });
}
// Single entry for swapping the player sheet (boot / job change / debug
// preview). The token invalidates any slower pending preview load so it
// can never overwrite a job-change sheet afterwards (v1.7.0 hardening).
let sheetToken = 0;
function applyPlayerSheet(imgName, img, label) {
  sheetToken++;
  // v1.19.0: every player sheet (formal/preview/restore) uses the
  // standard cell/foot/display size, so preview never scales up or
  // crops and restore always returns to the same size.
  player.cellW = 320; player.cellH = 256;
  player.foot = 239; player.displayH = 168;
  setSheet(player, img);
  player.sheetName = imgName;
  player.name = label;
  $("pName").textContent = label;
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
      cellW: 256, cellH: 192, foot: 175, displayH: t.displayH || 96,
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
    floaters.length = 0; effects.length = 0;
    lockKey = null; pendingAttack = false;
    curMap = target;
    mapImg = sheetCache.get(target.img);
    const ap = arrivePoint(curMap, arrive); // never land on a return portal
    player.x = ap.x; player.y = ap.y;
    input.target = null; walkPath = []; walkTargetKey = null;
    portalCd = 1.2; portalArmed = false; // re-arms after walking clear
    spawnMap(curMap);
    camera.follow(player, curMap);
    syncHud();
    saveGame();
    toast(curMap.name);
    // quest tracking: arriving on the target map auto-walks to the NPC
    if (trackedGuideId && !autoHuntId) {
      const g = questGuides().find((x) => x.id === trackedGuideId);
      if (g && g.mapId === curMap.id && g.status !== "done")
        setTimeout(() => autoWalkToGuide(g), 350);
    }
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
  // v1.29.0 kill dedupe (return: 清剿 count): one life counts once,
  // however many hits land in the same frame; respawn resets it.
  if (m.dead || m.killCounted) return;
  m.killCounted = true;
  const t = MONSTER_TYPES[m.type];
  const mapTypes = new Set(curMap.monsters.map((x) => x.type));
  m.dead = true; m.respawnT = respawnTimeFor(t); // v1.19.0: 20s / boss 90s
  addBag(t.drop.name); // normal drop: auto-pick into bag
  const gold = rollGold(t.gold);
  prog.gold += gold;
  floaters.push({ x: m.x, y: m.y - 130, text: `${t.drop.name} +1`, t: 0, color: "#ffe27a" });
  floaters.push({ x: m.x, y: m.y - 100, text: `金幣 +${gold}`, t: 0, color: "#ffd34d" });
  if (Math.random() < (t.rareChance ?? RARE_DROP.chance)) // rare: ground, label near
    dropsByMap[curMap.id].push({ id: dropSeq++, mapId: curMap.id, x: m.x + 26, y: m.y + 14,
                                 icon: RARE_DROP.icon, name: RARE_DROP.name });
  const qp = questKill(quest, curMap.id, QUEST, m.type, mapTypes);
  if (qp) toast(qp.complete ? `${QUEST.name}完成！回城找守衛回報`
                             : `${QUEST.name} ${qp.kills} / ${QUEST.need}`);
  const qp2 = questKill(quest2, curMap.id, QUEST2, m.type, mapTypes);
  if (qp2) toast(qp2.complete ? `${QUEST2.name}完成！回城找守衛回報`
                               : `${QUEST2.name} ${qp2.kills} / ${QUEST2.need}`);
  const qp4 = questKillType(quest4, curMap.id, m.type, QUEST4);
  if (qp4) toast(qp4.complete ? `${QUEST4.name}完成！回城找守衛回報`
                               : `${QUEST4.name} ${qp4.kills} / ${QUEST4.need}`);
  const qp5 = questKill(quest5, curMap.id, QUEST5, m.type, mapTypes);
  if (qp5) toast(qp5.complete ? `${QUEST5.name}完成！回嵐溪鎮找小嵐回報`
                               : `${QUEST5.name} ${qp5.kills} / ${QUEST5.need}`);
  const qp7 = questKillType(quest7, curMap.id, m.type, QUEST7);
  if (qp7) toast(qp7.complete ? `${QUEST7.name}完成！回嵐溪鎮找小汀回報`
                               : `${QUEST7.name} ${qp7.kills} / ${QUEST7.need}`);
  const qp8 = questKill(quest8, curMap.id, QUEST8, m.type, mapTypes);
  if (qp8) toast(qp8.complete ? `${QUEST8.name}完成！回城找守衛回報`
                               : `${QUEST8.name} ${qp8.kills} / ${QUEST8.need}`);
  const qp10 = questKill(quest10, curMap.id, QUEST10, m.type, mapTypes);
  if (qp10) toast(qp10.complete ? `${QUEST10.name}完成！回城找守衛回報`
                               : `${QUEST10.name} ${qp10.kills} / ${QUEST10.need}`);
  const qp12 = questKill(quest12, curMap.id, QUEST12, m.type, mapTypes);
  if (qp12) toast(qp12.complete ? `${QUEST12.name}完成！回嵐溪鎮找小嵐回報`
                               : `${QUEST12.name} ${qp12.kills} / ${QUEST12.need}`);
  const qp13 = questKillType(quest13, curMap.id, m.type, QUEST13);
  if (qp13) toast(qp13.complete ? `${QUEST13.name}完成！回嵐溪鎮找小嵐回報`
                               : `${QUEST13.name} ${qp13.kills} / ${QUEST13.need}`);
  const qp15 = questKill(quest15, curMap.id, QUEST15, m.type, mapTypes);
  if (qp15) toast(qp15.complete ? `${QUEST15.name}完成！回嵐溪鎮找小嵐回報`
                               : `${QUEST15.name} ${qp15.kills} / ${QUEST15.need}`);
  const qp17 = questKill(quest17, curMap.id, QUEST17, m.type, mapTypes);
  if (qp17) toast(qp17.complete ? `${QUEST17.name}完成！回營地找嚮導阿嵐回報`
                               : `${QUEST17.name} ${qp17.kills} / ${QUEST17.need}`);
  const qp18 = questKillType(quest18, curMap.id, m.type, QUEST18);
  if (qp18) toast(qp18.complete ? `${QUEST18.name}完成！回營地找嚮導阿嵐回報`
                               : `${QUEST18.name} ${qp18.kills} / ${QUEST18.need}`);
  const qp20 = questKill(quest20, curMap.id, QUEST20, m.type, mapTypes);
  if (qp20) toast(qp20.complete ? `${QUEST20.name}完成！回霧瀑鎮找小霧溪回報`
                               : `${QUEST20.name} ${qp20.kills} / ${QUEST20.need}`);
  const qp21 = questKillType(quest21, curMap.id, m.type, QUEST21);
  if (qp21) toast(qp21.complete ? `${QUEST21.name}完成！回霧瀑鎮找小霧溪回報`
                               : `${QUEST21.name} ${qp21.kills} / ${QUEST21.need}`);
  const qp23 = questKill(quest23, curMap.id, QUEST23, m.type, mapTypes);
  if (qp23) toast(qp23.complete ? `${QUEST23.name}完成！回雪嶺驛找小嶺回報`
                               : `${QUEST23.name} ${qp23.kills} / ${QUEST23.need}`);
  const qp24 = questKillType(quest24, curMap.id, m.type, QUEST24);
  if (qp24) toast(qp24.complete ? `${QUEST24.name}完成！回雪嶺驛找小嶺回報`
                               : `${QUEST24.name} ${qp24.kills} / ${QUEST24.need}`);
  const qp26 = questKill(quest26, curMap.id, QUEST26, m.type, mapTypes);
  if (qp26) toast(qp26.complete ? `${QUEST26.name}完成！回熔谷驛找小熔回報`
                               : `${QUEST26.name} ${qp26.kills} / ${QUEST26.need}`);
  const qp27 = questKillType(quest27, curMap.id, m.type, QUEST27);
  if (qp27) toast(qp27.complete ? `${QUEST27.name}完成！回熔谷驛找小熔回報`
                               : `${QUEST27.name} ${qp27.kills} / ${QUEST27.need}`);
  const qp29 = questKill(quest29, curMap.id, QUEST29, m.type, mapTypes);
  if (qp29) toast(qp29.complete ? `${QUEST29.name}完成！回星霧驛找小原回報`
                               : `${QUEST29.name} ${qp29.kills} / ${QUEST29.need}`);
  const qp30 = questKillType(quest30, curMap.id, m.type, QUEST30);
  if (qp30) toast(qp30.complete ? `${QUEST30.name}完成！回星霧驛找小原回報`
                               : `${QUEST30.name} ${qp30.kills} / ${QUEST30.need}`);
  const qp32 = questKill(quest32, curMap.id, QUEST32, m.type, mapTypes);
  if (qp32) toast(qp32.complete ? `${QUEST32.name}完成！回霧海驛找小霧嵐回報`
                               : `${QUEST32.name} ${qp32.kills} / ${QUEST32.need}`);
  const qp33 = questKillType(quest33, curMap.id, m.type, QUEST33);
  if (qp33) toast(qp33.complete ? `${QUEST33.name}完成！回霧海驛找小霧嵐回報`
                               : `${QUEST33.name} ${qp33.kills} / ${QUEST33.need}`);
  const qp35 = questKill(quest35, curMap.id, QUEST35, m.type, mapTypes);
  if (qp35) toast(qp35.complete ? `${QUEST35.name}完成！回雲海驛找小朵回報`
                               : `${QUEST35.name} ${qp35.kills} / ${QUEST35.need}`);
  const qp36 = questKillType(quest36, curMap.id, m.type, QUEST36);
  if (qp36) toast(qp36.complete ? `${QUEST36.name}完成！回雲海驛找小朵回報`
                               : `${QUEST36.name} ${qp36.kills} / ${QUEST36.need}`);
  const qp38 = questKill(quest38, curMap.id, QUEST38, m.type, mapTypes);
  if (qp38) toast(qp38.complete ? `${QUEST38.name}完成！回嵐海驛找小晴回報`
                               : `${QUEST38.name} ${qp38.kills} / ${QUEST38.need}`);
  const qp39 = questKillType(quest39, curMap.id, m.type, QUEST39);
  if (qp39) toast(qp39.complete ? `${QUEST39.name}完成！回嵐海驛找小晴回報`
                               : `${QUEST39.name} ${qp39.kills} / ${QUEST39.need}`);
  const qp41 = questKill(quest41, curMap.id, QUEST41, m.type, mapTypes);
  if (qp41) toast(qp41.complete ? `${QUEST41.name}完成！回瀾海驛找小汐回報`
                               : `${QUEST41.name} ${qp41.kills} / ${QUEST41.need}`);
  const qp42 = questKillType(quest42, curMap.id, m.type, QUEST42);
  if (qp42) toast(qp42.complete ? `${QUEST42.name}完成！回瀾海驛找小汐回報`
                               : `${QUEST42.name} ${qp42.kills} / ${QUEST42.need}`);
  const qp44 = questKill(quest44, curMap.id, QUEST44, m.type, mapTypes);
  if (qp44) toast(qp44.complete ? `${QUEST44.name}完成！回瀾海東驛找小澪回報`
                               : `${QUEST44.name} ${qp44.kills} / ${QUEST44.need}`);
  const qp45 = questKillType(quest45, curMap.id, m.type, QUEST45);
  if (qp45) toast(qp45.complete ? `${QUEST45.name}完成！回瀾海東驛找小澪回報`
                               : `${QUEST45.name} ${qp45.kills} / ${QUEST45.need}`);
  const qp47 = questKill(quest47, curMap.id, QUEST47, m.type, mapTypes);
  if (qp47) toast(qp47.complete ? `${QUEST47.name}完成！回瀾海北驛找小北回報`
                               : `${QUEST47.name} ${qp47.kills} / ${QUEST47.need}`);
  const qp48 = questKillType(quest48, curMap.id, m.type, QUEST48);
  if (qp48) toast(qp48.complete ? `${QUEST48.name}完成！回瀾海北驛找小北回報`
                               : `${QUEST48.name} ${qp48.kills} / ${QUEST48.need}`);
  const qp50 = questKill(quest50, curMap.id, QUEST50, m.type, mapTypes);
  if (qp50) toast(qp50.complete ? `${QUEST50.name}完成！回瀾海極驛找小漪回報`
                               : `${QUEST50.name} ${qp50.kills} / ${QUEST50.need}`);
  const qp51 = questKillType(quest51, curMap.id, m.type, QUEST51);
  if (qp51) toast(qp51.complete ? `${QUEST51.name}完成！回瀾海極驛找小漪回報`
                               : `${QUEST51.name} ${qp51.kills} / ${QUEST51.need}`);
  const qp53 = questKill(quest53, curMap.id, QUEST53, m.type, mapTypes);
  if (qp53) toast(qp53.complete ? `${QUEST53.name}完成！回瀾海天驛找小霄回報`
                               : `${QUEST53.name} ${qp53.kills} / ${QUEST53.need}`);
  const qp54 = questKillType(quest54, curMap.id, m.type, QUEST54);
  if (qp54) toast(qp54.complete ? `${QUEST54.name}完成！回瀾海天驛找小霄回報`
                               : `${QUEST54.name} ${qp54.kills} / ${QUEST54.need}`);
  const qp56 = questKill(quest56, curMap.id, QUEST56, m.type, mapTypes);
  if (qp56) toast(qp56.complete ? `${QUEST56.name}完成！回瀾海星驛找小曜回報`
                               : `${QUEST56.name} ${qp56.kills} / ${QUEST56.need}`);
  const qp57 = questKillType(quest57, curMap.id, m.type, QUEST57);
  if (qp57) toast(qp57.complete ? `${QUEST57.name}完成！回瀾海星驛找小曜回報`
                               : `${QUEST57.name} ${qp57.kills} / ${QUEST57.need}`);
  const gained = gainExp(prog, t.exp);
  if (gained) applyLevelUps(gained);
  else toast(`打倒${t.name}！經驗值 +${t.exp}`);
  syncHud(); saveGame();
}
function hitMonster(m, dmg, big = false) {
  if (!m || m.dead || !entities.has(m.id)) return;
  m.hp -= dmg; m.flashT = 0.15;
  // hit numbers: skill hits bigger + warm color (v1.15.0)
  floaters.push({ x: m.x, y: m.y - 110, text: String(dmg), t: 0,
                  color: big ? "#ffd34d" : "#fff", size: big ? 32 : 24 });
  if (m.hp <= 0) killMonster(m);
}
// Auto lock-on (v1.6.0, mobile-simple): attack locks the nearest monster
// within LOCK_RANGE, faces it, and auto-approaches until in ATTACK_RANGE;
// a dead/out-of-range lock retargets the next nearest (update loop).
function doAttack() {
  if (player.dead || player.act === "attack" || switching || dlgNpc) return;
  const range = attackRangeForJob(prog.job); // archer 380, others 215
  const m = pickLockTarget(player.x, player.y, monsters(), lockTarget());
  lockKey = m ? m.key : null;
  if (m) {
    faceToward(player, m.x, m.y);
    if (Math.hypot(m.x - player.x, m.y - player.y) > range) {
      pendingAttack = true;               // walk to it, hit on arrival
      input.target = { x: m.x, y: m.y };
      return;
    }
  }
  pendingAttack = false;
  playAct(player, "attack");
  setTimeout(() => {
    const t = lockTarget();
    const hit = t && !t.dead &&
      Math.hypot(t.x - player.x, t.y - player.y) <= range + 40
      ? t : nearestMonster(range);
    if (hit) hitMonster(hit, 16 + statsForLevel(prog.level).atkBonus +
      JOBS[prog.job].atkBonus + equipStats(equip).atk +
      Math.floor(Math.random() * 11));
  }, 170);
}
function doCast(skillName) { // job skill: AoE / single-target / heal(+damage)
  if (player.dead || player.act === "cast" || switching || dlgNpc) return;
  const skill = skillName
    ? skillsForJob(prog.job).find((x) => x.name === skillName)
    : skillForJob(prog.job);
  if (!skill) return;
  const cd = skillCds[skill.name] || 0;
  if (cd > 0) { toast(`${skill.name} 冷卻中 ${Math.ceil(cd)} 秒`); return; }
  if (!canUseSkill(player.sp, cd, skill)) { toast("SP 不足"); return; }
  const targets = skill.single
    ? [pickLockTarget(player.x, player.y, monsters(), lockTarget())]
        .filter((m) => m && Math.hypot(m.x - player.x, m.y - player.y) <= skill.radius)
    : skillTargets(player.x, player.y, monsters(), skill);
  if (skill.heal && player.hp >= player.hpMax && !targets.length) {
    toast(skill.dmg[1] > 0 ? "HP 已滿、附近也沒有怪，不用聖光"
                           : "HP 已滿，不用治癒");
    return; // never waste SP/cooldown
  }
  player.sp -= skill.sp; skillCds[skill.name] = skill.cd;
  if (skill === skillForJob(prog.job)) skillCd = skill.cd;
  syncHud(); renderHotbar();
  const m = targets[0] || nearestMonster(420);
  if (m) faceToward(player, m.x, m.y);
  playAct(player, "cast");
  setTimeout(() => {
    if (skill.heal) {
      pushFx("holy", player.x, player.y, player.x, player.y, 90);
      const healed = applyHeal(player, skill);
      if (healed > 0)
        floaters.push({ x: player.x, y: player.y - 195, text: `+${healed}`, t: 0, color: "#7dff8a" });
    }
    if (skill.dmg[1] > 0) {
      const hit = skill.single ? targets
        : skillTargets(player.x, player.y, monsters(), skill);
      // RO-style per-kind FX: ground ring at the caster (AoE radius) +
      // a burst/projectile per target; heal-only skills get holy above.
      pushFx(skill.fx || "slash", player.x, player.y,
             hit[0] ? hit[0].x : player.x, hit[0] ? hit[0].y : player.y,
             skill.single ? 80 : skill.radius);
      for (const t of hit) {
        if (skill.fx === "arrow" || skill.fx === "shadow" ||
            skill.fx === "fire" || skill.fx === "meteor" ||
            skill.fx === "star")
          pushFx(skill.fx, player.x, player.y, t.x, t.y, 70);
        hitMonster(t, skill.dmg[0] + statsForLevel(prog.level).atkBonus +
                      JOBS[prog.job].skillBonus + equipStats(equip).atk +
                      Math.floor(Math.random() * (skill.dmg[1] - skill.dmg[0] + 1)),
                      true);
      }
    }
    syncHud(); saveGame();
  }, 420);
}
function hurtPlayer(rawDmg) {
  if (player.dead || player.invulnT > 0) return;
  const dmg = damageTaken(rawDmg, equipStats(equip).def);
  player.hp -= dmg; player.invulnT = INVULN_T; sinceHurt = 0;
  floaters.push({ x: player.x, y: player.y - 185, text: String(dmg), t: 0, color: "#ff6b6b" });
  syncHud();
  if (player.hp <= 0) {
    player.dead = true; playAct(player, "death");
    setTimeout(() => { $("revive").hidden = false; }, 1100);
  } else playAct(player, "hurt");
}
$("btnPotion").addEventListener("click", () => {
  const r = usePotion({ gold: prog.gold, bag }, player, prog.level);
  if (!r.ok) { toast(r.reason); return; }
  floaters.push({ x: player.x, y: player.y - 195, text: `+${r.healed}`, t: 0, color: "#7dff8a" });
  syncHud(); saveGame();
});
const NPC_LINES = {
  guard: "洛德拉城很安全。中央廣場往南過橋就是城門傳送光圈，可以去洛德拉南郊；南郊再往南是洛德拉南林，南林再往南還有嵐溪鎮。記得帶紅藥水、被圍就跑出來。我這裡有巡邏與南林委託；另外 Lv.5 以上可以找我轉職，劍士、法師、弓箭手、服事、盜賊、拳師六選一；一轉 Lv.15 以上還能二轉騎士、巫師、獵人、大主教、刺客、武僧；二轉 Lv.25 以上還能三轉領主騎士、超魔導士、狙擊手、樞機主教、十字刺客、武術宗師（都照自己的職業線）。溪邊的溪石蟹最近很兇，我這裡也有討伐委託。",
  resident: "歡迎光臨小葵的攤位！可以跟我買紅藥水（回復依等級，Lv80 約 376 HP），打怪掉的東西也能賣給我換金幣喔。",
  merchant: "我是商人阿金！紅藥水和裝備都有賣，南林、東岸和高地的新裝備也進貨了。背包裡的掉落物我也收，星輝卡片高價收購；另外我在收集菇傘片，幫我留意一下。",
  blacksmith: "我是鐵匠巴魯，這座鍛造坊是我的。帶材料和金幣來，我幫你打造入門裝備；南林的材料能打造森紋長劍和苔紋法袍，東岸的潮汐鉗能打造潮汐長劍和潮鱗甲，高地的霧松尾毛還能打造霧松長劍和松鱗甲。",
  residentMale: "中央廣場變大了，教堂、旅店、市場、鍛造坊都在周邊，慢慢逛吧。",
  lanxiGuard: "歡迎來到嵐溪鎮！我是守衛小嵐。鎮上很安全；往東就是嵐溪東岸，蘆葦小妖、潮汐蟹將、霧燈水母都在那邊，渡口還有一隻礁岩巨龜，我這裡有東岸清剿和巨龜討伐委託。東岸往北還能去霧溪高地，營地有獵戶和嚮導。往北回洛德拉南林的路怪也有點多，巡守委託也拜託了。",
  lanxiMerchant: "我是商人老周，嵐溪鎮的雜貨都找我。紅藥水和東岸新裝備都有賣，打怪掉的東西我也收，星輝卡片高價收購喔。最近我在收蟹殼片，南林溪石蟹身上就有。",
  lanxiResident: "我是漁家小汀，溪裡的魚最肥了！往東的嵐溪東岸蘆葦很多，蘆葦小妖身上的蘆葦穗幫我收集一下好嗎？南林溪邊的溪石蟹也越來越兇，幫我清一清吧。",
  highlandHunter: "我是獵戶小霧，霧溪高地營地就我跟嚮導阿嵐。紅藥水和高地新裝備都有賣，打怪掉的東西我也收，星輝卡片高價收購。松螢蛾身上的松螢粉幫我收集一下，過木橋東岸的霧瀑巨猿可別一個人硬上。",
  highlandGuide: "我是嚮導阿嵐，霧溪高地的路我最熟。往南回嵐溪東岸；松林草地有霧松狸、溪澗蟹和松螢蛾，過木橋的東岸還有一隻霧瀑巨猿。我這裡有高地清剿和巨猿討伐委託，營地裡很安全，怪不會進來。往北過松林還能去霧瀑鎮，瀑布水車很漂亮。",
  mistfallInnkeeper: "歡迎來到霧瀑鎮旅店！我是小瀑。休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。北麓瀑霧蛾的霧蛾翼幫我收集一下好嗎？往北就是霧瀑北麓，古龍巢那邊小心一點。",
  mistfallSmith: "我是鐵匠老岩，霧瀑鎮的鍛造找我。霧瀑新裝備都有賣，帶北麓的材料和金幣來，我還能打造霜瀑長劍和龍鱗甲。往南回霧溪高地，往北去北麓打霜松狼、瀑霧蛾和北麓石靈，古龍可別一個人硬上。",
  mistfallResident: "我是小霧溪，住在霧瀑鎮。鎮上很安全，瀑布和水車就在東邊，過石橋能去東邊草地。往北的霧瀑北麓最近怪變多了，霜松狼、瀑霧蛾、北麓石靈都有，古龍巢還有一隻霧瀑古龍，我這裡有清剿和討伐委託，拜託了。北麓往北還能去雪霧嶺和雪嶺驛。",
  snowpostInnkeeper: "歡迎來到雪嶺驛！我是驛站老闆小雪。休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。雪霧嶺冰晶蛾的冰蛾翼幫我收集一下好嗎？往南就是雪霧嶺，冰瀑和礦洞口那邊小心一點。",
  snowpostSmith: "我是鐵匠老松，雪嶺驛的鍛造找我。雪嶺新裝備都有賣，帶雪霧嶺的材料和金幣來，我還能打造冰晶長劍和冰龍鱗甲。往南去雪霧嶺打雪松狐、冰晶蛾和嶺石靈，雪嶺冰龍可別一個人硬上。",
  snowpostResident: "我是小嶺，住在雪嶺驛。驛站很安全，市集和水井都在廣場邊。往南的雪霧嶺最近怪變多了，雪松狐、冰晶蛾、嶺石靈都有，還有一隻雪嶺冰龍，我這裡有清剿和討伐委託，拜託了。往北過雪嶺北路還能去熔霧谷和熔谷驛。",
  lavapostInnkeeper: "歡迎來到熔谷驛！我是驛站老闆小焰。休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。熔霧谷硫磺蛾的硫磺蛾翼幫我收集一下好嗎？往南就是熔霧谷，熔岩和硫磺池那邊小心一點。",
  lavapostSmith: "我是鐵匠老岩漿，熔谷驛的鍛造找我。熔谷新裝備都有賣，帶熔霧谷的材料和金幣來，我還能打造熔晶長劍和炎龍鱗甲。往南去熔霧谷打熔岩蜥、硫磺蛾和谷石靈，熔谷炎龍可別一個人硬上。",
  lavapostResident: "我是小熔，住在熔谷驛。驛站很安全，市集和水井都在廣場邊。往南的熔霧谷最近怪變多了，熔岩蜥、硫磺蛾、谷石靈都有，還有一隻熔谷炎龍，我這裡有清剿和討伐委託，拜託了。往北過熔谷北路還能去星霧原和星霧驛，隕石坑那邊小心一點。",
  starpostInnkeeper: "歡迎來到星霧驛！我是驛站老闆小星。休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。星霧原隕石蛾的隕石蛾翼幫我收集一下好嗎？往南就是星霧原，隕石坑和溪流那邊小心一點。",
  starpostSmith: "我是鐵匠老星岩，星霧驛的鍛造找我。星霧新裝備都有賣，帶星霧原的材料和金幣來，我還能打造星晶長劍和星龍鱗甲。往南去星霧原打星砂狐、隕石蛾和原石靈，星霧巨龍可別一個人硬上。",
  starpostResident: "我是小原，住在星霧驛。驛站很安全，市集和觀星塔都在廣場邊。往南的星霧原最近怪變多了，星砂狐、隕石蛾、原石靈都有，隕石坑邊還有一隻星霧巨龍，我這裡有清剿和討伐委託，拜託了。往北過星霧北路還能去霧海原和霧海驛，溪橋那邊小心一點。",
  mistpostInnkeeper: "歡迎來到霧海驛！我是驛站老闆小海。休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。霧海原雲霧蛾的雲霧蛾翼幫我收集一下好嗎？往南就是霧海原，雲霧溪和古樹祭壇那邊小心一點。",
  mistpostSmith: "我是鐵匠老海岩，霧海驛的鍛造找我。霧海新裝備都有賣，帶霧海原的材料和金幣來，我還能打造霧海長劍和霧龍鱗甲。往南去霧海原打霧海狐、雲霧蛾和古樹靈，霧海巨龍可別一個人硬上。",
  mistpostResident: "我是小霧嵐，住在霧海驛。驛站很安全，市集和古樹都在廣場邊。往南的霧海原最近怪變多了，霧海狐、雲霧蛾、古樹靈都有，古樹祭壇前還有一隻霧海巨龍，我這裡有清剿和討伐委託，拜託了。往北過霧海北路還能去雲海原和雲海驛，霧溪石橋那邊小心一點。",
  cloudpostInnkeeper: "歡迎來到雲海驛！我是驛站老闆小雲。休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。雲海原霧雲蛾的霧雲蛾翼幫我收集一下好嗎？往南就是雲海原，霧溪和觀雲台那邊小心一點。",
  cloudpostSmith: "我是鐵匠老雲岩，雲海驛的鍛造找我。雲海新裝備都有賣，帶雲海原的材料和金幣來，我還能打造雲海長劍和雲龍鱗甲。往南去雲海原打雲海狐、霧雲蛾和觀雲靈，雲海巨龍可別一個人硬上。",
  cloudpostResident: "我是小朵，住在雲海驛。驛站很安全，市集和古樹都在廣場邊。往南的雲海原最近怪變多了，雲海狐、霧雲蛾、觀雲靈都有，觀雲台前還有一隻雲海巨龍，我這裡有清剿和討伐委託，拜託了。",
  windpostInnkeeper: "歡迎來到嵐海驛！我是驛站老闆小嵐。休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。嵐海原霧嵐蛾的霧嵐蛾翼幫我收集一下好嗎？往南就是嵐海原，霧溪和觀嵐台那邊小心一點。",
  windpostSmith: "我是鐵匠老嵐岩，嵐海驛的鍛造找我。嵐海新裝備都有賣，帶嵐海原的材料和金幣來，我還能打造嵐海長劍和嵐龍鱗甲。往南去嵐海原打嵐海狐、霧嵐蛾和觀嵐靈，嵐海巨龍可別一個人硬上。",
  windpostResident: "我是小晴，住在嵐海驛。驛站很安全，市集和古樹都在廣場邊。往南的嵐海原最近怪變多了，嵐海狐、霧嵐蛾、觀嵐靈都有，觀嵐台前還有一隻嵐海巨龍，我這裡有清剿和討伐委託，拜託了。往北過嵐海北路還能去瀾海原和瀾海驛，霧溪石橋那邊小心一點。",
  surgepostInnkeeper: "歡迎來到瀾海驛！我是驛站老闆小瀾。休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。瀾海原霧瀾蛾的霧瀾蛾翼幫我收集一下好嗎？往南就是瀾海原，霧溪和觀瀾台那邊小心一點。",
  surgepostSmith: "我是鐵匠老瀾岩，瀾海驛的鍛造找我。瀾海新裝備都有賣，帶瀾海原的材料和金幣來，我還能打造瀾海長劍和瀾龍鱗甲。往南去瀾海原打瀾海狐、霧瀾蛾和觀瀾靈，瀾海巨龍可別一個人硬上。",
  surgepostResident: "我是小汐，住在瀾海驛。驛站很安全，市集和古樹都在廣場邊。往南的瀾海原最近怪變多了，瀾海狐、霧瀾蛾、觀瀾靈都有，觀瀾台前還有一隻瀾海巨龍，我這裡有清剿和討伐委託，拜託了。往北還能去瀾海東原和瀾海東驛，霧溪石橋那邊小心一點。",
  surgeeastpostInnkeeper: "歡迎來到瀾海東驛！我是驛站老闆小東。休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。瀾海東原霧瀾東蛾的霧瀾東蛾翼幫我收集一下好嗎？往南就是瀾海東原，霧溪和觀瀾東台那邊小心一點。",
  surgeeastpostSmith: "我是鐵匠老東岩，瀾海東驛的鍛造找我。瀾東新裝備都有賣，帶瀾海東原的材料和金幣來，我還能打造瀾東長劍和瀾東龍鱗甲。往南去瀾海東原打瀾海東狐、霧瀾東蛾和觀瀾東靈，瀾海東巨龍可別一個人硬上。",
  surgeeastpostResident: "我是小澪，住在瀾海東驛。驛站很安全，市集和水井亭都在廣場邊。往南的瀾海東原最近怪變多了，瀾海東狐、霧瀾東蛾、觀瀾東靈都有，觀瀾東台前還有一隻瀾海東巨龍，我這裡有清剿和討伐委託，拜託了。往北還能去瀾海北原和瀾海北驛，冰霧溪石橋那邊小心一點。",
  surgenorthpostInnkeeper: "歡迎來到瀾海北驛！我是驛站老闆小嶺北。休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。瀾海北原霧瀾北蛾的霧瀾北蛾翼幫我收集一下好嗎？往南就是瀾海北原，冰霧溪和觀北台那邊小心一點。",
  surgenorthpostSmith: "我是鐵匠老北岩，瀾海北驛吊橋市場的鍛造找我。瀾北新裝備都有賣，帶瀾海北原的材料和金幣來，我還能打造瀾北長劍和瀾北龍鱗甲。往南去瀾海北原打瀾海北狐、霧瀾北蛾和觀瀾北靈，瀾海北巨龍可別一個人硬上。",
  surgenorthpostResident: "我是小北，住在瀾海北驛。三層街都很安全，石階主道往上是瞭望塔，往東是吊橋市場。往南的瀾海北原最近怪變多了，瀾海北狐、霧瀾北蛾、觀瀾北靈都有，觀北台前還有一隻瀾海北巨龍，我這裡有清剿和討伐委託，拜託了。往北過山門還能去瀾海極原和瀾海極驛，冰藍裂隙那邊小心一點。",
  surgepeakpostInnkeeper: "歡迎來到瀾海極驛！我是驛站老闆小環。環形棧道繞著潟湖走一圈就是全鎮，休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。瀾海極原霧極蛾的霧極蛾翼幫我收集一下好嗎？往南就是瀾海極原，冰藍裂隙和觀極台那邊小心一點。",
  surgepeakpostSmith: "我是鐵匠老環岩，瀾海極驛環形棧道東邊的鍛造找我。瀾極新裝備都有賣，帶瀾海極原的材料和金幣來，我還能打造瀾極長劍和瀾極龍鱗甲。往南去瀾海極原打瀾海極狐、霧極蛾和觀極靈，瀾海極巨龍可別一個人硬上。",
  surgepeakpostResident: "我是小漪，住在瀾海極驛。環形棧道都很安全，潟湖在中間，房屋和攤販在外圈，放射木橋通到各邊。往南的瀾海極原最近怪變多了，瀾海極狐、霧極蛾、觀極靈都有，觀極台前還有一隻瀾海極巨龍，我這裡有清剿和討伐委託，拜託了。往北還能去瀾海天原和瀾海天驛，三層高台那邊小心一點。",
  surgeskypostInnkeeper: "歡迎來到瀾海天驛！我是驛站老闆小天。天空高台階梯城一層層往上，休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。瀾海天原霧天蛾的霧天蛾翼幫我收集一下好嗎？往南就是瀾海天原，那邊小心一點。",
  surgeskypostSmith: "我是鐵匠老天岩，瀾海天驛三層高台的鍛造找我。瀾天新裝備都有賣，帶瀾海天原的材料和金幣來，我還能打造瀾天長劍和瀾天龍鱗甲。往南去瀾海天原打瀾海天狐、霧天蛾和觀天靈，瀾海天巨龍可別一個人硬上。",
  surgeskypostResident: "我是小霄，住在瀾海天驛。三層高台都很安全，石階往下就是驛站和市集。往南的瀾海天原最近怪變多了，瀾海天狐、霧天蛾、觀天靈都有，還有一隻瀾海天巨龍，我這裡有清剿和討伐委託，拜託了。",
  surgestarpostInnkeeper: "歡迎來到瀾海星驛！我是驛站老闆小璇。星環觀測城五條大道都通中央渾天儀塔，休息可以補滿 HP/SP 並存檔，紅藥水也有賣，打怪掉的東西我也收，星輝卡片高價收購。瀾海星原霧星蛾的霧星蛾翼幫我收集一下好嗎？往南就是瀾海星原，那邊小心一點。",
  surgestarpostSmith: "我是鐵匠老璇岩，瀾海星驛東邊大道的鍛造找我。瀾星新裝備都有賣，帶瀾海星原的材料和金幣來，我還能打造瀾星長劍和瀾星龍鱗甲。往南去瀾海星原打瀾海星狐、霧星蛾和觀星靈，瀾海星巨龍可別一個人硬上。",
  surgestarpostResident: "我是小曜，住在瀾海星驛。星環廣場和五條大道都很安全。往南的瀾海星原最近怪變多了，瀾海星狐、霧星蛾、觀星靈都有，還有一隻瀾海星巨龍，我這裡有清剿和討伐委託，拜託了。",
};
const SHOP_TYPES = new Set(["resident", "merchant", "lanxiMerchant", "highlandHunter", "mistfallInnkeeper", "snowpostInnkeeper", "lavapostInnkeeper", "starpostInnkeeper", "mistpostInnkeeper", "cloudpostInnkeeper", "windpostInnkeeper", "surgepostInnkeeper", "surgeeastpostInnkeeper", "surgenorthpostInnkeeper", "surgepeakpostInnkeeper", "surgeskypostInnkeeper", "surgestarpostInnkeeper"]);
let pendingSell = null; // item name awaiting sell confirmation
let pendingJobConfirm = null; // job id awaiting confirmation (v1.7.0)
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
        if (dlgNpc) renderDlgExtra(dlgNpc); // gold changed: refresh buy buttons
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
const eqIcon = (icon) =>
  `<i class="eqicon" style="background-image:url(assets/equip.webp?v=${VERSION});background-position:-${(icon % 67) * 42}px -${Math.floor(icon / 67) * 42}px"></i>`;
const eqDesc = (e) => e.slot === "weapon" ? `武器 ATK +${e.atk}` : `防具 DEF +${e.def}`;
// Per-NPC extra dialog section: merchant sells equipment, blacksmith
// crafts low tier, guard gives/claims the patrol quest.
// Generic kill/collect quest dialog rows (v1.14.0, same rules as the
// hand-written ones: accept -> progress -> claim once, save-persisted).
function killQuestRows(box, row, npc, quest, def, acceptText, doneText) {
  const head = document.createElement("div");
  head.innerHTML = `<div class="eq-sub">📜 ${def.name}：打倒 ${def.need} 隻，獎勵 ${def.rewardGold} 金幣＋${def.rewardItem}×${def.rewardCount}</div>`;
  box.append(head);
  if (quest.status === "none" && prog.level < (def.minLevel || 1))
    row(`<span class="grow">🔒 Lv.${def.minLevel} 解鎖（你 Lv.${prog.level}）</span>`,
        "未解鎖", () => {}, true);
  else if (quest.status === "none")
    row(`<span class="grow">接下委託後，打倒的怪才會計數。</span>`, "接受委託", () => {
      if (!acceptQuest(quest, def, prog.level).ok) return;
      syncHud(); saveGame(); renderDlgExtra(npc);
      $("dlgInfo").textContent = acceptText;
    });
  else if (quest.status === "active" && quest.kills < def.need)
    row(`<span class="grow">進行中：已打倒 ${quest.kills} / ${def.need} 隻</span>`, "進行中", () => {}, true);
  else if (quest.status === "active")
    row(`<span class="grow">已打倒 ${quest.kills} / ${def.need} 隻，辛苦了！</span>`, "領取獎勵", () => {
      const st = gearState(); const r = claimQuest(st, quest, def);
      prog.gold = st.gold;
      $("dlgInfo").textContent = r.ok
        ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
      if (r.ok) { syncHud(); saveGame(); renderDlgExtra(npc); }
    });
  else
    row(`<span class="grow">${doneText}</span>`, "已完成", () => {}, true);
}
function collectQuestRows(box, row, npc, quest, def, acceptText, doneText) {
  const head = document.createElement("div");
  head.innerHTML = `<div class="eq-sub">📜 ${def.name}：收集${def.item} ${def.need} 個，獎勵 ${def.rewardGold} 金幣＋${def.rewardItem}×${def.rewardCount}</div>`;
  box.append(head);
  if (quest.status === "none" && prog.level < (def.minLevel || 1))
    row(`<span class="grow">🔒 Lv.${def.minLevel} 解鎖（你 Lv.${prog.level}）</span>`,
        "未解鎖", () => {}, true);
  else if (quest.status === "none")
    row(`<span class="grow">接下後收集${def.item}，湊滿回來找我。</span>`, "接受委託", () => {
      if (!acceptQuest(quest, def, prog.level).ok) return;
      syncHud(); saveGame(); renderDlgExtra(npc);
      $("dlgInfo").textContent = acceptText;
    });
  else if (quest.status === "active")
    row(`<span class="grow">已收集 ${bag.get(def.item) || 0} / ${def.need} 個${def.item}</span>`,
      "繳交領獎", () => {
        const st = gearState(); const r = claimCollectQuest(st, quest, def);
        prog.gold = st.gold;
        $("dlgInfo").textContent = r.ok
          ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
        if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
      }, (bag.get(def.item) || 0) < def.need);
  else
    row(`<span class="grow">${doneText}</span>`, "已完成", () => {}, true);
}
function renderDlgExtra(npc) {
  const box = $("dlgExtra");
  box.innerHTML = "";
  const row = (html, btnText, onClick, disabled) => {
    const d = document.createElement("div");
    d.className = "eq-row"; d.innerHTML = html;
    const b = document.createElement("button");
    b.textContent = btnText; b.disabled = !!disabled;
    b.addEventListener("click", onClick);
    d.append(b); box.append(d);
  };
  if (npc.type === "merchant") {
    const q3 = document.createElement("div");
    q3.innerHTML = `<div class="eq-sub">📜 ${QUEST3.name}：南林菇傘精掉的${QUEST3.item}收集 ${QUEST3.need} 個，獎勵 ${QUEST3.rewardGold} 金幣＋${QUEST3.rewardItem}×${QUEST3.rewardCount}</div>`;
    box.append(q3);
    if (quest3.status === "none")
      row(`<span class="grow">接下後收集${QUEST3.item}，湊滿回來找我。</span>`, "接受委託", () => {
        acceptQuest(quest3, QUEST3, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！洛德拉南林的菇傘精會掉菇傘片。";
      });
    else if (quest3.status === "active")
      row(`<span class="grow">已收集 ${bag.get(QUEST3.item) || 0} / ${QUEST3.need} 個${QUEST3.item}</span>`,
        "繳交領獎", () => {
          const st = gearState(); const r = claimCollectQuest(st, quest3);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, (bag.get(QUEST3.item) || 0) < QUEST3.need);
    else
      row(`<span class="grow">收集委託已完成，謝謝你！</span>`, "已完成", () => {}, true);
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT)
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
  } else if (npc.type === "blacksmith") {
    box.innerHTML = '<div class="eq-sub">打造裝備（材料＋金幣，南林材料可打新裝備）</div>';
    for (const r of CRAFT_RECIPES) {
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "lanxiMerchant") {
    box.innerHTML = `<div class="eq-sub">📜 ${QUEST6.name}：南林溪石蟹掉的${QUEST6.item}收集 ${QUEST6.need} 個，獎勵 ${QUEST6.rewardGold} 金幣＋${QUEST6.rewardItem}×${QUEST6.rewardCount}</div>`;
    if (quest6.status === "none")
      row(`<span class="grow">接下後收集${QUEST6.item}，湊滿回來找我。</span>`, "接受委託", () => {
        acceptQuest(quest6, QUEST6, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！洛德拉南林的溪石蟹會掉蟹殼片。";
      });
    else if (quest6.status === "active")
      row(`<span class="grow">已收集 ${bag.get(QUEST6.item) || 0} / ${QUEST6.need} 個${QUEST6.item}</span>`,
        "繳交領獎", () => {
          const st = gearState(); const r = claimCollectQuest(st, quest6, QUEST6);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, (bag.get(QUEST6.item) || 0) < QUEST6.need);
    else
      row(`<span class="grow">收集委託已完成，謝謝你！</span>`, "已完成", () => {}, true);
    const q11 = document.createElement("div");
    q11.innerHTML = `<div class="eq-sub">📜 ${QUEST11.name}：南林溪石蟹掉的${QUEST11.item}收集 ${QUEST11.need} 個，獎勵 ${QUEST11.rewardGold} 金幣＋${QUEST11.rewardItem}×${QUEST11.rewardCount}</div>`;
    box.append(q11);
    if (quest11.status === "none")
      row(`<span class="grow">接下後收集${QUEST11.item}，湊滿回來找我。</span>`, "接受委託", () => {
        acceptQuest(quest11, QUEST11, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！洛德拉南林的溪石蟹會掉蟹殼片。";
      });
    else if (quest11.status === "active")
      row(`<span class="grow">已收集 ${bag.get(QUEST11.item) || 0} / ${QUEST11.need} 個${QUEST11.item}</span>`,
        "繳交領獎", () => {
          const st = gearState(); const r = claimCollectQuest(st, quest11, QUEST11);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, (bag.get(QUEST11.item) || 0) < QUEST11.need);
    else
      row(`<span class="grow">精收集已完成，謝謝你！</span>`, "已完成", () => {}, true);
    collectQuestRows(box, row, npc, quest16, QUEST16,
      "委託接受！嵐溪東岸的霧燈水母會掉霧燈芯。", "霧燈芯收集已完成，謝謝你！");
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">東岸新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(8, 17))
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
  } else if (npc.type === "lanxiResident") {
    box.innerHTML = `<div class="eq-sub">📜 ${QUEST7.name}：去洛德拉南林打倒溪石蟹 ${QUEST7.need} 隻，獎勵 ${QUEST7.rewardGold} 金幣＋${QUEST7.rewardItem}×${QUEST7.rewardCount}</div>`;
    if (quest7.status === "none")
      row(`<span class="grow">接下委託後，在南林打倒的溪石蟹才會計數。</span>`, "接受委託", () => {
        acceptQuest(quest7, QUEST7, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！溪石蟹在南林溪邊，小心牠的鉗子。";
      });
    else if (quest7.status === "active" && quest7.kills < QUEST7.need)
      row(`<span class="grow">進行中：已打倒溪石蟹 ${quest7.kills} / ${QUEST7.need} 隻</span>`, "進行中", () => {}, true);
    else if (quest7.status === "active")
      row(`<span class="grow">已打倒溪石蟹 ${quest7.kills} / ${QUEST7.need} 隻，溪邊清靜多了！</span>`, "領取獎勵", () => {
        const st = gearState(); const r = claimQuest(st, quest7, QUEST7);
        prog.gold = st.gold;
        $("dlgInfo").textContent = r.ok
          ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
        if (r.ok) { syncHud(); saveGame(); renderDlgExtra(npc); }
      });
    else
      row(`<span class="grow">溪邊清剿已完成，謝謝你！</span>`, "已完成", () => {}, true);
    const q9 = document.createElement("div");
    q9.innerHTML = `<div class="eq-sub">📜 ${QUEST9.name}：南林苔芽獸掉的${QUEST9.item}收集 ${QUEST9.need} 個，獎勵 ${QUEST9.rewardGold} 金幣＋${QUEST9.rewardItem}×${QUEST9.rewardCount}</div>`;
    box.append(q9);
    if (quest9.status === "none")
      row(`<span class="grow">接下後收集${QUEST9.item}，湊滿回來找我。</span>`, "接受委託", () => {
        acceptQuest(quest9, QUEST9, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！洛德拉南林的苔芽獸會掉苔芽葉。";
      });
    else if (quest9.status === "active")
      row(`<span class="grow">已收集 ${bag.get(QUEST9.item) || 0} / ${QUEST9.need} 個${QUEST9.item}</span>`,
        "繳交領獎", () => {
          const st = gearState(); const r = claimCollectQuest(st, quest9, QUEST9);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, (bag.get(QUEST9.item) || 0) < QUEST9.need);
    else
      row(`<span class="grow">收集委託已完成，謝謝你！</span>`, "已完成", () => {}, true);
    collectQuestRows(box, row, npc, quest14, QUEST14,
      "委託接受！嵐溪東岸的蘆葦小妖會掉蘆葦穗。", "蘆葦穗收集已完成，謝謝你！");
  } else if (npc.type === "lanxiGuard") {
    box.innerHTML = `<div class="eq-sub">📜 ${QUEST5.name}：去洛德拉南林打倒 ${QUEST5.need} 隻怪，獎勵 ${QUEST5.rewardGold} 金幣＋${QUEST5.rewardItem}×${QUEST5.rewardCount}</div>`;
    if (quest5.status === "none")
      row(`<span class="grow">接下委託後，在南林打倒的怪才會計數。</span>`, "接受委託", () => {
        acceptQuest(quest5, QUEST5, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！往北回洛德拉南林，小心溪邊的怪。";
      });
    else if (quest5.status === "active" && quest5.kills < QUEST5.need)
      row(`<span class="grow">進行中：已打倒 ${quest5.kills} / ${QUEST5.need} 隻</span>`, "進行中", () => {}, true);
    else if (quest5.status === "active")
      row(`<span class="grow">已打倒 ${quest5.kills} / ${QUEST5.need} 隻，辛苦了！</span>`, "領取獎勵", () => {
        const st = gearState(); const r = claimQuest(st, quest5, QUEST5);
        prog.gold = st.gold;
        $("dlgInfo").textContent = r.ok
          ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
        if (r.ok) { syncHud(); saveGame(); renderDlgExtra(npc); }
      });
    else
      row(`<span class="grow">巡守委託已完成，嵐溪鎮安靜多了，謝謝你！</span>`, "已完成", () => {}, true);
    killQuestRows(box, row, npc, quest12, QUEST12,
      "委託接受！往東去嵐溪東岸，小心渡口的礁岩巨龜。", "東岸清剿已完成，東岸安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest13, QUEST13,
      "委託接受！礁岩巨龜在東岸渡口，血很厚，帶足紅藥水。", "巨龜討伐已完成，渡口安全了，謝謝你！");
    killQuestRows(box, row, npc, quest15, QUEST15,
      "委託接受！東岸深處怪變多了，巡一圈再回來。", "東岸深巡已完成，謝謝你！");
  } else if (npc.type === "highlandHunter") {
    collectQuestRows(box, row, npc, quest19, QUEST19,
      "委託接受！霧溪高地的松螢蛾會掉松螢粉，草地和東岸都有。", "松螢粉收集已完成，謝謝你！");
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">高地新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(17, 26))
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
  } else if (npc.type === "highlandGuide") {
    killQuestRows(box, row, npc, quest17, QUEST17,
      "委託接受！松林草地的怪清一清，營地裡不會有怪進來。", "高地清剿已完成，高地安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest18, QUEST18,
      "委託接受！霧瀑巨猿在木橋東岸，血很厚，帶足紅藥水。", "巨猿討伐已完成，東岸安全了，謝謝你！");
  } else if (npc.type === "mistfallInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest22, QUEST22,
      "委託接受！霧瀑北麓的瀑霧蛾會掉霧蛾翼，東邊草地也有。", "霧蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "mistfallSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">霧瀑新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(26, 35)) // mistfall only; snowridge at 老松
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造霧瀑裝備（北麓材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(8, 10)) { // mistfall crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "mistfallResident") {
    killQuestRows(box, row, npc, quest20, QUEST20,
      "委託接受！往北去霧瀑北麓，松原草地的怪清一清。", "北麓清剿已完成，北麓安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest21, QUEST21,
      "委託接受！霧瀑古龍在北麓古龍巢前，血很厚，帶足紅藥水。", "古龍討伐已完成，北麓安全了，謝謝你！");
  } else if (npc.type === "snowpostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest25, QUEST25,
      "委託接受！雪霧嶺的冰晶蛾會掉冰蛾翼，雪徑邊都有。", "冰蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "snowpostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">雪嶺新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(35, 44)) // snowridge only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造雪嶺裝備（雪霧嶺材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(10, 12)) { // snowridge crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "snowpostResident") {
    killQuestRows(box, row, npc, quest23, QUEST23,
      "委託接受！往南去雪霧嶺，雪徑邊的怪清一清。", "雪嶺清剿已完成，雪霧嶺安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest24, QUEST24,
      "委託接受！雪嶺冰龍在雪霧嶺雪徑北段，血很厚，帶足紅藥水。", "冰龍討伐已完成，雪霧嶺安全了，謝謝你！");
  } else if (npc.type === "lavapostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest28, QUEST28,
      "委託接受！熔霧谷的硫磺蛾會掉硫磺蛾翼，谷徑邊都有。", "硫磺蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "lavapostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">熔谷新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(44, 53)) // lavavalley only; starplain at 老星岩
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造熔谷裝備（熔霧谷材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(12, 14)) { // lavavalley crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "lavapostResident") {
    killQuestRows(box, row, npc, quest26, QUEST26,
      "委託接受！往南去熔霧谷，谷徑邊的怪清一清。", "熔谷清剿已完成，熔霧谷安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest27, QUEST27,
      "委託接受！熔谷炎龍在熔霧谷谷徑北段，血很厚，帶足紅藥水。", "炎龍討伐已完成，熔霧谷安全了，謝謝你！");
  } else if (npc.type === "starpostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest31, QUEST31,
      "委託接受！星霧原的隕石蛾會掉隕石蛾翼，原徑邊都有。", "隕石蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "starpostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">星霧新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(53, 62)) // starplain only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造星霧裝備（星霧原材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(14, 16)) { // starplain crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "starpostResident") {
    killQuestRows(box, row, npc, quest29, QUEST29,
      "委託接受！往南去星霧原，原徑邊的怪清一清。", "星原清剿已完成，星霧原安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest30, QUEST30,
      "委託接受！星霧巨龍在星霧原隕石坑東邊，血很厚，帶足紅藥水。", "巨龍討伐已完成，星霧原安全了，謝謝你！");
  } else if (npc.type === "mistpostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest34, QUEST34,
      "委託接受！霧海原的雲霧蛾會掉雲霧蛾翼，原徑邊都有。", "雲霧蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "mistpostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">霧海新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(62, 71)) // mistplain only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造霧海裝備（霧海原材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(16, 18)) { // mistplain crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "mistpostResident") {
    killQuestRows(box, row, npc, quest32, QUEST32,
      "委託接受！往南去霧海原，原徑邊的怪清一清。", "霧海清剿已完成，霧海原安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest33, QUEST33,
      "委託接受！霧海巨龍在霧海原古樹祭壇前，血很厚，帶足紅藥水。", "巨龍討伐已完成，霧海原安全了，謝謝你！");
  } else if (npc.type === "cloudpostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest37, QUEST37,
      "委託接受！雲海原的霧雲蛾會掉霧雲蛾翼，原徑邊都有。", "霧雲蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "cloudpostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">雲海新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(71, 80)) // mistplain only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造雲海裝備（雲海原材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(18, 20)) { // mistplain crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "cloudpostResident") {
    killQuestRows(box, row, npc, quest35, QUEST35,
      "委託接受！往南去雲海原，原徑邊的怪清一清。", "雲海清剿已完成，雲海原安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest36, QUEST36,
      "委託接受！雲海巨龍在雲海原觀雲台前，血很厚，帶足紅藥水。", "巨龍討伐已完成，雲海原安全了，謝謝你！");
  } else if (npc.type === "windpostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest40, QUEST40,
      "委託接受！嵐海原的霧嵐蛾會掉霧嵐蛾翼，原徑邊都有。", "霧嵐蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "windpostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">嵐海新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(80, 89)) // mistplain only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造嵐海裝備（嵐海原材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(20, 22)) { // mistplain crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "windpostResident") {
    killQuestRows(box, row, npc, quest38, QUEST38,
      "委託接受！往南去嵐海原，原徑邊的怪清一清。", "嵐海清剿已完成，嵐海原安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest39, QUEST39,
      "委託接受！嵐海巨龍在嵐海原觀嵐台前，血很厚，帶足紅藥水。", "巨龍討伐已完成，嵐海原安全了，謝謝你！");
  } else if (npc.type === "surgepostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest43, QUEST43,
      "委託接受！瀾海原的霧瀾蛾會掉霧瀾蛾翼，原徑邊都有。", "霧瀾蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "surgepostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">瀾海新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(89, 98)) // surgeplain only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造瀾海裝備（瀾海原材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(22, 24)) { // surgeplain crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "surgepostResident") {
    killQuestRows(box, row, npc, quest41, QUEST41,
      "委託接受！往南去瀾海原，原徑邊的怪清一清。", "瀾海清剿已完成，瀾海原安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest42, QUEST42,
      "委託接受！瀾海巨龍在瀾海原觀瀾台前，血很厚，帶足紅藥水。", "巨龍討伐已完成，瀾海原安全了，謝謝你！");
  } else if (npc.type === "surgeeastpostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest46, QUEST46,
      "委託接受！瀾海東原的霧瀾東蛾會掉霧瀾東蛾翼，原徑邊都有。", "霧瀾東蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "surgeeastpostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">瀾東新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(98, 107)) // surgeeast only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造瀾東裝備（瀾海東原材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(24, 26)) { // surgeeast crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "surgeeastpostResident") {
    killQuestRows(box, row, npc, quest44, QUEST44,
      "委託接受！往南去瀾海東原，原徑邊的怪清一清。", "瀾海東清剿已完成，瀾海東原安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest45, QUEST45,
      "委託接受！瀾海東巨龍在瀾海東原觀瀾東台前，血很厚，帶足紅藥水。", "巨龍討伐已完成，瀾海東原安全了，謝謝你！");
  } else if (npc.type === "surgenorthpostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest49, QUEST49,
      "委託接受！瀾海北原的霧瀾北蛾會掉霧瀾北蛾翼，原徑邊都有。", "霧瀾北蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "surgenorthpostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">瀾北新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(107, 116)) // surgenorth only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造瀾北裝備（瀾海北原材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(26, 28)) { // surgenorth crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "surgenorthpostResident") {
    killQuestRows(box, row, npc, quest47, QUEST47,
      "委託接受！往南去瀾海北原，原徑邊的怪清一清。", "瀾海北清剿已完成，瀾海北原安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest48, QUEST48,
      "委託接受！瀾海北巨龍在瀾海北原觀北台前，血很厚，帶足紅藥水。", "巨龍討伐已完成，瀾海北原安全了，謝謝你！");
  } else if (npc.type === "surgepeakpostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest52, QUEST52,
      "委託接受！瀾海極原的霧極蛾會掉霧極蛾翼，原徑邊都有。", "霧極蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "surgepeakpostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">瀾極新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(116, 125)) // surgepeak only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造瀾極裝備（瀾海極原材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(28, 30)) { // surgepeak crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "surgepeakpostResident") {
    killQuestRows(box, row, npc, quest50, QUEST50,
      "委託接受！往南去瀾海極原，原徑邊的怪清一清。", "瀾海極清剿已完成，瀾海極原安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest51, QUEST51,
      "委託接受！瀾海極巨龍在瀾海極原觀極台前，血很厚，帶足紅藥水。", "巨龍討伐已完成，瀾海極原安全了，謝謝你！");
  } else if (npc.type === "surgeskypostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest55, QUEST55,
      "委託接受！瀾海天原的霧天蛾會掉霧天蛾翼，原徑邊都有。", "霧天蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "surgeskypostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">瀾天新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(125, 134)) // surgesky only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造瀾天裝備（瀾海天原材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(30, 32)) { // surgesky crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "surgeskypostResident") {
    killQuestRows(box, row, npc, quest53, QUEST53,
      "委託接受！往南去瀾海天原，原徑邊的怪清一清。", "瀾海天清剿已完成，瀾海天原安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest54, QUEST54,
      "委託接受！瀾海天巨龍在瀾海天原，血很厚，帶足紅藥水。", "巨龍討伐已完成，瀾海天原安全了，謝謝你！");
  } else if (npc.type === "surgestarpostInnkeeper") {
    row(`<span class="grow">🛏 休息：補滿 HP/SP 並存檔（免費）</span>`, "休息存檔", () => {
      player.hp = player.hpMax; player.sp = player.spMax;
      const okSave = saveGame();
      $("dlgInfo").textContent = okSave
        ? `休息好了，HP/SP 全回復並已存檔（HP ${player.hp} / ${player.hpMax}）`
        : "休息好了，HP/SP 全回復（存檔寫入失敗，先不要關閉遊戲）";
      syncHud(); renderDlgExtra(npc);
    });
    collectQuestRows(box, row, npc, quest58, QUEST58,
      "委託接受！瀾海星原的霧星蛾會掉霧星蛾翼，原徑邊都有。", "霧星蛾翼收集已完成，謝謝你！");
  } else if (npc.type === "surgestarpostSmith") {
    const eqHead = document.createElement("div");
    eqHead.innerHTML = '<div class="eq-sub">瀾星新裝備販售（買了在「裝備」面板穿上）</div>';
    box.append(eqHead);
    for (const e of EQUIPMENT.slice(134, 143)) // surgestar only
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}</small></span><span class="sell-price">${e.price} 金幣</span>`,
        "購買", () => {
          const st = gearState(); const r = buyEquipment(st, e.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = r.ok
            ? `買到${e.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）`
            : `${r.reason}（${e.name} ${e.price} 金幣，你有 ${prog.gold}）`;
          if (r.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !canAfford(prog.gold, e.price));
    const craftHead = document.createElement("div");
    craftHead.innerHTML = '<div class="eq-sub">打造瀾星裝備（瀾海星原材料＋金幣）</div>';
    box.append(craftHead);
    for (const r of CRAFT_RECIPES.slice(32, 34)) { // surgestar crafts only
      const e = EQUIPMENT.find((x) => x.name === r.name);
      const mats = Object.entries(r.materials)
        .map(([m, n]) => `${m}×${n}（有 ${bag.get(m) || 0}）`).join("、");
      const can = canAfford(prog.gold, r.gold) &&
        Object.entries(r.materials).every(([m, n]) => (bag.get(m) || 0) >= n);
      row(`${eqIcon(e.icon)}<span class="grow">${e.name} <small>${eqDesc(e)}｜${mats}</small></span><span class="sell-price">${r.gold} 金幣</span>`,
        "打造", () => {
          const st = gearState(); const res = craftEquipment(st, r.name);
          prog.gold = st.gold;
          $("dlgInfo").textContent = res.ok
            ? `打造完成：${r.name}！你的金幣 ${prog.gold}（點左上「裝備」穿上）` : res.reason;
          if (res.ok) { syncHud(); saveGame(); renderSellList(); renderDlgExtra(npc); }
        }, !can);
    }
  } else if (npc.type === "surgestarpostResident") {
    killQuestRows(box, row, npc, quest56, QUEST56,
      "委託接受！往南去瀾海星原，原徑邊的怪清一清。", "瀾海星清剿已完成，瀾海星原安靜多了，謝謝你！");
    killQuestRows(box, row, npc, quest57, QUEST57,
      "委託接受！瀾海星巨龍在瀾海星原東邊，血很厚，帶足紅藥水。", "巨龍討伐已完成，瀾海星原安全了，謝謝你！");
  } else if (npc.type === "guard") {
    box.innerHTML = `<div class="eq-sub">📜 ${QUEST.name}：去洛德拉南郊打倒 ${QUEST.need} 隻怪，獎勵 ${QUEST.rewardGold} 金幣＋${QUEST.rewardItem}×${QUEST.rewardCount}</div>`;
    if (quest.status === "none")
      row(`<span class="grow">接下委託後，在南郊打倒的怪才會計數。</span>`, "接受委託", () => {
        acceptQuest(quest, QUEST, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！往南過橋去洛德拉南郊吧。";
      });
    else if (quest.status === "active" && quest.kills < QUEST.need)
      row(`<span class="grow">進行中：已打倒 ${quest.kills} / ${QUEST.need} 隻</span>`, "進行中", () => {}, true);
    else if (quest.status === "active")
      row(`<span class="grow">已打倒 ${quest.kills} / ${QUEST.need} 隻，辛苦了！</span>`, "領取獎勵", () => {
        const st = gearState(); const r = claimQuest(st, quest);
        prog.gold = st.gold;
        $("dlgInfo").textContent = r.ok
          ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
        if (r.ok) { syncHud(); saveGame(); renderDlgExtra(npc); }
      });
    else
      row(`<span class="grow">委託已完成，謝謝你守護洛德拉城！</span>`, "已完成", () => {}, true);
    const q2 = document.createElement("div");
    q2.innerHTML = `<div class="eq-sub">📜 ${QUEST2.name}：去洛德拉南林打倒 ${QUEST2.need} 隻怪，獎勵 ${QUEST2.rewardGold} 金幣＋${QUEST2.rewardItem}×${QUEST2.rewardCount}</div>`;
    box.append(q2);
    if (quest2.status === "none")
      row(`<span class="grow">接下委託後，在南林打倒的怪才會計數。</span>`, "接受委託", () => {
        acceptQuest(quest2, QUEST2, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！南郊再往南就是洛德拉南林，小心一點。";
      });
    else if (quest2.status === "active" && quest2.kills < QUEST2.need)
      row(`<span class="grow">進行中：已打倒 ${quest2.kills} / ${QUEST2.need} 隻</span>`, "進行中", () => {}, true);
    else if (quest2.status === "active")
      row(`<span class="grow">已打倒 ${quest2.kills} / ${QUEST2.need} 隻，辛苦了！</span>`, "領取獎勵", () => {
        const st = gearState(); const r = claimQuest(st, quest2, QUEST2);
        prog.gold = st.gold;
        $("dlgInfo").textContent = r.ok
          ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
        if (r.ok) { syncHud(); saveGame(); renderDlgExtra(npc); }
      });
    else
      row(`<span class="grow">南林委託已完成，謝謝你！</span>`, "已完成", () => {}, true);
    const q4 = document.createElement("div");
    q4.innerHTML = `<div class="eq-sub">📜 ${QUEST4.name}：去洛德拉南林打倒溪石蟹 ${QUEST4.need} 隻，獎勵 ${QUEST4.rewardGold} 金幣＋${QUEST4.rewardItem}×${QUEST4.rewardCount}</div>`;
    box.append(q4);
    if (quest4.status === "none")
      row(`<span class="grow">接下委託後，在南林打倒的溪石蟹才會計數。</span>`, "接受委託", () => {
        acceptQuest(quest4, QUEST4, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！溪石蟹在南林溪邊，殼很硬，小心一點。";
      });
    else if (quest4.status === "active" && quest4.kills < QUEST4.need)
      row(`<span class="grow">進行中：已打倒溪石蟹 ${quest4.kills} / ${QUEST4.need} 隻</span>`, "進行中", () => {}, true);
    else if (quest4.status === "active")
      row(`<span class="grow">已打倒溪石蟹 ${quest4.kills} / ${QUEST4.need} 隻，辛苦了！</span>`, "領取獎勵", () => {
        const st = gearState(); const r = claimQuest(st, quest4, QUEST4);
        prog.gold = st.gold;
        $("dlgInfo").textContent = r.ok
          ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
        if (r.ok) { syncHud(); saveGame(); renderDlgExtra(npc); }
      });
    else
      row(`<span class="grow">溪石蟹討伐已完成，溪邊安靜多了！</span>`, "已完成", () => {}, true);
    const q8 = document.createElement("div");
    q8.innerHTML = `<div class="eq-sub">📜 ${QUEST8.name}：去洛德拉南林打倒 ${QUEST8.need} 隻怪，獎勵 ${QUEST8.rewardGold} 金幣＋${QUEST8.rewardItem}×${QUEST8.rewardCount}</div>`;
    box.append(q8);
    if (quest8.status === "none")
      row(`<span class="grow">接下委託後，在南林打倒的怪才會計數。</span>`, "接受委託", () => {
        acceptQuest(quest8, QUEST8, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！南林深處小心一點。";
      });
    else if (quest8.status === "active" && quest8.kills < QUEST8.need)
      row(`<span class="grow">進行中：已打倒 ${quest8.kills} / ${QUEST8.need} 隻</span>`, "進行中", () => {}, true);
    else if (quest8.status === "active")
      row(`<span class="grow">已打倒 ${quest8.kills} / ${QUEST8.need} 隻，深巡辛苦了！</span>`, "領取獎勵", () => {
        const st = gearState(); const r = claimQuest(st, quest8, QUEST8);
        prog.gold = st.gold;
        $("dlgInfo").textContent = r.ok
          ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
        if (r.ok) { syncHud(); saveGame(); renderDlgExtra(npc); }
      });
    else
      row(`<span class="grow">深巡委託已完成，謝謝你！</span>`, "已完成", () => {}, true);
    const q10 = document.createElement("div");
    q10.innerHTML = `<div class="eq-sub">📜 ${QUEST10.name}：去洛德拉南林打倒 ${QUEST10.need} 隻怪，獎勵 ${QUEST10.rewardGold} 金幣＋${QUEST10.rewardItem}×${QUEST10.rewardCount}</div>`;
    box.append(q10);
    if (quest10.status === "none")
      row(`<span class="grow">接下委託後，在南林打倒的怪才會計數。</span>`, "接受委託", () => {
        acceptQuest(quest10, QUEST10, prog.level); syncHud(); saveGame(); renderDlgExtra(npc);
        $("dlgInfo").textContent = "委託接受！南林終巡，小心一點。";
      });
    else if (quest10.status === "active" && quest10.kills < QUEST10.need)
      row(`<span class="grow">進行中：已打倒 ${quest10.kills} / ${QUEST10.need} 隻</span>`, "進行中", () => {}, true);
    else if (quest10.status === "active")
      row(`<span class="grow">已打倒 ${quest10.kills} / ${QUEST10.need} 隻，終巡辛苦了！</span>`, "領取獎勵", () => {
        const st = gearState(); const r = claimQuest(st, quest10, QUEST10);
        prog.gold = st.gold;
        $("dlgInfo").textContent = r.ok
          ? `獎勵：金幣 +${r.gold}、${r.item}×${r.count}（你有 ${prog.gold} 金幣）` : r.reason;
        if (r.ok) { syncHud(); saveGame(); renderDlgExtra(npc); }
      });
    else
      row(`<span class="grow">終巡委託已完成，謝謝你！</span>`, "已完成", () => {}, true);
    // Job change: novice Lv5 -> first job six-way; first job Lv15 ->
    // its own second job; second job Lv25 -> its own third job
    // (v1.13.0). Confirm first, one-way, no line jumping. Target
    // sheet PRELOADED, only then committed: job state + sheet swap +
    // save read-back in the same step.
    const jobBox = document.createElement("div");
    jobBox.innerHTML = `<div class="eq-sub">⚔ 轉職：初心者 Lv.${JOB_CHANGE_LEVEL} 轉一轉（六選一）；一轉 Lv.${SECOND_JOB_LEVEL} 照職業線二轉；二轉 Lv.${THIRD_JOB_LEVEL} 照職業線三轉領主騎士／超魔導士／狙擊手／樞機主教／十字刺客／武術宗師，不可跳線、不可重複</div>`;
    box.append(jobBox);
    const secondTarget = SECOND_JOB_FOR[prog.job] || null;
    const thirdTarget = THIRD_JOB_FOR[prog.job] || null;
    if (pendingJobConfirm) {
      const target = pendingJobConfirm;
      row(`<span class="grow">確定轉職${JOBS[target].name}？轉職後不能改回、也不能改選其他職業線。</span>`, "確定轉職", async () => {
        pendingJobConfirm = null;
        $("dlgInfo").textContent = `轉職中…載入${JOBS[target].name}圖`;
        let img;
        try { img = await loadSheetAsync(JOBS[target].img); }
        catch {
          $("dlgInfo").textContent = "轉職圖載入失敗，還沒轉職，請再試一次";
          renderDlgExtra(npc); return;
        }
        const r = jobChange(prog, target);
        if (!r.ok) { $("dlgInfo").textContent = r.reason; renderDlgExtra(npc); return; }
        applyPlayerSheet(JOBS[prog.job].img, img, JOBS[prog.job].name);
        hotbar = sanitizeHotbar(hotbar, prog.job); renderHotbar();
        const savedOk = saveGame();
        $("dlgInfo").textContent = savedOk
          ? `轉職成功！你成為${JOBS[prog.job].name}了，技能改${skillForJob(prog.job).name}`
          : `轉職成功！你成為${JOBS[prog.job].name}了（存檔寫入失敗，先不要關閉遊戲）`;
        toast(`⚔ 轉職${JOBS[prog.job].name}！`);
        syncHud(); renderDlgExtra(npc);
      });
      row(`<span class="grow">再想想也可以。</span>`, "取消", () => {
        pendingJobConfirm = null; renderDlgExtra(npc);
      });
    } else if (JOBS[prog.job].tier === 3)
      row(`<span class="grow">你已經是三轉${JOBS[prog.job].name}了，繼續守護洛德拉吧！</span>`, "已三轉", () => {}, true);
    else if (thirdTarget) {
      const sk = skillForJob(thirdTarget);
      if (prog.level < THIRD_JOB_LEVEL)
        row(`<span class="grow">${JOBS[prog.job].name} Lv.${THIRD_JOB_LEVEL} 可三轉${JOBS[thirdTarget].name}（你 Lv.${prog.level}，技能${sk.name}）</span>`, "未達等級", () => {}, true);
      else
        row(`<span class="grow">三轉${JOBS[thirdTarget].name}：普攻 +${JOBS[thirdTarget].atkBonus}、技能改${sk.name}</span>`,
          `三轉${JOBS[thirdTarget].name}`, () => {
            pendingJobConfirm = thirdTarget; renderDlgExtra(npc);
          });
    } else if (secondTarget) {
      const sk = skillForJob(secondTarget);
      if (prog.level < SECOND_JOB_LEVEL)
        row(`<span class="grow">${JOBS[prog.job].name} Lv.${SECOND_JOB_LEVEL} 可二轉${JOBS[secondTarget].name}（你 Lv.${prog.level}，技能${sk.name}）</span>`, "未達等級", () => {}, true);
      else
        row(`<span class="grow">二轉${JOBS[secondTarget].name}：普攻 +${JOBS[secondTarget].atkBonus}、技能改${sk.name}</span>`,
          `二轉${JOBS[secondTarget].name}`, () => {
            pendingJobConfirm = secondTarget; renderDlgExtra(npc);
          });
    } else if (prog.level < JOB_CHANGE_LEVEL)
      row(`<span class="grow">還差一點：Lv.${JOB_CHANGE_LEVEL} 才能轉職（你 Lv.${prog.level}，去南郊練功吧）</span>`, "未達等級", () => {}, true);
    else {
      const options = [
        ["swordsman", `普攻 +${JOBS.swordsman.atkBonus}、旋風斬 +${JOBS.swordsman.skillBonus}，二轉騎士`],
        ["mage", `普攻 +${JOBS.mage.atkBonus}、技能火球術，二轉巫師`],
        ["archer", `普攻 +${JOBS.archer.atkBonus}、射程 380、技能散射箭，二轉獵人`],
        ["acolyte", `普攻 +${JOBS.acolyte.atkBonus}、技能治癒術，二轉大主教`],
        ["thief", `普攻 +${JOBS.thief.atkBonus}、技能二連擊，二轉刺客`],
        ["brawler", `普攻 +${JOBS.brawler.atkBonus}、技能崩拳，二轉武僧`],
      ];
      for (const [jobId, desc] of options)
        row(`<span class="grow">${JOBS[jobId].name}：${desc}</span>`, `轉職${JOBS[jobId].name}`, () => {
          pendingJobConfirm = jobId; renderDlgExtra(npc);
        });
    }
  }
}
// Equipment panel: worn slots + bag equipment, ATK/DEF totals.
function renderEquipPanel() {
  const st = equipStats(equip);
  const lv = statsForLevel(prog.level);
  const jobAtk = JOBS[prog.job].atkBonus;
  const skill = skillForJob(prog.job);
  $("eqStats").textContent =
    `${JOBS[prog.job].name}　ATK ${16 + lv.atkBonus + jobAtk + st.atk}～${26 + lv.atkBonus + jobAtk + st.atk}（職業 +${jobAtk}、裝備 +${st.atk}）　DEF ${st.def}　${skill.name}${skill.heal ? ` 回復 ${skill.heal} HP` : ""}${skill.dmg[1] > 0 ? ` 傷害 ${skill.dmg[0] + lv.atkBonus + JOBS[prog.job].skillBonus + st.atk}～${skill.dmg[1] + lv.atkBonus + JOBS[prog.job].skillBonus + st.atk}` : ""}`;
  const slots = $("eqSlots"); slots.innerHTML = "";
  for (const slot of ["weapon", "armor"]) {
    const name = equip[slot];
    const e = name ? EQUIPMENT.find((x) => x.name === name) : null;
    const d = document.createElement("div"); d.className = "eq-row";
    d.innerHTML = e
      ? `${eqIcon(e.icon)}<span class="grow">${slot === "weapon" ? "武器" : "防具"}：${e.name} <small>${eqDesc(e)}</small></span>`
      : `<span class="grow">${slot === "weapon" ? "武器" : "防具"}：<small>未裝備</small></span>`;
    if (e) {
      const b = document.createElement("button");
      b.textContent = "卸下";
      b.addEventListener("click", () => {
        unequipItem(gearState(), slot);
        syncHud(); saveGame(); renderEquipPanel();
      });
      d.append(b);
    }
    slots.append(d);
  }
  renderBagGrid(); // v1.29.0 RO-style bag grid (tabs/cells/detail)
}
// v1.29.0 bag grid: 裝備/消耗/卡片/材料 tabs, icon+count cells,
// tap a cell for detail (穿上/卸下/使用/賣出). Save format unchanged.
let bagTab = "equip", bagSel = null, bagSellConfirm = null;
const dropIconOf = (name) => {
  if (name === RARE_DROP.name) return RARE_DROP.icon;
  const t = Object.values(MONSTER_TYPES).find((x) => x.drop.name === name);
  return t ? t.drop.icon : null;
};
const bagCellIcon = (it) => {
  if (it.equip) return eqIcon(it.equip.icon);
  if (it.name === POTION.name)
    return `<img src="assets/potion.webp?v=${VERSION}" alt="">`;
  const icon = dropIconOf(it.name);
  if (icon != null)
    return `<i class="eqicon" style="background-image:url(assets/drops.webp?v=${VERSION});background-size:2688px 42px;background-position:-${icon * 42}px 0"></i>`;
  return `<span class="emoji">${it.cat === "card" ? "🃏" : "🧺"}</span>`;
};
function renderBagGrid() {
  const tabs = $("bagTabs"); tabs.innerHTML = "";
  for (const t of BAG_TABS) {
    const b = document.createElement("button");
    b.textContent = t.label;
    b.className = bagTab === t.id ? "on" : "";
    b.addEventListener("click", () => {
      bagTab = t.id; bagSel = null; bagSellConfirm = null; renderBagGrid();
    });
    tabs.append(b);
  }
  const grid = $("bagGrid"); grid.innerHTML = "";
  const items = bagItems(bag).filter((it) => it.cat === bagTab);
  if (!items.length)
    grid.innerHTML = '<div class="eq-empty">這一格是空的</div>';
  for (const it of items) {
    const c = document.createElement("button");
    c.className = "bag-cell" + (bagSel === it.name ? " sel" : "");
    c.innerHTML = `${bagCellIcon(it)}<span class="cnt">${it.count}</span>`;
    c.title = it.name;
    c.addEventListener("click", () => {
      bagSel = it.name; bagSellConfirm = null; renderBagGrid();
    });
    grid.append(c);
  }
  const det = $("bagDetail"); det.innerHTML = "";
  const it = bagItems(bag).find((x) => x.name === bagSel);
  if (!it) { det.innerHTML = "<small>點一格看詳情</small>"; return; }
  const desc = it.equip ? eqDesc(it.equip)
    : it.name === POTION.name ? `回復 ${potionHealText()} HP`
    : it.cat === "card" ? "稀有卡片，商店高價收購" : "材料／掉落物";
  det.innerHTML = `<div>${it.name} ×${it.count}　<small>${desc}` +
    `${it.sellPrice != null ? `｜賣價 ${it.sellPrice} 金幣` : ""}</small></div>`;
  const btn = (label, fn, disabled) => {
    const b = document.createElement("button");
    b.textContent = label; b.disabled = !!disabled;
    b.addEventListener("click", fn); det.append(b);
  };
  if (it.equip) {
    const worn = equip[it.equip.slot] === it.name;
    btn(worn ? "卸下" : "穿上", () => {
      if (worn) unequipItem(gearState(), it.equip.slot);
      else { equipItem(gearState(), it.name); toast(`裝備了${it.name}！`); }
      syncHud(); saveGame(); renderEquipPanel();
    });
  }
  if (it.name === POTION.name)
    btn("使用", () => {
      const r = usePotion({ gold: prog.gold, bag }, player, prog.level);
      toast(r.ok ? `回復 ${r.healed} HP` : r.reason);
      if (r.ok) { syncHud(); saveGame(); renderEquipPanel(); }
    });
  if (it.sellPrice != null)
    btn(bagSellConfirm === it.name ? `確認賣出 +${it.sellPrice}` : "賣出", () => {
      if (bagSellConfirm !== it.name) {
        bagSellConfirm = it.name; renderBagGrid(); return;
      }
      const st = { gold: prog.gold, bag };
      const r = sellItem(st, it.name);
      if (r.ok) { prog.gold = st.gold; toast(`賣出${it.name} +${r.price} 金幣`); }
      bagSellConfirm = null;
      syncHud(); saveGame(); renderEquipPanel();
    });
}
const potionHealText = () => 60 + Math.max(0, prog.level - 1) * 4;
// v1.29.0 RO-style skill grid + hotbar: drag a skill cell onto a
// hot slot (desktop) or tap skill then tap slot (mobile); hot slot
// click casts; per-skill cooldown overlay; config save-persisted.
let skillSel = null;
const skillCellHtml = (sk) => {
  const cd = skillCds[sk.name] || 0;
  const pct = cd > 0 ? Math.round(cd / sk.cd * 100) : 0;
  return `<span class="ic">${SKILL_ICONS[sk.fx] || "✨"}</span>` +
    `<span class="nm">${sk.name}</span><span class="sp">SP ${sk.sp}</span>` +
    (cd > 0 ? `<span class="cdov" style="height:${pct}%"></span>` +
      `<span class="cdtx">${Math.ceil(cd)}</span>` : "");
};
function renderHotbar() {
  const bar = $("hotbar"); if (!bar) return;
  bar.innerHTML = "";
  hotbar.forEach((name, i) => {
    const sk = name ? skillsForJob(prog.job).find((x) => x.name === name) : null;
    const b = document.createElement("button");
    b.className = "hot-slot" + (sk ? "" : " empty");
    b.innerHTML = `<span class="key">${i + 1}</span>` + (sk
      ? `<span class="ic">${SKILL_ICONS[sk.fx] || "✨"}</span>` +
        `<span class="nm">${sk.name}</span>` +
        ((skillCds[sk.name] || 0) > 0
          ? `<span class="cdov" style="height:${Math.round((skillCds[sk.name] || 0) / sk.cd * 100)}%"></span>` +
            `<span class="cdtx">${Math.ceil(skillCds[sk.name])}</span>` : "")
      : `<span class="ic">＋</span><span class="nm">技能</span>`);
    b.addEventListener("click", () => {
      if (skillSel) { // tap-to-place from skill panel
        hotbar[i] = skillSel; skillSel = null;
        saveGame(); renderHotbar(); renderSkillPanel();
        toast(`快捷欄 ${i + 1}：${hotbar[i]}`);
      } else if (sk) doCast(sk.name);
      else { renderSkillPanel(); $("skillPanel").hidden = false; }
    });
    b.addEventListener("dragover", (e) => e.preventDefault());
    b.addEventListener("drop", (e) => {
      e.preventDefault();
      const name2 = e.dataTransfer?.getData("text/plain");
      if (name2 && skillsForJob(prog.job).some((x) => x.name === name2)) {
        hotbar[i] = name2; saveGame(); renderHotbar(); renderSkillPanel();
      }
    });
    bar.append(b);
  });
}
function renderSkillPanel() {
  const grid = $("skillGrid"); if (!grid) return;
  grid.innerHTML = "";
  for (const sk of skillsForJob(prog.job)) {
    const c = document.createElement("button");
    c.className = "skill-cell" + (skillSel === sk.name ? " sel" : "");
    c.draggable = true;
    c.innerHTML = skillCellHtml(sk);
    c.addEventListener("dragstart", (e) =>
      e.dataTransfer?.setData("text/plain", sk.name));
    c.addEventListener("click", () => {
      skillSel = skillSel === sk.name ? null : sk.name;
      renderSkillPanel();
    });
    grid.append(c);
  }
  const det = $("skillDetail");
  const sk = skillsForJob(prog.job).find((x) => x.name === skillSel) ||
             skillForJob(prog.job);
  det.innerHTML = `<div>${SKILL_ICONS[sk.fx] || "✨"} ${sk.name}　` +
    `<small>SP ${sk.sp}｜冷卻 ${sk.cd} 秒｜` +
    `${sk.heal ? `回復 ${sk.heal} HP` : ""}` +
    `${sk.dmg[1] > 0 ? `傷害 ${sk.dmg[0]}–${sk.dmg[1]}` : ""}` +
    `${sk.single ? "｜單體" : sk.radius ? `｜範圍 ${sk.radius}` : ""}` +
    `</small></div><small>${skillSel
      ? "已選取：點下方快捷格放上去（或拖放）" : "點技能格選取，再點快捷格"}</small>`;
}
$("btnSkill").addEventListener("click", () => {
  renderSkillPanel(); $("skillPanel").hidden = false;
});
$("btnSkillClose").addEventListener("click", () => {
  $("skillPanel").hidden = true; skillSel = null;
});
$("btnEquip").addEventListener("click", () => {
  renderEquipPanel(); $("equipPanel").hidden = false;
});
$("btnEquipClose").addEventListener("click", () => { $("equipPanel").hidden = true; });
$("btnQuest").addEventListener("click", () => {
  renderQuestPanel(); $("questPanel").hidden = false;
});
$("btnQuestClose").addEventListener("click", () => { $("questPanel").hidden = true; });
$("questChip").addEventListener("click", () => {
  renderQuestPanel(); $("questPanel").hidden = false;
});
function openDialog(npc) {
  const dist = Math.hypot(npc.x - player.x, npc.y - player.y);
  if (dialogBlocked(dlgGuard, npc.key, dist, performance.now())) return;
  if (dlgGuard && dist > DIALOG_LEAVE_R) dlgGuard = null;
  dlgNpc = npc; input.target = null; pendingTalk = null;
  faceToward(player, npc.x, npc.y);
  $("dlgName").textContent = npc.name;
  $("dlgText").textContent = NPC_LINES[npc.type] || "你好！";
  const isShop = SHOP_TYPES.has(npc.type);
  $("dlgShop").hidden = !isShop;
  $("dlgSellWrap").hidden = !isShop;
  pendingSell = null; pendingJobConfirm = null;
  if (isShop) renderSellList();
  renderDlgExtra(npc);
  $("dlgInfo").textContent = isShop
    ? `你的金幣 ${prog.gold}　紅藥水 ×${bag.get(POTION.name) || 0}` : "";
  $("dialog").hidden = false;
}
function closeDialog() {
  if (dlgNpc) dlgGuard = { key: dlgNpc.key,
    until: performance.now() + DIALOG_COOLDOWN_MS, left: false };
  dlgNpc = null; $("dialog").hidden = true;
}
$("btnDlgClose").addEventListener("click", closeDialog);
$("btnBuy").addEventListener("click", () => {
  const state = { gold: prog.gold, bag };
  const r = buyPotion(state);
  prog.gold = state.gold;
  $("dlgInfo").textContent = r.ok
    ? `買到紅藥水！你的金幣 ${prog.gold}　紅藥水 ×${bag.get(POTION.name) || 0}`
    : `${r.reason}（紅藥水 ${POTION.price} 金幣，你有 ${prog.gold}）`;
  if (r.ok) { syncHud(); saveGame(); renderSellList();
    if (dlgNpc) renderDlgExtra(dlgNpc); }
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
      else if (a === "level") {
        applyLevelUps(gainExp(prog, expNeed(prog.level) - prog.exp));
        syncHud(); saveGame();
      }
      else if (b.dataset.preview) {
        // third-job sheet preview: lazy load, sheet+label only,
        // prog.job/save untouched; restore reloads the real job sheet
        const pv = THIRD_JOB_PREVIEWS.find((x) => x.id === b.dataset.preview);
        if (pv) loadSheetAsync(pv.img).then((img) => {
          applyPlayerSheet(pv.img, img, `${pv.name}（預覽）`);
          toast(`三轉圖預覽：${pv.name}（未轉職）`);
        }).catch(() => toast("預覽圖載入失敗"));
        else loadSheetAsync(JOBS[prog.job].img).then((img) =>
          applyPlayerSheet(JOBS[prog.job].img, img, JOBS[prog.job].name));
      }
      else if (a === "clearsave") {
        try { localStorage.removeItem(SAVE_KEY); } catch {}
        toast("存檔已清除（重新整理生效）");
      }
    }));
}
// Tap a visible rare-drop label to pick it up (label only shows when near)
function onTapWorld(wx, wy) {
  if (autoHuntId) { autoHuntId = null; trackedGuideId = null; toast("已中斷自動巡路"); }
  pendingTalk = null; // any new tap replaces a pending talk walk
  pendingAttack = false; // and cancels lock-on auto-approach
  for (const e of entities.values()) {
    if (e.kind !== "npc" || !e.visible) continue;
    if (Math.hypot(e.x - wx, e.y - 80 - wy) < 100) {
      if (Math.hypot(e.x - player.x, e.y - player.y) <= TALK_RANGE) openDialog(e);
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
  for (const k of Object.keys(skillCds))
    skillCds[k] = Math.max(0, skillCds[k] - dt);
  sinceHurt += dt;
  saveT += dt;
  if (saveT > 5) { saveT = 0; saveGame(); }
  if (dlgGuard && !dlgNpc) {
    const gn = [...entities.values()].find((e) => e.key === dlgGuard.key);
    if (!gn || Math.hypot(gn.x - player.x, gn.y - player.y) > DIALOG_LEAVE_R) {
      dlgGuard.left = true; dlgGuard = null; // left talk area: may reopen
    }
  }
  if (pendingTalk) {
    const npc = [...entities.values()].find((e) => e.key === pendingTalk);
    if (!npc || input.x || input.y) pendingTalk = null; // manual move cancels
    else if (Math.hypot(npc.x - player.x, npc.y - player.y) <= TALK_RANGE)
      openDialog(npc);
    else if (!input.target && !walkPath.length) {
      // auto-walk finished (or gave up) but still out of talk range:
      // never open the dialog from afar
      pendingTalk = null;
      toast(`離${npc.name}太遠，走近一點再點他吧`);
    }
  }
  tickAutoHunt(); // v1.29.0 quest auto-hunt
  hotbarT += dt;
  if (hotbarT > 0.25) { hotbarT = 0; renderHotbar();
    if (!$("skillPanel").hidden) renderSkillPanel(); }
  // auto lock-on upkeep: dead / too-far lock retargets next nearest while
  // auto-approaching, otherwise releases; arrival triggers the swing.
  {
    let lt = lockTarget();
    if (lt && (lt.dead || Math.hypot(lt.x - player.x, lt.y - player.y) > LOCK_RELEASE)) {
      lt = pendingAttack
        ? pickLockTarget(player.x, player.y, monsters(), null) : null;
      lockKey = lt ? lt.key : null;
      if (!lt) pendingAttack = false;
    }
    if (pendingAttack && lt && !player.dead && !dlgNpc) {
      faceToward(player, lt.x, lt.y);
      if (Math.hypot(lt.x - player.x, lt.y - player.y) <= attackRangeForJob(prog.job)) {
        pendingAttack = false; input.target = null; walkPath = [];
        walkTargetKey = null;
        doAttack();
      } else if (!input.target ||
                 Math.hypot(input.target.x - lt.x, input.target.y - lt.y) > 60)
        input.target = { x: lt.x, y: lt.y }; // chase the moving monster
    }
  }
  let mx = 0, my = 0;
  if (!dlgNpc && canMove(player.act, player.actT, player.dead, switching)) {
    if (input.x || input.y) {
      mx = input.x; my = input.y;
      walkPath = []; walkTargetKey = null;
      pendingAttack = false; // manual move cancels auto-approach
    } else if (input.target) {
      const key = `${curMap.id}:${Math.round(input.target.x)},${Math.round(input.target.y)}`;
      if (key !== walkTargetKey) {
        walkTargetKey = key; repaths = 0; stuckT = 0;
        stuckX = player.x; stuckY = player.y;
        walkPath = findPath(curMap, player.x, player.y, input.target.x, input.target.y,
                            { extra: npcObstacles(curMap) });
      }
      while (walkPath.length &&
             Math.hypot(walkPath[0].x - player.x, walkPath[0].y - player.y) < 10)
        walkPath.shift();
      if (!walkPath.length) { input.target = null; walkTargetKey = null; }
      else {
        const dx = walkPath[0].x - player.x, dy = walkPath[0].y - player.y;
        const d = Math.hypot(dx, dy);
        if (Math.abs(dx) < 4) { mx = 0; my = Math.sign(dy); }
        else if (Math.abs(dy) < 4) { mx = Math.sign(dx); my = 0; }
        else { mx = dx / d; my = dy / d; }
        // stuck detection: barely moved while auto-walking -> repath / stop
        stuckT += dt;
        if (stuckT > 0.7) {
          const moved = Math.hypot(player.x - stuckX, player.y - stuckY);
          stuckT = 0; stuckX = player.x; stuckY = player.y;
          if (moved < 12) {
            if (repaths < 3) {
              // corner pinch (NPC/stall/fence): sidestep perpendicular
              // to the target, then repath - one repath from the same
              // spot returns the same stuck route (v1.17.0 mistfall)
              repaths++;
              const tx = input.target.x - player.x;
              const ty = input.target.y - player.y;
              const td = Math.hypot(tx, ty) || 1;
              for (const sgn of [1, -1]) {
                const nx = -ty / td * 22 * sgn, ny = tx / td * 22 * sgn;
                if (tryMove(player, curMap, nx, ny,
                      { radius: PLAYER_R, extra: npcObstacles(curMap) }) > 8)
                  break;
              }
              walkPath = findPath(curMap, player.x, player.y,
                                  input.target.x, input.target.y,
                                  { extra: npcObstacles(curMap) });
            } else {
              input.target = null; walkPath = []; walkTargetKey = null;
              mx = 0; my = 0;
            }
          }
        }
      }
    }
  }
  if (mx || my) {
    // footprint + NPC bodies + substeps: no tunnelling through rails,
    // no walking through NPCs, slides along walls (v1.13.0)
    tryMove(player, curMap, mx * 265 * dt, my * 265 * dt,
            { radius: PLAYER_R, extra: npcObstacles(curMap) });
    // v1.27.0: hurt pose keeps facing (no side-turn while escaping)
    if (player.act !== "hurt")
      player.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? "right" : "left")
                                                 : (my > 0 ? "down" : "up");
    // hurt animation stays visible while escaping; walk takes over after it
    if (player.act !== "walk" && player.act !== "hurt") playAct(player, "walk");
  } else if (player.act === "walk") playAct(player, "idle");
  collide(player, curMap, { radius: PLAYER_R, extra: npcObstacles(curMap) });
  player.invulnT = Math.max(0, player.invulnT - dt);
  if (!player.dead) {
    player.sp = Math.min(player.spMax, player.sp + dt * REGEN.sp);
    if (sinceHurt > REGEN.hpDelay)
      player.hp = Math.min(player.hpMax, player.hp + dt * REGEN.hp);
  }
  for (let i = effects.length - 1; i >= 0; i--) {
    effects[i].t += dt;
    if (effects[i].t > effects[i].dur) effects.splice(i, 1); // no residue
  }
  syncHud();

  if (!portalArmed && portalRearmed(curMap, player.x, player.y))
    portalArmed = true; // walked clear of every portal: trigger live again
  if (!player.dead && !switching && portalCd <= 0) {
    const p = portalTrigger(curMap, player.x, player.y, portalArmed);
    if (p) switchMap(p.to, p.arrive);
  }

  const safe = inSafeZone(player.x, player.y, curMap);
  for (const m of monsters()) {
    const t = MONSTER_TYPES[m.type];
    if (m.dead) {
      m.respawnT -= dt;
      if (m.respawnT <= 0) {
        m.dead = false; m.hp = m.hpMax; m.killCounted = false;
        m.x = m.home.x; m.y = m.home.y; m.aggroT = 3;
      }
      continue;
    }
    m.hopT += dt;
    m.aggroT = Math.max(0, m.aggroT - dt);
    const dx = player.x - m.x, dy = player.y - m.y;
    const d = Math.hypot(dx, dy);
    const hop = poringHop(m.hopT);
    // v1.29.0 boss escape: bosses leash/aggro shorter and may never
    // enter portal.r+190 (step reverted below), so they cannot camp
    // a gate/landing and the escape corridor stays open.
    const isBoss = t.rareChance === 1;
    const aggroR = isBoss ? BOSS_AGGRO_R : AGGRO_R;
    const leash = Math.hypot(m.home.x - m.x, m.home.y - m.y) >
      (isBoss ? BOSS_LEASH_R : 560);
    // v1.15.0 land clamp: chase/return never leaves the monster zone
    // (east-bank pier deck / water edge); revert the step if it would.
    const bx = m.x, by = m.y;
    let wantX = 0, wantY = 0;
    if (!player.dead && !safe && !leash && m.aggroT <= 0 && d < aggroR && d > 78) {
      wantX = (dx / d) * t.speed * hop * dt;
      wantY = (dy / d) * t.speed * hop * dt;
    } else if (safe || player.dead || leash || d >= aggroR) {
      const hx = m.home.x - m.x, hy = m.home.y - m.y;
      const hd = Math.hypot(hx, hy);
      // v1.29.0 video fix: return-home jitter - 26-unit deadzone,
      // step clamped to remaining distance (no overshoot flip),
      // hop floor so speed does not pulse to zero at home.
      if (hd > 26) {
        const step = Math.min(hd - 18,
          t.speed * Math.max(hop, 0.4) * dt);
        wantX = (hx / hd) * step;
        wantY = (hy / hd) * step;
      }
    }
    if (wantX || wantY) {
      const moved = tryMove(m, curMap, wantX, wantY, { radius: MONSTER_R });
      if (!inMonsterZone(curMap, m.x, m.y) ||
          (isBoss && !bossPortalClear(curMap, m.x, m.y))) { m.x = bx; m.y = by; }
      // v1.19.0: wedged on fence/narrow path -> sidestep perpendicular
      const want = Math.hypot(wantX, wantY);
      if (moved < want * 0.35 &&
          Math.hypot(m.home.x - m.x, m.home.y - m.y) > 90) {
        m.stuckT = (m.stuckT || 0) + dt;
        if (m.stuckT > 0.45) {
          m.stuckT = 0; m.side = -(m.side || 1);
          const sx = m.x, sy = m.y;
          tryMove(m, curMap, -wantY / want * t.speed * dt * m.side,
                  wantX / want * t.speed * dt * m.side, { radius: MONSTER_R });
          if (!inMonsterZone(curMap, m.x, m.y) ||
              (isBoss && !bossPortalClear(curMap, m.x, m.y))) { m.x = sx; m.y = sy; }
        }
      } else m.stuckT = 0;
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
    `${curMap.id} x=${player.x.toFixed(0)} y=${player.y.toFixed(0)} dir=${player.dir} act=${player.act} f=${player.frame} npc=${countEntities("npc")} mon=${countEntities("monster")} drops=${dropsByMap[curMap.id].length} atk+${equipStats(equip).atk} def${equipStats(equip).def} quest=${quest.status}${quest.kills}/${quest2.status}${quest2.kills}/${quest3.status}/${quest4.status}${quest4.kills}/${quest5.status}${quest5.kills}/${quest6.status}/${quest7.status}${quest7.kills}/${quest8.status}${quest8.kills}/${quest9.status}/${quest10.status}${quest10.kills}/${quest11.status} job=${prog.job} sheet=${player.sheetName || "?"}`;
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
let frameMarkers = new Map(); // npc key -> quest guide (per frame)
function drawEntity(e) {
  if (!e.visible || (e.kind === "monster" && e.dead)) return;
  const [sx, sy] = camera.toScreen(e.x, e.y);
  const s = camera.scale;
  const scale = (e.displayH / e.cellH) * s;
  const w = e.cellW * scale, h = e.cellH * scale;
  softShadow(sx, sy + 4 * s, (e.kind === "monster" ? 30 : 36) * s, 9 * s);
  if (e.kind === "monster" && e.key && e.key === lockKey) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,70,70,.95)"; ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 4 * s, 42 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const spec = e.rows[e.dir]?.[e.act] || e.rows.down.idle;
  let hopY = 0;
  if (e.kind === "monster") hopY = -poringHop(e.hopT) * MONSTER_TYPES[e.type].hopAmp * s;
  let shakeX = 0;
  if (e.kind === "player" && e.act === "hurt" && !e.dead)
    shakeX = Math.sin(e.actT * 55) * 1.5 * s * Math.max(0, 1 - e.actT / 0.72);
  // v1.29.0: no outline/yellow ring (owner: 黃圈拿掉) -- the
  // occluding foreground piece alone goes 0.45 translucent.
  ctx.save();
  if (e.flashT > 0) ctx.filter = "brightness(2.2) saturate(.4)";
  // no hurt red flash (v1.6.0 owner feedback): hurt pose + shake only
  if (e.kind === "player" && e.invulnT > 0 && !e.dead)
    ctx.globalAlpha = 0.82 + 0.18 * Math.sin(performance.now() / 45);
  ctx.drawImage(e.sheet, e.frame * e.cellW, spec[0] * e.cellH, e.cellW, e.cellH,
                sx - w / 2 + shakeX, sy - e.foot * scale + hopY, w, h);
  ctx.restore();
  const headY = sy - headOffset(e) * s + hopY;
  // Nameplate/HP share the body's depth (v1.13.0: fading was not
  // enough, the plate still floated over roofs/canopies). Behind a
  // foreground object the plate is NOT drawn at all - the foreground
  // redraw later in drawOrder covers the body the same way. In front
  // of the object the full plate shows, anchored to the head.
  const occluded = e.kind !== "player" && plateOccluded(curMap, e, headOffset(e));
  if (!occluded) {
  ctx.save();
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
  if (e.kind === "monster" && e.key && e.key === lockKey) {
    ctx.fillStyle = "#ff4646";
    ctx.beginPath();
    const cy = headY - 44 * s + Math.sin(performance.now() / 180) * 3 * s;
    ctx.moveTo(sx - 9 * s, cy); ctx.lineTo(sx + 9 * s, cy);
    ctx.lineTo(sx, cy + 12 * s); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  }
  // Quest marker (!/?/…) drawn HERE, in the entity's depth order
  // (v1.13.0: was drawn after all foreground = floating over roofs).
  // Small badge above the plate; foreground in front covers it like
  // the body, so it never floats, yet stays findable in the open.
  if (e.kind === "npc") {
    const g = frameMarkers.get(e.key);
    if (g) {
      const bob = Math.sin(performance.now() / 280) * 3 * s;
      const cy = headY - 52 * s + bob;
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, cy, 11 * s, 0, Math.PI * 2);
      ctx.fillStyle = g.status === "ready" ? "#3fae4a"
        : g.status === "available" ? "#ffb300" : "rgba(90,90,90,.85)";
      ctx.fill();
      ctx.lineWidth = 2 * s; ctx.strokeStyle = "#fff"; ctx.stroke();
      ctx.font = `900 ${Math.round(15 * s)}px sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff";
      ctx.fillText(g.marker, sx, cy + 1 * s);
      ctx.restore();
    }
  }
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

// Foreground occluder: redraw the exact map pixels clipped to the
// object silhouette, in feet-y order (drawOrder). Aligned same-source
// pixels mean no seam/re-ghost; only entities behind it are covered.
function drawForeground(f, alpha = 1) {
  if (!mapImg) return;
  const [tx, ty] = camera.toScreen(0, 0);
  ctx.save();
  ctx.beginPath();
  f.poly.forEach(([x, y], i) => {
    const [sx, sy] = camera.toScreen(x, y);
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.closePath(); ctx.clip();
  ctx.globalAlpha = alpha;
  ctx.drawImage(mapImg, tx, ty, curMap.w * camera.scale,
                curMap.h * camera.scale);
  ctx.restore();
}
// Skill FX drawing (v1.15.0): behind entities/plates, alpha fades to
// zero at dur, no residue. Kinds: slash arcs, fist shockwave, holy
// pillar+sparkles, arrow projectile trail, shadow X-slash, fire /
// meteor / star falling orbs + burst.
function drawFx(fx, s) {
  const p = Math.min(1, fx.t / fx.dur), a = 0.9 * (1 - p);
  const col = FX_COLORS[fx.kind] || "#bfe8ff";
  const [x, y] = camera.toScreen(fx.x, fx.y);
  const [tx, ty] = camera.toScreen(fx.tx, fx.ty);
  ctx.save();
  ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.fillStyle = col;
  ctx.lineCap = "round";
  const ring = (cx, cy, r, w) => { ctx.lineWidth = w * s;
    ctx.beginPath(); ctx.ellipse(cx, cy, r * s, r * 0.42 * s, 0, 0, 6.29);
    ctx.stroke(); };
  if (fx.kind === "slash") {
    ring(x, y, fx.radius * Math.min(1, p * 1.6), 6);
    for (let i = 0; i < 3; i++) {
      const r0 = (70 + i * 34) * s, a0 = fx.seed + p * 5 + i * 2.1;
      ctx.lineWidth = 9 * s; ctx.beginPath();
      ctx.arc(x, y - 80 * s, r0, a0, a0 + 1.5); ctx.stroke();
    }
  } else if (fx.kind === "fist") {
    ring(x, y, fx.radius * Math.min(1, p * 1.8), 10);
    ring(x, y, fx.radius * 0.6 * Math.min(1, p * 2.2), 6);
    for (let i = 0; i < 8; i++) {
      const ang = i / 8 * 6.28 + fx.seed, r0 = fx.radius * p * s;
      ctx.lineWidth = 5 * s; ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * r0 * 0.7, y + Math.sin(ang) * r0 * 0.3);
      ctx.lineTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0 * 0.42);
      ctx.stroke();
    }
  } else if (fx.kind === "holy") {
    const w = 46 * s, h = 240 * s;
    const g = ctx.createLinearGradient(x, y - h, x, y);
    g.addColorStop(0, "rgba(255,243,176,0)"); g.addColorStop(1, col);
    ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - h, w, h);
    ring(x, y, 90 * Math.min(1, p * 1.6), 5);
    for (let i = 0; i < 6; i++) {
      const sx2 = x + Math.sin(fx.seed + i * 2.4) * 60 * s;
      const sy2 = y - ((p * 200 + i * 37) % 200) * s;
      ctx.beginPath(); ctx.arc(sx2, sy2, 4 * s, 0, 6.29); ctx.fill();
    }
  } else if (fx.kind === "arrow") {
    const hx = x + (tx - x) * p, hy = (y - 90 * s) + (ty - 70 * s - (y - 90 * s)) * p
      - Math.sin(p * 3.14) * 60 * s;
    ctx.lineWidth = 4 * s; ctx.beginPath();
    ctx.moveTo(x, y - 90 * s); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, hy, 7 * s, 0, 6.29); ctx.fill();
    if (p > 0.8) ring(tx, ty, 60 * (p - 0.8) * 5, 5);
  } else if (fx.kind === "shadow") {
    const r0 = 62 * s;
    ctx.lineWidth = 10 * s;
    for (const d of [-1, 1]) { ctx.beginPath();
      ctx.moveTo(tx - r0, ty - 130 * s + d * r0 * 0.4);
      ctx.lineTo(tx + r0, ty - 40 * s - d * r0 * 0.4); ctx.stroke(); }
    ring(x, y, 70 * Math.min(1, p * 1.6), 5);
  } else { // fire / meteor / star: falling orb(s) + burst at target
    const n = fx.kind === "fire" ? 1 : 3;
    for (let i = 0; i < n; i++) {
      const ox = Math.sin(fx.seed + i * 2.1) * 55, oy = Math.cos(fx.seed + i * 1.7) * 26;
      const [gx, gy] = camera.toScreen(fx.tx + ox, fx.ty + oy);
      const fall = Math.min(1, p * 1.5);
      const oy2 = gy - 40 * s - (1 - fall) * 250 * s;
      ctx.beginPath(); ctx.arc(gx, oy2, (fx.kind === "fire" ? 17 : 13) * s, 0, 6.29);
      ctx.fill();
      ctx.lineWidth = 5 * s; ctx.beginPath();
      ctx.moveTo(gx + 26 * s, oy2 - 70 * s); ctx.lineTo(gx, oy2); ctx.stroke();
      if (p > 0.55) ring(gx, gy, 66 * (p - 0.55) * 2.2, 6);
    }
    if (fx.radius > 80) ring(x, y, fx.radius * Math.min(1, p * 1.6), 5);
  }
  ctx.restore();
}
function draw() {
  // full-frame clear + state reset every frame: no clip/filter/alpha
  // can leak into the next frame (right-top ghost, v1.13.0)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.filter = "none";
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = "#79a85e";
  ctx.fillRect(0, 0, cv.width, cv.height);
  if (mapImg) {
    // mirrored edge extension (safety under the clamped camera):
    // tile the map mirrored around itself so no blank/green band
    // can ever show at an edge, even mid-resize.
    const mw = curMap.w * camera.scale, mh = curMap.h * camera.scale;
    const [tx, ty] = camera.toScreen(0, 0);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      ctx.save();
      ctx.translate(tx + (i + (i % 2 ? 1 : 0)) * mw,
                    ty + (j + (j % 2 ? 1 : 0)) * mh);
      ctx.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1);
      ctx.drawImage(mapImg, 0, 0, mw, mh);
      ctx.restore();
    }
  }
  // portal glow + destination label (a map may have several portals)
  const s = camera.scale;
  const pulse = 0.55 + 0.25 * Math.sin(performance.now() / 350);
  for (const p of curMap.portals) {
    const [px, py] = camera.toScreen(p.x, p.y);
    ctx.fillStyle = `rgba(90,180,255,${pulse * 0.5})`;
    ctx.beginPath(); ctx.ellipse(px, py, p.r * s, p.r * 0.42 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(190,230,255,${pulse})`; ctx.lineWidth = 3 * s; ctx.stroke();
    ctx.font = `800 ${Math.round(16 * s)}px "PingFang TC","Microsoft JhengHei",sans-serif`;
    ctx.textAlign = "center"; ctx.lineWidth = 4 * s; ctx.strokeStyle = "rgba(0,0,0,.55)";
    const dest = `→ ${MAPS[p.to].name}`;
    ctx.strokeText(dest, px, py - p.r * 0.42 * s - 10 * s);
    ctx.fillStyle = "#dff2ff"; ctx.fillText(dest, px, py - p.r * 0.42 * s - 10 * s);
  }

  for (const fx of effects) drawFx(fx, s);
  for (const d of dropsByMap[curMap.id]) drawDrop(d);
  frameMarkers = new Map();
  const markerRank = { ready: 3, available: 2, active: 1 };
  for (const g of questGuides()) {
    if (!g.marker) continue;
    const cur = frameMarkers.get(g.npcKey);
    if (!cur || markerRank[g.status] > markerRank[cur.status])
      frameMarkers.set(g.npcKey, g);
  }
  // depth: entities interleaved with foreground occluders by feet y,
  // so standing behind a tree/stall/building/gate is covered by it
  // occlusion fix: a foreground piece covering the player/NPC goes
  // translucent (only that piece, restored when clear) so the body
  // stays visible; depth order itself is unchanged
  const occluding = new Set();
  for (const e of entities.values())
    if (e.kind === "player" || e.kind === "npc" || e.kind === "monster")
      for (const f of occludingForeground(curMap, e, headOffset(e), true))
        occluding.add(f);
  for (const item of drawOrder(curMap, [...entities.values()]))
    if (item.kind === "fg")
      drawForeground(item.f, occluding.has(item.f) ? 0.45 : 1);
    else drawEntity(item.e);
  ctx.textAlign = "center";
  for (const f of floaters) {
    const [sx, sy] = camera.toScreen(f.x, f.y);
    ctx.font = `900 ${Math.round((f.size || 24) * camera.scale)}px sans-serif`;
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
    // cold open loads ONLY the saved job sheet (novice + six first jobs)
    const jobImg = JOBS[prog.job].img;
    const jobUrl = `assets/${jobImg}?v=${VERSION}`;
    const imgs = await loadPriority([townUrl, jobUrl], (p) => {
      shown = Math.max(shown, Math.min(1, p));
      fill.style.width = `${Math.round(shown * 100)}%`;
      text.textContent = `載入中 ${Math.round(shown * 100)}%`;
    });
    fill.style.width = "100%";
    text.textContent = "載入中 100%";
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 120)));
    sheetCache.set("town.webp", imgs[townUrl]);
    sheetCache.set(jobImg, imgs[jobUrl]);
    mapImg = imgs[townUrl];
    applyPlayerSheet(jobImg, imgs[jobUrl], JOBS[prog.job].name);
    $("loading").hidden = true;
    $("hud").hidden = false;
    spawnMap(curMap);
    collide(player, curMap);
    syncHud();
    initInput(cv, camera, onTapWorld);
    camera.follow(player, curMap);
    requestAnimationFrame(loop);
    if (saved && saved.mapId !== "town")
      switchMap(saved.mapId, { x: saved.x, y: saved.y }); // progress overlay, no black screen
    else if (saved) toast(`歡迎回來！Lv.${prog.level}`);
    // potion icon: lazy after entry, not part of the first screen
    $("potionIcon").src = `assets/potion.webp?v=${VERSION}`;
    $("dlgPotionIcon").src = `assets/potion.webp?v=${VERSION}`;
    ensureSheet("drops.webp", (img) => { dropsImg = img; });
    ensureSheet("equip.webp", () => {}); // equipment icons: lazy, not first screen
    // background preload (not first-screen): field + its monsters
    for (const name of ["field.webp", "chick.webp", "rabbit.webp"])
      ensureSheet(name, () => {});
  } catch (err) {
    text.textContent = "載入失敗，請重新整理";
    console.error(err);
  }
})();
