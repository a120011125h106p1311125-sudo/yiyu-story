// World = painted map image. Screen y is depth (z): moving up/down
// changes y only, left/right changes x only.
// v1.4.0: market stall blocks cover the WHOLE stall footprint (canopy
// projection + counter base, re-measured on the art) - v1.3.0 only blocked
// the canopy band, so the player could walk onto the counter/roof front.
// Umbrella tables block at the table ellipse (umbrella edge walkable).
// v1.3.0: town (central) enlarged 1.5x linear (2048x1152 -> 3072x1728,
// area 2.25x) with a newly painted whole map; character size and camera
// unchanged. Field stays 2048x1152. Each map carries its own w/h.
// Collision data is re-measured on the new art: rect blocks (buildings,
// stalls, crates, fences, flower beds, benches, water, bridge rails) and
// ellipse blocks (tree trunks - canopy stays walkable, lamps, fountain).
export const AGGRO_R = 340;
// v1.5.0: monster damage lowered for new players (poring 4 / chick 3 /
// rabbit 6, flat; armor DEF still reduces, min 1 through).
// Talk interaction range: dialog opens only within this distance.
export const TALK_RANGE = 120;
export const DROP_LABEL_R = 280; // rare-drop label shows only within this

const R = (kind, x0, y0, x1, y1) => ({ kind, x0, y0, x1, y1 });
const E = (kind, x, y, rx, ry) => ({ kind, x, y, rx, ry });

