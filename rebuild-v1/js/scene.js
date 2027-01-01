// World = painted map image. Screen y is depth (z): moving up/down
// changes y only, left/right changes x only.
// v1.3.0: town (central) enlarged 1.5x linear (2048x1152 -> 3072x1728,
// area 2.25x) with a newly painted whole map; character size and camera
// unchanged. Field stays 2048x1152. Each map carries its own w/h.
// Collision data is re-measured on the new art: rect blocks (buildings,
// stalls, crates, fences, flower beds, benches, water, bridge rails) and
// ellipse blocks (tree trunks - canopy stays walkable, lamps, fountain).
export const AGGRO_R = 340;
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
      R("stall", 2120, 1080, 2300, 1180),
      R("stall", 2260, 1030, 2440, 1130),
      R("stall", 2370, 970, 2540, 1060),
      R("stall", 2590, 1000, 2760, 1090),
      R("stall", 2750, 1060, 2920, 1150),
      R("stall", 2760, 1220, 2930, 1320),
      R("stall", 2470, 1260, 2650, 1355),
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
    ],
    spawn: { x: 1536, y: 1120 },
    safe: { x: 1536, y: 1120, r: 260 },
    portal: { x: 1536, y: 1620, r: 68, to: "field", arrive: { x: 1024, y: 450 } },
    npcs: [
      { key: "town:guard", type: "guard", name: "洛德拉守衛", x: 1220, y: 1060 },
      { key: "town:resident", type: "resident", name: "居民小葵", x: 2140, y: 1250 },
      { key: "town:blacksmith", type: "blacksmith", name: "鐵匠巴魯", x: 580, y: 1080 },
      { key: "town:merchant", type: "merchant", name: "商人阿金", x: 2560, y: 1180 },
      { key: "town:residentMale", type: "residentMale", name: "居民小柏", x: 1980, y: 1045 },
    ],
    monsters: [
      { key: "town:poring1", type: "poring", x: 760, y: 1060 },
    ],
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
    portal: { x: 1024, y: 325, r: 68, to: "town", arrive: { x: 1536, y: 1500 } },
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
};

export const MONSTER_TYPES = {
  poring: { name: "波利", img: "poring.webp", hp: 60, dmg: [6, 10], speed: 95,
            hopAmp: 16, exp: 12, gold: [3, 6], drop: { icon: 0, name: "黏黏果凍" },
            headOffs: [67, 47] },
  chick: { name: "小啾雞", img: "chick.webp", hp: 45, dmg: [4, 7], speed: 120,
           hopAmp: 12, exp: 10, gold: [2, 5], drop: { icon: 1, name: "小羽毛" },
           headOffs: [61, 64, 48.5, 63.5] },
  rabbit: { name: "瘋跳兔", img: "rabbit.webp", hp: 85, dmg: [8, 12], speed: 140,
            hopAmp: 22, exp: 18, gold: [5, 9], drop: { icon: 2, name: "兔毛球" },
            headOffs: [68, 72, 42.5, 66] },
};
export const RARE_DROP = { icon: 3, name: "星輝卡片", chance: 0.35 };
export const NPC_TYPES = {
  guard: { img: "guard.webp" }, resident: { img: "resident.webp" },
  blacksmith: { img: "blacksmith.webp" }, merchant: { img: "merchant.webp" },
  residentMale: { img: "resident-male.webp" },
};

export const SPAWN = MAPS.town.spawn;
export const SAFE_R = MAPS.town.safe.r;
export const PORING_HOME = { x: 760, y: 1060 };

export function inSafeZone(x, y, map = MAPS.town) {
  return Math.hypot(x - map.safe.x, y - map.safe.y) <= map.safe.r;
}
export function dropLabelVisible(dist) { return dist <= DROP_LABEL_R; }
export function portalAt(map, x, y) {
  const p = map.portal;
  return Math.hypot(x - p.x, y - p.y) <= p.r ? p : null;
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