// Map names are original (similar feel, not RO names) per owner decision.
export const MAPS = {
  town: {
    id: "town", name: "洛德拉城", img: "town.webp", w: 3072, h: 1728,
    bounds: { x0: 150, x1: 2922, y0: 600, y1: 1660 },
    fountain: { x: 1550, y: 820, rx: 300, ry: 135 },
    blocks: [
      R("building", 140, 610, 740, 840),
      R("building", 1650, 600, 2200, 675),
      R("building", 2320, 620, 2900, 840),
      R("building", 2780, 760, 3072, 1130),
      R("building", 60, 875, 500, 1290),
      R("stall", 2130, 1060, 2320, 1240),
      R("stall", 2240, 1000, 2390, 1160),
      R("stall", 2355, 940, 2515, 1090),
      R("stall", 2595, 950, 2755, 1110),
      R("stall", 2760, 1025, 2920, 1190),
      R("stall", 2870, 1105, 3072, 1270),
      R("stall", 2730, 1215, 2920, 1405),
      R("stall", 2400, 1230, 2600, 1415),
      R("water", 0, 1360, 1330, 1728),
      R("water", 1780, 1360, 3072, 1728),
      R("bridgeRail", 1320, 1180, 1420, 1450),
      R("bridgeRail", 1690, 1180, 1790, 1450),
      R("fence", 1930, 905, 2250, 935),
      R("fence", 2400, 905, 2640, 935),
      R("fence", 500, 1300, 900, 1330),
      R("bench", 990, 720, 1080, 756),
      R("bench", 1720, 620, 1810, 656),
      R("bench", 2080, 720, 2170, 756),
      R("bench", 1840, 1060, 1930, 1096),
      R("bench", 1130, 1070, 1220, 1106),
      R("crate", 520, 1120, 610, 1180),
      R("crate", 640, 1210, 730, 1270),
      R("crate", 2050, 1140, 2130, 1200),
      R("crate", 2340, 1290, 2430, 1350),
      R("flower", 820, 1010, 965, 1070),
      R("flower", 1960, 960, 2110, 1010),
      R("flower", 760, 760, 900, 810),
    ],
    ellipses: [
      E("tree", 835, 625, 42, 22),
      E("tree", 570, 870, 28, 15), E("tree", 800, 910, 28, 15),
      E("tree", 1000, 1000, 28, 15), E("tree", 845, 690, 26, 14),
      E("tree", 1180, 560, 26, 14), E("tree", 2095, 995, 28, 15),
      E("tree", 2285, 890, 28, 15), E("tree", 2720, 910, 26, 14),
      E("lamp", 690, 850, 17, 10), E("lamp", 920, 895, 17, 10),
      E("lamp", 1090, 980, 17, 10), E("lamp", 855, 1085, 17, 10),
      E("lamp", 1245, 600, 17, 10), E("lamp", 1890, 720, 17, 10),
      E("lamp", 2075, 675, 17, 10), E("lamp", 2010, 980, 17, 10),
      E("lamp", 2195, 945, 17, 10), E("lamp", 1460, 1155, 17, 10),
      E("lamp", 1705, 1155, 17, 10),
      E("table", 2510, 1140, 52, 26), E("table", 2655, 1245, 52, 26),
    ],
    spawn: { x: 1536, y: 1120 },
    safe: { x: 1536, y: 1120, r: 260 },
    portals: [{ x: 1536, y: 1620, r: 68, to: "field", arrive: { x: 1024, y: 470 } }],
    npcs: [
      { key: "town:guard", type: "guard", name: "洛德拉守衛", x: 1220, y: 1060 },
      { key: "town:resident", type: "resident", name: "居民小葵", x: 2140, y: 1250 },
      { key: "town:blacksmith", type: "blacksmith", name: "鐵匠巴魯", x: 580, y: 1080 },
      { key: "town:merchant", type: "merchant", name: "商人阿金", x: 2560, y: 1180 },
      { key: "town:residentMale", type: "residentMale", name: "居民小柏", x: 1980, y: 1045 },
    ],
    // v1.8.0: town is safe - NO monsters in town (v1.7.0 return point:
    // a poring lived in town since v1.0.0 and players bounced back to it)
    monsters: [],
  },
  field: {
    id: "field", name: "洛德拉南郊", img: "field.webp", w: 2048, h: 1152,
    bounds: { x0: 110, x1: 1938, y0: 270, y1: 1095 },
    fountain: null,
    blocks: [
      R("water", 1560, 590, 2048, 880),
      R("bridgeRail", 1290, 468, 1640, 498),
      R("bridgeRail", 1290, 548, 1640, 578),
      R("building", 560, 300, 760, 430),
      R("building", 1280, 340, 1480, 420),
      R("building", 90, 380, 330, 560),
      R("building", 1760, 300, 2048, 520),
      R("fence", 620, 560, 830, 588),
      R("fence", 1180, 720, 1420, 748),
      R("fence", 1520, 920, 1700, 948),
      R("crate", 1080, 430, 1150, 475),
      R("flower", 380, 620, 520, 665),
    ],
    ellipses: [
      E("tree", 145, 640, 30, 16), E("tree", 330, 490, 28, 15),
      E("tree", 695, 330, 28, 15), E("tree", 1395, 295, 28, 15),
      E("tree", 1975, 530, 30, 16), E("tree", 1680, 215, 20, 12),
      E("tree", 555, 155, 20, 12), E("tree", 1230, 610, 24, 13),
      E("lamp", 1110, 250, 17, 10), E("lamp", 1245, 480, 17, 10),
      E("lamp", 1545, 790, 17, 10),
    ],
    spawn: { x: 1024, y: 450 },
    safe: { x: 1024, y: 450, r: 240 },
    portals: [
      { x: 1024, y: 325, r: 68, to: "town", arrive: { x: 1536, y: 1480 } },
      { x: 1024, y: 1050, r: 68, to: "forest", arrive: { x: 1080, y: 470 } },
    ],
    npcs: [],
    monsters: [
      { key: "field:poring1", type: "poring", x: 520, y: 700 },
      { key: "field:poring2", type: "poring", x: 700, y: 940 },
      { key: "field:poring3", type: "poring", x: 1150, y: 820 },
      { key: "field:poring4", type: "poring", x: 900, y: 1020 },
      { key: "field:chick1", type: "chick", x: 420, y: 880 },
      { key: "field:chick2", type: "chick", x: 1350, y: 720 },
      { key: "field:chick3", type: "chick", x: 1550, y: 980 },
      { key: "field:rabbit1", type: "rabbit", x: 620, y: 560 },
      { key: "field:rabbit2", type: "rabbit", x: 1450, y: 460 },
      { key: "field:rabbit3", type: "rabbit", x: 1050, y: 980 },
    ],
  },
  // v1.6.0 second field south of 南郊: forest + stream + wooden bridge,
  // newly painted whole map. Collision re-measured on the art: stream and
  // pond water block, bridge deck walkable, rails block, tree trunks block.
  forest: {
    id: "forest", name: "洛德拉南林", img: "forest.webp", w: 2048, h: 1152,
    bounds: { x0: 110, x1: 1938, y0: 250, y1: 1095 },
    fountain: null,
    blocks: [
      R("rock", 0, 40, 560, 300),
      R("water", 0, 470, 900, 600),
      R("water", 1150, 580, 2048, 745),
      R("water", 1380, 855, 2048, 1030),
      R("bridgeRail", 895, 495, 945, 665),
      R("bridgeRail", 1105, 495, 1155, 665),
      R("fence", 850, 425, 960, 455),
      R("fence", 1210, 505, 1370, 535),
      R("fence", 280, 828, 500, 855),
      R("fence", 1120, 820, 1220, 855),
      R("fence", 1190, 880, 1290, 915),
    ],
    ellipses: [
      E("tree", 645, 310, 30, 16), E("tree", 1510, 430, 34, 18),
      E("tree", 1960, 430, 36, 19), E("tree", 640, 975, 32, 17),
      E("tree", 170, 720, 34, 18), E("tree", 1860, 270, 30, 16),
      E("rock", 300, 725, 36, 18), E("rock", 1370, 265, 30, 15),
      E("lamp", 920, 430, 15, 9), E("lamp", 1070, 850, 15, 9),
      E("lamp", 760, 650, 15, 9), E("lamp", 980, 760, 15, 9),
    ],
    spawn: { x: 1080, y: 470 },
    safe: { x: 1080, y: 470, r: 240 },
    portals: [
      { x: 1120, y: 282, r: 66, to: "field", arrive: { x: 1024, y: 925 } },
      // v1.9.0: south to Lanxi town; arrive lands on its plaza street,
      // 185 south of the return portal (no bounce, disarm also guards)
      { x: 1024, y: 1040, r: 66, to: "lanxi", arrive: { x: 1065, y: 545 } },
    ],
    npcs: [],
    monsters: [
      { key: "forest:moss1", type: "moss", x: 600, y: 420 },
      { key: "forest:moss2", type: "moss", x: 450, y: 800 },
      { key: "forest:moss3", type: "moss", x: 350, y: 960 },
      { key: "forest:shroom1", type: "shroom", x: 1500, y: 390 },
      { key: "forest:shroom2", type: "shroom", x: 680, y: 940 },
      { key: "forest:shroom3", type: "shroom", x: 1780, y: 470 },
      { key: "forest:crab1", type: "crab", x: 700, y: 685 },
      { key: "forest:crab2", type: "crab", x: 1240, y: 815 },
      { key: "forest:crab3", type: "crab", x: 1880, y: 1065 },
    ],
  },
  // v1.9.0 new town south of the forest: Lanxi (original name), newly
  // painted whole map (stream + wooden bridge south, plaza well, market
  // stalls, teal-roof houses, chapel NW). Collision measured on the art:
  // buildings/stalls block whole footprint, bridge deck walkable with
  // rails blocking, stream water blocks, tree trunks block.
  lanxi: {
    id: "lanxi", name: "嵐溪鎮", img: "lanxi.webp", w: 2048, h: 1152,
    bounds: { x0: 110, x1: 1938, y0: 250, y1: 1095 },
    fountain: { x: 1145, y: 640, rx: 62, ry: 34 }, // plaza well
    blocks: [
      R("building", 170, 190, 440, 340),   // chapel NW
      R("building", 760, 170, 905, 275),   // small house N
      R("building", 845, 245, 1090, 405),  // house center-N
      R("building", 1105, 255, 1230, 355), // house NE of street
      R("building", 1640, 140, 1910, 330), // houses NE
      R("building", 655, 355, 925, 525),   // house center-W
      R("building", 360, 425, 705, 645),   // inn W
      R("building", 1245, 375, 1530, 565), // house center-E
      R("building", 1645, 465, 1960, 655), // house E
      R("building", 0, 640, 340, 905),     // house SW corner
      R("stall", 755, 595, 925, 725),      // teal stall W plaza
      R("stall", 925, 495, 1060, 600),     // teal stall center
      R("stall", 1245, 675, 1440, 835),    // orange stall E plaza
      R("stall", 1395, 615, 1530, 725),    // teal stall E
      R("water", 470, 1005, 2048, 1152),   // stream S
      R("water", 0, 905, 430, 1152),       // stream SW
      R("water", 150, 565, 360, 680),      // stream W of inn
      R("bridgeRail", 545, 815, 640, 1005), // bridge rail W
      R("bridgeRail", 830, 745, 925, 935),  // bridge rail E
      R("fence", 480, 665, 700, 692),
      R("fence", 1500, 800, 1740, 827),
      R("fence", 1240, 285, 1500, 312),
      R("crate", 1300, 600, 1365, 645),
      R("crate", 1580, 700, 1650, 748),
      R("flower", 470, 350, 640, 405),
      R("flower", 1180, 660, 1270, 705),
    ],
    ellipses: [
      E("tree", 480, 300, 30, 16), E("tree", 960, 300, 28, 15),
      E("tree", 1560, 330, 30, 16), E("tree", 1750, 420, 34, 18),
      E("tree", 1900, 760, 36, 19), E("tree", 420, 760, 28, 15),
      E("tree", 1470, 930, 30, 16), E("tree", 1850, 980, 34, 18),
      E("lamp", 700, 660, 15, 9), E("lamp", 1010, 620, 15, 9),
      E("lamp", 1080, 760, 15, 9), E("lamp", 1380, 580, 15, 9),
      E("lamp", 1560, 720, 15, 9), E("lamp", 660, 920, 15, 9),
      E("lamp", 900, 880, 15, 9),
    ],
    spawn: { x: 1065, y: 545 },
    safe: { x: 1065, y: 545, r: 260 },
    portals: [
      { x: 1140, y: 380, r: 66, to: "forest", arrive: { x: 1024, y: 850 } },
    ],
    npcs: [
      { key: "lanxi:guard", type: "lanxiGuard", name: "嵐溪守衛小嵐", x: 950, y: 820 },
      { key: "lanxi:merchant", type: "lanxiMerchant", name: "商人老周", x: 1500, y: 760 },
      { key: "lanxi:resident", type: "lanxiResident", name: "漁家小汀", x: 1620, y: 880 },
    ],
    monsters: [], // town: no monsters
  },
};

export const MONSTER_TYPES = {
  poring: { name: "波利", img: "poring.webp", hp: 60, dmg: [4, 4], speed: 95,
            hopAmp: 16, exp: 12, gold: [3, 6], drop: { icon: 0, name: "黏黏果凍" },
            headOffs: [67, 47] },
  chick: { name: "小啾雞", img: "chick.webp", hp: 45, dmg: [3, 3], speed: 120,
           hopAmp: 12, exp: 10, gold: [2, 5], drop: { icon: 1, name: "小羽毛" },
           headOffs: [61, 64, 48.5, 63.5] },
  rabbit: { name: "瘋跳兔", img: "rabbit.webp", hp: 85, dmg: [6, 6], speed: 140,
            hopAmp: 22, exp: 18, gold: [5, 9], drop: { icon: 2, name: "兔毛球" },
            headOffs: [68, 72, 42.5, 66] },
  // v1.6.0 forest monsters: a step above 南郊, still gentle (dmg 5/5/7)
  moss: { name: "苔芽獸", img: "moss.webp", hp: 80, dmg: [5, 5], speed: 90,
          hopAmp: 14, exp: 20, gold: [5, 10], drop: { icon: 0, name: "苔芽葉" },
          headOffs: [62, 61.5, 47.5, 58.5] },
  shroom: { name: "菇傘精", img: "shroom.webp", hp: 70, dmg: [5, 5], speed: 105,
            hopAmp: 12, exp: 19, gold: [5, 9], drop: { icon: 1, name: "菇傘片" },
            headOffs: [65, 68, 46.5, 62.5] },
  crab: { name: "溪石蟹", img: "crab.webp", hp: 115, dmg: [7, 7], speed: 80,
          hopAmp: 10, exp: 30, gold: [8, 14], drop: { icon: 2, name: "蟹殼片" },
          headOffs: [55, 61, 36.5, 50] },
};
export const RARE_DROP = { icon: 3, name: "星輝卡片", chance: 0.35 };
export const NPC_TYPES = {
  guard: { img: "guard.webp" }, resident: { img: "resident.webp" },
  blacksmith: { img: "blacksmith.webp" }, merchant: { img: "merchant.webp" },
  residentMale: { img: "resident-male.webp" },
  lanxiGuard: { img: "lanxi-guard.webp" },
  lanxiMerchant: { img: "lanxi-merchant.webp" },
  lanxiResident: { img: "lanxi-resident.webp" },
};

export const SPAWN = MAPS.town.spawn;
export const SAFE_R = MAPS.town.safe.r;
export const PORING_HOME = { x: 760, y: 1060 };

export function inSafeZone(x, y, map = MAPS.town) {
  return Math.hypot(x - map.safe.x, y - map.safe.y) <= map.safe.r;
}
export function dropLabelVisible(dist) { return dist <= DROP_LABEL_R; }
export function portalAt(map, x, y) {
  for (const p of map.portals)
    if (Math.hypot(x - p.x, y - p.y) <= p.r) return p;
  return null;
}
// v1.8.0 anti-bounce: after any map switch the portal trigger is disarmed
// until the player has walked clear of every portal radius (+24 margin),
// so an arrive point near a return portal can never instantly bounce back.
export function portalRearmed(map, x, y) {
  return map.portals.every((p) => Math.hypot(x - p.x, y - p.y) > p.r + 24);
}
export function portalTrigger(map, x, y, armed) {
  return armed ? portalAt(map, x, y) : null;
}
// Arrive point hardening: sanitize out of collision, and if the arrive
// point sits within (portal radius + 90) of any portal on the target map,
// push it out to radius + 130 away from that portal, then re-sanitize.
export function arrivePoint(map, arrive) {
  let p = sanitizePos(map, arrive.x, arrive.y);
  for (const portal of map.portals) {
    const dx = p.x - portal.x, dy = p.y - portal.y;
    const d = Math.hypot(dx, dy);
    if (d <= portal.r + 90) {
      const ux = d > 0.01 ? dx / d : 0, uy = d > 0.01 ? dy / d : 1;
      p = sanitizePos(map, portal.x + ux * (portal.r + 130),
                           portal.y + uy * (portal.r + 130));
    }
  }
  return p;
}

export function isBlocked(map, x, y) {
  const b = map.bounds;
  if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return true;
  const shapes = map.fountain ? [...map.ellipses, map.fountain] : map.ellipses;
  for (const e of shapes) {
    const dx = (x - e.x) / e.rx, dy = (y - e.y) / e.ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  for (const bl of map.blocks)
    if (x > bl.x0 && x < bl.x1 && y > bl.y0 && y < bl.y1) return true;
  return false;
}
export function sanitizePos(map, x, y) {
  return isBlocked(map, x, y) ? { ...map.spawn } : { x, y };
}

export function collide(e, map = MAPS.town) {
  for (let iter = 0; iter < 4; iter++) collideOnce(e, map);
}
function collideOnce(e, map) {
  const b = map.bounds;
  e.x = Math.min(b.x1, Math.max(b.x0, e.x));
  e.y = Math.min(b.y1, Math.max(b.y0, e.y));
  const shapes = map.fountain ? [...map.ellipses, map.fountain] : map.ellipses;
  for (const f of shapes) {
    const dx = (e.x - f.x) / f.rx, dy = (e.y - f.y) / f.ry;
    const d2 = dx * dx + dy * dy;
    if (d2 < 1) {
      if (d2 > 0.0001) {
        const d = Math.sqrt(d2);
        e.x = f.x + (dx / d) * f.rx;
        e.y = f.y + (dy / d) * f.ry;
      } else e.y = f.y + f.ry;
    }
  }
  for (const bl of map.blocks) {
    if (e.x > bl.x0 && e.x < bl.x1 && e.y > bl.y0 && e.y < bl.y1) {
      const push = [
        [e.x - bl.x0, () => { e.x = bl.x0; }], [bl.x1 - e.x, () => { e.x = bl.x1; }],
        [e.y - bl.y0, () => { e.y = bl.y0; }], [bl.y1 - e.y, () => { e.y = bl.y1; }],
      ].sort((a, c) => a[0] - c[0]);
      push[0][1]();
    }
  }
}

export function makeCamera() {
  return {
    x: 1536, y: 1000, scale: 1, vw: 1280, vh: 720,
    resize(w, h) {
      this.vw = w; this.vh = h;
      this.scale = Math.max(w / 1280, h / 720);
    },
    follow(e, map = MAPS.town) {
      const hw = this.vw / this.scale / 2, hh = this.vh / this.scale / 2;
      this.x = map.w <= hw * 2 ? map.w / 2 : Math.min(map.w - hw, Math.max(hw, e.x));
      this.y = map.h <= hh * 2 ? map.h / 2 : Math.min(map.h - hh, Math.max(hh, e.y));
    },
    toScreen(x, y) {
      return [(x - this.x) * this.scale + this.vw / 2,
              (y - this.y) * this.scale + this.vh / 2];
    },
    toWorld(sx, sy) {
      return [(sx - this.vw / 2) / this.scale + this.x,
              (sy - this.vh / 2) / this.scale + this.y];
    },
  };
}

// --- auto-walk pathfinding (v1.4.0): grid A* over the same collision data,
// so click-to-move / tap-NPC routes around stalls, buildings and water
// instead of sliding into a corner and sticking. Targets inside a block
// snap to the nearest walkable point (e.g. in front of a stall).
export const PATH_CELL = 40;
export function nearestWalkable(map, x, y) {
  if (!isBlocked(map, x, y)) return { x, y };
  for (let r = 20; r <= 640; r += 20)
    for (let a = 0; a < 16; a++) {
      const px = x + Math.cos(a / 16 * Math.PI * 2) * r;
      const py = y + Math.sin(a / 16 * Math.PI * 2) * r * 0.7;
      if (!isBlocked(map, px, py)) return { x: px, y: py };
    }
  return { ...map.spawn };
}
function losClear(map, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 18));
  for (let i = 1; i < n; i++)
    if (isBlocked(map, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  return true;
}
export function findPath(map, sx, sy, tx, ty) {
  const goal = nearestWalkable(map, tx, ty);
  if (losClear(map, sx, sy, goal.x, goal.y)) return [goal];
  const C = PATH_CELL, gw = Math.ceil(map.w / C), gh = Math.ceil(map.h / C);
  const cellOf = (x, y) => [Math.min(gw - 1, Math.max(0, Math.floor(x / C))),
                            Math.min(gh - 1, Math.max(0, Math.floor(y / C)))];
  const center = (cx, cy) => [(cx + 0.5) * C, (cy + 0.5) * C];
  const free = (cx, cy) => cx >= 0 && cy >= 0 && cx < gw && cy < gh &&
    !isBlocked(map, ...center(cx, cy));
  const nearestCell = (x, y) => {
    let [cx, cy] = cellOf(x, y);
    if (free(cx, cy)) return [cx, cy];
    for (let r = 1; r < 24; r++)
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++)
        if (Math.max(Math.abs(dx), Math.abs(dy)) === r && free(cx + dx, cy + dy))
          return [cx + dx, cy + dy];
    return [cx, cy];
  };
  const [sxC, syC] = nearestCell(sx, sy), [gxC, gyC] = nearestCell(goal.x, goal.y);
  const key = (x, y) => y * gw + x;
  const gScore = new Map([[key(sxC, syC), 0]]), came = new Map();
  const open = [[Math.hypot(gxC - sxC, gyC - syC), sxC, syC]];
  const DIRS = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],
                [1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  let found = false;
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, cx, cy] = open.splice(bi, 1)[0];
    if (cx === gxC && cy === gyC) { found = true; break; }
    const g = gScore.get(key(cx, cy)) ?? Infinity;
    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (!free(nx, ny)) continue;
      if (dx && dy && (!free(cx + dx, cy) || !free(cx, cy + dy))) continue;
      // thin fences/rails sit between cell centers: every step must be clear
      if (!losClear(map, ...center(cx, cy), ...center(nx, ny))) continue;
      const ng = g + cost;
      if (ng < (gScore.get(key(nx, ny)) ?? Infinity)) {
        gScore.set(key(nx, ny), ng);
        came.set(key(nx, ny), [cx, cy]);
        open.push([ng + Math.hypot(gxC - nx, gyC - ny), nx, ny]);
      }
    }
  }
  if (!found) return [goal]; // unreachable: head for snapped goal, collide slides
  const cells = [];
  let cur = [gxC, gyC];
  while (cur) { cells.push(cur); cur = came.get(key(cur[0], cur[1])); }
  cells.reverse();
  const pts = cells.map(([cx, cy]) => { const [x, y] = center(cx, cy); return { x, y }; });
  pts.push(goal);
  // string-pull: drop waypoints with clear line of sight
  const out = [];
  let ax = sx, ay = sy;
  for (let i = 0; i < pts.length; i++) {
    if (i === pts.length - 1 || !losClear(map, ax, ay, pts[i + 1].x, pts[i + 1].y)) {
      out.push(pts[i]); ax = pts[i].x; ay = pts[i].y;
    }
  }
  return out;
}
