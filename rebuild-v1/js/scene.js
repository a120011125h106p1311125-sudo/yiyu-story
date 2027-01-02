// World = painted map image. Screen y is depth (z): moving up/down
// changes y only, left/right changes x only.
//
// v1.10.0 collision rework (v1.9.0 return: walk through walls/towers/
// river/bridge rails/fountain, stand on roofs, pass through NPCs).
// Root causes found by overlaying the old data on the art:
//  1. Only block rects/ellipses existed; the walkable bounds covered
//     background scenery (roofs, castle walls, river banks, hills)
//     that had no block at all, so the feet point could legally stand
//     there and the sprite body covered the roof/wall.
//  2. Several blocks were measured off the painted object (pond west
//     half, diagonal stone walls/fences, Lanxi bridge rails, well),
//     leaving gaps beside the block that are still inside the object.
//  3. Collision was a single point (no footprint radius), so the body
//     overlapped walls/rails/NPCs even when the feet point was legal,
//     and NPCs had no obstacle at all.
//  4. Movement was one step per frame + push-to-nearest-edge, so a
//     laggy frame could step over a thin fence/rail (tunnelling).
// Fix: every map now has explicit WALKABLE polygons (roads/plaza/grass
// actually painted as ground) minus re-measured blocks (rect / ellipse
// / polygon for diagonal walls, rails and stream banks). Anything not
// painted as ground - roofs, walls, towers, water, hills - is blocked
// by construction. Movement uses a footprint radius, axis-separated
// substeps (tryMove) so thin rails cannot be tunnelled, and NPC bodies
// are dynamic obstacles (npcObstacles) for the player + auto-walk A*,
// which shares the exact same isBlocked data.
export const AGGRO_R = 340;
// v1.29.0 boss escape (v1.28.0 return: 瀾海極巨龍 camped the north
// gate, Lv100 drank 27 potions and still died). Bosses (rareChance 1)
// get a shorter leash/aggro and may never enter portal.r+190, so the
// landing -> gate escape corridor is always open.
export const BOSS_LEASH_R = 340;
export const BOSS_AGGRO_R = 300;
export const BOSS_PORTAL_CLEAR = 190;
// v1.29.0 quest auto-hunt cross-map routing: BFS over the portal
// graph; returns the next portal to take from `fromId` toward
// `toId` (null when already there or unreachable).
export function portalRoute(maps, fromId, toId) {
  if (fromId === toId) return null;
  const prev = new Map([[fromId, null]]);
  const q = [fromId];
  while (q.length) {
    const cur = q.shift();
    for (const p of maps[cur].portals) {
      if (prev.has(p.to)) continue;
      prev.set(p.to, { from: cur, portal: p });
      if (p.to === toId) {
        let node = toId, first = p;
        while (prev.get(node).from !== fromId) {
          node = prev.get(node).from;
          first = prev.get(node).portal;
        }
        return first;
      }
      q.push(p.to);
    }
  }
  return null;
}
export function bossPortalClear(map, x, y) {
  return map.portals.every(
    (p) => Math.hypot(x - p.x, y - p.y) > p.r + BOSS_PORTAL_CLEAR);
}
export const TALK_RANGE = 120;
export const DROP_LABEL_R = 280; // rare-drop label shows only within this
export const PLAYER_R = 26;      // player footprint radius (x; y is 0.55x)
export const MONSTER_R = 18;

const R = (kind, x0, y0, x1, y1) => ({ kind, x0, y0, x1, y1 });
const E = (kind, x, y, rx, ry) => ({ kind, x, y, rx, ry });
const P = (kind, poly) => ({ kind, poly });
// v1.11.0 foreground occluders: painted tall objects redrawn (clipped
// to their silhouette polygon, exact same map pixels) in feet-y order,
// so an entity behind a tree/stall/building/gate is covered by it and
// an entity in front covers it. baseY = object base (feet line).
const FG = (name, baseY, poly) => ({ name, baseY, poly });
const fgRect = (name, x0, y0, x1, y1) =>
  FG(name, y1, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
// v1.23.0 stall depth: base line at counter (62% down the rect), not
// the south footprint edge, so a player beside/in front of a stall is
// not covered by the canopy redraw (visual overlap return).
const fgStall = (x0, y0, x1, y1) =>
  FG("stall", y0 + (y1 - y0) * 0.62, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const fgTree = (x, y, r = 95, h = 210) => FG("tree", y,
  [[x - r * 0.85, y - h * 0.55], [x - r * 0.5, y - h], [x + r * 0.5, y - h],
   [x + r * 0.85, y - h * 0.55], [x + r * 0.3, y - 18], [x + 16, y],
   [x - 16, y], [x - r * 0.35, y - 18]]);
// v1.15.0 pier rails: a diagonal rail as ONE foreground item has one
// baseY (its south end), so it redrew over a player standing anywhere
// on the deck and cut the sprite horizontally (v1.14.0 return). Split
// the rail strip into segments along its length; each segment sorts
// by its own base line, so the north rail stays behind a player on
// the deck and the south rail only covers feet when hugging it.
// top/bottom = the strip's two long edges (same point count), lift =
// painted rail height above the base line included in the clip.
const fgRail = (name, top, bottom, lift = 58) => top.slice(0, -1).map((_, i) =>
  FG(name, (bottom[i][1] + bottom[i + 1][1]) / 2,
     [[top[i][0], top[i][1] - lift], [top[i + 1][0], top[i + 1][1] - lift],
      bottom[i + 1], bottom[i]]));

// Map names are original (similar feel, not RO names) per owner decision.
// Coordinates are world units = painted image scaled to map w/h
// (town art 2560x1440 drawn at 3072x1728, others 2048x1152 1:1).
export const MAPS = {
  town: {
    id: "town", name: "洛德拉城", img: "town.webp", w: 3072, h: 1728,
    bounds: { x0: 420, x1: 3020, y0: 470, y1: 1660 },
    fountain: { x: 1520, y: 858, rx: 362, ry: 152 }, // v1.12.0 pool-rim aligned
    // painted ground only: plaza + streets + market + forge yard +
    // bridge/gate corridor. Church/tower/houses/walls/river excluded.
    walk: [
      [[560, 900], [760, 760], [980, 620], [1180, 560], [1450, 545],
       [1920, 545], [2080, 620], [2280, 700], [2380, 820], [2380, 1000],
       [2200, 1120], [2050, 1240], [1900, 1220], [1820, 1120],
       [1280, 1120], [1100, 1220], [900, 1180], [700, 1080], [560, 1000]],
      [[980, 620], [1120, 470], [1260, 470], [1240, 640], [1080, 700]],
      [[2050, 640], [2350, 620], [2400, 820], [2200, 860], [2050, 780]],
      // forge yard + wide entrance corridor from the plaza street
      // (v1.11.0: yard pinch points trapped auto-walk / manual exit)
      [[500, 1040], [760, 900], [1080, 980], [1080, 1280],
       [820, 1340], [540, 1320], [470, 1200]],
      [[1880, 860], [3000, 860], [3020, 1460], [2350, 1480],
       [2050, 1380], [1880, 1100]],
      // south bridge deck only (tapered, v1.11.0: the old rectangle
      // covered the gate towers/wall top, so players walked on them)
      [[1400, 1080], [1720, 1080], [1660, 1430], [1450, 1430]],
      // gate arch corridor through the wall to the portal
      [[1450, 1400], [1660, 1400], [1660, 1660], [1450, 1660]],
    ],
    blocks: [
      R("building", 1380, 60, 2080, 545),    // church (whole footprint)
      R("building", 540, 40, 820, 480),      // clock tower
      R("building", 220, 420, 820, 800),     // NW houses
      R("building", 2300, 360, 2940, 780),   // inn NE
      R("building", 2760, 680, 3072, 1080),  // house E
      R("building", 0, 820, 540, 1280),      // forge W
      P("stall", [[2200,1060],[2340,1010],[2390,1080],[2340,1200],[2220,1210]]),
      P("stall", [[2300,1040],[2460,990],[2520,1060],[2460,1160],[2320,1150]]),
      P("stall", [[2400,980],[2560,940],[2620,1010],[2550,1090],[2420,1080]]),
      P("stall", [[2600,1010],[2780,980],[2840,1060],[2760,1140],[2620,1120]]),
      P("stall", [[2780,1080],[2940,1040],[3000,1120],[2920,1210],[2800,1190]]),
      P("stall", [[2380,1280],[2580,1240],[2640,1330],[2560,1420],[2400,1400]]), // green stall W (was shifted E)
      P("stall", [[2740,1260],[2920,1220],[2980,1310],[2900,1400],[2760,1380]]),
      P("stall", [[2860,1140],[3020,1110],[3072,1180],[3000,1260],[2880,1240]]),
      R("water", 0, 1330, 1280, 1728),       // river + SW wall
      P("water", [[1840, 1260], [2050, 1360], [2200, 1500], [2320, 1500],
                  [2320, 1728], [1840, 1728]]), // river bend E of bridge
      R("water", 2320, 1500, 3072, 1728),    // river SE
      P("bridgeRail", [[1360, 1080], [1445, 1080], [1505, 1430],
                       [1415, 1430]]),      // bridge rail W (diagonal)
      P("bridgeRail", [[1675, 1080], [1760, 1080], [1695, 1430],
                       [1605, 1430]]),      // bridge rail E (diagonal)
      R("wall", 1220, 1220, 1450, 1660),     // gate tower W + roof
      R("wall", 1660, 1220, 1890, 1660),     // gate tower E + roof
      P("wall", [[700, 1460], [1450, 1400], [1450, 1660],
                 [700, 1660]]),              // wall top W of arch
      P("wall", [[1660, 1400], [2400, 1460], [2400, 1660],
                 [1660, 1660]]),             // wall top E of arch
      // v1.12.0 small-object inventory, v1.13.0 bench polys shrunk to the
      // seat footprint + lamp bases only (over-blocking trapped players
      // in the bench/lamp rows; channels now > player diameter):
      // hedge/planter/workbench aligned to the art (old bench rect
      // sat north of the bench = invisible block + standable bench)
      P("bench", [[973, 756], [1029, 739], [1047, 756], [991, 775]]),
      P("bench", [[1063, 701], [1119, 687], [1137, 701], [1081, 717]]),
      P("bench", [[1162, 657], [1218, 646], [1234, 659], [1181, 673]]),
      P("bench", [[1702, 653], [1758, 645], [1774, 659], [1721, 673]]),
      P("bench", [[2073, 758], [2129, 747], [2147, 764], [2091, 780]]),
      P("bench", [[1122, 1113], [1178, 1102], [1194, 1119], [1141, 1135]]),
      P("bench", [[1874, 1110], [1936, 1098], [1952, 1118], [1893, 1134]]),
      E("gazebo", 960, 625, 95, 42),
      P("wellRoof", [[865,560],[960,500],[1055,560],[1040,640],[960,667],[880,640]]),
      R("workbench", 540, 1060, 695, 1125),  // forge benches/anvil row
      P("crate", [[300,1290],[460,1270],[480,1360],[320,1390]]), // forge cart
      E("crate", 620, 1220, 46, 24),         // coal pile
      P("hedge", [[720,1095],[980,1065],[1000,1145],[750,1185]]), // SW planter
      P("hedge", [[1990,1045],[2060,1038],[2065,1085],[2010,1110]]), // SE planter (market gap kept)
      P("hedge", [[2020,655],[2300,635],[2320,715],[2050,735]]), // inn terrace fence/hedge
      E("table", 2280, 645, 52, 26), E("table", 2390, 685, 52, 26),
      E("table", 2510, 760, 56, 28), E("table", 2600, 725, 52, 26),
      E("crate", 2340, 1340, 42, 22),
    ],
    ellipses: [
      E("tree", 875, 960, 34, 18), E("tree", 1000, 1080, 34, 18),
      E("tree", 2280, 970, 34, 18), E("tree", 820, 760, 30, 16),
      E("lamp", 1090, 985, 9, 6), E("lamp", 1245, 625, 9, 6),
      E("lamp", 1895, 640, 9, 6), E("lamp", 1455, 1135, 9, 6),
      E("lamp", 1690, 1135, 9, 6), E("lamp", 855, 1090, 9, 6),
      E("lamp", 720, 905, 9, 6),
      E("lamp", 1010, 760, 9, 6), E("lamp", 2050, 760, 9, 6),
      E("table", 2520, 1145, 50, 26), E("table", 2620, 1250, 46, 24),
      E("anvil", 505, 1265, 48, 24),
    ],
    foreground: [
      fgRect("church", 1380, 60, 2080, 545),
      fgRect("clockTower", 540, 40, 820, 480),
      fgRect("nwHouses", 220, 420, 820, 800),
      fgRect("inn", 2300, 360, 2940, 780),
      fgRect("houseE", 2760, 680, 3072, 1080),
      fgRect("forge", 0, 820, 540, 1280),
      // fountain incl. central statue (video fix: statue was
      // outside the判定 poly, body behind it never faded)
      FG("fountain", 1010, [[1240, 760], [1380, 680], [1440, 580],
        [1480, 505], [1560, 505], [1600, 580], [1660, 680],
        [1880, 760], [1880, 930], [1720, 1010], [1400, 1010],
        [1240, 930]]),
      fgTree(875, 960), fgTree(1000, 1080), fgTree(2280, 970),
      fgTree(820, 760, 80, 180),
      fgStall( 2130, 1010, 2380, 1220),
      fgStall( 2330, 960, 2550, 1150),
      fgStall( 2440, 920, 2650, 1080),
      fgStall( 2640, 950, 2870, 1130),
      fgStall( 2820, 1030, 3072, 1210),
      fgStall( 2620, 1210, 2880, 1420),
      fgStall( 2860, 1180, 3072, 1370),
      FG("gateTowerW", 1660, [[1280, 1240], [1450, 1240], [1450, 1660],
        [1220, 1660], [1220, 1400]]),
      FG("gateTowerE", 1660, [[1660, 1240], [1840, 1240], [1890, 1400],
        [1890, 1660], [1660, 1660]]),
      FG("gateArchTop", 1660, [[1450, 1400], [1660, 1400],
        [1660, 1500], [1450, 1500]]),
      FG("wallW", 1660, [[700, 1460], [1220, 1430], [1220, 1660],
        [700, 1660]]),
      FG("wallE", 1660, [[1890, 1430], [2400, 1460], [2400, 1660],
        [1890, 1660]]),
      FG("bridgeRailW", 1430, [[1360, 1080], [1445, 1080],
        [1505, 1430], [1415, 1430]]),
      FG("bridgeRailE", 1430, [[1675, 1080], [1760, 1080],
        [1695, 1430], [1605, 1430]]),
      FG("bench", 786, [[971, 707], [1030, 685], [1049, 750], [990, 773]]),
      FG("bench", 726, [[1061, 652], [1120, 634], [1139, 695], [1080, 715]]),
      FG("bench", 682, [[1160, 608], [1219, 594], [1236, 653], [1180, 671]]),
      FG("bench", 682, [[1700, 603], [1759, 593], [1776, 653], [1720, 671]]),
      FG("bench", 791, [[2071, 708], [2130, 694], [2149, 758], [2090, 779]]),
      FG("bench", 1146, [[1120, 1063], [1179, 1049], [1196, 1113], [1140, 1134]]),
      FG("bench", 1145, [[1872, 1060], [1937, 1045], [1954, 1113], [1892, 1132]]),
      FG("gazebo", 667, [[865,560],[960,500],[1055,560],[1040,640],
        [960,667],[880,640]]),
    ],
    spawn: { x: 1536, y: 1180 },
    safe: { x: 1536, y: 1180, r: 260 },
    portals: [{ x: 1536, y: 1620, r: 68, to: "field", arrive: { x: 1039, y: 484 } }],
    npcs: [
      { key: "town:guard", type: "guard", name: "洛德拉守衛", x: 1150, y: 1000 },
      { key: "town:resident", type: "resident", name: "居民小葵", x: 2080, y: 1300 },
      { key: "town:blacksmith", type: "blacksmith", name: "鐵匠巴魯", x: 760, y: 1240 },
      { key: "town:merchant", type: "merchant", name: "商人阿金", x: 2350, y: 1440 },
      { key: "town:residentMale", type: "residentMale", name: "居民小柏", x: 1950, y: 900 },
    ],
    monsters: [], // town is safe: no monsters (v1.8.0)
  },
  field: {
    id: "field", name: "洛德拉南郊", img: "field.webp", w: 2048, h: 1152,
    bounds: { x0: 90, x1: 1938, y0: 240, y1: 1095 },
    fountain: null,
    // grass + road; castle hill/walls north excluded except road mouth
    walk: [
      [[90, 340], [650, 300], [920, 300], [920, 240], [1130, 240],
       [1130, 320], [1500, 300], [1938, 340], [1938, 1095], [90, 1095]],
    ],
    blocks: [
      R("wall", 700, 80, 1450, 240),         // castle wall/gate (background)
      R("water", 1330, 580, 2048, 880),      // pond
      R("water", 1240, 560, 1500, 700),      // pond west inlet
      R("bridgeRail", 1270, 450, 1670, 485),
      R("bridgeRail", 1270, 545, 1670, 580),
      P("fence", [[430, 590], [800, 460], [820, 495], [460, 625]]),
      P("fence", [[1160, 720], [1430, 630], [1450, 665], [1190, 755]]),
      P("fence", [[1540,875],[1740,925],[1745,960],[1550,915]]), // SE fence aligned
      E("signpost", 960, 245, 40, 22), E("signpost", 1145, 655, 40, 22),
      E("signpost", 1400, 835, 40, 22), E("bush", 1685, 990, 58, 32),
      E("rock", 925, 655, 42, 20), E("crate", 1180, 430, 34, 18),
    ],
    ellipses: [
      E("tree", 110, 610, 55, 28), E("tree", 340, 540, 34, 18),
      E("tree", 700, 430, 40, 20), E("tree", 1400, 390, 42, 22),
      E("tree", 1980, 600, 50, 26), E("tree", 620, 320, 24, 14),
      E("tree", 1680, 300, 22, 13), E("tree", 1620, 520, 26, 15),
      E("bush", 1010, 560, 42, 24),
      E("lamp", 1105, 300, 9, 6), E("lamp", 1245, 550, 9, 6),
      E("lamp", 1490, 885, 9, 6), E("tree", 1585, 435, 26, 14),
      E("tree", 1665, 385, 24, 13), E("bush", 480, 330, 40, 22),
    ],
    foreground: [
      fgTree(110, 610, 110, 240), fgTree(340, 540), fgTree(700, 430),
      fgTree(1400, 390), fgTree(1980, 600, 110, 240),
      fgTree(1620, 520, 80, 180),
      fgRect("bridgeRailN", 1270, 450, 1670, 485),
      fgRect("bridgeRailS", 1270, 545, 1670, 580),
      FG("stoneWall", 625, [[430, 590], [800, 460], [820, 495],
        [460, 625]]),
      FG("fence", 755, [[1160, 720], [1430, 630], [1450, 665],
        [1190, 755]]),
      FG("fence", 960, [[1540,875],[1740,925],[1745,960],[1550,915]]),
    ],
    spawn: { x: 1070, y: 500 },
    safe: { x: 1070, y: 500, r: 240 },
    portals: [
      { x: 1024, y: 325, r: 68, to: "town", arrive: { x: 1513, y: 1459 } },
      { x: 1024, y: 1050, r: 68, to: "forest", arrive: { x: 1018, y: 482 } },
    ],
    npcs: [],
    monsters: [
      { key: "field:poring1", type: "poring", x: 430, y: 760 },
      { key: "field:poring2", type: "poring", x: 700, y: 940 },
      { key: "field:poring3", type: "poring", x: 1150, y: 820 },
      { key: "field:poring4", type: "poring", x: 900, y: 1020 },
      { key: "field:chick1", type: "chick", x: 420, y: 880 },
      { key: "field:chick2", type: "chick", x: 1350, y: 950 },
      { key: "field:chick3", type: "chick", x: 1550, y: 980 },
      { key: "field:rabbit1", type: "rabbit", x: 520, y: 700 },
      { key: "field:rabbit2", type: "rabbit", x: 1490, y: 420 },
      { key: "field:rabbit3", type: "rabbit", x: 1050, y: 980 },
    ],
  },
  forest: {
    id: "forest", name: "洛德拉南林", img: "forest.webp", w: 2048, h: 1152,
    bounds: { x0: 90, x1: 1938, y0: 250, y1: 1095 },
    fountain: null,
    // north bank + south bank + bridge corridor; stream band excluded
    walk: [
      [[120, 300], [620, 270], [1000, 270], [1000, 248], [1220, 248],
       [1220, 270], [1938, 270], [1938, 600], [1500, 640],
       [1200, 620], [900, 560], [500, 520], [120, 500]],
      [[90, 645], [650, 635], [920, 660], [1200, 705], [1500, 750],
       [1938, 790], [1938, 1095], [90, 1095]],
      [[880, 430], [1120, 430], [1180, 640], [1080, 760], [880, 720],
       [840, 560]],
    ],
    blocks: [
      P("rock", [[0, 0], [640, 0], [620, 300], [350, 340], [120, 300],
                 [0, 340]]),
      P("water", [[0, 470], [900, 540], [920, 650], [0, 660]]),
      P("water", [[1120, 610], [2048, 640], [2048, 790], [1180, 760]]),
      P("water", [[1400, 830], [2048, 820], [2048, 1060], [1500, 1080],
                  [1380, 950]]), // pond SE
      P("bridgeRail", [[860, 470], [915, 465], [940, 665], [885, 675]]),
      P("bridgeRail", [[1090, 465], [1145, 475], [1120, 675], [1065, 665]]),
      P("fence", [[820, 430], [960, 455], [955, 485], [825, 460]]),
      P("fence", [[1150, 470], [1330, 430], [1340, 460], [1160, 500]]),
      P("fence", [[1105,885],[1180,845],[1200,870],[1130,915]]),
      P("fence", [[1125,960],[1245,1010],[1235,1045],[1115,1000]]),
      P("fence", [[280,828],[500,855],[500,885],[280,858]]),
      E("signpost", 1050, 435, 40, 22), E("signpost", 765, 695, 40, 22),
      E("signpost", 970, 765, 40, 22), E("rock", 395, 745, 52, 26),
      E("rock", 615, 725, 56, 28), E("rock", 315, 1065, 60, 30),
      E("log", 430, 885, 85, 30), E("bush", 270, 945, 44, 24),
    ],
    ellipses: [
      E("tree", 650, 360, 32, 17), E("tree", 1510, 540, 36, 19),
      E("tree", 1960, 430, 36, 19), E("tree", 640, 1020, 34, 18),
      E("tree", 170, 760, 34, 18), E("tree", 1860, 300, 30, 16),
      E("tree", 350, 900, 30, 16),
      E("rock", 1370, 265, 30, 15), E("rock", 1480, 760, 62, 30),
      E("lamp", 965, 505, 9, 6), E("lamp", 1075, 705, 9, 6),
      E("lamp", 1290, 295, 9, 6), E("lamp", 1090, 945, 9, 6),
      E("lamp", 800, 565, 9, 6),
    ],
    foreground: [
      fgTree(650, 360), fgTree(1510, 540), fgTree(1960, 430),
      fgTree(640, 1020), fgTree(170, 760), fgTree(1860, 300, 80, 180),
      fgTree(350, 900, 80, 180),
      FG("bridgeRailW", 675, [[860, 470], [915, 465], [940, 665],
        [885, 675]]),
      FG("bridgeRailE", 675, [[1090, 465], [1145, 475], [1120, 675],
        [1065, 665]]),
      FG("fence", 485, [[820, 430], [960, 455], [955, 485], [825, 460]]),
      FG("fence", 500, [[1150, 470], [1330, 430], [1340, 460],
        [1160, 500]]),
      FG("rockNW", 340, [[0, 0], [640, 0], [620, 300], [350, 340],
        [120, 300], [0, 340]]),
    ],
    spawn: { x: 1016, y: 507 },
    safe: { x: 1024, y: 455, r: 240 },
    portals: [
      { x: 1120, y: 282, r: 66, to: "field", arrive: { x: 996, y: 890 } },
      { x: 1024, y: 1040, r: 66, to: "lanxi", arrive: { x: 1002, y: 683 } },
    ],
    npcs: [],
    monsters: [
      { key: "forest:moss1", type: "moss", x: 600, y: 420 },
      { key: "forest:moss2", type: "moss", x: 450, y: 800 },
      { key: "forest:moss3", type: "moss", x: 370, y: 980 },
      { key: "forest:shroom1", type: "shroom", x: 1500, y: 390 },
      { key: "forest:shroom2", type: "shroom", x: 680, y: 940 },
      { key: "forest:shroom3", type: "shroom", x: 1780, y: 470 },
      { key: "forest:crab1", type: "crab", x: 720, y: 765 },
      { key: "forest:crab2", type: "crab", x: 1240, y: 815 },
      { key: "forest:crab3", type: "crab", x: 1320, y: 1020 },
    ],
  },
  lanxi: {
    id: "lanxi", name: "嵐溪鎮", img: "lanxi.webp", w: 2048, h: 1152,
    bounds: { x0: 90, x1: 1938, y0: 250, y1: 1095 },
    fountain: { x: 1120, y: 640, rx: 70, ry: 70 }, // plaza well pavilion
    // plaza/streets/grass + bridge & stairs; roofs/stream excluded
    walk: [
      [[620, 700], [760, 560], [900, 470], [980, 340], [1080, 300],
       [1240, 320], [1330, 450], [1520, 560], [1720, 680], [1938, 800],
       [1938, 1095], [1500, 1095], [1200, 1000], [950, 920], [720, 840]],
      [[360, 1095], [420, 960], [560, 850], [820, 740], [1060, 800],
       [1020, 940], [760, 1060], [560, 1095]],
    ],
    blocks: [
      R("building", 140, 120, 470, 360),     // chapel NW
      R("building", 760, 170, 905, 300),     // small house N
      R("building", 800, 300, 1060, 500),    // house center-N
      R("building", 1320, 330, 1560, 560),   // house NE of street
      R("building", 1280, 120, 1620, 320),   // houses NE hill
      R("building", 620, 380, 930, 600),     // house center-W
      R("building", 320, 430, 720, 680),     // inn W
      R("building", 1600, 450, 1960, 660),   // house E
      R("building", 0, 620, 360, 920),       // house SW corner
      R("stall", 720, 590, 880, 690),
      R("stall", 900, 480, 1020, 575),
      R("stall", 1240, 660, 1420, 830),
      R("stall", 1380, 600, 1520, 720),
      P("water", [[1050, 955], [1600, 925], [2048, 905], [2048, 1152],
                  [900, 1152]]),             // stream S
      P("water", [[0, 560], [380, 620], [430, 800], [300, 940],
                  [0, 960]]),                // stream W of bridge
      P("bridgeRail", [[520, 890], [700, 815], [880, 745], [990, 785],
                       [982, 812], [880, 778], [712, 848], [545, 920]]),
      P("bridgeRail", [[610, 1025], [800, 905], [960, 855], [1020, 875],
                       [1010, 910], [950, 900], [790, 950], [635, 1060]]),
      P("fence", [[460, 650], [700, 700], [695, 730], [465, 680]]),
      P("fence", [[1500, 845], [1740, 785], [1750, 810], [1510, 870]]),
      P("fence", [[1240, 300], [1620, 270], [1625, 300], [1245, 330]]),
      E("signboard", 345, 565, 42, 20), E("crate", 1210, 800, 26, 14),

    ],
    ellipses: [
      E("tree", 480, 330, 30, 16), E("tree", 1560, 360, 30, 16),
      E("tree", 1750, 460, 34, 18), E("tree", 1900, 790, 36, 19),
      E("tree", 1470, 950, 30, 16),
      E("tree", 1750, 620, 34, 18),
    ],
    foreground: [
      fgRect("chapel", 140, 120, 470, 360),
      fgRect("houseN", 800, 300, 1060, 500),
      fgRect("houseNE", 1280, 330, 1560, 560),
      fgRect("houseCW", 620, 380, 930, 600),
      fgRect("innW", 320, 430, 720, 680),
      fgRect("houseE", 1600, 450, 1960, 660),
      fgRect("houseSW", 0, 620, 360, 920),
      fgStall( 720, 590, 880, 690),
      fgStall( 900, 480, 1020, 575),
      fgStall( 1240, 660, 1420, 830),
      fgStall( 1380, 600, 1520, 720),
      FG("well", 706, [[1046,618],[1120,565],[1194,618],[1194,685],
        [1120,706],[1046,685]]),
      fgTree(480, 330, 80, 180), fgTree(1560, 360, 80, 180),
      fgTree(1750, 460), fgTree(1900, 790),
      FG("bridgeRailS", 1060, [[610, 1025], [800, 905], [960, 855],
        [1020, 875], [1010, 910], [950, 900], [790, 950], [635, 1060]]),
      FG("bridgeRailN", 920, [[520, 890], [700, 815], [880, 745],
        [990, 785], [982, 812], [880, 778], [712, 848], [545, 920]]),
    ],
    spawn: { x: 980, y: 742 },
    safe: { x: 980, y: 742, r: 260 },
    portals: [
      // v1.10.0: portal moved onto the street (was inside the house
      // block at 1140,380); arrive lands SW of the well, no bounce.
      { x: 1140, y: 430, r: 66, to: "forest", arrive: { x: 1024, y: 850 } },
      // v1.14.0 east gate to 嵐溪東岸 (street east end, clear of stream)
      { x: 1860, y: 860, r: 66, to: "eastbank", arrive: { x: 330, y: 470 } },
    ],
    npcs: [
      { key: "lanxi:guard", type: "lanxiGuard", name: "嵐溪守衛小嵐", x: 1150, y: 820 },
      { key: "lanxi:merchant", type: "lanxiMerchant", name: "商人老周", x: 1500, y: 760 },
      { key: "lanxi:resident", type: "lanxiResident", name: "漁家小汀", x: 1620, y: 880 },
    ],
    monsters: [], // town: no monsters
  },
  eastbank: {
    id: "eastbank", name: "嵐溪東岸", img: "eastbank.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 250, y1: 1095 },
    fountain: null,
    // v1.14.0 new field east of 嵐溪鎮: grass/path/sand shore + wooden
    // pier deck only. River, reef rocks, hut roof, hills excluded by
    // construction; water/reed/rail blocks re-measured on the art.
    walk: [
      // meadow + dirt path + sandy shore (west of the shoreline)
      [[80, 360], [300, 320], [470, 340], [560, 300], [820, 290],
       [1050, 270], [1220, 310], [1330, 380], [1460, 470], [1400, 540],
       [1320, 570], [1200, 620], [1040, 700], [920, 800], [840, 900],
       [860, 980], [1020, 1030], [1240, 1080], [1240, 1095], [80, 1095]],
      // pier deck + dock platform (over the water, rails blocked below)
      [[790, 895], [1180, 660], [1300, 595], [1545, 610], [1540, 725],
       [1290, 760], [905, 985], [805, 960]],
    ],
    blocks: [
      R("building", 500, 55, 805, 295),      // blue-roof hut (whole)
      P("water", [[1360, 105], [2048, 70], [2048, 615], [1630, 640],
                  [1555, 565], [1490, 500], [1410, 420], [1310, 300],
                  [1280, 190]]),             // river N/E of pier
      P("water", [[905, 985], [1290, 760], [1540, 725], [1630, 760],
                  [1740, 900], [2048, 880], [2048, 1152], [1300, 1152],
                  [1240, 1080], [1020, 1030], [860, 980]]), // river S of pier
      P("bridgeRail", [[800, 880], [1190, 645], [1305, 582], [1325, 605],
                       [1210, 675], [825, 905]]), // pier rail N
      P("bridgeRail", [[815, 965], [905, 990], [1295, 762], [1280, 735],
                       [890, 955]]),              // pier rail S
      P("reed", [[1080, 470], [1240, 380], [1380, 400], [1390, 500],
                 [1250, 600], [1100, 570]]),      // reed bed center
      P("reed", [[1240, 200], [1400, 180], [1500, 280], [1420, 360],
                 [1300, 330]]),                   // reed bed NE shore
      P("reed", [[1020, 1040], [1240, 1030], [1280, 1152],
                 [1000, 1152]]),                  // reeds S shore
      P("fence", [[400, 350], [575, 315], [580, 345], [410, 385]]),
      P("fence", [[415, 400], [575, 360], [580, 390], [425, 435]]),
      P("fence", [[440, 510], [560, 585], [545, 615], [430, 545]]),
      P("fence", [[443, 686], [295, 826], [265, 794], [413, 654]]), // SW fence main run (painted NE-SW line, perp. band)
      P("fence", [[855, 250], [985, 235], [988, 262], [858, 278]]),
      // v1.15.0 fence inventory (v1.14.0 return: fences walkable-through;
      // only some painted segments had blocks). Missing segments
      // re-measured on the art: hut west fence, path fence upper run,
      // SW fence upper run + south stub. Gaps at path crossings kept.
      P("fence", [[425, 212], [508, 242], [502, 270], [420, 242]]),
      P("fence", [[435, 452], [528, 518], [512, 548], [422, 484]]),
      P("fence", [[318, 815], [365, 875], [340, 892], [295, 835]]),
      E("crate", 1400, 585, 52, 28),         // dock crates
      E("crate", 1490, 640, 40, 22),         // dock barrels
      E("crate", 985, 295, 34, 18),          // signpost crates
      E("rock", 880, 600, 52, 26),           // shore rock
      E("rock", 1100, 190, 62, 30),          // hill rock N
      E("signpost", 1015, 265, 40, 22),
      E("signpost", 1255, 610, 40, 22),
    ],
    ellipses: [
      E("tree", 345, 395, 34, 18), E("tree", 675, 555, 36, 19),
      E("tree", 165, 715, 36, 19), E("tree", 875, 215, 34, 18),
      E("tree", 1275, 255, 32, 17), E("tree", 150, 1010, 60, 30),
      E("tree", 90, 210, 44, 22), E("tree", 215, 190, 40, 20),
      E("lamp", 790, 275, 9, 6), E("lamp", 1045, 665, 9, 6),
      E("lamp", 1520, 565, 9, 6), E("lamp", 800, 905, 9, 6),
    ],
    foreground: [
      fgRect("hut", 500, 55, 805, 295),
      fgTree(345, 395), fgTree(675, 555), fgTree(165, 715),
      fgTree(875, 215), fgTree(1275, 255, 85, 190),
      fgTree(150, 1010, 130, 260),
      // v1.15.0 segmented rails (see fgRail): north rail behind the
      // deck player, south rail in front only at the feet.
      ...fgRail("pierRailN",
        [[800, 880], [900, 820], [1000, 762], [1100, 702], [1190, 645],
         [1305, 582]],
        [[825, 905], [922, 845], [1022, 787], [1122, 727], [1210, 675],
         [1325, 605]]),
      ...fgRail("pierRailS",
        [[890, 955], [1010, 902], [1130, 845], [1210, 800], [1280, 735]],
        [[905, 990], [1025, 935], [1145, 878], [1225, 832], [1295, 762]]),
      FG("dockCrates", 665, [[1340, 540], [1460, 530], [1470, 630],
        [1350, 650]]),
      FG("boat", 765, [[1450, 640], [1620, 635], [1610, 730],
        [1470, 765]]),
      FG("reedBed", 600, [[1080, 470], [1240, 380], [1380, 400],
        [1390, 500], [1250, 600], [1100, 570]]),
    ],
    spawn: { x: 330, y: 470 },
    safe: { x: 330, y: 470, r: 240 },
    portals: [
      { x: 140, y: 450, r: 66, to: "lanxi", arrive: { x: 1700, y: 760 } },
      // v1.16.0 north path to 霧溪高地 (meadow north, clear of fence/tree)
      { x: 900, y: 320, r: 66, to: "highland", arrive: { x: 1035, y: 955 } },
    ],
    npcs: [],
    // v1.15.0 monster land zone (v1.14.0 return: monsters walked onto
    // the pier / water edge - several homes were ON the pier deck).
    // Homes moved onto grass/sand; chase/return movement is clamped
    // to this land polygon (the meadow/shore walk poly), never the
    // pier deck or water. Boss included.
    monsterZone: [[80, 360], [300, 320], [470, 340], [560, 300],
      [820, 290], [1050, 270], [1220, 310], [1330, 380], [1460, 470],
      [1400, 540], [1320, 570], [1200, 620], [1040, 700], [920, 800],
      [840, 900], [860, 980], [1020, 1030], [1240, 1080], [1240, 1095],
      [80, 1095]],
    monsters: [
      { key: "eastbank:reed1", type: "reed", x: 1020, y: 520 },
      { key: "eastbank:reed2", type: "reed", x: 880, y: 660 },
      { key: "eastbank:reed3", type: "reed", x: 1060, y: 615 },
      { key: "eastbank:tidecrab1", type: "tidecrab", x: 900, y: 450 },
      { key: "eastbank:tidecrab2", type: "tidecrab", x: 745, y: 845 },
      { key: "eastbank:tidecrab3", type: "tidecrab", x: 700, y: 760 },
      { key: "eastbank:jelly1", type: "jelly", x: 975, y: 685 },
      { key: "eastbank:jelly2", type: "jelly", x: 755, y: 660 },
      { key: "eastbank:turtle1", type: "turtle", x: 760, y: 945 },
    ],
  },
  highland: {
    id: "highland", name: "霧溪高地", img: "highland.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 250, y1: 1095 },
    fountain: null,
    // v1.16.0 new highland north of 嵐溪東岸: pine meadow + stone path
    // + hunter camp dirt + bridge deck + east bank grass only. Cliffs,
    // waterfall, stream, tents, north forest excluded by construction;
    // blocks re-measured on the art (overlay-checked).
    walk: [
      // west/center meadow + camp + south stone path
      [[180, 560], [360, 470], [520, 430], [700, 360], [900, 300],
       [1120, 280], [1280, 320], [1380, 400], [1440, 470], [1400, 540],
       [1280, 600], [1380, 730], [1440, 900], [1360, 1030], [1180, 1095],
       [1050, 1095],
       [700, 1095], [520, 1020], [380, 960], [260, 900], [180, 760]],
      // wooden bridge deck between the rails (rails blocked below)
      [[1360, 520], [1685, 510], [1690, 585], [1370, 605]],
      // east bank grass across the bridge
      [[1670, 500], [1850, 450], [2048, 430], [2048, 720], [1900, 760],
       [1750, 700], [1680, 610]],
    ],
    blocks: [
      P("cliff", [[1260, 180], [1450, 220], [1470, 360], [1380, 410],
                  [1280, 360], [1240, 260]]),       // rock ledge W of falls
      P("water", [[1450, 380], [1800, 365], [1870, 450], [1760, 500],
                  [1685, 512], [1440, 528], [1425, 460]]), // pool N of bridge
      P("water", [[1445, 595], [1680, 580], [1720, 670], [1880, 790],
                  [2048, 870], [2048, 1152], [1880, 1152], [1760, 970],
                  [1600, 790], [1490, 670]]),       // stream S of bridge
      P("bridgeRail", [[1440, 495], [1680, 482], [1685, 500],
                       [1445, 522]]),               // bridge rail N
      P("bridgeRail", [[1445, 578], [1685, 575], [1690, 602],
                       [1450, 615]]),               // bridge rail S
      P("tent", [[415, 700], [500, 635], [610, 665], [645, 770],
                 [540, 815], [440, 800]]),          // camp tent W
      P("tent", [[725, 705], [800, 640], [875, 675], [895, 775],
                 [800, 805], [735, 780]]),          // camp tent E
      P("fence", [[700, 650], [850, 680], [990, 745], [985, 770],
                  [840, 705], [705, 675]]),         // camp fence N/E curve
      P("fence", [[605, 945], [825, 905], [830, 930],
                  [610, 972]]),                     // camp fence S
      P("fence", [[1005, 365], [1155, 360], [1158, 385],
                  [1008, 390]]),                    // meadow fence N
      P("fence", [[1105, 540], [1195, 525], [1200, 550],
                  [1110, 565]]),                    // path fence by bridge
      E("campfire", 665, 830, 55, 30), E("crate", 685, 745, 42, 55), // lantern gap between tents
      E("crate", 405, 800, 45, 25), E("crate", 480, 905, 55, 28),
      E("crate", 905, 775, 48, 26),                 // barrels by tent E
      E("crate", 650, 660, 45, 24),                 // woodpile
      E("log", 565, 845, 48, 20),
      E("rock", 300, 505, 70, 35), E("rock", 680, 425, 45, 22),
      E("rock", 660, 605, 60, 30), E("rock", 255, 885, 65, 32),
      E("rock", 620, 1035, 55, 28), E("rock", 280, 1070, 90, 45), E("rock", 1295, 705, 40, 20),
      E("rock", 1320, 875, 35, 18), E("crate", 1015, 600, 45, 22),
      E("signpost", 965, 365, 40, 22), E("signpost", 1285, 650, 40, 22),
      E("signpost", 1220, 960, 40, 22),
    ],
    ellipses: [
      E("tree", 445, 465, 36, 19), E("tree", 595, 400, 30, 16),
      E("tree", 850, 215, 34, 18), E("tree", 1135, 300, 32, 17),
      E("tree", 1215, 275, 30, 16), E("tree", 1385, 245, 28, 15),
      E("tree", 575, 665, 26, 14), E("tree", 385, 655, 28, 15),
      E("tree", 345, 935, 30, 16), E("tree", 1965, 560, 34, 18),
      E("tree", 1395, 470, 24, 13), E("tree", 180, 620, 50, 26),
      E("lamp", 680, 715, 9, 6),
    ],
    foreground: [
      FG("cliffLedge", 410, [[1260, 180], [1450, 220], [1470, 360],
        [1380, 410], [1280, 360], [1240, 260]]),
      FG("waterfall", 385, [[1580, 60], [1850, 60], [1880, 300],
        [1800, 385], [1620, 385], [1560, 220]]),
      fgTree(445, 465, 105, 250), fgTree(595, 400, 85, 200),
      fgTree(850, 215, 95, 230), fgTree(1135, 300, 90, 215),
      fgTree(1215, 275, 85, 200), fgTree(1965, 560, 95, 230),
      fgTree(345, 935, 85, 200), fgTree(180, 620, 130, 300),
      FG("tentW", 815, [[415, 700], [500, 635], [610, 665], [645, 770],
        [540, 815], [440, 800]]),
      FG("tentE", 805, [[725, 705], [800, 640], [875, 675], [895, 775],
        [800, 805], [735, 780]]),
      FG("campFence", 770, [[700, 650], [850, 680], [990, 745],
        [985, 770], [840, 705], [705, 675]]),
      // segmented bridge rails (v1.15.0 fgRail): north rail behind the
      // deck player, south rail only covers feet when hugging it.
      ...fgRail("bridgeRailN",
        [[1440, 512], [1520, 505], [1600, 498], [1680, 492]],
        [[1445, 532], [1525, 525], [1605, 518], [1685, 512]], 30),
      ...fgRail("bridgeRailS",
        [[1445, 568], [1525, 562], [1605, 556], [1685, 550]],
        [[1450, 598], [1530, 592], [1610, 586], [1690, 580]], 30),
    ],
    spawn: { x: 1035, y: 955 },
    safe: { x: 1035, y: 955, r: 240 },
    portals: [
      { x: 880, y: 1075, r: 66, to: "eastbank", arrive: { x: 900, y: 500 } },
      // v1.17.0 north path to 霧瀑鎮 (meadow north, clear of fence/tree)
      { x: 900, y: 330, r: 66, to: "mistfall", arrive: { x: 803, y: 936 } },
    ],
    npcs: [
      { key: "highland:hunter", type: "highlandHunter", name: "獵戶小霧", x: 960, y: 860 },
      { key: "highland:guide", type: "highlandGuide", name: "嚮導阿嵐", x: 760, y: 885 },
    ],
    // v1.16.0 monster land zones (two disjoint land areas: west meadow
    // north of camp + east bank; bridge deck/stream/camp excluded, so
    // chase never enters water, stands on the bridge, or invades camp).
    monsterZone: [
      [[200, 560], [380, 460], [560, 420], [760, 340], [980, 290],
       [1200, 300], [1360, 390], [1430, 470], [1380, 545], [1330, 650],
       [1360, 800], [1280, 880], [1150, 860], [1020, 800], [930, 740],
       [840, 770], [720, 710], [580, 660], [440, 630], [280, 640]],
      [[1690, 510], [1860, 460], [2030, 450], [2030, 680], [1900, 710],
       [1760, 660], [1695, 600]],
    ],
    monsters: [
      { key: "highland:tanuki1", type: "tanuki", x: 620, y: 500 },
      { key: "highland:tanuki2", type: "tanuki", x: 820, y: 430 },
      { key: "highland:tanuki3", type: "tanuki", x: 480, y: 580 },
      { key: "highland:tanuki4", type: "tanuki", x: 741, y: 530 },
      { key: "highland:streamcrab1", type: "streamcrab", x: 1200, y: 720 },
      { key: "highland:streamcrab2", type: "streamcrab", x: 1280, y: 780 },
      { key: "highland:moth1", type: "moth", x: 1050, y: 420 },
      { key: "highland:moth2", type: "moth", x: 1800, y: 545 },
      { key: "highland:ape1", type: "ape", x: 1880, y: 615 },
    ],
  },
  mistfall: {
    id: "mistfall", name: "霧瀑鎮", img: "mistfall.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 130, y1: 1095 },
    fountain: null,
    // v1.17.0 waterfall town north of 霧溪高地: cobble streets/plaza/
    // market/inn front/south+north paths/bridge deck/east grass only.
    // Waterfall, stream, waterwheel, roofs excluded by construction.
    walk: [
      [[310, 700], [330, 560], [400, 430], [500, 370], [760, 420],
       [950, 435], [1080, 430], [1280, 470],
       [1420, 560], [1480, 700], [1400, 830], [1260, 900], [1040, 940],
       [900, 990], [820, 1095], [620, 1095], [560, 960], [420, 900],
       [360, 820]],
      // north path corridor between the houses to the portal
      [[600, 320], [620, 300], [650, 140], [745, 140], [735, 320],
       [660, 380], [560, 430], [480, 520], [430, 640], [380, 720],
       [300, 720], [330, 560], [400, 460], [470, 380]],
      // stone bridge deck between the rails (rails blocked below)
      [[1330, 800], [1500, 740], [1720, 760], [1860, 850], [1840, 930],
       [1680, 900], [1500, 860], [1360, 880]],
      // east grass across the bridge
      [[1840, 820], [2048, 780], [2048, 1020], [1900, 1000], [1840, 930]],
    ],
    blocks: [
      R("building", 60, 60, 285, 265),       // house NW blue roof
      R("building", 0, 210, 135, 365),       // house W red roof
      R("building", 85, 340, 275, 515),      // house W blue roof
      R("building", 5, 430, 160, 595),       // house SW red roof
      R("building", 210, 190, 445, 380),     // house NW banner
      R("building", 470, 470, 830, 695),     // inn walls (path passes behind roof)
      R("building", 780, 110, 1035, 345),    // house center-N
      R("building", 990, 240, 1250, 460),    // house center-E
      R("building", 35, 700, 365, 1005),     // house SW
      R("waterwheel", 1500, 175, 1805, 445), // waterwheel + dock
      P("water", [[1280, 240], [1500, 300], [1600, 430], [1720, 560],
                  [1790, 700], [1700, 765], [1580, 640], [1450, 500],
                  [1330, 380]]),             // stream NE of plaza
      P("water", [[1380, 935], [1700, 905], [1860, 985], [1760, 1152],
                  [1240, 1152], [1270, 1005]]), // stream S under bridge
      P("bridgeRail", [[1360, 760], [1520, 712], [1740, 738],
                       [1865, 828], [1845, 862], [1720, 780],
                       [1500, 758], [1370, 800]]), // bridge rail N
      P("bridgeRail", [[1360, 862], [1520, 842], [1700, 882],
                       [1845, 932], [1825, 968], [1680, 918],
                       [1500, 882], [1370, 898]]), // bridge rail S
      R("stall", 915, 460, 1055, 615),       // market stall red
      R("stall", 1110, 430, 1265, 595),      // market stall blue
      R("stall", 1295, 505, 1440, 650),      // market stall blue E
      R("stall", 900, 650, 1035, 800),       // market stall yellow
      R("stall", 1115, 695, 1270, 845),      // market stall green
      P("fence", [[1240, 465], [1340, 500], [1335, 528], [1245, 495]]),
      P("fence", [[1125, 862], [1280, 898], [1275, 925], [1130, 888]]),
      P("fence", [[400, 862], [565, 905], [560, 932], [405, 890]]),
      P("fence", [[935, 935], [1035, 995], [1020, 1022], [922, 962]]),
      P("fence", [[1830, 800], [2048, 760], [2048, 790], [1840, 832]]),
      E("table", 600, 735, 58, 28),          // inn terrace table
      E("planter", 730, 890, 56, 27), E("planter", 1090, 880, 48, 24),
      E("crate", 1285, 425, 34, 18), E("rock", 1885, 815, 52, 28),
      E("signpost", 565, 300, 40, 22),
    ],
    ellipses: [
      E("tree", 340, 560, 36, 19), E("tree", 1245, 395, 34, 18),
      E("tree", 1965, 335, 40, 21), E("tree", 1985, 645, 42, 22),
      E("tree", 435, 965, 38, 20), E("tree", 1135, 1025, 36, 19),
      E("tree", 1605, 1060, 34, 18), E("tree", 150, 1020, 48, 25),
      E("lamp", 285, 545, 9, 6), E("lamp", 845, 415, 9, 6),
      E("lamp", 1465, 545, 9, 6), E("lamp", 1035, 835, 9, 6),
      E("lamp", 1365, 760, 9, 6), E("lamp", 1795, 845, 9, 6),
      E("lamp", 595, 965, 9, 6), E("lamp", 865, 1015, 9, 6),
    ],
    foreground: [
      fgRect("houseNW", 60, 60, 285, 265),
      fgRect("houseBanner", 210, 190, 465, 395),
      fgRect("inn", 370, 300, 860, 700),
      fgRect("houseCN", 780, 110, 1035, 345),
      fgRect("houseCE", 980, 220, 1255, 465),
      fgRect("houseSW", 35, 700, 365, 1005),
      FG("waterfall", 300, [[1240, 0], [1620, 0], [1600, 240],
        [1450, 300], [1300, 220]]),
      fgRect("waterwheel", 1500, 175, 1805, 445),
      fgStall( 905, 450, 1065, 625),
      fgStall( 1110, 430, 1265, 595),
      fgStall( 1290, 500, 1445, 665),
      fgStall( 870, 620, 1035, 795),
      fgStall( 1110, 690, 1275, 865),
      fgTree(340, 560), fgTree(1245, 395, 85, 200),
      fgTree(1965, 335, 100, 240), fgTree(1985, 645, 105, 250),
      fgTree(435, 965, 90, 215), fgTree(1135, 1025, 85, 200),
      // segmented bridge rails (v1.15.0 fgRail)
      ...fgRail("bridgeRailN",
        [[1370, 785], [1460, 758], [1550, 748], [1640, 758],
         [1740, 788], [1830, 835]],
        [[1375, 812], [1465, 785], [1555, 775], [1645, 785],
         [1745, 815], [1835, 862]], 34),
      ...fgRail("bridgeRailS",
        [[1370, 872], [1520, 858], [1680, 892], [1820, 940]],
        [[1375, 900], [1525, 886], [1685, 920], [1825, 968]], 34),
    ],
    spawn: { x: 1150, y: 640 },
    safe: { x: 1150, y: 640, r: 260 },
    portals: [
      { x: 720, y: 1075, r: 66, to: "highland", arrive: { x: 900, y: 500 } },
      { x: 665, y: 255, r: 66, to: "northfoot", arrive: { x: 874, y: 920 } },
    ],
    npcs: [
      { key: "mistfall:innkeeper", type: "mistfallInnkeeper", name: "旅店老闆小瀑", x: 795, y: 800 },
      { key: "mistfall:smith", type: "mistfallSmith", name: "鐵匠老岩", x: 1450, y: 700 },
      { key: "mistfall:resident", type: "mistfallResident", name: "居民小霧溪", x: 1015, y: 905 },
    ],
    monsters: [], // town: no monsters
  },
  northfoot: {
    id: "northfoot", name: "霧瀑北麓", img: "northfoot.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 250, y1: 1095 },
    fountain: null,
    // v1.17.0 north foothill field: pine meadow + dirt path + plank
    // bridge deck + east meadow only. Cliffs, ruins, dragon nest,
    // waterfall pool and stream excluded by construction.
    walk: [
      [[90, 420], [300, 340], [520, 380], [700, 460], [950, 430],
       [1250, 380], [1450, 450], [1500, 560], [1400, 700], [1450, 850],
       [1300, 1000], [1050, 1095], [700, 1095], [420, 1030],
       [180, 920], [90, 700]],
      [[1280, 550], [1420, 505], [1540, 550], [1520, 655],
       [1360, 680], [1280, 625]],            // plank bridge deck
      [[1460, 520], [1750, 450], [2048, 470], [2048, 900],
       [1850, 980], [1650, 880], [1500, 720], [1460, 600]], // east meadow
    ],
    blocks: [
      P("ruins", [[620, 180], [980, 160], [1005, 435], [700, 455],
                  [620, 350]]),              // ancient ruins
      E("nest", 1180, 270, 235, 125),        // dragon nest + eggs (v1.18.0 enlarged: was overlap-weak)
      P("water", [[1540, 180], [2048, 120], [2048, 450], [1750, 475],
                  [1580, 380]]),             // waterfall pool
      P("water", [[1500, 420], [1640, 480], [1720, 585], [1620, 600],
                  [1540, 535]]),             // stream N of bridge
      P("water", [[1500, 665], [1670, 775], [1860, 890], [2048, 950],
                  [2048, 1045], [1820, 955], [1610, 810],
                  [1485, 730]]),             // stream S of bridge
      P("bridgeRail", [[1300, 535], [1420, 498], [1530, 538],
                       [1522, 555], [1415, 522], [1310, 558]]),
      P("bridgeRail", [[1305, 640], [1365, 672], [1515, 652],
                       [1520, 678], [1360, 702], [1300, 665]]),
      P("fence", [[280, 330], [475, 392], [470, 418], [285, 358]]),
      P("fence", [[330, 452], [565, 412], [570, 438], [340, 482]]),
      P("fence", [[1020, 562], [1245, 622], [1240, 648], [1025, 592]]),
      E("signpost", 475, 515, 40, 22), E("signpost", 785, 895, 40, 22),
      E("rock", 1455, 405, 48, 25), E("rock", 1685, 850, 58, 30),
      E("rock", 1805, 890, 62, 32), E("rock", 575, 945, 58, 30),
      E("rock", 405, 985, 62, 32), E("rock", 1005, 785, 50, 26),
      E("bush", 1245, 575, 46, 25), E("bush", 1345, 725, 46, 25),
    ],
    ellipses: [
      E("tree", 140, 330, 44, 23), E("tree", 300, 250, 40, 21),
      E("tree", 1395, 215, 38, 20), E("tree", 1505, 175, 36, 19),
      E("tree", 1995, 430, 46, 24), E("tree", 1990, 700, 44, 23),
      E("tree", 110, 880, 48, 25), E("tree", 195, 1010, 44, 23),
      E("tree", 1935, 1010, 50, 26), E("tree", 420, 1080, 40, 21),
    ],
    foreground: [
      FG("cliffs", 190, [[0, 0], [2048, 0], [2048, 120], [1600, 150],
        [1100, 120], [600, 160], [0, 150]]),
      FG("waterfall", 260, [[1720, 0], [2048, 0], [2048, 260],
        [1880, 300], [1760, 180]]),
      FG("ruins", 455, [[620, 180], [980, 160], [1005, 435],
        [700, 455], [620, 350]]),
      FG("nest", 400, [[945, 175], [1415, 165], [1425, 330],
        [1180, 400], [955, 320]]),
      fgTree(140, 330, 115, 270), fgTree(1995, 430, 110, 260),
      fgTree(1990, 700, 105, 250), fgTree(110, 880, 120, 280),
      fgTree(1935, 1010, 120, 280),
      ...fgRail("bridgeRailN",
        [[1305, 562], [1420, 525], [1515, 558]],
        [[1310, 588], [1425, 552], [1520, 585]], 30),
      ...fgRail("bridgeRailS",
        [[1310, 632], [1400, 662], [1500, 645]],
        [[1315, 660], [1405, 690], [1505, 672]], 30),
    ],
    spawn: { x: 874, y: 920 },
    safe: { x: 874, y: 920, r: 240 },
    portals: [
      { x: 850, y: 1075, r: 66, to: "mistfall", arrive: { x: 660, y: 434 } },
      { x: 1800, y: 520, r: 66, to: "snowridge", arrive: { x: 1020, y: 900 } },
    ],
    npcs: [],
    // monster land zones: main meadow + east meadow; stream, pool,
    // ruins, nest, bridge deck and the town excluded, so chase never
    // enters water or invades 霧瀑鎮.
    monsterZone: [
      [[150, 480], [420, 400], [700, 480], [1000, 460], [1300, 430],
       [1420, 540], [1350, 700], [1400, 850], [1250, 980], [900, 1040],
       [550, 980], [250, 880], [150, 700]],
      [[1560, 580], [1780, 560], [2020, 580], [2020, 840],
       [1880, 900], [1740, 800], [1620, 660]],
    ],
    monsters: [
      { key: "northfoot:frostwolf1", type: "frostwolf", x: 520, y: 650 },
      { key: "northfoot:frostwolf2", type: "frostwolf", x: 760, y: 770 },
      { key: "northfoot:frostwolf3", type: "frostwolf", x: 980, y: 630 },
      { key: "northfoot:mistmoth1", type: "mistmoth", x: 1680, y: 625 },
      { key: "northfoot:mistmoth2", type: "mistmoth", x: 1760, y: 695 },
      { key: "northfoot:mistmoth3", type: "mistmoth", x: 620, y: 880 },
      { key: "northfoot:stonegolem1", type: "stonegolem", x: 820, y: 535 },
      { key: "northfoot:stonegolem2", type: "stonegolem", x: 1085, y: 530 },
      { key: "northfoot:mistdragon1", type: "mistdragon", x: 1180, y: 475 },
    ],
  },
  snowridge: {
    id: "snowridge", name: "雪霧嶺", img: "snowridge.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    // v1.18.0 snow ridge field north of 霧瀑北麓: snow trail + west mine
    // plateau + SW lookout + east bench only. Mine mouth, icefall,
    // frozen lake, gorge and cliffs excluded by construction.
    walk: [
      [[880, 1152], [760, 980], [700, 850], [760, 650], [800, 500],
       [850, 350], [950, 110], [1100, 110], [1180, 220], [1240, 360],
       [1360, 470], [1380, 620], [1280, 720], [1180, 820], [1280, 950],
       [1240, 1152]],                        // main trail snowfield
      [[90, 500], [120, 380], [180, 260], [420, 200], [650, 230],
       [820, 300], [800, 450], [700, 560], [520, 600], [300, 560],
       [150, 560]],                          // west mine plateau
      [[320, 800], [340, 680], [520, 620], [760, 650], [760, 900],
       [620, 980], [430, 920]],              // SW lookout plateau
      [[600, 420], [900, 420], [900, 720], [600, 720]], // plateau-trail link
      [[550, 720], [880, 720], [880, 980], [550, 980]], // lookout-trail link
    ],
    blocks: [
      R("mine", 170, 90, 420, 265),          // mine mouth + timber frame
      P("icefall", [[1500, 60], [2048, 60], [2048, 620], [1650, 640],
                     [1500, 420]]),          // icefall + ice cliff E
      P("water", [[1330, 640], [1650, 620], [2048, 700], [2048, 1152],
                   [1420, 1152], [1300, 900]]), // frozen lake SE
      P("gorge", [[0, 520], [300, 560], [340, 800], [420, 1152],
                   [0, 1152]]),              // misty gorge SW
      E("logs", 520, 305, 55, 28), E("logs", 405, 445, 70, 30),
      E("logs", 555, 800, 60, 28), E("cart", 265, 375, 55, 30),
      E("rock", 520, 700, 62, 32), E("rock", 1240, 900, 58, 30),
      E("rock", 820, 980, 55, 28), E("rock", 1080, 360, 50, 26),
      P("fence", [[845, 365], [985, 425], [978, 452], [840, 392]]),
      P("fence", [[1120, 585], [1245, 645], [1238, 672], [1115, 612]]),
      P("fence", [[600, 905], [725, 955], [718, 982], [595, 932]]),
      P("fence", [[1370, 950], [1520, 1030], [1510, 1058], [1362, 978]]),
      E("signpost", 635, 300, 40, 22), E("signpost", 675, 350, 40, 22),
      E("signpost", 705, 420, 40, 22), E("signpost", 685, 655, 40, 22),
      E("signpost", 1305, 880, 40, 22),
      E("rock", 730, 300, 55, 32), E("lamp", 715, 435, 14, 9), E("lamp", 1215, 500, 14, 9),
      E("lamp", 960, 1015, 14, 9), E("lamp", 430, 760, 14, 9),
    ],
    ellipses: [
      E("tree", 700, 250, 40, 21), E("tree", 770, 330, 38, 20),
      E("tree", 1180, 300, 42, 22), E("tree", 1260, 430, 44, 23),
      E("tree", 610, 540, 40, 21), E("tree", 740, 540, 36, 19),
      E("tree", 1010, 700, 42, 22), E("tree", 1080, 780, 40, 21),
      E("tree", 1500, 980, 46, 24), E("tree", 430, 700, 38, 20),
    ],
    foreground: [
      FG("mineCliff", 265, [[0, 0], [560, 0], [520, 180], [440, 265],
        [170, 265], [60, 180], [0, 120]]),
      FG("icefall", 640, [[1500, 0], [2048, 0], [2048, 620],
        [1650, 640], [1520, 380]]),
      fgTree(700, 250, 95, 230), fgTree(1180, 300, 100, 240),
      fgTree(1260, 430, 105, 250), fgTree(610, 540, 95, 230),
      fgTree(1010, 700, 100, 240), fgTree(1500, 980, 110, 260),
      ...fgRail("fenceE",
        [[845, 380], [915, 410], [980, 438]],
        [[848, 400], [918, 430], [982, 458]], 30),
      ...fgRail("fenceSE",
        [[1120, 600], [1185, 632], [1240, 660]],
        [[1123, 620], [1188, 652], [1242, 680]], 30),
    ],
    spawn: { x: 1020, y: 900 },
    safe: { x: 1020, y: 900, r: 240 },
    portals: [
      { x: 1020, y: 1075, r: 66, to: "northfoot", arrive: { x: 1720, y: 700 } },
      { x: 1020, y: 150, r: 66, to: "snowpost", arrive: { x: 1020, y: 880 } },
    ],
    npcs: [],
    // monster land zones: central snowfield + west plateau; icefall,
    // frozen lake, gorge, mine and both portals excluded.
    monsterZone: [
      [[420, 650], [700, 620], [760, 500], [900, 420], [1150, 450],
       [1300, 600], [1200, 780], [1000, 900], [700, 900], [450, 820]],
      [[150, 480], [350, 420], [600, 430], [700, 520], [600, 600],
       [350, 580]],
    ],
    monsters: [
      { key: "snowridge:snowfox1", type: "snowfox", x: 650, y: 720 },
      { key: "snowridge:snowfox2", type: "snowfox", x: 820, y: 580 },
      { key: "snowridge:snowfox3", type: "snowfox", x: 580, y: 860 },
      { key: "snowridge:icemoth1", type: "icemoth", x: 1050, y: 520 },
      { key: "snowridge:icemoth2", type: "icemoth", x: 1150, y: 700 },
      { key: "snowridge:icemoth3", type: "icemoth", x: 730, y: 816 },
      { key: "snowridge:ridgestone1", type: "ridgestone", x: 900, y: 650 },
      { key: "snowridge:ridgestone2", type: "ridgestone", x: 1150, y: 540 },
      { key: "snowridge:icedragon1", type: "icedragon", x: 1062, y: 644 },
    ],
  },
  snowpost: {
    id: "snowpost", name: "雪嶺驛", img: "snowpost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    // v1.18.0 snow relay town north of 雪霧嶺: plaza/street/market/inn
    // front/north road/west bridge only. Roofs, stream, cliffs excluded.
    walk: [
      [[760, 1152], [780, 900], [650, 780], [520, 700], [600, 560],
       [760, 470], [900, 430], [1150, 430], [1350, 500], [1500, 620],
       [1650, 760], [1780, 820], [1780, 980], [1650, 1040],
       [1500, 1000], [1300, 900], [1180, 1152]],
      [[520, 700], [360, 760], [300, 860], [420, 920], [650, 850],
       [650, 780]],                           // west bridge + street
      [[450, 620], [760, 620], [760, 860], [450, 860]],   // west street-plaza link
      [[1080, 430], [1340, 430], [1340, 720], [1080, 720]], // market-plaza link
      [[580, 680], [920, 680], [920, 880], [580, 880]],   // west-plaza link
      [[680, 420], [980, 420], [980, 730], [680, 730]],   // plaza north link
      [[850, 520], [900, 300], [970, 110], [1080, 110], [1100, 300],
       [1080, 430], [980, 520]],             // north road to 熔霧谷
      [[1100, 340], [1240, 340], [1260, 580], [1120, 580]], // east of well
      [[1360, 740], [1580, 740], [1580, 920], [1360, 920]], // SE street
      [[1000, 320], [1200, 320], [1200, 400], [1000, 400]], // north of well
    ],
    blocks: [
      R("building", 70, 80, 700, 540),       // relay inn NW
      R("building", 650, 110, 900, 320),     // green-roof house N
      R("building", 770, 250, 900, 430),     // red-roof house center
      R("building", 1130, 60, 1330, 220),    // house NE
      R("building", 1280, 180, 1520, 380),   // stone house E
      R("building", 1780, 650, 2048, 900),   // house SE red roof
      R("building", 1860, 900, 2048, 1152),  // house SE corner
      R("stall", 1350, 450, 1520, 610),      // market stall red
      R("stall", 1430, 380, 1600, 520),      // market stall teal
      R("stall", 1560, 300, 1720, 440),      // market stall striped
      R("stall", 1840, 340, 2010, 480),      // market stall blue
      R("stall", 1720, 430, 1900, 590),      // market stall yellow
      R("stall", 1630, 590, 1800, 740),      // market stall teal S
      E("well", 1040, 520, 80, 95),          // plaza well roof+base
      P("wellRoof", [[935,430],[1020,395],[1105,430],[1090,560],[1020,606],[950,560]]),
      P("water", [[0, 830], [280, 800], [340, 920], [220, 1152],
                   [0, 1152]]),              // stream SW under bridge
      P("bridgeRail", [[285, 745], [430, 720], [440, 748], [295, 775]]),
      P("bridgeRail", [[300, 875], [445, 900], [438, 928], [292, 902]]),
      P("fence", [[190, 640], [420, 700], [415, 728], [195, 668]]),
      P("fence", [[1140, 690], [1280, 760], [1272, 788], [1135, 718]]),
      P("fence", [[1400, 880], [1560, 960], [1552, 988], [1395, 908]]),
      E("bench", 930, 620, 30, 14), E("bench", 1110, 620, 30, 14),
      E("bench", 930, 510, 30, 14), E("bench", 1180, 520, 30, 14),
      E("planter", 830, 660, 34, 17), E("planter", 860, 800, 34, 17),
      E("crate", 1550, 800, 40, 22), E("logs", 1680, 920, 60, 30),
      E("signpost", 725, 600, 40, 22),
    ],
    ellipses: [
      E("tree", 880, 180, 42, 22), E("tree", 1620, 220, 46, 24),
      E("tree", 1780, 300, 42, 22), E("tree", 1985, 560, 48, 25),
      E("tree", 700, 820, 44, 23), E("tree", 1330, 800, 46, 24),
      E("tree", 1680, 1020, 48, 25), E("tree", 120, 620, 44, 23),
      E("lamp", 770, 560, 12, 8), E("lamp", 1280, 500, 12, 8),
      E("lamp", 1300, 650, 12, 8), E("lamp", 800, 760, 12, 8),
      E("lamp", 1330, 940, 12, 8), E("lamp", 640, 880, 12, 8),
    ],
    foreground: [
      fgRect("inn", 70, 80, 700, 540),
      fgRect("houseGreen", 650, 110, 900, 320),
      fgRect("houseRed", 770, 250, 960, 430),
      fgRect("houseNE", 1130, 60, 1330, 220),
      fgRect("houseStone", 1280, 180, 1520, 380),
      fgRect("houseSE", 1780, 650, 2048, 900),
      fgStall( 1350, 450, 1520, 610),
      fgStall( 1430, 380, 1600, 520),
      fgStall( 1560, 300, 1720, 440),
      fgStall( 1840, 340, 2010, 480),
      fgStall( 1720, 430, 1900, 590),
      fgStall( 1630, 590, 1800, 740),
      FG("well", 606, [[935, 430], [1020, 395], [1105, 430],
        [1090, 560], [1020, 606], [950, 560]]),
      fgTree(880, 180, 100, 240), fgTree(1620, 220, 110, 260),
      fgTree(1985, 560, 110, 260), fgTree(700, 820, 105, 250),
      fgTree(1330, 800, 105, 250), fgTree(1680, 1020, 110, 260),
      ...fgRail("bridgeRailN",
        [[290, 760], [365, 745], [435, 735]],
        [[293, 782], [368, 767], [438, 757]], 34),
      ...fgRail("bridgeRailS",
        [[305, 888], [375, 902], [440, 915]],
        [[308, 912], [378, 926], [442, 938]], 34),
    ],
    spawn: { x: 1020, y: 880 },
    safe: { x: 1020, y: 880, r: 260 },
    portals: [
      { x: 1020, y: 1075, r: 66, to: "snowridge", arrive: { x: 984, y: 340 } },
      { x: 1020, y: 150, r: 66, to: "lavavalley", arrive: { x: 1300, y: 880 } },
    ],
    npcs: [
      { key: "snowpost:innkeeper", type: "snowpostInnkeeper", name: "驛站老闆小雪", x: 880, y: 760 },
      { key: "snowpost:smith", type: "snowpostSmith", name: "鐵匠老松", x: 1480, y: 830 },
      { key: "snowpost:resident", type: "snowpostResident", name: "居民小嶺", x: 1120, y: 800 },
    ],
    monsters: [], // town: no monsters
  },
  lavavalley: {
    id: "lavavalley", name: "熔霧谷", img: "lavavalley.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[1120, 1152], [1080, 980], [980, 850], [900, 700], [930, 540],
       [1050, 390], [1120, 260], [1160, 110], [1340, 110], [1320, 260],
       [1400, 390], [1430, 560], [1360, 720], [1280, 880], [1400, 1010],
       [1480, 1152]],
      [[250, 760], [420, 620], [650, 560], [850, 600], [900, 760],
       [820, 900], [560, 900], [350, 850]],
      [[120, 260], [260, 150], [650, 130], [820, 220], [760, 340],
       [420, 360], [180, 340]],
      [[620, 300], [900, 430], [850, 560], [560, 430]],
      [[1300, 300], [1500, 260], [1600, 420], [1500, 620], [1320, 620],
       [1260, 450]],
      [[1350, 760], [1600, 760], [1750, 900], [1650, 1030],
       [1400, 1000]],
      [[760, 560], [1080, 560], [1080, 900], [760, 900]],
      [[420, 200], [980, 200], [980, 640], [420, 640]],   // mine-ramp link
      [[1180, 260], [1620, 260], [1620, 1040], [1180, 1040]], // east link
    ],
    blocks: [
      R("mine", 150, 40, 420, 210),
      P("sulfur", [[80, 430], [360, 380], [650, 470], [620, 610],
                   [300, 650], [100, 580]]),
      P("lava", [[1580, 80], [2048, 80], [2048, 1152], [1750, 1152],
                 [1680, 900], [1580, 760], [1660, 560], [1540, 420],
                 [1600, 240]]),
      P("gorge", [[0, 700], [260, 760], [360, 920], [300, 1152],
                  [0, 1152]]),
      P("fence", [[620, 120], [820, 170], [815, 198], [615, 148]]),
      P("fence", [[300, 620], [480, 660], [475, 688], [295, 648]]),
      P("fence", [[850, 860], [1050, 920], [1045, 948], [845, 888]]),
      P("fence", [[1450, 700], [1600, 760], [1595, 788], [1445, 728]]),
      P("fence", [[1480, 930], [1680, 980], [1675, 1008], [1475, 958]]),
      E("signpost", 1180, 260, 40, 22), E("signpost", 800, 500, 40, 22),
      E("signpost", 580, 540, 40, 22), E("signpost", 420, 730, 40, 22),
      E("cart", 520, 180, 60, 32), E("crate", 590, 150, 45, 28), E("cart", 620, 210, 60, 32),
      E("cart", 730, 700, 62, 34), E("crate", 930, 300, 46, 26),
      E("crate", 980, 330, 42, 24), E("tent", 780, 280, 70, 36),
      E("rock", 880, 760, 52, 28), E("rock", 1050, 900, 56, 30),
      E("rock", 1320, 470, 48, 26), E("rock", 1650, 880, 54, 30),
      E("lamp", 1120, 180, 14, 9), E("lamp", 1360, 340, 14, 9),
      E("lamp", 1120, 500, 14, 9), E("lamp", 1240, 650, 14, 9),
      E("lamp", 1120, 920, 14, 9), E("lamp", 1480, 900, 14, 9),
    ],
    ellipses: [
      E("tree", 820, 180, 42, 22), E("tree", 900, 300, 40, 21),
      E("tree", 1390, 230, 42, 22), E("tree", 620, 620, 38, 20),
      E("tree", 760, 650, 36, 19), E("tree", 1450, 760, 40, 21),
      E("tree", 80, 300, 42, 22), E("tree", 480, 820, 38, 20),
    ],
    foreground: [
      FG("mineCliff", 210, [[0, 0], [560, 0], [500, 140], [420, 210],
        [150, 210], [40, 120], [0, 80]]),
      FG("lavaFalls", 760, [[1580, 0], [2048, 0], [2048, 760],
        [1680, 700], [1580, 420]]),
      fgTree(820, 180, 95, 230), fgTree(900, 300, 95, 230),
      fgTree(1390, 230, 95, 230), fgTree(620, 620, 90, 215),
      fgTree(1450, 760, 95, 230),
      ...fgRail("fenceW",
        [[305, 635], [390, 655], [475, 672]],
        [[308, 660], [393, 680], [478, 697]], 30),
      ...fgRail("fenceS",
        [[855, 875], [950, 905], [1045, 932]],
        [[858, 900], [953, 930], [1048, 957]], 30),
    ],
    spawn: { x: 1300, y: 900 },
    safe: { x: 1300, y: 900, r: 240 },
    portals: [
      { x: 1300, y: 1075, r: 66, to: "snowpost", arrive: { x: 1020, y: 340 } },
      { x: 1240, y: 150, r: 66, to: "lavapost", arrive: { x: 1020, y: 880 } },
    ],
    npcs: [],
    monsterZone: [
      [[500, 650], [800, 580], [1000, 620], [1250, 760], [1150, 930],
       [800, 920], [520, 820]],
      [[250, 300], [600, 240], [760, 340], [620, 430], [300, 420]],
      [[1320, 360], [1500, 320], [1560, 500], [1450, 620], [1300, 560]],
      [[980, 360], [1280, 330], [1380, 520], [1280, 760], [1020, 760],
       [930, 540]],                          // central path (dragon/moth)
    ],
    monsters: [
      { key: "lavavalley:lavalizard1", type: "lavalizard", x: 700, y: 780 },
      { key: "lavavalley:lavalizard2", type: "lavalizard", x: 950, y: 700 },
      { key: "lavavalley:lavalizard3", type: "lavalizard", x: 580, y: 820 },
      { key: "lavavalley:sulfurmoth1", type: "sulfurmoth", x: 610, y: 670 },
      { key: "lavavalley:sulfurmoth2", type: "sulfurmoth", x: 1100, y: 560 },
      { key: "lavavalley:sulfurmoth3", type: "sulfurmoth", x: 1450, y: 480 },
      { key: "lavavalley:valleystone1", type: "valleystone", x: 850, y: 820 },
      { key: "lavavalley:valleystone2", type: "valleystone", x: 650, y: 300 },
      { key: "lavavalley:firedragon1", type: "firedragon", x: 1180, y: 430 },
    ],
  },
  lavapost: {
    id: "lavapost", name: "熔谷驛", img: "lavapost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[650, 1152], [700, 920], [560, 760], [650, 560], [820, 430],
       [1050, 380], [1300, 430], [1500, 560], [1700, 760], [1850, 900],
       [1750, 1050], [1450, 1000], [1250, 900], [1200, 1152]],
      [[380, 620], [700, 660], [700, 770], [400, 800]],   // bridge deck only
      [[200, 420], [330, 520], [460, 620], [450, 720], [260, 640],
       [180, 520]],                                      // west bank path
      [[820, 430], [900, 250], [1050, 140], [1200, 250], [1250, 430]],
      [[560, 620], [900, 620], [900, 900], [560, 900]],
      [[1080, 430], [1420, 430], [1420, 820], [1080, 820]],
    ],
    blocks: [
      R("building", 250, 40, 760, 430),
      R("building", 700, 80, 900, 300),
      R("building", 820, 0, 1120, 180),
      R("building", 1080, 40, 1320, 230),
      R("building", 1280, 90, 1540, 330),
      R("building", 1540, 220, 1850, 500),
      R("building", 1720, 380, 2048, 650),
      R("stall", 1360, 430, 1560, 600),
      R("stall", 1480, 500, 1680, 670),
      R("stall", 1580, 580, 1800, 760),
      R("stall", 1660, 680, 1900, 880),
      E("well", 1020, 540, 105, 95),
      P("wellRoof", [[925,430],[1020,390],[1115,430],[1100,590],[1020,635],[940,590]]),
      E("monument", 1160, 300, 90, 70),
      // v1.20.0: river + fences re-measured on the art (return points
      // stand-in-river x312y860 / stand-on-fence x855y793 must block)
      P("water", [[0, 380], [300, 520], [330, 700], [520, 770],
                  [430, 900], [260, 1152], [0, 1152]]),
      P("bridgeRail", [[460, 642], [700, 660], [700, 688], [460, 672]]),
      P("bridgeRail", [[425, 762], [700, 742], [700, 772], [425, 792]]),
      P("fence", [[170, 730], [400, 668], [410, 700], [180, 765]]),
      P("fence", [[760, 730], [930, 810], [920, 845], [750, 765]]),
      P("fence", [[1210, 750], [1430, 850], [1420, 885], [1200, 785]]),
      P("fence", [[1630, 820], [1910, 920], [1900, 955], [1620, 855]]),
      P("wall", [[700, 900], [920, 900], [920, 1010], [700, 1010]]),
      P("wall", [[1120, 900], [1400, 900], [1400, 1010], [1120, 1010]]),
      E("bench", 650, 620, 34, 16), E("bench", 880, 700, 34, 16),
      E("bench", 1180, 700, 34, 16), E("bench", 1080, 210, 34, 16),
      E("table", 640, 460, 46, 24), E("table", 700, 500, 46, 24),
      E("planter", 820, 820, 38, 19), E("planter", 1240, 640, 38, 19),
      E("crate", 1320, 760, 42, 24), E("barrel", 1580, 820, 36, 20),
      E("crate", 1620, 790, 55, 30),
      E("signpost", 700, 560, 40, 22), E("signpost", 1320, 620, 40, 22),
      E("signpost", 790, 730, 40, 22),
    ],
    ellipses: [
      E("tree", 240, 220, 48, 25), E("tree", 180, 430, 46, 24),
      E("tree", 1880, 300, 44, 23), E("tree", 1960, 760, 48, 25),
      E("tree", 1380, 860, 46, 24), E("tree", 820, 760, 42, 22),
      E("lamp", 760, 560, 12, 8), E("lamp", 1280, 500, 12, 8),
      E("lamp", 1140, 760, 12, 8), E("lamp", 680, 820, 12, 8),
      E("lamp", 920, 980, 12, 8), E("lamp", 1120, 980, 12, 8),
    ],
    foreground: [
      fgRect("inn", 250, 40, 760, 430),
      fgRect("houseBlue", 700, 80, 900, 300),
      fgRect("houseN", 1080, 40, 1320, 230),
      fgRect("houseNE", 1280, 90, 1540, 330),
      fgRect("houseE", 1540, 220, 1850, 500),
      fgRect("houseSE", 1720, 380, 2048, 650),
      fgStall( 1360, 430, 1560, 600),
      fgStall( 1480, 500, 1680, 670),
      fgStall( 1580, 580, 1800, 760),
      fgStall( 1660, 680, 1900, 880),
      FG("well", 635, [[925, 430], [1020, 390], [1115, 430],
        [1100, 590], [1020, 635], [940, 590]]),
      FG("monument", 370, [[1080, 170], [1160, 130], [1240, 170],
        [1230, 330], [1160, 370], [1090, 330]]),
      fgTree(240, 220, 110, 260), fgTree(180, 430, 105, 250),
      fgTree(1960, 760, 110, 260), fgTree(1380, 860, 105, 250),
      ...fgRail("bridgeRailN",
        [[430, 665], [500, 645], [565, 632]],
        [[433, 688], [503, 668], [568, 655]], 34),
      ...fgRail("bridgeRailS",
        [[440, 805], [505, 822], [565, 835]],
        [[443, 830], [508, 847], [568, 860]], 34),
      ...fgRail("fenceS",
        [[700, 712], [815, 765], [925, 818]],
        [[700, 738], [815, 792], [920, 845]], 34),
      ...fgRail("fenceW",
        [[180, 738], [305, 702], [432, 668]],
        [[185, 763], [310, 727], [438, 693]], 34),
    ],
    spawn: { x: 1020, y: 880 },
    safe: { x: 1020, y: 880, r: 260 },
    portals: [
      { x: 1020, y: 1075, r: 66, to: "lavavalley", arrive: { x: 1240, y: 340 } },
      { x: 990, y: 230, r: 66, to: "starplain", arrive: { x: 920, y: 880 } },
    ],
    npcs: [
      { key: "lavapost:innkeeper", type: "lavapostInnkeeper", name: "驛站老闆小焰", x: 760, y: 620 },
      { key: "lavapost:smith", type: "lavapostSmith", name: "鐵匠老岩漿", x: 1550, y: 860 },
      { key: "lavapost:resident", type: "lavapostResident", name: "居民小熔", x: 980, y: 760 },
    ],
    monsters: [],
  },
  starplain: {
    id: "starplain", name: "星霧原", img: "starplain.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[80, 1152], [80, 700], [150, 480], [300, 330], [650, 240],
       [850, 190], [1050, 230], [1250, 300], [1450, 330], [1650, 420],
       [1700, 600], [1650, 800], [1600, 1000], [1500, 1152]],
      [[770, 310], [820, 160], [930, 130], [970, 260], [900, 340]],
      [[1180, 360], [1280, 240], [1450, 210], [1620, 260], [1600, 360],
       [1400, 400], [1250, 400]],
      [[1580, 600], [1750, 580], [2048, 600], [2048, 720], [1800, 730],
       [1600, 700]],
    ],
    blocks: [
      P("crater", [[280, 560], [400, 460], [600, 430], [800, 460],
                   [920, 560], [900, 720], [760, 830], [560, 860],
                   [380, 800], [280, 700]]),
      P("water", [[1740, 340], [1920, 330], [1970, 500], [1880, 590],
                  [1720, 590], [1680, 470]]),
      P("water", [[1700, 730], [1900, 720], [1980, 900], [2048, 980],
                  [2048, 1152], [1720, 1152], [1660, 930]]),
      P("bridgeRail", [[1620, 585], [1900, 575], [1900, 605],
                       [1620, 615]]),
      P("bridgeRail", [[1620, 695], [1900, 685], [1900, 715],
                       [1620, 725]]),
      R("building", 1260, 40, 1450, 220),
      R("building", 1440, 60, 1600, 230),
      P("cliff", [[1600, 260], [1800, 300], [1900, 380], [1740, 420],
                  [1620, 360]]),
      P("fence", [[1150, 930], [1350, 880], [1355, 908], [1155, 958]]),
      P("fence", [[1350, 880], [1520, 790], [1540, 815], [1370, 905]]),
      P("fence", [[1520, 790], [1570, 700], [1598, 705], [1550, 795]]),
      P("fence", [[660, 250], [860, 205], [865, 232], [665, 278]]),
      E("crystal", 380, 430, 55, 30), E("crystal", 950, 470, 60, 32),
      E("rock", 1020, 730, 55, 30), E("rock", 1450, 760, 50, 28),
      E("rock", 1010, 270, 45, 25), E("rock", 1430, 430, 48, 26),
      E("rock", 330, 900, 45, 24), E("rock", 560, 1020, 40, 22),
      E("signpost", 990, 830, 40, 22), E("signpost", 1190, 390, 40, 22),
      E("signpost", 1550, 630, 40, 22),
      E("lamp", 1100, 950, 14, 9), E("lamp", 1280, 300, 14, 9),
      E("lamp", 850, 260, 14, 9),
    ],
    ellipses: [
      E("tree", 680, 180, 42, 22), E("tree", 1080, 170, 42, 22),
      E("tree", 1240, 140, 42, 22), E("tree", 1630, 180, 42, 22),
      E("tree", 1680, 300, 40, 21), E("tree", 1600, 480, 44, 23),
      E("tree", 1980, 760, 48, 25), E("tree", 60, 760, 48, 25),
      E("tree", 120, 420, 44, 23), E("tree", 1760, 980, 48, 25),
    ],
    foreground: [
      fgRect("observatory", 1260, 40, 1450, 220),
      fgRect("observatory", 1440, 60, 1600, 230),
      fgTree(680, 180, 95, 230), fgTree(1080, 170, 95, 230),
      fgTree(1630, 180, 95, 230), fgTree(1600, 480, 100, 240),
      fgTree(1980, 760, 110, 260), fgTree(60, 760, 110, 260),
      ...fgRail("bridgeRailN",
        [[1630, 598], [1760, 592], [1890, 588]],
        [[1630, 618], [1760, 612], [1890, 608]], 34),
      ...fgRail("bridgeRailS",
        [[1630, 705], [1760, 700], [1890, 695]],
        [[1630, 728], [1760, 723], [1890, 718]], 34),
      ...fgRail("fenceS",
        [[1160, 938], [1255, 912], [1350, 888]],
        [[1160, 960], [1255, 935], [1352, 910]], 30),
    ],
    spawn: { x: 920, y: 900 },
    safe: { x: 920, y: 900, r: 240 },
    portals: [
      { x: 920, y: 1075, r: 66, to: "lavapost", arrive: { x: 937, y: 378 } },
      { x: 870, y: 175, r: 66, to: "starpost", arrive: { x: 1260, y: 880 } },
    ],
    npcs: [],
    monsterZone: [
      [[150, 850], [450, 780], [700, 900], [600, 1080], [250, 1080]],
      [[350, 300], [800, 260], [1050, 380], [900, 520], [450, 480]],
      [[1050, 520], [1500, 450], [1600, 650], [1450, 900],
       [1100, 850]],
      [[600, 780], [1150, 760], [1200, 1000], [700, 1100]],
    ],
    monsters: [
      { key: "starplain:starfox1", type: "starfox", x: 300, y: 1010 },
      { key: "starplain:starfox2", type: "starfox", x: 1130, y: 800 },
      { key: "starplain:starfox3", type: "starfox", x: 720, y: 1010 },
      { key: "starplain:starmoth1", type: "starmoth", x: 600, y: 320 },
      { key: "starplain:starmoth2", type: "starmoth", x: 1360, y: 520 },
      { key: "starplain:starmoth3", type: "starmoth", x: 1250, y: 700 },
      { key: "starplain:plainstone1", type: "plainstone", x: 1370, y: 666 },
      { key: "starplain:plainstone2", type: "plainstone", x: 1150, y: 560 },
      { key: "starplain:stardragon1", type: "stardragon", x: 1480, y: 580 },
    ],
  },
  starpost: {
    id: "starpost", name: "星霧驛", img: "starpost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[380, 560], [600, 420], [850, 340], [1100, 380], [1400, 500],
       [1650, 650], [1850, 760], [1900, 900], [1700, 1000],
       [1450, 950], [1400, 1152], [1100, 1152], [1050, 950],
       [800, 900], [550, 800], [400, 700]],
      [[820, 420], [880, 180], [980, 120], [1040, 300], [1020, 440]],
      [[60, 640], [300, 600], [480, 620], [480, 730], [250, 760],
       [60, 730]],
      [[380, 470], [650, 430], [700, 560], [450, 620]],
      [[1120, 390], [1220, 390], [1220, 540], [1120, 540]], // east of well
    ],
    blocks: [
      R("building", 230, 70, 680, 460),
      R("building", 650, 50, 900, 270),
      R("building", 1070, 110, 1300, 320),
      R("building", 1260, 180, 1460, 360),
      R("building", 1490, 30, 1840, 560),
      R("building", 1620, 370, 1860, 570),
      R("stall", 1020, 290, 1180, 400),
      R("stall", 1150, 340, 1320, 450),
      R("stall", 1240, 400, 1410, 520),
      R("stall", 1340, 470, 1520, 600),
      R("stall", 1440, 560, 1630, 700),
      R("stall", 1600, 520, 1800, 660),
      E("well", 1030, 560, 100, 90),
      P("wellRoof", [[935,460],[1030,420],[1145,430],[1110,610],[1030,650],[950,610]]),
      P("water", [[0, 400], [230, 460], [310, 600], [0, 600]]),
      P("water", [[180, 740], [340, 860], [430, 1152], [0, 1152],
                  [0, 760]]),
      P("bridgeRail", [[60, 610], [470, 600], [470, 628], [60, 640]]),
      P("bridgeRail", [[60, 720], [470, 710], [470, 740], [60, 752]]),
      P("fence", [[540, 720], [760, 830], [750, 890], [530, 780]]),
      P("fence", [[760, 830], [960, 920], [950, 950], [750, 860]]),
      R("gate", 1080, 790, 1170, 980),
      R("gate", 1360, 790, 1450, 980),
      P("wall", [[800, 950], [1080, 880], [1080, 930], [800, 1000]]),
      P("wall", [[1450, 880], [1750, 950], [1750, 1000],
                 [1450, 930]]),
      E("bench", 880, 430, 34, 16), E("bench", 660, 520, 34, 16),
      E("bench", 700, 760, 34, 16), E("bench", 850, 830, 34, 16),
      E("bench", 1320, 760, 34, 16), E("bench", 1780, 820, 34, 16),
      E("lamp", 640, 480, 12, 8), E("lamp", 920, 330, 12, 8),
      E("lamp", 640, 650, 12, 8), E("lamp", 980, 820, 12, 8),
      E("lamp", 1400, 780, 12, 8),
      E("signpost", 720, 470, 40, 22),
    ],
    ellipses: [
      E("tree", 120, 220, 60, 30), E("tree", 1880, 520, 55, 28),
      E("tree", 1700, 900, 60, 30), E("tree", 240, 920, 55, 28),
    ],
    foreground: [
      fgRect("inn", 230, 70, 680, 460),
      fgRect("houseN", 650, 50, 900, 270),
      fgRect("houseNE", 1070, 110, 1300, 320),
      fgRect("houseNE", 1260, 180, 1460, 360),
      fgRect("tower", 1490, 30, 1840, 560),
      fgRect("annex", 1620, 370, 1860, 570),
      fgStall( 1020, 290, 1180, 400),
      fgStall( 1150, 340, 1320, 450),
      fgStall( 1240, 400, 1410, 520),
      fgStall( 1340, 470, 1520, 600),
      fgStall( 1440, 560, 1630, 700),
      fgStall( 1600, 520, 1800, 660),
      FG("well", 650, [[935, 460], [1030, 420], [1125, 460],
        [1110, 610], [1030, 650], [950, 610]]),
      FG("gate", 900, [[1080, 780], [1450, 780], [1450, 900],
        [1360, 900], [1360, 830], [1170, 830], [1170, 900],
        [1080, 900]]),
      fgTree(120, 220, 120, 280), fgTree(1880, 520, 110, 260),
      fgTree(1700, 900, 115, 270),
      ...fgRail("bridgeRailN",
        [[70, 622], [270, 615], [465, 610]],
        [[70, 645], [270, 638], [465, 633]], 34),
      ...fgRail("bridgeRailS",
        [[70, 730], [270, 722], [465, 716]],
        [[70, 755], [270, 747], [465, 742]], 34),
      ...fgRail("fenceSW",
        [[545, 732], [655, 785], [758, 840]],
        [[540, 758], [650, 812], [752, 865]], 34),
    ],
    spawn: { x: 1248, y: 918 },
    safe: { x: 1260, y: 880, r: 260 },
    portals: [
      { x: 1260, y: 1075, r: 66, to: "starplain", arrive: { x: 880, y: 350 } },
      { x: 960, y: 230, r: 66, to: "mistplain", arrive: { x: 860, y: 880 } },
    ],
    npcs: [
      { key: "starpost:innkeeper", type: "starpostInnkeeper", name: "驛站老闆小星", x: 580, y: 540 },
      { key: "starpost:smith", type: "starpostSmith", name: "鐵匠老星岩", x: 1500, y: 800 },
      { key: "starpost:resident", type: "starpostResident", name: "居民小原", x: 920, y: 740 },
    ],
    monsters: [],
  },
  // v1.21.0 mistplain/mistpost: whole-map paintings, walk = painted
  // ground only (grass/path/bridge deck/altar plaza; plaza/streets/
  // bridge/gate corridor), creek/stream/rails/fences/altar/garden/
  // buildings/stalls/well/gate blocked, segmented foreground depth.
  mistplain: {
    id: "mistplain", name: "霧海原", img: "mistplain.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[80, 1152], [80, 760], [220, 700], [500, 730], [760, 760],
       [980, 760], [1250, 780], [1600, 760], [1900, 820], [2048, 900],
       [2048, 1152]],
      [[60, 520], [180, 300], [450, 230], [750, 210], [1050, 260],
       [1250, 340], [1250, 520], [1100, 560], [700, 540], [350, 560],
       [120, 600]],
      [[780, 790], [880, 540], [1020, 470], [1130, 540], [1040, 790],
       [900, 820]],
      [[1180, 360], [1350, 290], [1550, 280], [1700, 340], [1680, 430],
       [1500, 480], [1300, 460], [1180, 420]],
      [[730, 330], [780, 180], [860, 150], [900, 300], [850, 390],
       [760, 390]],
    ],
    blocks: [
      P("water", [[0, 470], [300, 500], [650, 520], [820, 560],
                  [820, 700], [650, 730], [300, 680], [0, 620]]),
      P("water", [[1080, 560], [1400, 600], [1750, 580], [2048, 620],
                  [2048, 820], [1750, 780], [1400, 760], [1100, 720]]),
      P("bridgeRail", [[790, 690], [875, 535], [920, 525], [845, 705]]),
      P("bridgeRail", [[990, 715], [1085, 545], [1130, 560],
                       [1040, 730]]),
      R("altar", 1330, 40, 1740, 300),
      P("fence", [[740, 930], [830, 980], [825, 1012], [735, 962]]),
      P("fence", [[830, 980], [885, 1085], [852, 1105], [798, 1012]]),
      P("fence", [[1080, 940], [1210, 990], [1200, 1022], [1070, 972]]),
      P("fence", [[1210, 990], [1315, 1065], [1292, 1092],
                  [1190, 1022]]),
      E("lantern", 1240, 310, 34, 20), E("lantern", 1640, 300, 34, 20),
      E("lantern", 1270, 410, 34, 20), E("lantern", 1660, 400, 34, 20),
      E("rock", 560, 430, 48, 26), E("rock", 1300, 900, 50, 27),
      E("rock", 1750, 980, 55, 29), E("rock", 300, 880, 45, 24),
      E("signpost", 695, 720, 40, 22), E("signpost", 675, 850, 40, 22),
      E("signpost", 910, 815, 40, 22), E("signpost", 1185, 510, 40, 22),
      E("lamp", 790, 355, 14, 9), E("lamp", 945, 470, 14, 9),
      E("lamp", 735, 895, 14, 9), E("lamp", 1145, 920, 14, 9),
      E("bush", 1520, 560, 55, 30), E("bush", 620, 960, 52, 28),
    ],
    ellipses: [
      E("tree", 330, 395, 44, 23), E("tree", 590, 265, 42, 22),
      E("tree", 385, 665, 48, 25), E("tree", 940, 245, 40, 21),
      E("tree", 1085, 235, 42, 22), E("tree", 1560, 830, 50, 26),
      E("tree", 70, 545, 48, 25), E("tree", 185, 300, 40, 21),
      E("tree", 1980, 780, 48, 25),
    ],
    foreground: [
      fgRect("altarTree", 1180, 0, 1820, 320),
      fgTree(330, 395, 100, 240), fgTree(385, 665, 110, 260),
      fgTree(1560, 830, 115, 270), fgTree(70, 545, 110, 260),
      ...fgRail("bridgeRailW",
        [[800, 685], [845, 600], [885, 535]],
        [[850, 700], [895, 615], [925, 545]], 40),
      ...fgRail("bridgeRailE",
        [[1000, 710], [1045, 625], [1090, 550]],
        [[1045, 725], [1090, 640], [1130, 565]], 40),
      ...fgRail("fenceSW",
        [[745, 945], [790, 975], [835, 1005]],
        [[740, 970], [788, 1002], [828, 1032]], 30),
      ...fgRail("fenceSE",
        [[1085, 955], [1150, 982], [1210, 1010]],
        [[1080, 982], [1148, 1010], [1202, 1038]], 30),
    ],
    spawn: { x: 860, y: 900 },
    safe: { x: 860, y: 900, r: 240 },
    portals: [
      { x: 960, y: 1075, r: 66, to: "starpost", arrive: { x: 960, y: 403 } },
      { x: 815, y: 260, r: 66, to: "mistpost", arrive: { x: 1240, y: 760 } },
    ],
    npcs: [],
    monsterZone: [
      [[150, 780], [650, 760], [700, 1050], [250, 1100]],
      [[1150, 800], [1750, 780], [1900, 1050], [1250, 1100]],
      [[150, 300], [700, 260], [750, 500], [250, 540]],
      [[1050, 420], [1300, 360], [1650, 360], [1700, 580],
       [1400, 600], [1100, 560]],
    ],
    monsters: [
      { key: "mistplain:mistfox1", type: "mistfox", x: 350, y: 950 },
      { key: "mistplain:mistfox2", type: "mistfox", x: 1430, y: 970 },
      { key: "mistplain:mistfox3", type: "mistfox", x: 450, y: 400 },
      { key: "mistplain:cloudmoth1", type: "cloudmoth", x: 600, y: 350 },
      { key: "mistplain:cloudmoth2", type: "cloudmoth", x: 1650, y: 920 },
      { key: "mistplain:cloudmoth3", type: "cloudmoth", x: 1110, y: 465 },
      { key: "mistplain:treespirit1", type: "treespirit", x: 560, y: 1020 },
      { key: "mistplain:treespirit2", type: "treespirit", x: 1550, y: 1020 },
      { key: "mistplain:mistseadragon1", type: "mistseadragon", x: 1520, y: 430 },
    ],
  },
  mistpost: {
    id: "mistpost", name: "霧海驛", img: "mistpost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[280, 680], [420, 600], [750, 560], [900, 430], [1050, 380],
       [1300, 420], [1550, 520], [1800, 620], [1950, 760], [1900, 950],
       [1650, 1020], [1450, 980], [1400, 1152], [1080, 1152],
       [1050, 980], [800, 940], [550, 860], [350, 800]],
      [[0, 680], [180, 650], [430, 690], [430, 800], [180, 840],
       [0, 820]],
      [[350, 620], [700, 560], [760, 680], [450, 760]],
      [[800, 500], [825, 300], [955, 280], [985, 440], [900, 530]],
    ],
    blocks: [
      R("building", 230, 200, 660, 620),
      R("building", 580, 110, 830, 340),
      R("building", 800, 90, 1020, 300),
      R("building", 1620, 200, 1860, 500),
      R("building", 1760, 300, 2048, 640),
      E("tree", 1350, 330, 150, 95),
      R("stall", 1580, 420, 1700, 550),
      R("stall", 1490, 600, 1650, 740),
      R("stall", 1810, 720, 1970, 880),
      E("well", 1160, 575, 95, 80),
      P("wellRoof", [[1070,500],[1160,465],[1250,500],[1240,620],[1160,655],[1080,620]]),
      P("water", [[0, 430], [220, 500], [260, 650], [180, 700],
                  [0, 680]]),
      P("water", [[0, 820], [240, 850], [330, 1152], [0, 1152]]),
      P("bridgeRail", [[0, 650], [330, 660], [330, 692], [0, 685]]),
      P("bridgeRail", [[0, 800], [330, 790], [330, 822], [0, 835]]),
      P("garden", [[430, 730], [950, 730], [980, 1000], [700, 1060],
                   [450, 980]]),
      P("fence", [[480, 715], [700, 700], [950, 715], [945, 748],
                  [700, 735], [485, 750]]),
      R("gate", 1070, 790, 1170, 1010),
      R("gate", 1320, 790, 1420, 1010),
      P("wall", [[850, 980], [1070, 920], [1070, 972], [850, 1040]]),
      P("wall", [[1420, 920], [1650, 1000], [1640, 1052],
                 [1420, 980]]),
      P("fence", [[1650, 1000], [1900, 940], [2048, 900], [2048, 938],
                  [1900, 978], [1660, 1038]]),
      E("bench", 900, 725, 34, 16), E("bench", 1425, 695, 34, 16),
      E("lamp", 1010, 520, 12, 8), E("lamp", 1010, 705, 12, 8),
      E("lamp", 1345, 765, 12, 8), E("lamp", 1020, 1015, 12, 8),
      E("lamp", 1470, 1015, 12, 8),
      E("signpost", 820, 600, 40, 22),
      E("bush", 740, 570, 48, 26),
      E("bush", 1020, 890, 42, 30),
    ],
    ellipses: [
      E("tree", 1975, 765, 55, 29), E("tree", 1555, 305, 45, 24),
      E("tree", 1065, 285, 45, 24), E("tree", 90, 300, 55, 29),
    ],
    foreground: [
      fgRect("inn", 230, 200, 660, 620),
      fgRect("houseN", 580, 110, 830, 340),
      fgRect("houseN", 800, 90, 1020, 300),
      fgRect("houseE", 1620, 200, 1860, 500),
      fgRect("houseE", 1760, 300, 2048, 640),
      fgRect("ancientTree", 900, 0, 1750, 425),
      fgStall( 1580, 420, 1700, 550),
      fgStall( 1490, 600, 1650, 740),
      fgStall( 1810, 720, 1970, 880),
      FG("well", 655, [[1070, 500], [1160, 465], [1250, 500],
        [1240, 620], [1160, 655], [1080, 620]]),
      FG("gate", 1010, [[1070, 780], [1420, 780], [1420, 900],
        [1320, 900], [1320, 835], [1170, 835], [1170, 900],
        [1070, 900]]),
      fgTree(1975, 765, 115, 270), fgTree(90, 300, 120, 280),
      ...fgRail("bridgeRailN",
        [[10, 668], [170, 672], [325, 678]],
        [[10, 692], [170, 696], [325, 702]], 34),
      ...fgRail("bridgeRailS",
        [[10, 812], [170, 805], [325, 798]],
        [[10, 838], [170, 830], [325, 822]], 34),
      ...fgRail("gardenFence",
        [[430, 725], [700, 688], [945, 728]],
        [[430, 752], [700, 715], [945, 752]], 30),
    ],
    spawn: { x: 1240, y: 760 },
    safe: { x: 1240, y: 760, r: 260 },
    portals: [
      { x: 1240, y: 1075, r: 66, to: "mistplain", arrive: { x: 815, y: 460 } },
      { x: 890, y: 330, r: 66, to: "cloudplain", arrive: { x: 880, y: 880 } },
    ],
    npcs: [
      { key: "mistpost:innkeeper", type: "mistpostInnkeeper", name: "驛站老闆小海", x: 1000, y: 830 },
      { key: "mistpost:smith", type: "mistpostSmith", name: "鐵匠老海岩", x: 1620, y: 830 },
      { key: "mistpost:resident", type: "mistpostResident", name: "居民小霧嵐", x: 1330, y: 525 },
    ],
    monsters: [],
  },
  // v1.22.0 cloudplain/cloudpost: whole-map paintings, walk = painted
  // ground only (grass/path/bridge deck/terrace plaza; plaza/streets/
  // bridge/gate corridor), creek/stream/rails/fences/terrace/garden/
  // buildings/stalls/well/gate blocked, segmented foreground depth.
  cloudplain: {
    id: "cloudplain", name: "雲海原", img: "cloudplain.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[80, 1152], [80, 720], [220, 640], [500, 680], [760, 720],
       [980, 760], [1250, 800], [1600, 780], [1900, 840], [2048, 920],
       [2048, 1152]],
      [[60, 500], [180, 280], [450, 220], [750, 200], [1050, 240],
       [1250, 320], [1250, 500], [1100, 540], [700, 520], [350, 540],
       [120, 580]],
      [[720, 830], [840, 520], [980, 450], [1100, 520], [1070, 790],
       [900, 870]],
      [[1180, 360], [1350, 290], [1550, 280], [1700, 340], [1680, 450],
       [1500, 500], [1300, 480], [1180, 430]],
      [[860, 330], [890, 170], [980, 140], [1010, 300], [960, 400],
       [880, 400]],
      [[1080, 500], [1280, 440], [1500, 450], [1520, 545],
       [1350, 585], [1150, 560]],
    ],
    blocks: [
      P("water", [[0, 430], [300, 460], [650, 480], [820, 520],
                  [820, 660], [650, 690], [300, 640], [0, 580]]),
      P("water", [[1060, 560], [1400, 620], [1750, 640], [2048, 680],
                  [2048, 860], [1750, 820], [1400, 800], [1080, 720]]),
      P("bridgeRail", [[770, 660], [855, 505], [900, 495], [815, 675]]),
      P("bridgeRail", [[975, 665], [1060, 520], [1105, 535],
                       [1020, 680]]),
      R("terrace", 1220, 150, 1740, 430),
      P("fence", [[600, 930], [725, 972], [718, 1002], [595, 962]]),
      P("fence", [[725, 972], [855, 1100], [822, 1120], [700, 1005]]),
      P("fence", [[990, 910], [1130, 970], [1120, 1002], [980, 942]]),
      P("fence", [[1130, 970], [1280, 1050], [1255, 1078],
                  [1105, 1002]]),
      E("lantern", 1240, 330, 34, 20), E("lantern", 1660, 320, 34, 20),
      E("lantern", 1280, 430, 34, 20), E("lantern", 1680, 420, 34, 20),
      E("rock", 560, 420, 48, 26), E("rock", 1300, 920, 50, 27),
      E("rock", 1750, 980, 55, 29), E("rock", 300, 880, 45, 24),
      E("signpost", 660, 690, 40, 22), E("signpost", 650, 850, 40, 22),
      E("signpost", 900, 800, 40, 22), E("signpost", 1170, 720, 40, 22),
      E("lamp", 790, 340, 14, 9), E("lamp", 920, 460, 14, 9),
      E("lamp", 685, 875, 14, 9), E("lamp", 1090, 900, 14, 9),
      E("bush", 1600, 640, 55, 30), E("bush", 620, 960, 52, 28),
    ],
    ellipses: [
      E("tree", 360, 380, 44, 23), E("tree", 640, 280, 42, 22),
      E("tree", 420, 640, 48, 25), E("tree", 1090, 210, 40, 21),
      E("tree", 1120, 230, 42, 22), E("tree", 1600, 850, 50, 26),
      E("tree", 180, 520, 48, 25), E("tree", 220, 300, 40, 21),
      E("tree", 1960, 800, 48, 25),
    ],
    foreground: [
      fgRect("terraceTree", 1180, 0, 1860, 330),
      fgTree(360, 380, 100, 240), fgTree(420, 640, 110, 260),
      fgTree(1600, 850, 115, 270), fgTree(180, 520, 110, 260),
      ...fgRail("bridgeRailW",
        [[780, 655], [825, 575], [865, 505]],
        [[830, 670], [875, 590], [910, 520]], 40),
      ...fgRail("bridgeRailE",
        [[985, 685], [1025, 600], [1065, 525]],
        [[1030, 700], [1070, 615], [1110, 540]], 40),
      ...fgRail("fenceSW",
        [[605, 945], [680, 975], [760, 1005]],
        [[600, 970], [678, 1002], [755, 1032]], 30),
      ...fgRail("fenceSE",
        [[995, 925], [1060, 955], [1130, 985]],
        [[990, 952], [1058, 982], [1125, 1012]], 30),
    ],
    spawn: { x: 880, y: 880 },
    safe: { x: 880, y: 880, r: 240 },
    portals: [
      { x: 880, y: 1075, r: 66, to: "mistpost", arrive: { x: 890, y: 520 } },
      { x: 960, y: 180, r: 66, to: "cloudpost", arrive: { x: 1240, y: 760 } },
    ],
    npcs: [],
    monsterZone: [
      [[150, 760], [650, 740], [700, 1050], [250, 1100]],
      [[1150, 820], [1750, 800], [1900, 1050], [1250, 1100]],
      [[150, 300], [700, 260], [750, 480], [250, 520]],
      [[1050, 440], [1300, 400], [1650, 400], [1700, 580],
       [1400, 600], [1100, 560]],
    ],
    monsters: [
      { key: "cloudplain:cloudfox1", type: "cloudfox", x: 350, y: 950 },
      { key: "cloudplain:cloudfox2", type: "cloudfox", x: 1500, y: 970 },
      { key: "cloudplain:cloudfox3", type: "cloudfox", x: 500, y: 330 },
      { key: "cloudplain:mistcloudmoth1", type: "mistcloudmoth", x: 622, y: 357 },
      { key: "cloudplain:mistcloudmoth2", type: "mistcloudmoth", x: 1700, y: 920 },
      { key: "cloudplain:mistcloudmoth3", type: "mistcloudmoth", x: 1150, y: 470 },
      { key: "cloudplain:cloudspirit1", type: "cloudspirit", x: 560, y: 1020 },
      { key: "cloudplain:cloudspirit2", type: "cloudspirit", x: 1620, y: 1020 },
      { key: "cloudplain:clouddragon1", type: "clouddragon", x: 1360, y: 540 },
    ],
  },
  cloudpost: {
    id: "cloudpost", name: "雲海驛", img: "cloudpost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[300, 650], [450, 560], [780, 520], [920, 400], [1080, 360],
       [1330, 400], [1580, 500], [1820, 600], [1960, 740], [1900, 940],
       [1650, 1010], [1480, 970], [1420, 1152], [1080, 1152],
       [1050, 970], [820, 930], [560, 850], [360, 770]],
      [[0, 660], [520, 650], [520, 820], [0, 840]],
      [[360, 590], [730, 530], [800, 680], [500, 800], [380, 760]],
      [[720, 620], [780, 440], [920, 420], [960, 560], [880, 680],
       [760, 680]],
      [[1080, 500], [1100, 320], [1240, 300], [1260, 460],
       [1180, 540]],
    ],
    blocks: [
      R("building", 250, 70, 760, 440),
      R("building", 270, 420, 510, 580),
      R("building", 760, 20, 920, 220),
      R("building", 880, 90, 1090, 310),
      R("building", 1640, 190, 1880, 400),
      R("building", 1740, 300, 2048, 540),
      E("tree", 1420, 320, 170, 100),
      R("stall", 1560, 430, 1770, 560),
      R("stall", 1660, 540, 1870, 680),
      R("stall", 1540, 640, 1770, 810),
      E("well", 1040, 510, 95, 80),
      P("wellRoof", [[950,440],[1040,405],[1130,440],[1120,560],[1040,590],[960,560]]),
      P("water", [[0, 430], [200, 500], [240, 640], [160, 690],
                  [0, 670]]),
      P("water", [[180, 820], [430, 860], [520, 1152], [0, 1152],
                  [0, 840]]),
      P("bridgeRail", [[0, 640], [470, 650], [470, 682], [0, 675]]),
      P("bridgeRail", [[0, 800], [470, 790], [470, 822], [0, 835]]),
      P("garden", [[570, 660], [1000, 650], [1020, 940], [760, 1000],
                   [580, 920]]),
      P("fence", [[580, 635], [760, 620], [1000, 635], [995, 668],
                  [760, 655], [585, 670]]),
      R("gate", 1080, 790, 1180, 1010),
      R("gate", 1340, 790, 1440, 1010),
      P("wall", [[880, 970], [1080, 920], [1080, 972], [880, 1030]]),
      P("wall", [[1440, 920], [1680, 990], [1670, 1042],
                 [1440, 980]]),
      P("fence", [[1680, 990], [1900, 930], [2048, 900], [2048, 938],
                  [1900, 970], [1690, 1028]]),
      E("bench", 900, 660, 34, 16), E("bench", 1440, 640, 34, 16),
      E("lamp", 950, 470, 12, 8), E("lamp", 950, 650, 12, 8),
      E("lamp", 1360, 710, 12, 8), E("lamp", 1040, 1010, 12, 8),
      E("lamp", 1500, 1010, 12, 8),
      E("signpost", 700, 500, 40, 22),
      E("bush", 660, 470, 48, 26),
      E("bush", 1040, 870, 46, 58),
    ],
    ellipses: [
      E("tree", 1960, 720, 55, 29), E("tree", 1580, 300, 45, 24),
      E("tree", 1120, 280, 45, 24), E("tree", 120, 320, 55, 29),
    ],
    foreground: [
      fgRect("inn", 250, 70, 760, 440),
      fgRect("houseW", 270, 420, 510, 580),
      fgRect("clockHouse", 760, 20, 920, 220),
      fgRect("houseN", 880, 90, 1090, 310),
      fgRect("houseE", 1640, 190, 1880, 400),
      fgRect("houseE", 1740, 300, 2048, 540),
      fgRect("ancientTree", 980, 0, 1820, 420),
      fgStall( 1560, 430, 1770, 560),
      fgStall( 1660, 540, 1870, 680),
      fgStall( 1540, 640, 1770, 810),
      FG("well", 590, [[950, 440], [1040, 405], [1130, 440],
        [1120, 560], [1040, 590], [960, 560]]),
      FG("gate", 1010, [[1080, 780], [1440, 780], [1440, 900],
        [1340, 900], [1340, 835], [1180, 835], [1180, 900],
        [1080, 900]]),
      fgTree(1960, 720, 115, 270), fgTree(120, 320, 120, 280),
      ...fgRail("bridgeRailN",
        [[10, 655], [230, 660], [465, 665]],
        [[10, 680], [230, 685], [465, 690]], 34),
      ...fgRail("bridgeRailS",
        [[10, 812], [230, 805], [465, 798]],
        [[10, 838], [230, 830], [465, 822]], 34),
      ...fgRail("gardenFence",
        [[520, 640], [760, 610], [1000, 640]],
        [[520, 668], [760, 640], [1000, 668]], 30),
    ],
    spawn: { x: 1240, y: 760 },
    safe: { x: 1240, y: 760, r: 260 },
    portals: [
      { x: 1260, y: 1075, r: 66, to: "cloudplain", arrive: { x: 960, y: 420 } },
      { x: 1170, y: 340, r: 66, to: "windplain", arrive: { x: 820, y: 880 } },
    ],
    npcs: [
      { key: "cloudpost:innkeeper", type: "cloudpostInnkeeper", name: "驛站老闆小雲", x: 1070, y: 720 },
      { key: "cloudpost:smith", type: "cloudpostSmith", name: "鐵匠老雲岩", x: 1500, y: 880 },
      { key: "cloudpost:resident", type: "cloudpostResident", name: "居民小朵", x: 1300, y: 610 },
    ],
    monsters: [],
  },
  // v1.23.0 windplain/windpost: whole-map paintings, walk = painted
  // ground only (grass/path/bridge deck/terrace front; plaza/streets/
  // bridge/gate corridor), creek/stream/rails/fences/terrace/garden/
  // buildings/stalls/well/gate blocked, segmented foreground depth.
  windplain: {
    id: "windplain", name: "嵐海原", img: "windplain.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[260, 1152], [220, 780], [450, 720], [700, 730], [900, 780],
       [1150, 900], [1500, 950], [1750, 1000], [1700, 1152]],
      [[120, 520], [200, 300], [450, 220], [750, 200], [1050, 240],
       [1250, 320], [1250, 500], [1100, 540], [700, 520], [350, 540],
       [160, 580]],
      [[760, 780], [860, 560], [1010, 500], [1150, 560], [1040, 800],
       [880, 830]],
      [[1180, 430], [1350, 360], [1600, 350], [1750, 420],
       [1700, 520], [1450, 560], [1250, 520]],
      [[800, 360], [830, 170], [950, 140], [980, 330], [920, 430],
       [830, 430]],
      [[1080, 560], [1300, 500], [1600, 520], [1750, 600],
       [1600, 660], [1250, 640]],
    ],
    blocks: [
      P("water", [[240, 540], [550, 520], [850, 560], [850, 700],
                  [600, 720], [320, 700], [240, 640]]),
      P("water", [[1020, 680], [1400, 720], [1720, 800], [1750, 930],
                  [1450, 950], [1100, 880], [1000, 780]]),
      P("bridgeRail", [[800, 700], [900, 540], [945, 535], [850, 720]]),
      P("bridgeRail", [[1010, 740], [1110, 560], [1155, 575],
                       [1060, 760]]),
      R("terrace", 1240, 170, 1780, 450),
      P("fence", [[470, 1040], [650, 1120], [640, 1152], [460, 1075]]),
      P("fence", [[930, 850], [1060, 915], [1045, 945], [915, 885]]),
      P("fence", [[1060, 915], [1160, 1000], [1135, 1025],
                  [1045, 945]]),
      P("fence", [[180, 470], [340, 440], [345, 468], [185, 505]]),
      P("fence", [[920, 170], [1150, 210], [1145, 240], [920, 205]]),
      E("lantern", 1300, 300, 34, 20), E("lantern", 1650, 300, 34, 20),
      E("lantern", 1320, 420, 34, 20), E("lantern", 1680, 410, 34, 20),
      E("rock", 700, 300, 48, 26), E("rock", 1350, 920, 50, 27),
      E("rock", 1750, 1010, 55, 29), E("rock", 350, 880, 45, 24),
      E("signpost", 780, 250, 40, 22), E("signpost", 900, 470, 40, 22),
      E("signpost", 1240, 550, 40, 22), E("signpost", 710, 680, 40, 22),
      E("signpost", 620, 850, 40, 22),
      E("lamp", 730, 950, 14, 9), E("lamp", 1130, 980, 14, 9),
      E("bush", 1550, 640, 55, 30), E("bush", 560, 980, 52, 28),
    ],
    ellipses: [
      E("tree", 450, 220, 44, 23), E("tree", 500, 340, 48, 25),
      E("tree", 650, 180, 42, 22), E("tree", 1150, 220, 42, 22),
      E("tree", 1650, 500, 50, 26), E("tree", 1830, 330, 40, 21),
      E("tree", 150, 500, 36, 20), E("tree", 300, 300, 40, 21),
    ],
    foreground: [
      fgRect("terraceTree", 1200, 0, 1900, 330),
      fgTree(450, 220, 100, 240), fgTree(500, 340, 110, 260),
      fgTree(1650, 500, 115, 270), fgTree(150, 500, 110, 260),
      ...fgRail("bridgeRailW",
        [[815, 690], [865, 610], [910, 545]],
        [[860, 705], [905, 625], [950, 560]], 40),
      ...fgRail("bridgeRailE",
        [[1025, 730], [1075, 645], [1120, 565]],
        [[1070, 745], [1115, 660], [1160, 580]], 40),
      ...fgRail("fenceSW",
        [[475, 1050], [560, 1090], [645, 1125]],
        [[470, 1075], [555, 1115], [640, 1150]], 30),
      ...fgRail("fenceSE",
        [[940, 860], [1030, 905], [1110, 945]],
        [[935, 888], [1025, 933], [1105, 973]], 30),
    ],
    spawn: { x: 820, y: 880 },
    safe: { x: 820, y: 880, r: 240 },
    portals: [
      { x: 820, y: 1075, r: 66, to: "cloudpost", arrive: { x: 1194, y: 540 } },
      { x: 890, y: 180, r: 66, to: "windpost", arrive: { x: 1292, y: 640 } },
    ],
    npcs: [],
    monsterZone: [
      [[150, 760], [650, 740], [700, 1050], [250, 1100]],
      [[1150, 950], [1750, 960], [1900, 1080], [1250, 1100]],
      [[150, 300], [700, 260], [750, 480], [250, 520]],
      [[1050, 440], [1300, 400], [1650, 420], [1750, 600],
       [1400, 640], [1100, 580]],
    ],
    monsters: [
      { key: "windplain:windfox1", type: "windfox", x: 300, y: 980 },
      { key: "windplain:windfox2", type: "windfox", x: 1550, y: 1020 },
      { key: "windplain:windfox3", type: "windfox", x: 450, y: 420 },
      { key: "windplain:windmoth1", type: "windmoth", x: 600, y: 320 },
      { key: "windplain:windmoth2", type: "windmoth", x: 1350, y: 1020 },
      { key: "windplain:windmoth3", type: "windmoth", x: 1150, y: 470 },
      { key: "windplain:windspirit1", type: "windspirit", x: 420, y: 950 },
      { key: "windplain:windspirit2", type: "windspirit", x: 1550, y: 560 },
      { key: "windplain:winddragon1", type: "winddragon", x: 1450, y: 540 },
    ],
  },
  windpost: {
    id: "windpost", name: "嵐海驛", img: "windpost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[380, 650], [540, 560], [800, 500], [950, 380], [1150, 360],
       [1400, 420], [1620, 500], [1820, 620], [1860, 780],
       [1720, 900], [1580, 900], [1500, 1152], [1180, 1152],
       [1120, 940], [850, 900], [580, 820], [420, 740]],
      [[0, 760], [520, 730], [520, 900], [0, 950]],
      [[350, 600], [750, 520], [820, 680], [520, 800], [380, 760]],
      [[760, 560], [980, 510], [1010, 650], [830, 710]],
      [[1260, 620], [1440, 620], [1460, 1152], [1240, 1152]],
      [[480, 850], [900, 880], [1150, 930], [920, 1010], [560, 950]],
      [[700, 540], [980, 470], [1180, 540], [1100, 660], [850, 660], [720, 620]],
      [[300, 640], [540, 620], [580, 780], [450, 880], [300, 840]],
      [[1180, 380], [1350, 380], [1380, 520], [1220, 540]],
    ],
    blocks: [
      R("building", 230, 60, 750, 470),
      R("building", 740, 40, 930, 230),
      R("building", 960, 110, 1180, 300),
      R("building", 1680, 300, 1930, 560),
      E("tree", 1550, 260, 190, 110),
      R("stall", 1400, 360, 1650, 540),
      R("stall", 1600, 460, 1810, 630),
      R("stall", 1670, 540, 1930, 760),
      P("cliff", [[0, 0], [250, 110], [310, 400], [350, 650],
                  [270, 730], [0, 735]]),
      P("cliff", [[1880, 540], [2048, 500], [2048, 1152],
                  [1760, 1152], [1700, 930], [1850, 790]]),
      E("well", 1050, 500, 80, 72),
      P("wellRoof", [[930,385],[1050,320],[1170,385],[1140,440],[1130,560],[1050,585],[970,560]]),
      P("water", [[240, 930], [480, 920], [540, 1152], [240, 1152]]),
      P("water", [[0, 980], [240, 950], [240, 1152], [0, 1152]]),
      P("bridgeRail", [[0, 735], [460, 712], [460, 745], [0, 775]]),
      P("bridgeRail", [[0, 900], [460, 875], [460, 905], [0, 940]]),
      P("garden", [[640, 640], [920, 620], [920, 880], [760, 930],
                   [660, 860]]),
      P("fence", [[580, 605], [780, 590], [900, 600], [895, 632],
                  [780, 625], [585, 640]]),
      R("gate", 1140, 680, 1300, 980),
      R("gate", 1400, 680, 1520, 980),
      P("wall", [[1020, 910], [1150, 850], [1150, 905], [1020, 970]]),
      P("wall", [[1550, 850], [1800, 920], [1790, 975],
                 [1550, 910]]),
      P("fence", [[1800, 920], [2048, 880], [2048, 920],
                  [1800, 970]]),
      E("bench", 830, 430, 34, 16),
      E("lamp", 870, 330, 12, 8), E("lamp", 700, 500, 12, 8),
      E("lamp", 1350, 570, 12, 8), E("lamp", 1220, 1050, 12, 8),
      E("lamp", 1480, 1050, 12, 8),
      E("signpost", 660, 500, 24, 14),
      E("bush", 1340, 430, 24, 16),
      E("bush", 1050, 780, 30, 36),
    ],
    ellipses: [
      E("tree", 1880, 560, 55, 29), E("tree", 1250, 300, 45, 24),
      E("tree", 240, 320, 55, 29),
    ],
    foreground: [
      fgRect("inn", 230, 60, 750, 470),
      fgRect("houseTop", 740, 40, 930, 230),
      fgRect("houseRed", 960, 110, 1180, 300),
      fgRect("houseE", 1680, 300, 1930, 560),
      fgRect("ancientTree", 1100, 0, 2048, 420),
      fgStall( 1430, 400, 1620, 540),
      fgStall( 1570, 500, 1780, 650),
      fgStall( 1700, 580, 1900, 760),
      FG("well", 585, [[930, 385], [1050, 320], [1170, 385], [1140, 440],
        [1130, 560], [1050, 585], [970, 560]]),
      FG("gate", 950, [[1150, 680], [1550, 680], [1550, 850],
        [1430, 850], [1430, 790], [1270, 790], [1270, 850],
        [1150, 850]]),
      fgTree(1880, 560, 115, 270), fgTree(240, 320, 120, 280),
      ...fgRail("bridgeRailN",
        [[10, 750], [250, 735], [495, 725]],
        [[10, 775], [250, 760], [495, 750]], 34),
      ...fgRail("bridgeRailS",
        [[10, 915], [250, 900], [495, 888]],
        [[10, 940], [250, 925], [495, 913]], 34),
      ...fgRail("gardenFence",
        [[545, 618], [780, 602], [1025, 618]],
        [[545, 645], [780, 630], [1025, 645]], 30),
    ],
    spawn: { x: 1292, y: 640 },
    safe: { x: 1292, y: 640, r: 260 },
    portals: [
      { x: 1340, y: 1075, r: 66, to: "windplain", arrive: { x: 878, y: 418 } },
      { x: 1280, y: 400, r: 66, to: "surgeplain", arrive: { x: 839, y: 882 } },
    ],
    npcs: [
      { key: "windpost:innkeeper", type: "windpostInnkeeper", name: "驛站老闆小嵐", x: 780, y: 520 },
      { key: "windpost:smith", type: "windpostSmith", name: "鐵匠老嵐岩", x: 1650, y: 850 },
      { key: "windpost:resident", type: "windpostResident", name: "居民小晴", x: 1120, y: 600 },
    ],
    monsters: [],
  },
  // v1.24.0 surgeplain/surgepost: whole-map paintings, walk = painted
  // ground only (grass/path/bridge deck/terrace; plaza/streets/bridge/
  // gate corridor), creek/rails/fences/terrace cliff/garden/buildings/
  // stalls/well/gate/cliffs blocked, segmented foreground depth.
  surgeplain: {
    id: "surgeplain", name: "瀾海原", img: "surgeplain.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[180, 900], [350, 760], [700, 720], [1100, 740], [1500, 760],
       [1750, 820], [1720, 1000], [1400, 1080], [700, 1100],
       [300, 1050]],
      [[100, 720], [200, 480], [330, 400], [450, 500], [420, 720],
       [320, 860]],
      [[450, 500], [600, 300], [850, 220], [1150, 260], [1250, 400],
       [1100, 500], [800, 520], [550, 560]],
      [[680, 760], [760, 540], [900, 440], [1040, 470], [1000, 640],
       [880, 780]],
      [[1050, 500], [1300, 380], [1600, 380], [1780, 460],
       [1650, 540], [1250, 540]],
      [[1240, 360], [1400, 240], [1600, 220], [1680, 300],
       [1620, 380], [1400, 400]],
      [[700, 300], [730, 140], [850, 130], [880, 300], [800, 380]],
    ],
    blocks: [
      P("water", [[380, 460], [700, 440], [760, 560], [650, 680],
                  [420, 680], [340, 560]]),
      P("water", [[980, 560], [1400, 540], [1750, 560], [1780, 700],
                  [1400, 760], [1050, 720]]),
      P("bridgeRail", [[700, 680], [810, 500], [845, 495],
                       [740, 700]]),
      P("bridgeRail", [[975, 700], [1055, 510], [1095, 525],
                       [1020, 720]]),
      P("cliff", [[1400, 340], [1830, 300], [1880, 420],
                  [1600, 470], [1420, 420]]),
      P("cliff", [[0, 380], [150, 420], [180, 760], [60, 900],
                  [0, 900]]),
      P("cliff", [[1850, 430], [2048, 400], [2048, 900],
                  [1900, 820], [1820, 620]]),
      R("gazebo", 1250, 70, 1420, 190),
      E("tree", 1560, 180, 150, 90),
      P("fence", [[130, 680], [230, 470], [330, 380], [355, 405],
                  [255, 500], [165, 700]]),
      P("fence", [[1450, 880], [1750, 860], [1820, 950],
                  [1780, 1080], [1500, 1080], [1440, 980]]),
      E("lantern", 1300, 300, 34, 20), E("lantern", 1680, 300, 34, 20),
      E("signpost", 880, 420, 40, 22), E("signpost", 1120, 330, 40, 22),
      E("signpost", 620, 780, 40, 22), E("signpost", 1280, 760, 40, 22),
      E("signpost", 430, 800, 40, 22),
      E("lamp", 650, 620, 14, 9), E("lamp", 1630, 700, 14, 9),
      E("lamp", 880, 880, 14, 9), E("lamp", 1420, 920, 14, 9),
      E("rock", 560, 330, 48, 26), E("rock", 1350, 920, 50, 27),
      E("bush", 1550, 640, 55, 30), E("bush", 480, 950, 52, 28),
    ],
    ellipses: [
      E("tree", 600, 240, 48, 25), E("tree", 320, 300, 44, 23),
      E("tree", 1150, 220, 42, 22), E("tree", 1750, 520, 46, 24),
      E("tree", 150, 520, 40, 21), E("tree", 1050, 330, 40, 21),
    ],
    foreground: [
      fgRect("terraceTree", 1200, 0, 1900, 330),
      fgTree(600, 240, 105, 250), fgTree(320, 300, 100, 240),
      fgTree(1750, 520, 110, 260), fgTree(150, 520, 105, 250),
      ...fgRail("bridgeRailW",
        [[735, 665], [800, 565], [855, 500]],
        [[780, 685], [840, 585], [895, 520]], 40),
      ...fgRail("bridgeRailE",
        [[965, 685], [1020, 585], [1065, 520]],
        [[1010, 705], [1060, 605], [1105, 540]], 40),
      ...fgRail("fenceSE",
        [[1460, 895], [1620, 880], [1780, 905]],
        [[1455, 925], [1615, 910], [1775, 935]], 30),
    ],
    spawn: { x: 839, y: 882 },
    safe: { x: 839, y: 882, r: 240 },
    portals: [
      { x: 820, y: 1075, r: 66, to: "windpost", arrive: { x: 1320, y: 555 } },
      { x: 790, y: 180, r: 66, to: "surgepost", arrive: { x: 1160, y: 700 } },
    ],
    npcs: [],
    monsterZone: [
      [[200, 780], [700, 760], [750, 1050], [280, 1080]],
      [[1150, 800], [1700, 820], [1750, 1050], [1250, 1080]],
      [[480, 300], [1050, 260], [1050, 470], [550, 500]],
      [[200, 560], [420, 560], [400, 760], [220, 800]],
      [[1100, 430], [1500, 400], [1750, 460], [1650, 540],
       [1200, 540]],
    ],
    monsters: [
      { key: "surgeplain:surgefox1", type: "surgefox", x: 350, y: 900 },
      { key: "surgeplain:surgefox2", type: "surgefox", x: 1250, y: 900 },
      { key: "surgeplain:surgefox3", type: "surgefox", x: 700, y: 380 },
      { key: "surgeplain:surgemoth1", type: "surgemoth", x: 650, y: 1000 },
      { key: "surgeplain:surgemoth2", type: "surgemoth", x: 1350, y: 850 },
      { key: "surgeplain:surgemoth3", type: "surgemoth", x: 950, y: 350 },
      { key: "surgeplain:surgespirit1", type: "surgespirit", x: 360, y: 700 },
      { key: "surgeplain:surgespirit2", type: "surgespirit", x: 1500, y: 500 },
      { key: "surgeplain:surgedragon1", type: "surgedragon", x: 1384, y: 454 },
    ],
  },
  surgepost: {
    id: "surgepost", name: "瀾海驛", img: "surgepost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 110, y1: 1095 },
    fountain: null,
    walk: [
      [[520, 680], [680, 500], [850, 430], [1050, 380], [1300, 420],
       [1550, 520], [1800, 620], [1880, 760], [1820, 920],
       [1650, 960], [1500, 900], [1400, 900], [1350, 1152],
       [1080, 1152],
       [1050, 900], [800, 920], [460, 900]],
      [[400, 870], [470, 780], [580, 770], [620, 860], [500, 920]],
      [[650, 450], [800, 320], [980, 300], [1080, 400],
       [1000, 500], [900, 520]],
      [[1300, 420], [1450, 320], [1650, 300], [1720, 400],
       [1650, 480], [1450, 500]],
      [[1120, 850], [1290, 850], [1300, 1152], [1110, 1152]],
      [[1360, 860], [1600, 900], [1720, 940], [1680, 980],
       [1450, 1040], [1300, 1020], [1280, 960]],
      [[520, 680], [620, 460], [760, 440], [820, 540],
       [700, 660], [580, 720]],
      [[1240, 400], [1440, 400], [1440, 660], [1240, 660]],
    ],
    blocks: [
      R("building", 210, 0, 680, 430),
      R("building", 740, 100, 930, 300),
      R("building", 1020, 50, 1220, 240),
      R("building", 600, 0, 760, 140),
      R("building", 850, 0, 1010, 130),
      E("tree", 1560, 220, 190, 110),
      R("stall", 1680, 360, 1920, 550),
      R("stall", 1550, 480, 1790, 700),
      R("stall", 1440, 590, 1650, 820),
      E("well", 1155, 470, 85, 75),
      P("wellRoof", [[1060,410],[1155,380],[1250,410],[1240,530],[1155,560],[1070,530]]),
      R("gazebo", 940, 240, 1100, 430),
      E("fountain", 740, 640, 110, 85),
      P("water", [[160, 430], [300, 520], [360, 760], [300, 950],
                  [180, 900], [140, 600]]),
      P("bridgeRail", [[380, 790], [520, 720], [545, 745],
                       [415, 820]]),
      P("bridgeRail", [[445, 940], [600, 875], [625, 900],
                       [475, 970]]),
      P("garden", [[660, 540], [950, 560], [980, 700], [860, 810],
                   [680, 830], [660, 680]]),
      P("fence", [[430, 640], [560, 600], [555, 632], [440, 675]]),
      P("fence", [[680, 575], [950, 580], [945, 612], [680, 610]]),
      R("gate", 990, 770, 1160, 990),
      R("gate", 1240, 770, 1360, 990),
      P("wall", [[850, 880], [1010, 850], [1010, 960], [850, 990]]),
      P("wall", [[1490, 850], [1540, 880], [1530, 970],
                 [1490, 960]]),
      P("cliff", [[1880, 500], [2048, 460], [2048, 1152],
                  [1780, 1152], [1760, 900], [1860, 760]]),
      P("cliff", [[0, 350], [180, 420], [220, 700], [160, 950],
                  [0, 1000]]),
      E("bench", 1130, 380, 34, 16), E("bench", 1620, 320, 34, 16),
      E("lamp", 1220, 330, 12, 8), E("lamp", 900, 470, 12, 8),
      E("lamp", 1210, 580, 12, 8), E("lamp", 1080, 1080, 12, 8),
      E("lamp", 1350, 1100, 12, 8),
      E("signpost", 1500, 560, 40, 22),
      E("bush", 980, 760, 30, 36),
    ],
    ellipses: [
      E("tree", 1880, 420, 50, 26), E("tree", 420, 560, 50, 26),
      E("tree", 130, 300, 55, 29),
    ],
    foreground: [
      fgRect("inn", 210, 0, 680, 430),
      fgRect("houseBlue", 740, 100, 930, 300),
      fgRect("houseRed", 1020, 50, 1220, 240),
      fgRect("ancientTree", 1220, 0, 2048, 380),
      fgStall(1680, 360, 1920, 550),
      fgStall(1550, 480, 1790, 700),
      fgStall(1400, 590, 1650, 820),
      FG("well", 560, [[1060, 410], [1155, 380], [1250, 410],
        [1240, 530], [1155, 560], [1070, 530]]),
      fgRect("gazebo", 940, 240, 1100, 430),
      FG("fountain", 740, [[630, 580], [740, 540], [850, 580],
        [840, 710], [740, 740], [640, 710]]),
      FG("gate", 990, [[1000, 680], [1400, 680], [1400, 880],
        [1230, 880], [1230, 820], [1170, 820], [1170, 880],
        [1000, 880]]),
      fgTree(1880, 420, 110, 260), fgTree(420, 560, 115, 270),
      ...fgRail("bridgeRailN",
        [[395, 790], [475, 750], [545, 735]],
        [[420, 820], [500, 780], [570, 765]], 34),
      ...fgRail("bridgeRailS",
        [[445, 890], [530, 850], [600, 840]],
        [[470, 920], [555, 880], [625, 870]], 34),
      ...fgRail("gardenFence",
        [[445, 635], [700, 565], [940, 575]],
        [[450, 662], [700, 592], [940, 602]], 30),
    ],
    spawn: { x: 1160, y: 700 },
    safe: { x: 1160, y: 700, r: 260 },
    portals: [
      { x: 1200, y: 1075, r: 66, to: "surgeplain", arrive: { x: 790, y: 380 } },
      { x: 1350, y: 430, r: 66, to: "surgeeast", arrive: { x: 820, y: 900 } },
    ],
    npcs: [
      { key: "surgepost:innkeeper", type: "surgepostInnkeeper", name: "驛站老闆小瀾", x: 760, y: 450 },
      { key: "surgepost:smith", type: "surgepostSmith", name: "鐵匠老瀾岩", x: 1720, y: 800 },
      { key: "surgepost:resident", type: "surgepostResident", name: "居民小汐", x: 1300, y: 600 },
    ],
    monsters: [],
  },
  // v1.25.0 surgeeast/surgeeastpost: whole-map paintings, walk =
  // painted ground only (grass/path/bridge deck/terrace stairs;
  // plaza/streets/bridge/gate corridor), creek/rails/fences/terrace
  // cliff/garden/buildings/stalls/well pavilion/gate/cliffs blocked,
  // segmented foreground depth.
  surgeeast: {
    id: "surgeeast", name: "瀾海東原", img: "surgeeast.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 80, y1: 1095 },
    fountain: null,
    walk: [
      [[220, 980], [380, 840], [700, 790], [1050, 800], [1450, 820],
       [1720, 900], [1680, 1040], [1250, 1100], [600, 1100],
       [280, 1060]],
      [[760, 820], [830, 620], [880, 500], [1090, 490], [1170, 570],
       [1040, 710], [930, 830]],
      [[270, 390], [360, 220], [600, 120], [980, 140], [1140, 260],
       [1090, 430], [900, 510], [620, 490], [380, 510], [210, 460]],
      [[560, 320], [600, 120], [690, 110], [720, 320], [800, 450],
       [920, 510], [830, 550], [680, 460]],
      [[1200, 500], [1300, 320], [1450, 310], [1430, 500],
       [1280, 550]],
      [[1240, 330], [1360, 150], [1600, 90], [1880, 120],
       [1940, 300], [1740, 365], [1460, 365], [1310, 420]],
      [[1050, 470], [1300, 430], [1500, 450], [1550, 560],
       [1350, 620], [1120, 580]],
    ],
    blocks: [
      P("water", [[340, 540], [700, 520], [820, 620], [760, 730],
                  [450, 750], [330, 650]]),
      P("water", [[1030, 640], [1450, 640], [1800, 700],
                  [1820, 830], [1400, 860], [1080, 780]]),
      P("bridgeRail", [[800, 730], [875, 585], [905, 570],
                       [840, 745]]),
      P("bridgeRail", [[975, 760], [1055, 605], [1090, 590],
                       [1020, 770]]),
      P("cliff", [[1400, 380], [1600, 365], [1900, 360],
                  [1960, 500], [1700, 560], [1450, 500], [1380, 460]]),
      P("cliff", [[0, 300], [180, 360], [220, 700], [120, 950],
                  [0, 1000]]),
      P("cliff", [[1860, 420], [2048, 400], [2048, 950],
                  [1900, 880], [1820, 650]]),
      R("gazebo", 1580, 40, 1860, 235),
      E("tree", 1470, 85, 155, 90),
      P("fence", [[730, 285], [1030, 340], [1025, 372],
                  [735, 318]]),
      P("fence", [[560, 760], [780, 740], [785, 772],
                  [565, 792]]),
      P("fence", [[1240, 180], [1420, 130], [1430, 160],
                  [1255, 212]]),
      P("fence", [[1700, 300], [1940, 330], [1935, 362],
                  [1705, 332]]),
      E("signpost", 1420, 290, 36, 20), E("signpost", 700, 430, 40, 22),
      E("signpost", 500, 820, 40, 22), E("signpost", 1250, 820, 40, 22),
      E("lamp", 860, 690, 14, 9), E("lamp", 1090, 545, 14, 9),
      E("lamp", 660, 240, 14, 9), E("lamp", 980, 1020, 14, 9),
      E("lamp", 1360, 230, 14, 9), E("lamp", 1680, 300, 14, 9),
      E("rock", 560, 330, 48, 26), E("rock", 1450, 920, 50, 27),
      E("bush", 1550, 700, 55, 30), E("bush", 450, 950, 52, 28),
    ],
    ellipses: [
      E("tree", 420, 180, 52, 27), E("tree", 900, 180, 48, 25),
      E("tree", 1080, 300, 44, 23), E("tree", 300, 820, 54, 28),
      E("tree", 1300, 1020, 50, 26), E("tree", 1850, 180, 46, 24),
    ],
    foreground: [
      fgRect("terraceTree", 1180, 0, 1980, 330),
      fgTree(420, 180, 110, 260), fgTree(900, 180, 105, 250),
      fgTree(300, 820, 115, 270), fgTree(1300, 1020, 110, 260),
      ...fgRail("bridgeRailW",
        [[805, 720], [865, 620], [905, 565]],
        [[845, 740], [900, 640], [940, 585]], 40),
      ...fgRail("bridgeRailE",
        [[975, 750], [1040, 640], [1085, 590]],
        [[1015, 770], [1075, 660], [1120, 610]], 40),
      ...fgRail("fenceN",
        [[740, 300], [880, 325], [1020, 350]],
        [[740, 330], [880, 355], [1020, 380]], 30),
    ],
    spawn: { x: 820, y: 900 },
    safe: { x: 820, y: 900, r: 240 },
    portals: [
      { x: 820, y: 1075, r: 66, to: "surgepost", arrive: { x: 1373, y: 697 } },
      { x: 640, y: 180, r: 66, to: "surgeeastpost", arrive: { x: 620, y: 820 } },
    ],
    npcs: [],
    monsterZone: [
      [[260, 860], [700, 840], [720, 1060], [320, 1080]],
      [[1080, 860], [1650, 880], [1680, 1050], [1180, 1080]],
      [[330, 240], [850, 200], [1000, 420], [430, 490]],
      [[1100, 470], [1500, 460], [1530, 570], [1180, 580]],
    ],
    monsters: [
      { key: "surgeeast:eastfox1", type: "eastfox", x: 380, y: 1020 },
      { key: "surgeeast:eastfox2", type: "eastfox", x: 1150, y: 950 },
      { key: "surgeeast:eastfox3", type: "eastfox", x: 600, y: 390 },
      { key: "surgeeast:eastmoth1", type: "eastmoth", x: 600, y: 1000 },
      { key: "surgeeast:eastmoth2", type: "eastmoth", x: 1250, y: 900 },
      { key: "surgeeast:eastmoth3", type: "eastmoth", x: 850, y: 260 },
      { key: "surgeeast:eastspirit1", type: "eastspirit", x: 480, y: 420 },
      { key: "surgeeast:eastspirit2", type: "eastspirit", x: 1290, y: 545 },
      { key: "surgeeast:eastdragon1", type: "eastdragon", x: 1400, y: 545 },
    ],
  },
  surgeeastpost: {
    // v1.25.0 relayout: crescent canal harbor town, deliberately NOT
    // the central-plaza template (no well pavilion / twin gate towers /
    // ancient tree): diagonal canal street SW->NE, two arched bridges,
    // terraced west hill houses, north inn, east quay market, round
    // lighthouse on the NE point, dock entrance SW.
    id: "surgeeastpost", name: "瀾海東驛", img: "surgeeastpost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 80, y1: 1095 },
    fountain: null,
    walk: [
      [[460, 930], [640, 700], [900, 460], [1180, 320], [1400, 280],
       [1600, 300], [1600, 420], [1350, 520], [1050, 700], [760, 920],
       [560, 1000]],
      [[1250, 650], [1450, 480], [1700, 430], [1900, 540],
       [1820, 720], [1620, 840], [1400, 820], [1280, 740]],
      [[300, 1152], [380, 980], [560, 930], [650, 1030], [560, 1152]],
      [[420, 820], [560, 620], [700, 430], [800, 300], [860, 370],
       [770, 570], [630, 790], [510, 890]],
      [[1560, 300], [1720, 230], [1920, 300], [1880, 430],
       [1640, 440], [1520, 400]],
      [[900, 640], [1080, 540], [1300, 590], [1480, 660],
       [1420, 760], [1120, 760], [960, 730]],
    ],
    blocks: [
      P("water", [[780, 820], [1020, 740], [1240, 760], [1260, 950],
                  [1050, 1152], [700, 1152], [640, 950]]),
      P("water", [[1220, 500], [1400, 430], [1540, 470], [1480, 590],
                  [1320, 620], [1180, 580]]),
      P("water", [[1460, 300], [1660, 220], [1780, 280], [1680, 400],
                  [1500, 400]]),
      P("bridgeRail", [[940, 600], [1150, 540], [1350, 580],
                       [1330, 612], [1140, 582], [970, 642]]),
      P("bridgeRail", [[980, 745], [1150, 712], [1280, 730],
                       [1260, 762], [1130, 748], [1010, 778]]),
      P("bridgeRail", [[1280, 360], [1460, 290], [1490, 320],
                       [1320, 395]]),
      P("bridgeRail", [[1360, 450], [1560, 370], [1590, 402],
                       [1400, 485]]),
      R("building", 760, 40, 1360, 300),
      R("building", 650, 180, 820, 420),
      R("building", 1700, 0, 1960, 340),
      R("building", 1600, 360, 1850, 560),
      R("building", 120, 380, 420, 640),
      R("building", 240, 520, 500, 780),
      R("building", 320, 260, 600, 500),
      R("building", 180, 120, 430, 340),
      R("stall", 1420, 500, 1580, 640),
      R("stall", 1560, 560, 1720, 700),
      R("stall", 1680, 500, 1840, 640),
      R("stall", 1520, 680, 1660, 800),
      R("stall", 1760, 620, 1900, 750),
      P("cliff", [[1880, 420], [2048, 380], [2048, 1152],
                  [1700, 1152], [1720, 900], [1900, 700]]),
      P("cliff", [[0, 300], [150, 420], [180, 760], [120, 1000],
                  [0, 1050]]),
      P("cliff", [[650, 1000], [1200, 980], [1500, 1050],
                  [1450, 1152], [700, 1152]]),
      E("crate", 1460, 830, 36, 20), E("crate", 1390, 795, 34, 20),
      P("crates", [[1660, 700], [1810, 700], [1810, 810], [1660, 810]]), E("crate", 1620, 820, 42, 24),
      E("lamp", 780, 760, 12, 8), E("lamp", 1020, 540, 12, 8),
      E("lamp", 1300, 340, 12, 8), E("lamp", 1500, 280, 12, 8),
      E("lamp", 1420, 430, 12, 8),
      E("signpost", 1310, 620, 32, 18),
      E("bench", 1240, 300, 28, 13),
      E("bush", 1550, 450, 40, 27),
    ],
    ellipses: [
      E("tree", 1900, 300, 48, 25), E("tree", 300, 180, 50, 26),
      E("tree", 700, 300, 46, 24),
    ],
    foreground: [
      fgRect("inn", 760, 40, 1360, 300),
      fgRect("houseNW", 650, 180, 820, 420),
      fgRect("lighthouse", 1700, 0, 1960, 340),
      fgRect("quayHouse", 1600, 360, 1850, 560),
      fgRect("terraceW", 120, 380, 420, 640),
      fgRect("terraceS", 240, 520, 500, 780),
      fgRect("terraceN", 320, 260, 600, 500),
      fgStall(1420, 500, 1580, 640), fgStall(1560, 560, 1720, 700),
      fgStall(1680, 500, 1840, 640), fgStall(1520, 680, 1660, 800),
      fgStall(1760, 620, 1900, 750),
      ...fgRail("bridgeRailN",
        [[960, 630], [1060, 585], [1140, 570]],
        [[990, 665], [1085, 620], [1165, 605]], 34),
      ...fgRail("bridgeRailS",
        [[1060, 730], [1160, 685], [1255, 660]],
        [[1090, 765], [1185, 720], [1280, 695]], 34),
      ...fgRail("upperBridgeN",
        [[1300, 355], [1400, 315], [1480, 300]],
        [[1325, 390], [1425, 350], [1505, 335]], 34),
      fgTree(1900, 300, 105, 250), fgTree(300, 180, 110, 260),
    ],
    spawn: { x: 620, y: 820 },
    safe: { x: 620, y: 820, r: 260 },
    portals: [
      { x: 450, y: 1075, r: 66, to: "surgeeast", arrive: { x: 640, y: 380 } },
      { x: 1350, y: 760, r: 66, to: "surgenorth", arrive: { x: 1024, y: 900 } },
    ],
    npcs: [
      { key: "surgeeastpost:innkeeper", type: "surgeeastpostInnkeeper", name: "驛站老闆小東", x: 760, y: 600 },
      { key: "surgeeastpost:smith", type: "surgeeastpostSmith", name: "鐵匠老東岩", x: 1450, y: 760 },
      { key: "surgeeastpost:resident", type: "surgeeastpostResident", name: "居民小澪", x: 900, y: 590 },
    ],
    monsters: [],
  },
  // v1.26.0 surgenorth/surgenorthpost: whole-map paintings, walk =
  // painted ground only (meadow/path/bridge deck/terrace; three
  // terraced streets/stone stairs/suspension bridge deck/market
  // deck), creek/cliffs/rails/fences/retaining walls/buildings/
  // stalls/tower blocked, segmented foreground depth.
  surgenorth: {
    id: "surgenorth", name: "瀾海北原", img: "surgenorth.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 80, y1: 1095 },
    fountain: null,
    walk: [
      [[300, 520], [1960, 520], [1960, 1100], [300, 1100]],
      [[350, 80], [1960, 80], [1960, 520], [350, 520]],
      [[880, 380], [1180, 380], [1180, 620], [880, 620]],

    ],
    blocks: [
      P("water", [[340, 180], [620, 260], [860, 360], [920, 470],
                  [820, 560], [560, 470], [360, 340]]),
      P("water", [[1080, 520], [1400, 560], [1750, 650],
                  [2048, 760], [2048, 980], [1700, 900],
                  [1300, 760], [1100, 640]]),
      P("bridgeRail", [[900, 560], [980, 430], [1020, 410],
                       [950, 580]]),
      P("bridgeRail", [[1080, 580], [1150, 450], [1190, 435],
                       [1130, 600]]),
      P("cliff", [[0, 360], [260, 430], [380, 700], [420, 1000],
                  [300, 1152], [0, 1152]]),
      P("cliff", [[0, 0], [300, 0], [360, 160], [180, 260],
                  [0, 220]]),
      P("terraceRail", [[1400, 330], [1700, 300], [1960, 330],
                        [1960, 390], [1650, 380], [1420, 390]]),
      P("fence", [[700, 830], [860, 800], [865, 832], [705, 862]]),
      P("fence", [[1120, 880], [1280, 930], [1270, 962],
                  [1115, 912]]),
      P("fence", [[760, 140], [980, 110], [985, 142], [765, 172]]),
      P("fence", [[420, 620], [560, 660], [550, 692], [415, 652]]),
      E("signpost", 1300, 430, 40, 22), E("signpost", 700, 560, 40, 22),
      E("signpost", 900, 920, 40, 22), E("signpost", 1450, 760, 40, 22),
      E("lamp", 1050, 360, 14, 9), E("lamp", 1180, 420, 14, 9),
      E("lamp", 920, 520, 14, 9), E("lamp", 1080, 960, 14, 9),
      E("lamp", 1120, 180, 14, 9), E("lamp", 1680, 220, 14, 9),
      E("rock", 780, 300, 48, 26), E("rock", 1400, 940, 50, 27),
      E("bench", 1750, 190, 34, 16),
      E("bush", 600, 760, 52, 28), E("bush", 1550, 700, 55, 30),
    ],
    ellipses: [
      E("tree", 620, 180, 52, 27), E("tree", 360, 560, 50, 26),
      E("tree", 1650, 820, 54, 28), E("tree", 1850, 180, 48, 25),
      E("tree", 1300, 220, 46, 24),
    ],
    foreground: [
      fgRect("terrace", 1380, 0, 1980, 330),
      fgTree(620, 180, 110, 260), fgTree(360, 560, 110, 260),
      fgTree(1650, 820, 115, 270), fgTree(1850, 180, 105, 250),
      ...fgRail("bridgeRailW",
        [[925, 540], [975, 460], [1005, 420]],
        [[960, 560], [1005, 480], [1035, 440]], 40),
      ...fgRail("bridgeRailE",
        [[1100, 560], [1145, 480], [1175, 445]],
        [[1135, 580], [1175, 500], [1205, 465]], 40),
      ...fgRail("fenceS",
        [[715, 845], [790, 830], [855, 815]],
        [[715, 875], [790, 860], [855, 845]], 30),
    ],
    spawn: { x: 1024, y: 900 },
    safe: { x: 1024, y: 900, r: 240 },
    portals: [
      { x: 1024, y: 1075, r: 66, to: "surgeeastpost", arrive: { x: 1212, y: 670 } },
      { x: 1024, y: 180, r: 66, to: "surgenorthpost", arrive: { x: 960, y: 900 } },
    ],
    npcs: [],
    monsterZone: [
      [[480, 760], [760, 700], [800, 920], [560, 980]],
      [[1250, 760], [1750, 800], [1800, 1000], [1350, 1040]],
      [[880, 180], [1250, 180], [1280, 380], [900, 400]],
      [[1220, 430], [1480, 400], [1500, 490], [1280, 520]],
    ],
    monsters: [
      { key: "surgenorth:northfox1", type: "northfox", x: 600, y: 840 },
      { key: "surgenorth:northfox2", type: "northfox", x: 1500, y: 900 },
      { key: "surgenorth:northfox3", type: "northfox", x: 950, y: 260 },
      { key: "surgenorth:northmoth1", type: "northmoth", x: 700, y: 900 },
      { key: "surgenorth:northmoth2", type: "northmoth", x: 1566, y: 1006 },
      { key: "surgenorth:northmoth3", type: "northmoth", x: 1150, y: 300 },
      { key: "surgenorth:northspirit1", type: "northspirit", x: 1050, y: 300 },
      { key: "surgenorth:northspirit2", type: "northspirit", x: 1360, y: 470 },
      { key: "surgenorth:northdragon1", type: "northdragon", x: 1485, y: 470 },
    ],
  },
  surgenorthpost: {
    // v1.26.0 new layout: hillside terraced town, deliberately NOT
    // canal harbor / central plaza / twin gate: three terraced
    // streets, central stone stairs, cliff suspension-bridge market,
    // summit watchtower, south entrance in low wall.
    id: "surgenorthpost", name: "瀾海北驛", img: "surgenorthpost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 80, y1: 1095 },
    fountain: null,
    walk: [
      [[720, 820], [1760, 820], [1760, 1040], [720, 1040]],
      [[800, 600], [1000, 600], [1000, 900], [800, 900]],
      [[160, 460], [480, 460], [480, 620], [160, 620]],
      [[760, 320], [1040, 320], [1040, 640], [760, 640]],
      [[760, 300], [1100, 300], [1100, 440], [760, 440]],
      [[1400, 640], [1720, 640], [1720, 860], [1400, 860]],
      [[1750, 620], [1880, 460], [2048, 380], [2048, 500],
       [1920, 580], [1820, 680]],
      [[1700, 560], [1860, 560], [1860, 760], [1700, 760]],
      [[820, 1000], [980, 1000], [980, 1152], [820, 1152]],
      [[800, 60], [905, 60], [905, 350], [800, 350]],

    ],
    blocks: [
      R("building", 100, 700, 380, 960),
      R("building", 220, 560, 480, 790),
      R("building", 540, 660, 800, 900),
      R("building", 1320, 760, 1580, 880),
      R("building", 120, 420, 360, 620),
      R("building", 280, 300, 560, 540),
      R("building", 400, 260, 640, 500),
      R("building", 1160, 300, 1360, 500),
      R("building", 620, 0, 800, 170),
      R("building", 1080, 0, 1300, 180),
      R("building", 300, 0, 520, 130),
      R("tower", 880, 20, 1100, 320),
      R("stall", 260, 880, 440, 1010),
      R("stall", 620, 800, 780, 900),
      R("stall", 1080, 780, 1240, 900),
      R("stall", 1240, 820, 1400, 920),
      R("stall", 640, 500, 800, 620),
      R("stall", 700, 560, 860, 680),
      R("stall", 1020, 520, 1180, 640),
      R("stall", 1120, 460, 1280, 580),
      R("stall", 1260, 380, 1400, 500),
      R("stall", 1420, 520, 1580, 650),
      R("stall", 1580, 520, 1740, 620),
      R("stall", 1680, 460, 1840, 560),
      P("retainingWall", [[0, 640], [820, 600], [820, 700],
                          [0, 760]]),
      P("retainingWall", [[980, 600], [1450, 640], [1420, 740],
                          [980, 700]]),
      P("retainingWall", [[120, 380], [820, 340], [820, 440],
                          [120, 480]]),
      P("retainingWall", [[980, 340], [1450, 400], [1420, 500],
                          [980, 440]]),
      P("bridgeRail", [[1750, 500], [1900, 380], [2048, 300],
                       [2048, 350], [1920, 430], [1780, 550]]),
      P("bridgeRail", [[1780, 720], [1930, 600], [2048, 540],
                       [2048, 590], [1950, 650], [1820, 760]]),
      P("cliff", [[1800, 820], [2048, 760], [2048, 1152],
                  [1800, 1152]]),
      P("cliff", [[0, 820], [140, 900], [180, 1152], [0, 1152]]),
      P("wall", [[300, 1020], [820, 1000], [820, 1090],
                 [320, 1110]]),
      P("wall", [[980, 1000], [1620, 1020], [1600, 1110],
                 [980, 1090]]),
      E("lamp", 800, 700, 12, 8), E("lamp", 1000, 700, 12, 8),
      E("lamp", 800, 440, 12, 8), E("lamp", 1000, 440, 12, 8),
      E("lamp", 820, 980, 12, 8), E("lamp", 1520, 620, 12, 8),
      E("signpost", 1050, 820, 32, 18), E("signpost", 760, 620, 32, 18),
      E("bench", 700, 700, 28, 13), E("bush", 1300, 840, 40, 27),
      E("crate", 1460, 760, 34, 20),
    ],
    ellipses: [
      E("tree", 520, 860, 50, 26), E("tree", 660, 420, 48, 25),
      E("tree", 1240, 260, 46, 24), E("tree", 180, 300, 48, 25),
    ],
    foreground: [
      fgRect("tower", 880, 20, 1100, 320),
      fgRect("houseSW", 100, 700, 380, 960),
      fgRect("houseW", 220, 560, 480, 790),
      fgRect("houseS", 540, 660, 800, 900),
      fgRect("houseSE", 1320, 760, 1580, 880),
      fgRect("houseMidW", 400, 260, 640, 500),
      fgRect("houseMidE", 1160, 300, 1360, 500),
      fgStall(260, 880, 440, 1010), fgStall(620, 800, 780, 900),
      fgStall(1080, 780, 1240, 900), fgStall(1240, 820, 1400, 920),
      fgStall(640, 500, 800, 620), fgStall(1020, 520, 1180, 640),
      fgStall(1420, 520, 1580, 650), fgStall(1580, 520, 1740, 620),
      fgStall(1680, 460, 1840, 560),
      ...fgRail("suspensionN",
        [[1660, 520], [1820, 420], [1960, 340]],
        [[1690, 555], [1845, 455], [1985, 375]], 34),
      ...fgRail("suspensionS",
        [[1720, 600], [1880, 510], [2020, 440]],
        [[1750, 635], [1905, 545], [2045, 475]], 34),
      fgTree(520, 860, 110, 260), fgTree(660, 420, 105, 250),
    ],
    spawn: { x: 960, y: 900 },
    safe: { x: 960, y: 900, r: 260 },
    portals: [
      { x: 900, y: 1075, r: 66, to: "surgenorth", arrive: { x: 1024, y: 380 } },
      { x: 852, y: 110, r: 50, to: "surgepeak", arrive: { x: 820, y: 920 } },
    ],
    npcs: [
      { key: "surgenorthpost:innkeeper", type: "surgenorthpostInnkeeper", name: "驛站老闆小嶺北", x: 750, y: 950 },
      { key: "surgenorthpost:smith", type: "surgenorthpostSmith", name: "鐵匠老北岩", x: 1550, y: 720 },
      { key: "surgenorthpost:resident", type: "surgenorthpostResident", name: "居民小北", x: 850, y: 950 },
    ],
    monsters: [],
  },
  // v1.27.0 surgepeak/surgepeakpost: whole-map paintings, walk =
  // painted ground only (meadow/path/bridge deck; ring boardwalk/
  // radial bridges/dock/stone lanes), creek/cliffs/observatory/
  // lagoon/houses/stalls/tower blocked, segmented foreground depth.
  surgepeak: {
    id: "surgepeak", name: "瀾海極原", img: "surgepeak.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 80, y1: 1095 },
    fountain: null,
    walk: [
      [[620, 1152], [700, 900], [780, 720], [900, 640], [1024, 700],
       [1100, 880], [1250, 1050], [1350, 1152]],
      [[820, 700], [930, 590], [1100, 510], [1260, 470], [1330, 540],
       [1180, 640], [1000, 720], [880, 740]],
      [[700, 520], [760, 320], [860, 200], [1100, 180], [1330, 260],
       [1400, 420], [1280, 540], [1100, 480], [850, 470]],
      [[1280, 540], [1500, 470], [1850, 470], [2048, 540],
       [2048, 760], [1700, 780], [1400, 700]],
      [[950, 760], [1250, 720], [1500, 800], [1520, 1000],
       [1250, 1100], [1000, 1000]],
      [[820, 260], [860, 120], [1080, 100], [1120, 260],
       [1000, 320], [880, 320]],
    ],
    blocks: [
      P("water", [[0, 130], [330, 210], [460, 330], [400, 430],
                  [180, 380], [0, 300]]),
      P("water", [[400, 360], [650, 320], [880, 400], [930, 540],
                  [760, 640], [520, 600], [410, 480]]),
      P("water", [[1060, 660], [1400, 700], [1750, 800],
                  [2048, 900], [2048, 1152], [1650, 1152],
                  [1300, 980], [1100, 820]]),
      P("bridgeRail", [[835, 665], [950, 545], [1120, 470],
                       [1150, 500], [980, 585], [875, 700]]),
      P("bridgeRail", [[960, 740], [1100, 640], [1260, 560],
                       [1295, 595], [1140, 685], [1000, 775]]),
      P("cliff", [[0, 280], [300, 330], [450, 470], [470, 700],
                  [380, 950], [300, 1152], [0, 1152]]),
      E("observatory", 1680, 265, 335, 155),
      P("gate", [[790, 0], [870, 0], [870, 220], [790, 220]]),
      P("gate", [[1050, 0], [1140, 0], [1140, 220], [1050, 220]]),
      P("fence", [[820, 300], [840, 430], [880, 520], [845, 535],
                  [800, 440], [785, 320]]),
      P("fence", [[900, 430], [1080, 470], [1075, 502],
                  [895, 462]]),
      P("fence", [[1370, 500], [1620, 470], [1625, 502],
                  [1375, 532]]),
      P("fence", [[520, 820], [700, 700], [730, 730],
                  [560, 860]]),
      E("signpost", 1300, 430, 40, 22), E("signpost", 760, 760, 40, 22),
      E("signpost", 1500, 620, 40, 22),
      E("lamp", 900, 260, 14, 9), E("lamp", 1090, 250, 14, 9),
      E("lamp", 1180, 430, 14, 9), E("lamp", 1330, 520, 14, 9),
      E("lamp", 950, 790, 14, 9), E("lamp", 1650, 360, 14, 9),
      E("rock", 720, 380, 48, 26), E("rock", 1450, 900, 50, 27),
      E("rock", 1750, 640, 52, 28),
      E("bush", 620, 900, 52, 28), E("bush", 1250, 300, 50, 27),
    ],
    ellipses: [
      E("tree", 590, 210, 52, 27), E("tree", 680, 300, 48, 25),
      E("tree", 560, 650, 50, 26), E("tree", 1960, 600, 54, 28),
      E("tree", 1880, 760, 50, 26), E("tree", 1580, 1040, 48, 25),
    ],
    foreground: [
      fgRect("gate", 790, 0, 1140, 220),
      fgRect("observatory", 1345, 110, 2015, 420),
      fgTree(590, 210, 110, 260), fgTree(680, 300, 105, 250),
      fgTree(560, 650, 110, 260), fgTree(1960, 600, 115, 270),
      fgTree(1880, 760, 110, 260),
      ...fgRail("bridgeRailN",
        [[860, 650], [990, 555], [1130, 495]],
        [[895, 685], [1020, 590], [1160, 530]], 40),
      ...fgRail("bridgeRailS",
        [[985, 725], [1120, 635], [1275, 565]],
        [[1020, 760], [1150, 670], [1305, 600]], 40),
      ...fgRail("fenceE",
        [[1385, 515], [1500, 500], [1615, 488]],
        [[1385, 545], [1500, 530], [1615, 518]], 30),
    ],
    spawn: { x: 820, y: 920 },
    safe: { x: 820, y: 920, r: 240 },
    portals: [
      { x: 880, y: 1075, r: 66, to: "surgenorthpost", arrive: { x: 885, y: 360 } },
      { x: 960, y: 180, r: 66, to: "surgepeakpost", arrive: { x: 1008, y: 784 } },
    ],
    npcs: [],
    monsterZone: [
      [[640, 820], [860, 760], [900, 980], [700, 1040]],
      [[1350, 560], [1850, 540], [1900, 720], [1450, 740]],
      [[820, 280], [1250, 260], [1450, 430], [900, 470]],
      [[1050, 800], [1450, 820], [1480, 980], [1150, 1020]],
    ],
    monsters: [
      { key: "surgepeak:peakfox1", type: "peakfox", x: 750, y: 920 },
      { key: "surgepeak:peakfox2", type: "peakfox", x: 1600, y: 620 },
      { key: "surgepeak:peakfox3", type: "peakfox", x: 1000, y: 360 },
      { key: "surgepeak:peakmoth1", type: "peakmoth", x: 848, y: 842 },
      { key: "surgepeak:peakmoth2", type: "peakmoth", x: 1815, y: 686 },
      { key: "surgepeak:peakmoth3", type: "peakmoth", x: 1150, y: 330 },
      { key: "surgepeak:peakspirit1", type: "peakspirit", x: 1190, y: 945 },
      { key: "surgepeak:peakspirit2", type: "peakspirit", x: 1422, y: 592 },
      { key: "surgepeak:peakdragon1", type: "peakdragon", x: 1825, y: 550 },
    ],
  },
  surgepeakpost: {
    // v1.27.0 new layout: ring boardwalk town around a central
    // lagoon, deliberately NOT hillside terraces / canal harbor /
    // central plaza well / twin gate: circular ring street, four
    // radial bridges, outer-ring houses+stalls, NE lighthouse inn,
    // south dock entrance.
    id: "surgepeakpost", name: "瀾海極驛", img: "surgepeakpost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 80, y1: 1140 },
    fountain: null,
    walk: [
      // ring street (annulus approximated by 8 arc quads)
      [[760, 330], [1024, 290], [1360, 320], [1240, 430],
       [1024, 400], [810, 430]],
      [[1350, 300], [1500, 470], [1500, 620], [1320, 660],
       [1290, 540], [1240, 430]],
      [[1500, 620], [1460, 790], [1340, 800], [1280, 720],
       [1320, 660]],
      [[1180, 820], [1024, 850], [870, 820], [930, 720],
       [1024, 740], [1120, 720]],
      [[870, 820], [690, 760], [610, 620], [730, 660],
       [790, 680], [930, 720]],
      [[610, 620], [620, 470], [760, 330], [810, 430],
       [760, 540], [730, 660]],
      [[640, 590], [800, 590], [800, 710], [640, 710]],
      // radial bridges + south dock
      [[950, 110], [1100, 110], [1100, 430], [950, 430]],
      [[950, 790], [1100, 790], [1100, 1040], [950, 1040]],
      [[820, 1010], [1230, 1010], [1230, 1152], [820, 1152]],
      [[80, 495], [640, 495], [640, 615], [80, 615]],
      [[1410, 495], [1975, 495], [1975, 605], [1410, 605]],
      // outer stone lanes (NW / NE / SW / SE house fronts)
      [[1240, 330], [1500, 280], [1580, 420], [1540, 540],
       [1330, 470]],
      [[450, 620], [650, 700], [760, 850], [620, 960],
       [430, 900], [400, 740]],
    ],
    blocks: [
      E("water", 1024, 540, 300, 165),
      P("water", [[0, 0], [760, 0], [700, 180], [420, 260],
                  [180, 420], [0, 480]]),
      P("water", [[1280, 0], [2048, 0], [2048, 480],
                  [1850, 420], [1700, 260], [1450, 180]]),
      P("water", [[0, 640], [260, 700], [380, 950], [300, 1152],
                  [0, 1152]]),
      P("water", [[1720, 640], [2048, 640], [2048, 1152],
                  [1700, 1152], [1620, 950]]),
      P("water", [[620, 980], [820, 1010], [820, 1152],
                  [560, 1152]]),
      P("water", [[1230, 1010], [1450, 980], [1500, 1152],
                  [1230, 1152]]),
      R("building", 250, 60, 560, 330),
      R("building", 480, 40, 790, 280),
      R("building", 260, 260, 520, 465),
      R("building", 1395, 15, 1660, 415),
      R("building", 260, 625, 520, 780),
      R("building", 340, 700, 620, 940),
      R("building", 500, 780, 760, 980),
      R("building", 1590, 615, 1820, 760),
      R("building", 1400, 800, 1620, 940),
      R("stall", 560, 300, 660, 360),
      R("stall", 680, 220, 820, 300),
      R("stall", 800, 180, 900, 300),
      R("stall", 480, 620, 580, 720),
      R("stall", 580, 690, 620, 780),
      R("stall", 680, 780, 820, 900),
      R("stall", 720, 860, 880, 980),
      R("stall", 1160, 800, 1240, 920),
      R("stall", 1300, 830, 1450, 900),
      R("stall", 1480, 640, 1580, 760),
      R("stall", 1560, 680, 1710, 800),
      P("bridgeRail", [[945, 110], [965, 110], [965, 330],
                       [945, 330]]),
      P("bridgeRail", [[1085, 110], [1105, 110], [1105, 330],
                       [1085, 330]]),
      P("bridgeRail", [[945, 790], [965, 790], [965, 1040],
                       [945, 1040]]),
      P("bridgeRail", [[1085, 790], [1105, 790], [1105, 1040],
                       [1085, 1040]]),
      P("bridgeRail", [[80, 490], [640, 490], [640, 512],
                       [80, 512]]),
      P("bridgeRail", [[80, 598], [640, 598], [640, 620],
                       [80, 620]]),
      P("bridgeRail", [[1410, 490], [1975, 490], [1975, 512],
                       [1410, 512]]),
      P("bridgeRail", [[1410, 588], [1975, 588], [1975, 610],
                       [1410, 610]]),
      E("lamp", 660, 380, 12, 8), E("lamp", 1290, 420, 12, 8),
      E("lamp", 650, 620, 12, 8), E("lamp", 1350, 650, 12, 8),
      E("lamp", 960, 800, 12, 8), E("lamp", 1090, 800, 12, 8),
      E("lamp", 960, 300, 12, 8), E("lamp", 1090, 300, 12, 8),
      E("signpost", 1180, 860, 32, 18), E("bench", 880, 840, 28, 13),
      E("crate", 1500, 860, 34, 20), E("bush", 600, 500, 36, 24),
    ],
    ellipses: [
      E("tree", 1900, 300, 50, 26), E("tree", 200, 220, 52, 27),
      E("tree", 1850, 880, 48, 25), E("tree", 240, 880, 50, 26),
    ],
    foreground: [
      fgRect("lighthouse", 1395, 15, 1660, 415),
      fgRect("houseNW", 250, 60, 560, 330),
      fgRect("houseN", 480, 40, 790, 280),
      fgRect("houseW", 260, 260, 520, 480),
      fgRect("houseSW", 260, 540, 520, 780),
      fgRect("houseS", 500, 780, 760, 980),
      fgRect("pavilion", 1590, 520, 1820, 760),
      fgRect("houseSE", 1400, 740, 1620, 940),
      fgStall(560, 300, 700, 430), fgStall(680, 220, 820, 340),
      fgStall(800, 180, 940, 300), fgStall(480, 560, 620, 680),
      fgStall(580, 660, 720, 780), fgStall(680, 780, 820, 900),
      fgStall(720, 860, 880, 980), fgStall(1160, 800, 1310, 920),
      fgStall(1300, 780, 1450, 900), fgStall(1430, 640, 1580, 760),
      fgStall(1560, 680, 1710, 800),
      fgTree(1900, 300, 105, 250), fgTree(200, 220, 110, 260),
    ],
    spawn: { x: 1008, y: 784 },
    safe: { x: 1008, y: 784, r: 260 },
    portals: [
      { x: 1024, y: 1090, r: 45, to: "surgepeak", arrive: { x: 960, y: 360 } },
      { x: 1024, y: 170, r: 55, to: "surgesky", arrive: { x: 1024, y: 900 } },
    ],
    npcs: [
      { key: "surgepeakpost:innkeeper", type: "surgepeakpostInnkeeper", name: "驛站老闆小環", x: 1520, y: 460 },
      { key: "surgepeakpost:smith", type: "surgepeakpostSmith", name: "鐵匠老環岩", x: 1150, y: 1050 },
      { key: "surgepeakpost:resident", type: "surgepeakpostResident", name: "居民小漪", x: 880, y: 1050 },
    ],
    monsters: [],
  },
  // v1.28.0 surgesky/surgeskypost: whole-map paintings, walk =
  // painted ground only (sky meadow/path/arch-bridge deck; three
  // terrace streets + central/side stairs), creek/cliffs/waterfall/
  // observatory/sky-gate pillars/houses/stalls/fountain/sky-tower
  // blocked, segmented foreground depth.
  surgesky: {
    id: "surgesky", name: "瀾海天原", img: "surgesky.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 80, y1: 1095 },
    fountain: null,
    walk: [
      // south meadow + south path
      [[620, 1152], [640, 900], [760, 760], [900, 700],
       [1150, 700], [1350, 800], [1500, 950], [1520, 1152]],
      // south-west meadow (below the creek, east of the cliff)
      [[460, 700], [620, 620], [820, 640], [900, 760],
       [760, 900], [560, 900], [460, 820]],
      // west meadow (waterfall foot, north of the creek bend)
      [[430, 560], [500, 340], [680, 320], [800, 400],
       [760, 620], [620, 700], [470, 660]],
      // central arch-bridge deck over the creek
      [[900, 740], [930, 540], [1024, 420], [1120, 540],
       [1150, 740], [1024, 780]],
      // north meadow
      [[700, 520], [760, 300], [880, 190], [1170, 190],
       [1330, 260], [1400, 430], [1250, 540], [1120, 500],
       [930, 500], [820, 560]],
      // sky-gate plaza (north centre)
      [[900, 320], [940, 110], [1110, 110], [1150, 320],
       [1024, 360]],
      // east meadow (observatory approach, north of the creek)
      [[1200, 560], [1350, 420], [1850, 430], [2048, 520],
       [2048, 760], [1700, 800], [1400, 700]],
      // south-east meadow (west of the creek pool)
      [[1150, 760], [1400, 760], [1500, 900], [1400, 1050],
       [1180, 1020]],
    ],
    blocks: [
      // creek, NW -> centre -> SE, split around the bridge deck
      P("water", [[0, 170], [380, 280], [700, 410], [930, 500],
                  [900, 600], [620, 520], [300, 410], [0, 340]]),
      P("water", [[1120, 560], [1450, 660], [1800, 780],
                  [2048, 860], [2048, 1020], [1750, 940],
                  [1400, 820], [1150, 700]]),
      E("water", 1680, 950, 300, 130),
      // west cliff + waterfall
      P("cliff", [[0, 300], [300, 360], [430, 520], [450, 780],
                  [360, 1152], [0, 1152]]),
      P("water", [[150, 80], [330, 120], [380, 360], [300, 520],
                  [180, 430], [130, 240]]),
      // arch-bridge rails
      P("bridgeRail", [[900, 740], [930, 540], [975, 445],
                       [995, 462], [955, 550], [930, 745]]),
      P("bridgeRail", [[1120, 745], [1095, 550], [1055, 462],
                       [1075, 445], [1120, 540], [1150, 740]]),
      // NE domed observatory + north sky-gate pillars
      E("observatory", 1680, 265, 335, 155),
      P("gate", [[880, 0], [960, 0], [960, 230], [880, 230]]),
      P("gate", [[1090, 0], [1170, 0], [1170, 230], [1090, 230]]),
      // fences along creek bank / meadow path
      P("fence", [[850, 300], [875, 430], [905, 520], [870, 535],
                  [835, 440], [820, 320]]),
      P("fence", [[1370, 500], [1620, 470], [1625, 502],
                  [1375, 532]]),
      P("fence", [[520, 820], [700, 700], [730, 730],
                  [560, 860]]),
      // ruins
      R("ruin", 560, 240, 680, 340),
      R("ruin", 1450, 880, 1570, 970),
      E("signpost", 1300, 430, 40, 22), E("signpost", 760, 760, 40, 22),
      E("signpost", 1500, 620, 40, 22),
      E("lamp", 900, 270, 14, 9), E("lamp", 1150, 270, 14, 9),
      E("lamp", 1180, 430, 14, 9), E("lamp", 1330, 520, 14, 9),
      E("lamp", 950, 800, 14, 9), E("lamp", 1650, 380, 14, 9),
      E("rock", 760, 240, 48, 26), E("rock", 1450, 900, 50, 27),
      E("rock", 1750, 640, 52, 28),
      E("bush", 620, 900, 52, 28), E("bush", 1180, 260, 50, 27),
    ],
    ellipses: [
      E("tree", 590, 210, 52, 27), E("tree", 680, 300, 48, 25),
      E("tree", 560, 650, 50, 26), E("tree", 1960, 600, 54, 28),
      E("tree", 1880, 760, 50, 26), E("tree", 1580, 1040, 48, 25),
    ],
    foreground: [
      fgRect("gate", 880, 0, 1170, 230),
      fgRect("observatory", 1345, 110, 2015, 420),
      fgTree(590, 210, 110, 260), fgTree(680, 300, 105, 250),
      fgTree(560, 650, 110, 260), fgTree(1960, 600, 115, 270),
      fgTree(1880, 760, 110, 260),
      ...fgRail("bridgeRailW",
        [[915, 720], [940, 545], [985, 455]],
        [[945, 735], [965, 565], [1005, 475]], 40),
      ...fgRail("bridgeRailE",
        [[1065, 455], [1110, 545], [1135, 720]],
        [[1045, 475], [1085, 565], [1105, 735]], 40),
      ...fgRail("fenceE",
        [[1385, 515], [1500, 500], [1615, 488]],
        [[1385, 545], [1500, 530], [1615, 518]], 30),
    ],
    spawn: { x: 1024, y: 900 },
    safe: { x: 1024, y: 900, r: 240 },
    portals: [
      { x: 1024, y: 1075, r: 66, to: "surgepeakpost", arrive: { x: 1024, y: 340 } },
      { x: 1024, y: 180, r: 66, to: "surgeskypost", arrive: { x: 1024, y: 830 } },
    ],
    npcs: [],
    monsterZone: [
      [[640, 820], [860, 760], [900, 980], [700, 1040]],
      [[1320, 560], [1850, 540], [1900, 720], [1420, 740]],
      [[820, 280], [1250, 260], [1450, 430], [900, 470]],
      [[1050, 800], [1450, 820], [1480, 980], [1150, 1020]],
    ],
    monsters: [
      { key: "surgesky:skyfox1", type: "skyfox", x: 750, y: 920 },
      { key: "surgesky:skyfox2", type: "skyfox", x: 1600, y: 560 },
      { key: "surgesky:skyfox3", type: "skyfox", x: 1000, y: 360 },
      { key: "surgesky:skymoth1", type: "skymoth", x: 848, y: 842 },
      { key: "surgesky:skymoth2", type: "skymoth", x: 1850, y: 560 },
      { key: "surgesky:skymoth3", type: "skymoth", x: 1150, y: 330 },
      { key: "surgesky:skyspirit1", type: "skyspirit", x: 1190, y: 945 },
      { key: "surgesky:skyspirit2", type: "skyspirit", x: 1400, y: 600 },
      { key: "surgesky:skydragon1", type: "skydragon", x: 1725, y: 560 },
    ],
  },
  surgeskypost: {
    // v1.28.0 new layout: three-tier white-stone terrace town -
    // lower south twin-tower gate, middle fountain/market (forge on
    // the east side), upper blue-roof houses + central blue sky
    // tower, wide central stairs joining all tiers + side stairs,
    // cloud-sea cliff edges. Deliberately NOT ring boardwalk /
    // canal harbour / hillside slope town.
    id: "surgeskypost", name: "瀾海天驛", img: "surgeskypost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 80, y1: 1140 },
    fountain: null,
    walk: [
      // lower street (south gate tier)
      [[350, 1152], [350, 900], [800, 850], [1250, 850],
       [1700, 900], [1700, 1152]],
      // middle street (fountain / market tier)
      [[300, 780], [300, 560], [1750, 560], [1750, 780]],
      // upper street (blue-roof / sky-tower tier)
      [[350, 460], [350, 280], [1700, 280], [1700, 460]],
      // wide central stairs, all three tiers
      [[800, 900], [800, 300], [1250, 300], [1250, 900]],
      // side stairs
      [[300, 900], [300, 420], [460, 420], [460, 900]],
      [[1620, 900], [1620, 420], [1780, 420], [1780, 900]],
    ],
    blocks: [
      // cloud-sea cliff edges
      P("cliff", [[0, 0], [300, 0], [260, 500], [300, 900],
                  [220, 1152], [0, 1152]]),
      P("cliff", [[1750, 0], [2048, 0], [2048, 1152],
                  [1830, 1152], [1780, 800], [1800, 400]]),
      P("cliff", [[0, 0], [2048, 0], [2048, 90], [0, 90]]),
      // upper blue-roof houses + central sky tower + east forge
      R("building", 420, 120, 760, 300),
      R("building", 1290, 120, 1620, 300),
      R("tower", 950, 30, 1100, 260),
      R("building", 1350, 360, 1580, 560),
      // lower inn / east house + south twin gate towers
      R("building", 350, 880, 680, 1152),
      R("building", 1370, 880, 1700, 1152),
      R("gate", 800, 820, 930, 1060),
      R("gate", 1120, 820, 1250, 1060),
      // middle fountain + market stalls
      E("fountain", 1024, 605, 140, 80),
      R("stall", 360, 580, 560, 670),
      R("stall", 520, 710, 650, 780),
      R("stall", 1280, 560, 1380, 630),
      R("stall", 1280, 710, 1380, 780),
      // terrace retaining walls between tiers (stairs stay open)
      P("retainingWall", [[460, 790], [800, 790], [800, 845],
                          [460, 845]]),
      P("retainingWall", [[1250, 790], [1620, 790], [1620, 845],
                          [1250, 845]]),
      P("retainingWall", [[460, 470], [800, 470], [800, 550],
                          [460, 550]]),
      P("retainingWall", [[1250, 470], [1350, 470], [1350, 550],
                          [1250, 550]]),
      // fences / flagpoles / lamps / flower beds
      P("fence", [[350, 850], [700, 820], [705, 848],
                  [355, 878]]),
      P("fence", [[1350, 820], [1700, 850], [1695, 878],
                  [1345, 848]]),
      E("lamp", 800, 700, 12, 8), E("lamp", 1250, 700, 12, 8),
      E("lamp", 800, 420, 12, 8), E("lamp", 1250, 420, 12, 8),
      E("lamp", 900, 980, 12, 8), E("lamp", 1150, 980, 12, 8),
      E("signpost", 1180, 860, 32, 18), E("bench", 880, 840, 28, 13),
      E("crate", 1500, 860, 34, 20), E("bush", 600, 500, 40, 27),
      E("bush", 1450, 500, 40, 27),
    ],
    ellipses: [
      E("tree", 520, 420, 48, 25), E("tree", 1560, 420, 48, 25),
      E("tree", 240, 880, 50, 26), E("tree", 1850, 880, 48, 25),
    ],
    foreground: [
      fgRect("skyTower", 950, 30, 1100, 260),
      fgRect("houseUpperW", 420, 120, 760, 300),
      fgRect("houseUpperE", 1290, 120, 1620, 300),
      fgRect("forge", 1350, 360, 1580, 560),
      fgRect("inn", 350, 880, 680, 1152),
      fgRect("houseLowerE", 1370, 880, 1700, 1152),
      fgRect("gateTowerW", 800, 820, 930, 1060),
      fgRect("gateTowerE", 1120, 820, 1250, 1060),
      fgStall(360, 580, 560, 670), fgStall(520, 710, 650, 780),
      fgStall(1280, 560, 1380, 630), fgStall(1280, 710, 1380, 780),
      fgTree(520, 420, 105, 250), fgTree(1560, 420, 105, 250),
    ],
    spawn: { x: 1024, y: 830 },
    safe: { x: 1024, y: 830, r: 260 },
    portals: [
      { x: 1024, y: 1085, r: 50, to: "surgesky", arrive: { x: 1024, y: 360 } },
      { x: 1024, y: 300, r: 50, to: "surgestar", arrive: { x: 1024, y: 900 } },
    ],
    npcs: [
      { key: "surgeskypost:innkeeper", type: "surgeskypostInnkeeper", name: "驛站老闆小天", x: 880, y: 730 },
      { key: "surgeskypost:smith", type: "surgeskypostSmith", name: "鐵匠老天岩", x: 1460, y: 650 },
      { key: "surgeskypost:resident", type: "surgeskypostResident", name: "居民小霄", x: 1150, y: 680 },
    ],
    monsters: [],
  },
  // v1.29.0 surgestar/surgestarpost: whole-map paintings, walk =
  // painted ground only (astrolabe plaza/meadow/paths; radial star
  // avenues + central plaza), lake/crystals/observatory/gate pillars/
  // houses/stalls/forge/inn/tower blocked, segmented foreground.
  surgestar: {
    id: "surgestar", name: "瀾海星原", img: "surgestar.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 80, y1: 1095 },
    fountain: null,
    walk: [
      [[220, 240], [1350, 220], [1500, 320], [1920, 620], [1800, 1120],
       [260, 1120], [160, 650]],
      [[940, 320], [940, 120], [1110, 120], [1110, 320]],
    ],
    blocks: [
      E("water", 440, 560, 255, 160),
      E("crystal", 580, 380, 90, 60),
      E("observatory", 1680, 470, 300, 170),
      R("gate", 860, 40, 950, 240), R("gate", 1100, 40, 1190, 240),
      R("gate", 880, 950, 950, 1152), R("gate", 1100, 950, 1170, 1152),
      E("crystal", 745, 705, 70, 45), E("crystal", 380, 880, 90, 60),
      E("crystal", 1500, 880, 90, 60), E("crystal", 1780, 900, 80, 55),
      E("crystal", 1420, 340, 80, 55), E("crystal", 250, 940, 80, 55),
      E("crystal", 560, 960, 60, 45),
      E("telescope", 1400, 540, 42, 26), E("telescope", 1520, 640, 42, 26),
      E("lamp", 900, 270, 14, 9), E("lamp", 1150, 270, 14, 9),
      E("lamp", 760, 590, 14, 9), E("lamp", 1290, 590, 14, 9),
      E("lamp", 950, 830, 14, 9), E("lamp", 1100, 830, 14, 9),
      E("signpost", 1280, 480, 40, 22), E("signpost", 800, 800, 40, 22),
      E("rock", 760, 300, 48, 26), E("rock", 1750, 760, 52, 28),
      E("bush", 660, 1040, 52, 28), E("bush", 1180, 300, 50, 27),
    ],
    ellipses: [
      E("tree", 720, 240, 52, 27), E("tree", 1330, 260, 48, 25),
      E("tree", 320, 680, 50, 26), E("tree", 1920, 700, 54, 28),
      E("tree", 1850, 980, 50, 26), E("tree", 760, 1010, 48, 25),
    ],
    foreground: [
      fgRect("gateN", 860, 40, 1190, 240),
      fgRect("observatory", 1380, 300, 1980, 640),
      fgRect("gateS", 880, 950, 1170, 1152),
      fgTree(720, 240, 110, 260), fgTree(1330, 260, 105, 250),
      fgTree(320, 680, 110, 260), fgTree(1920, 700, 115, 270),
      fgTree(1850, 980, 110, 260),
    ],
    spawn: { x: 1024, y: 900 },
    safe: { x: 1024, y: 900, r: 240 },
    portals: [
      { x: 1024, y: 1075, r: 66, to: "surgeskypost", arrive: { x: 1024, y: 480 } },
      { x: 1024, y: 180, r: 66, to: "surgestarpost", arrive: { x: 1024, y: 900 } },
    ],
    npcs: [],
    monsterZone: [
      [[250, 850], [600, 800], [650, 1050], [350, 1100]],
      [[1400, 650], [1850, 620], [1900, 850], [1500, 950]],
      [[1350, 300], [1750, 320], [1850, 500], [1450, 520]],
      [[1100, 820], [1500, 800], [1550, 1000], [1150, 1050]],
      [[1050, 240], [1450, 260], [1450, 500], [1050, 500]],
    ],
    monsters: [
      { key: "surgestar:astralfox1", type: "astralfox", x: 420, y: 1000 },
      { key: "surgestar:astralfox2", type: "astralfox", x: 1600, y: 720 },
      { key: "surgestar:astralfox3", type: "astralfox", x: 1200, y: 360 },
      { key: "surgestar:astralmoth1", type: "astralmoth", x: 540, y: 1035 },
      { key: "surgestar:astralmoth2", type: "astralmoth", x: 1750, y: 680 },
      { key: "surgestar:astralmoth3", type: "astralmoth", x: 1122, y: 458 },
      { key: "surgestar:astralspirit1", type: "astralspirit", x: 1250, y: 920 },
      { key: "surgestar:astralspirit2", type: "astralspirit", x: 1450, y: 700 },
      { key: "surgestar:astraldragon1", type: "astraldragon", x: 1650, y: 850 },
    ],
  },
  surgestarpost: {
    // v1.29.0 new layout: star-ring observatory town - central
    // armillary-sphere tower, five radial avenues (S/SW/NW/NE/E),
    // houses in the wedges, market SW, forge east, inn south-west.
    // NOT terrace / ring boardwalk / hillside / canal templates.
    id: "surgestarpost", name: "瀾海星驛", img: "surgestarpost.webp", w: 2048, h: 1152,
    bounds: { x0: 80, x1: 1968, y0: 80, y1: 1140 },
    fountain: null,
    walk: [
      [[260, 260], [1600, 300], [1880, 700], [1750, 1120],
       [420, 1120], [200, 850]],
    ],
    blocks: [
      E("tower", 1024, 500, 190, 150),
      R("building", 360, 380, 560, 500),
      R("building", 620, 240, 850, 380),
      R("building", 1240, 180, 1500, 330),
      R("building", 1480, 500, 1760, 640),
      R("building", 660, 760, 900, 990),
      R("building", 120, 600, 300, 740),
      R("building", 1250, 820, 1550, 1020),
      R("stall", 430, 640, 580, 730),
      R("stall", 310, 710, 460, 800),
      R("gate", 880, 1010, 960, 1152), R("gate", 1090, 1010, 1170, 1152),
      E("water", 1650, 380, 140, 80),
      E("lamp", 820, 660, 12, 8), E("lamp", 1230, 660, 12, 8),
      E("lamp", 960, 830, 12, 8), E("lamp", 1090, 830, 12, 8),
      E("lamp", 600, 620, 12, 8), E("lamp", 1400, 660, 12, 8),
      E("signpost", 1180, 800, 32, 18), E("crate", 1350, 780, 34, 20),
      E("bush", 700, 560, 40, 27), E("bush", 1350, 560, 40, 27),
      P("fence", [[1250, 800], [1500, 790], [1505, 818], [1255, 828]]),
    ],
    ellipses: [
      E("tree", 520, 300, 48, 25), E("tree", 1620, 300, 48, 25),
      E("tree", 200, 980, 50, 26), E("tree", 1880, 860, 48, 25),
    ],
    foreground: [
      fgRect("starTower", 834, 60, 1214, 650),
      fgRect("houseNW", 360, 380, 560, 500),
      fgRect("houseN", 620, 240, 850, 380),
      fgRect("houseNE", 1240, 180, 1500, 330),
      fgRect("forge", 1480, 500, 1760, 640),
      fgRect("inn", 660, 760, 900, 990),
      fgRect("houseW", 120, 600, 300, 740),
      fgRect("houseSE", 1250, 820, 1550, 1020),
      fgRect("gateW", 880, 1010, 960, 1152),
      fgRect("gateE", 1090, 1010, 1170, 1152),
      fgStall(430, 640, 580, 730), fgStall(310, 710, 460, 800),
      fgTree(520, 300, 105, 250), fgTree(1620, 300, 105, 250),
    ],
    spawn: { x: 1024, y: 900 },
    safe: { x: 1024, y: 900, r: 260 },
    portals: [
      { x: 1024, y: 1085, r: 50, to: "surgestar", arrive: { x: 1024, y: 360 } },
    ],
    npcs: [
      { key: "surgestarpost:innkeeper", type: "surgestarpostInnkeeper", name: "驛站老闆小璇", x: 720, y: 1040 },
      { key: "surgestarpost:smith", type: "surgestarpostSmith", name: "鐵匠老璇岩", x: 1560, y: 720 },
      { key: "surgestarpost:resident", type: "surgestarpostResident", name: "居民小曜", x: 1150, y: 720 },
    ],
    monsters: [],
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
  moss: { name: "苔芽獸", img: "moss.webp", hp: 80, dmg: [5, 5], speed: 90,
          hopAmp: 14, exp: 20, gold: [5, 10], drop: { icon: 0, name: "苔芽葉" },
          headOffs: [62, 61.5, 47.5, 58.5] },
  shroom: { name: "菇傘精", img: "shroom.webp", hp: 70, dmg: [5, 5], speed: 105,
            hopAmp: 12, exp: 19, gold: [5, 9], drop: { icon: 1, name: "菇傘片" },
            headOffs: [65, 68, 46.5, 62.5] },
  crab: { name: "溪石蟹", img: "crab.webp", hp: 115, dmg: [7, 7], speed: 80,
          hopAmp: 10, exp: 30, gold: [8, 14], drop: { icon: 2, name: "蟹殼片" },
          headOffs: [55, 61, 36.5, 50] },
  // v1.14.0 east-bank monsters (Lv25-40 field; boss = thick HP, bigger
  // display, guaranteed rare card on the ground near-label pickup)
  reed: { name: "蘆葦小妖", img: "reed.webp", hp: 220, dmg: [9, 9], speed: 100,
          hopAmp: 14, exp: 70, gold: [18, 30], drop: { icon: 4, name: "蘆葦穗" },
          headOffs: [68, 64, 60.5, 64.5] },
  tidecrab: { name: "潮汐蟹將", img: "tidecrab.webp", hp: 320, dmg: [12, 12],
          speed: 85, hopAmp: 10, exp: 95, gold: [26, 42],
          drop: { icon: 5, name: "潮汐鉗" }, headOffs: [61, 60.5, 53, 60] },
  jelly: { name: "霧燈水母", img: "jelly.webp", hp: 260, dmg: [11, 11],
          speed: 75, hopAmp: 18, exp: 85, gold: [22, 36],
          drop: { icon: 6, name: "霧燈芯" }, headOffs: [67, 80, 56.5, 67] },
  turtle: { name: "礁岩巨龜", img: "turtle.webp", hp: 1500, dmg: [18, 18],
          speed: 60, hopAmp: 8, exp: 600, gold: [220, 340],
          drop: { icon: 7, name: "礁岩甲片" }, displayH: 132,
          rareChance: 1, headOffs: [107.5, 113, 96.5, 111.6] },
  // v1.16.0 highland monsters (Lv40-55 field; boss = thick HP, bigger
  // display, guaranteed rare card on the ground near-label pickup)
  tanuki: { name: "霧松狸", img: "tanuki.webp", hp: 380, dmg: [14, 14],
          speed: 110, hopAmp: 16, exp: 130, gold: [34, 54],
          drop: { icon: 8, name: "霧松尾毛" }, headOffs: [67, 66, 58, 71.5] },
  streamcrab: { name: "溪澗蟹", img: "streamcrab.webp", hp: 520, dmg: [17, 17],
          speed: 85, hopAmp: 10, exp: 165, gold: [44, 68],
          drop: { icon: 9, name: "澗蟹鉗" }, headOffs: [62, 62.5, 58.5, 62.5] },
  moth: { name: "松螢蛾", img: "moth.webp", hp: 440, dmg: [16, 16],
          speed: 95, hopAmp: 18, exp: 150, gold: [40, 62],
          drop: { icon: 10, name: "松螢粉" }, headOffs: [68, 68, 64.5, 72] },
  ape: { name: "霧瀑巨猿", img: "ape.webp", hp: 2600, dmg: [26, 26],
          speed: 65, hopAmp: 8, exp: 1100, gold: [380, 560],
          drop: { icon: 11, name: "霧瀑猿毛" }, displayH: 140,
          rareChance: 1, headOffs: [116, 117.4, 118.1, 119.6] },
  // v1.17.0 northfoot monsters (Lv50-60 field; boss guaranteed card)
  frostwolf: { name: "霜松狼", img: "frostwolf.webp", hp: 560, dmg: [20, 20],
          speed: 125, hopAmp: 16, exp: 210, gold: [55, 85],
          drop: { icon: 12, name: "霜狼牙" }, headOffs: [66, 64, 49.5, 65] },
  mistmoth: { name: "瀑霧蛾", img: "mistmoth.webp", hp: 640, dmg: [22, 22],
          speed: 95, hopAmp: 18, exp: 240, gold: [62, 96],
          drop: { icon: 13, name: "霧蛾翼" }, headOffs: [68, 67.5, 72, 70.5] },
  stonegolem: { name: "北麓石靈", img: "stonegolem.webp", hp: 820, dmg: [24, 24],
          speed: 70, hopAmp: 8, exp: 290, gold: [74, 112],
          drop: { icon: 14, name: "石靈符片" }, headOffs: [71, 68.5, 65.5, 68.5] },
  mistdragon: { name: "霧瀑古龍", img: "mistdragon.webp", hp: 4200, dmg: [34, 34],
          speed: 60, hopAmp: 8, exp: 1800, gold: [650, 950],
          drop: { icon: 15, name: "霧龍鱗" }, displayH: 150,
          rareChance: 1, headOffs: [126.4, 127.9, 126.4, 126.4] },
  // v1.18.0 snowridge monsters (Lv55-65 field; boss guaranteed card)
  snowfox: { name: "雪松狐", img: "snowfox.webp", hp: 720, dmg: [25, 25],
          speed: 130, hopAmp: 16, exp: 270, gold: [70, 105],
          drop: { icon: 16, name: "雪狐尾毛" }, headOffs: [66, 56, 64.5, 66.5] },
  icemoth: { name: "冰晶蛾", img: "icemoth.webp", hp: 800, dmg: [27, 27],
          speed: 95, hopAmp: 18, exp: 300, gold: [78, 118],
          drop: { icon: 17, name: "冰蛾翼" }, headOffs: [68, 63.5, 64, 66.5] },
  ridgestone: { name: "嶺石靈", img: "ridgestone.webp", hp: 1020, dmg: [29, 29],
          speed: 70, hopAmp: 8, exp: 360, gold: [92, 138],
          drop: { icon: 18, name: "嶺石晶片" }, headOffs: [71, 67, 71, 73] },
  icedragon: { name: "雪嶺冰龍", img: "icedragon.webp", hp: 5600, dmg: [42, 42],
          speed: 60, hopAmp: 8, exp: 2400, gold: [850, 1200],
          drop: { icon: 19, name: "冰龍鱗" }, displayH: 160,
          rareChance: 1, headOffs: [135.3, 132.8, 136.2, 136.2] },
  lavalizard: { name: "熔岩蜥", img: "lavalizard.webp", hp: 900, dmg: [30, 30],
          speed: 125, hopAmp: 16, exp: 340, gold: [88, 132],
          drop: { icon: 20, name: "熔蜥燼鱗" }, headOffs: [66, 64.5, 57.5, 54] },
  sulfurmoth: { name: "硫磺蛾", img: "sulfurmoth.webp", hp: 980, dmg: [32, 32],
          speed: 95, hopAmp: 18, exp: 380, gold: [98, 148],
          drop: { icon: 21, name: "硫磺蛾翼" }, headOffs: [68, 69, 70, 62.5] },
  valleystone: { name: "谷石靈", img: "valleystone.webp", hp: 1250, dmg: [34, 34],
          speed: 70, hopAmp: 8, exp: 450, gold: [115, 172],
          drop: { icon: 22, name: "谷石晶片" }, headOffs: [71, 71.5, 63, 71] },
  firedragon: { name: "熔谷炎龍", img: "firedragon.webp", hp: 7200, dmg: [50, 50],
          speed: 60, hopAmp: 8, exp: 3200, gold: [1100, 1550],
          drop: { icon: 23, name: "炎龍鱗" }, displayH: 170,
          rareChance: 1, headOffs: [144.3, 145.2, 129.2, 146.9] },
  // v1.20.0 starplain monsters (Lv65-75 field; boss guaranteed card)
  starfox: { name: "星砂狐", img: "starfox.webp", hp: 1080, dmg: [35, 35],
          speed: 130, hopAmp: 16, exp: 420, gold: [105, 158],
          drop: { icon: 24, name: "星砂狐尾毛" },
          headOffs: [66, 58.5, 51.5, 65] },
  starmoth: { name: "隕石蛾", img: "starmoth.webp", hp: 1160, dmg: [37, 37],
          speed: 95, hopAmp: 18, exp: 460, gold: [118, 176],
          drop: { icon: 25, name: "隕石蛾翼" },
          headOffs: [68, 72.5, 62.5, 67] },
  plainstone: { name: "原石靈", img: "plainstone.webp", hp: 1480,
          dmg: [40, 40], speed: 70, hopAmp: 8, exp: 540,
          gold: [138, 205], drop: { icon: 26, name: "原石星晶片" },
          headOffs: [71, 71, 70.5, 71] },
  stardragon: { name: "星霧巨龍", img: "stardragon.webp", hp: 8800,
          dmg: [54, 54], speed: 60, hopAmp: 8, exp: 4000,
          gold: [1350, 1900], drop: { icon: 27, name: "星龍鱗" },
          displayH: 180, rareChance: 1,
          headOffs: [155.1, 156.1, 153.2, 154.2] },
  // v1.21.0 mistplain monsters (Lv70-80 field; boss guaranteed card)
  mistfox: { name: "霧海狐", img: "mistfox.webp", hp: 1250,
          dmg: [40, 40], speed: 130, hopAmp: 16, exp: 500,
          gold: [125, 188], drop: { icon: 28, name: "霧海狐尾毛" },
          headOffs: [66, 61, 57.5, 64] },
  cloudmoth: { name: "雲霧蛾", img: "cloudmoth.webp", hp: 1340,
          dmg: [42, 42], speed: 95, hopAmp: 18, exp: 545,
          gold: [140, 210], drop: { icon: 29, name: "雲霧蛾翼" },
          headOffs: [68, 62, 54, 65] },
  treespirit: { name: "古樹靈", img: "treespirit.webp", hp: 1700,
          dmg: [46, 46], speed: 70, hopAmp: 8, exp: 640,
          gold: [165, 245], drop: { icon: 30, name: "古樹靈核" },
          headOffs: [71, 69, 69, 70.5] },
  mistseadragon: { name: "霧海巨龍", img: "mistseadragon.webp",
          hp: 10500, dmg: [54, 54], speed: 60, hopAmp: 8, exp: 4800,
          gold: [1600, 2250], drop: { icon: 31, name: "霧海龍鱗" },
          displayH: 190, rareChance: 1,
          headOffs: [164.2, 166.2, 135.5, 158.2] },
  // v1.22.0 cloudplain monsters (Lv75-85 field; boss guaranteed card,
  // boss damage eased vs mistseadragon per balance note)
  cloudfox: { name: "雲海狐", img: "cloudfox.webp", hp: 1450,
          dmg: [45, 45], speed: 130, hopAmp: 16, exp: 580,
          gold: [145, 215], drop: { icon: 32, name: "雲海狐尾毛" },
          headOffs: [66, 60.5, 70, 67] },
  mistcloudmoth: { name: "霧雲蛾", img: "mistcloudmoth.webp", hp: 1550,
          dmg: [47, 47], speed: 95, hopAmp: 18, exp: 625,
          gold: [160, 240], drop: { icon: 33, name: "霧雲蛾翼" },
          headOffs: [68, 67, 73, 65.5] },
  cloudspirit: { name: "觀雲靈", img: "cloudspirit.webp", hp: 1950,
          dmg: [51, 51], speed: 70, hopAmp: 8, exp: 730,
          gold: [190, 280], drop: { icon: 34, name: "觀雲靈核" },
          headOffs: [71, 70, 69.5, 70.5] },
  clouddragon: { name: "雲海巨龍", img: "clouddragon.webp",
          hp: 11500, dmg: [52, 52], speed: 60, hopAmp: 8, exp: 5500,
          gold: [1850, 2600], drop: { icon: 35, name: "雲海龍鱗" },
          displayH: 190, rareChance: 1,
          headOffs: [164.2, 152.3, 166.2, 163.2] },
  // v1.23.0 windplain monsters (Lv80-90 field; boss guaranteed card,
  // boss damage only slightly above clouddragon per balance note)
  windfox: { name: "嵐海狐", img: "windfox.webp", hp: 1650,
          dmg: [48, 48], speed: 130, hopAmp: 16, exp: 660,
          gold: [165, 245], drop: { icon: 36, name: "嵐海狐尾毛" },
          headOffs: [66, 70, 66, 52.5] },
  windmoth: { name: "霧嵐蛾", img: "windmoth.webp", hp: 1750,
          dmg: [50, 50], speed: 95, hopAmp: 18, exp: 710,
          gold: [180, 270], drop: { icon: 37, name: "霧嵐蛾翼" },
          headOffs: [68, 59.5, 77.5, 62.5] },
  windspirit: { name: "觀嵐靈", img: "windspirit.webp", hp: 2200,
          dmg: [54, 54], speed: 70, hopAmp: 8, exp: 830,
          gold: [215, 315], drop: { icon: 38, name: "觀嵐靈核" },
          headOffs: [71, 71, 73, 71] },
  winddragon: { name: "嵐海巨龍", img: "winddragon.webp",
          hp: 12800, dmg: [50, 50], speed: 60, hopAmp: 8, exp: 6200,
          gold: [2100, 2950], drop: { icon: 39, name: "嵐海龍鱗" },
          displayH: 190, rareChance: 1,
          headOffs: [164.2, 164.2, 164.2, 164.2] },
  // v1.24.0 surgeplain monsters (Lv85-95 field; boss guaranteed card,
  // boss damage only slightly above winddragon per balance note)
  surgefox: { name: "瀾海狐", img: "surgefox.webp", hp: 1850,
          dmg: [52, 52], speed: 130, hopAmp: 16, exp: 740,
          gold: [185, 275], drop: { icon: 40, name: "瀾海狐尾毛" },
          headOffs: [66, 62.5, 57, 59.5] },
  surgemoth: { name: "霧瀾蛾", img: "surgemoth.webp", hp: 1950,
          dmg: [54, 54], speed: 95, hopAmp: 18, exp: 795,
          gold: [200, 300], drop: { icon: 41, name: "霧瀾蛾翼" },
          headOffs: [68, 62, 67.5, 61] },
  surgespirit: { name: "觀瀾靈", img: "surgespirit.webp", hp: 2450,
          dmg: [52, 52], speed: 70, hopAmp: 8, exp: 925,
          gold: [240, 350], drop: { icon: 42, name: "觀瀾靈核" },
          headOffs: [71, 71.5, 68.5, 71.5] },
  surgedragon: { name: "瀾海巨龍", img: "surgedragon.webp",
          hp: 14200, dmg: [52, 52], speed: 60, hopAmp: 8, exp: 7000,
          gold: [2350, 3300], drop: { icon: 43, name: "瀾海龍鱗" },
          displayH: 190, rareChance: 1,
          headOffs: [164.2, 166.2, 166.2, 166.2] },
  // v1.25.0 surgeeast monsters (Lv90-100 field; boss guaranteed card,
  // boss damage only slightly above surgedragon per balance note)
  eastfox: { name: "瀾海東狐", img: "eastfox.webp", hp: 2050,
          dmg: [50, 50], speed: 130, hopAmp: 16, exp: 820,
          gold: [205, 305], drop: { icon: 44, name: "瀾海東狐尾毛" },
          headOffs: [66, 66.5, 65.5, 66.5] },
  eastmoth: { name: "霧瀾東蛾", img: "eastmoth.webp", hp: 2150,
          dmg: [50, 50], speed: 95, hopAmp: 18, exp: 880,
          gold: [220, 330], drop: { icon: 45, name: "霧瀾東蛾翼" },
          headOffs: [68, 73, 74.5, 72] },
  eastspirit: { name: "觀瀾東靈", img: "eastspirit.webp", hp: 2650,
          dmg: [52, 52], speed: 70, hopAmp: 8, exp: 1020,
          gold: [265, 385], drop: { icon: 46, name: "觀瀾東靈核" },
          headOffs: [71, 71.5, 71, 71] },
  eastdragon: { name: "瀾海東巨龍", img: "eastdragon.webp",
          hp: 15800, dmg: [52, 52], speed: 60, hopAmp: 8, exp: 7800,
          gold: [2600, 3650], drop: { icon: 47, name: "瀾海東龍鱗" },
          displayH: 190, rareChance: 1,
          headOffs: [164.2, 161.2, 166.2, 166.2] },
  // v1.26.0 surgenorth monsters (Lv95-100 field; boss guaranteed card,
  // boss damage only slightly above eastdragon per balance note)
  northfox: { name: "瀾海北狐", img: "northfox.webp", hp: 2250,
          dmg: [50, 50], speed: 130, hopAmp: 16, exp: 900,
          gold: [225, 335], drop: { icon: 48, name: "瀾海北狐尾毛" },
          headOffs: [66, 66, 64, 66.5] },
  northmoth: { name: "霧瀾北蛾", img: "northmoth.webp", hp: 2350,
          dmg: [52, 52], speed: 95, hopAmp: 18, exp: 960,
          gold: [240, 360], drop: { icon: 49, name: "霧瀾北蛾翼" },
          headOffs: [68, 64, 69.5, 65] },
  northspirit: { name: "觀瀾北靈", img: "northspirit.webp", hp: 2850,
          dmg: [54, 54], speed: 70, hopAmp: 8, exp: 1100,
          gold: [285, 415], drop: { icon: 50, name: "觀瀾北靈核" },
          headOffs: [71, 71.5, 73, 74] },
  northdragon: { name: "瀾海北巨龍", img: "northdragon.webp",
          hp: 17400, dmg: [54, 54], speed: 60, hopAmp: 8, exp: 8600,
          gold: [2850, 4000], drop: { icon: 51, name: "瀾海北龍鱗" },
          displayH: 190, rareChance: 1,
          headOffs: [164.2, 164.2, 165.2, 164.2] },
  // v1.27.0 surgepeak monsters (Lv98-100 field; boss guaranteed card,
  // boss damage only slightly above northdragon per balance note)
  peakfox: { name: "瀾海極狐", img: "peakfox.webp", hp: 2450,
          dmg: [50, 50], speed: 130, hopAmp: 16, exp: 980,
          gold: [245, 365], drop: { icon: 52, name: "瀾海極狐尾毛" },
          headOffs: [66.0, 68.5, 64.5, 68.0] },
  peakmoth: { name: "霧極蛾", img: "peakmoth.webp", hp: 2550,
          dmg: [52, 52], speed: 95, hopAmp: 18, exp: 1040,
          gold: [260, 390], drop: { icon: 53, name: "霧極蛾翼" },
          headOffs: [68.0, 70.5, 63.5, 63.5] },
  peakspirit: { name: "觀極靈", img: "peakspirit.webp", hp: 3050,
          dmg: [54, 54], speed: 70, hopAmp: 8, exp: 1180,
          gold: [305, 445], drop: { icon: 54, name: "觀極靈核" },
          headOffs: [71.0, 70.0, 68.0, 70.5] },
  peakdragon: { name: "瀾海極巨龍", img: "peakdragon.webp",
          hp: 19200, dmg: [54, 54], speed: 60, hopAmp: 8, exp: 9400,
          gold: [3100, 4350], drop: { icon: 55, name: "瀾海極龍鱗" },
          displayH: 190, rareChance: 1,
          headOffs: [164.2, 166.2, 157.3, 164.2] },
  // v1.28.0 surgesky monsters (boss guaranteed card, headOffs measured)
  skyfox: { name: "瀾海天狐", img: "skyfox.webp", hp: 2650,
          dmg: [52, 52], speed: 130, hopAmp: 16, exp: 1060,
          gold: [265, 395], drop: { icon: 56, name: "瀾海天狐尾毛" },
          headOffs: [66.0, 65.5, 62.0, 65.0] },
  skymoth: { name: "霧天蛾", img: "skymoth.webp", hp: 2750,
          dmg: [54, 54], speed: 95, hopAmp: 18, exp: 1120,
          gold: [275, 410], drop: { icon: 57, name: "霧天蛾翼" },
          headOffs: [68.0, 69.0, 69.0, 70.5] },
  skyspirit: { name: "觀天靈", img: "skyspirit.webp", hp: 3250,
          dmg: [56, 56], speed: 70, hopAmp: 8, exp: 1260,
          gold: [320, 470], drop: { icon: 58, name: "觀天靈核" },
          headOffs: [71.0, 72.5, 69.5, 71.5] },
  skydragon: { name: "瀾海天巨龍", img: "skydragon.webp",
          hp: 20800, dmg: [56, 56], speed: 60, hopAmp: 8, exp: 10200,
          gold: [3400, 4750], drop: { icon: 59, name: "瀾海天龍鱗" },
          displayH: 190, rareChance: 1,
          headOffs: [164.2, 162.2, 164.2, 162.2] },
  // v1.29.0 surgestar monsters (boss guaranteed card, headOffs
  // measured; damage capped so an escape is potion-survivable)
  astralfox: { name: "瀾海星狐", img: "astralfox.webp", hp: 2850,
          dmg: [52, 52], speed: 130, hopAmp: 16, exp: 1140,
          gold: [285, 425], drop: { icon: 60, name: "瀾海星狐尾毛" },
          headOffs: [66.0, 77.0, 78.5, 67.5] },
  astralmoth: { name: "霧星蛾", img: "astralmoth.webp", hp: 2950,
          dmg: [54, 54], speed: 95, hopAmp: 18, exp: 1200,
          gold: [295, 440], drop: { icon: 61, name: "霧星蛾翼" },
          headOffs: [68.0, 64.5, 67.5, 66.0] },
  astralspirit: { name: "觀星靈", img: "astralspirit.webp", hp: 3450,
          dmg: [56, 56], speed: 70, hopAmp: 8, exp: 1340,
          gold: [340, 500], drop: { icon: 62, name: "觀星靈核" },
          headOffs: [71.0, 71.0, 73.0, 72.5] },
  astraldragon: { name: "瀾海星巨龍", img: "astraldragon.webp",
          hp: 22500, dmg: [56, 56], speed: 55, hopAmp: 8, exp: 11000,
          gold: [3650, 5100], drop: { icon: 63, name: "瀾海星龍鱗" },
          displayH: 190, rareChance: 1,
          headOffs: [164.2, 166.2, 166.2, 166.2] },
};
export const RARE_DROP = { icon: 3, name: "星輝卡片", chance: 0.35 };
export const NPC_TYPES = {
  guard: { img: "guard.webp" }, resident: { img: "resident.webp" },
  blacksmith: { img: "blacksmith.webp" }, merchant: { img: "merchant.webp" },
  residentMale: { img: "resident-male.webp" },
  lanxiGuard: { img: "lanxi-guard.webp" },
  lanxiMerchant: { img: "lanxi-merchant.webp" },
  lanxiResident: { img: "lanxi-resident.webp" },
  highlandHunter: { img: "highland-hunter.webp" },
  highlandGuide: { img: "highland-guide.webp" },
  mistfallInnkeeper: { img: "mistfall-innkeeper.webp" },
  mistfallSmith: { img: "mistfall-smith.webp" },
  mistfallResident: { img: "mistfall-resident.webp" },
  snowpostInnkeeper: { img: "snowpost-innkeeper.webp" },
  snowpostSmith: { img: "snowpost-smith.webp" },
  snowpostResident: { img: "snowpost-resident.webp" },
  lavapostInnkeeper: { img: "lavapost-innkeeper.webp" },
  lavapostSmith: { img: "lavapost-smith.webp" },
  lavapostResident: { img: "lavapost-resident.webp" },
  starpostInnkeeper: { img: "starpost-innkeeper.webp" },
  starpostSmith: { img: "starpost-smith.webp" },
  starpostResident: { img: "starpost-resident.webp" },
  mistpostInnkeeper: { img: "mistpost-innkeeper.webp" },
  mistpostSmith: { img: "mistpost-smith.webp" },
  mistpostResident: { img: "mistpost-resident.webp" },
  cloudpostInnkeeper: { img: "cloudpost-innkeeper.webp" },
  cloudpostSmith: { img: "cloudpost-smith.webp" },
  cloudpostResident: { img: "cloudpost-resident.webp" },
  windpostInnkeeper: { img: "windpost-innkeeper.webp" },
  windpostSmith: { img: "windpost-smith.webp" },
  windpostResident: { img: "windpost-resident.webp" },
  surgepostInnkeeper: { img: "surgepost-innkeeper.webp" },
  surgepostSmith: { img: "surgepost-smith.webp" },
  surgepostResident: { img: "surgepost-resident.webp" },
  surgeeastpostInnkeeper: { img: "surgeeastpost-innkeeper.webp" },
  surgeeastpostSmith: { img: "surgeeastpost-smith.webp" },
  surgeeastpostResident: { img: "surgeeastpost-resident.webp" },
  surgenorthpostInnkeeper: { img: "surgenorthpost-innkeeper.webp" },
  surgenorthpostSmith: { img: "surgenorthpost-smith.webp" },
  surgenorthpostResident: { img: "surgenorthpost-resident.webp" },
  surgepeakpostInnkeeper: { img: "surgepeakpost-innkeeper.webp" },
  surgepeakpostSmith: { img: "surgepeakpost-smith.webp" },
  surgepeakpostResident: { img: "surgepeakpost-resident.webp" },
  surgeskypostInnkeeper: { img: "surgeskypost-innkeeper.webp" },
  surgeskypostSmith: { img: "surgeskypost-smith.webp" },
  surgeskypostResident: { img: "surgeskypost-resident.webp" },
  surgestarpostInnkeeper: { img: "surgestarpost-innkeeper.webp" },
  surgestarpostSmith: { img: "surgestarpost-smith.webp" },
  surgestarpostResident: { img: "surgestarpost-resident.webp" },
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
export function portalRearmed(map, x, y) {
  return map.portals.every((p) => Math.hypot(x - p.x, y - p.y) > p.r + 24);
}
export function portalTrigger(map, x, y, armed) {
  return armed ? portalAt(map, x, y) : null;
}
// Landing safety (v1.27.0, v1.26.0 return: surgeeast->surgepost arrive
// {1350,600} was 50 from resident 小汐; NPC ellipse + player footprint
// blocked every small step, collide radius 18 did not trigger, player
// locked in all directions). A landing point must be: clear at
// radius 60 (obstacle clearance), >=120 from every NPC center, and
// >portal.r+90 from every portal (no bounce). Raw spawn/arrive data
// was audited to satisfy this on all maps; arrivePoint/sanitizePos
// enforce it at runtime for old saves / any future data slip, pushing
// to the nearest point that satisfies it AND can path to an exit.
export const LANDING_NPC_R = 120;
export const LANDING_CLEAR_R = 60;
export function landingOk(map, x, y) {
  return !isBlocked(map, x, y, { radius: LANDING_CLEAR_R,
                                 extra: npcObstacles(map) }) &&
    !isBlocked(map, x, y, { radius: PLAYER_R,
                            extra: npcObstacles(map) }) &&
    map.npcs.every((n) => Math.hypot(x - n.x, y - n.y) >= LANDING_NPC_R) &&
    map.portals.every((pt) => Math.hypot(x - pt.x, y - pt.y) > pt.r + 90);
}
function reachableExit(map, x, y) {
  if (!map.portals.length) return true;
  const o = { radius: PLAYER_R, extra: npcObstacles(map) };
  return map.portals.some((pt) => {
    const path = findPath(map, x, y, pt.x, pt.y, o);
    const end = path[path.length - 1];
    return end && Math.hypot(end.x - pt.x, end.y - pt.y) <= pt.r + 40;
  });
}
export function safeLanding(map, x, y) {
  if (landingOk(map, x, y)) return { x, y };
  for (let r = 10; r <= 1000; r += 10)
    for (let a = 0; a < 36; a++) {
      const px = x + Math.cos(a / 36 * Math.PI * 2) * r;
      const py = y + Math.sin(a / 36 * Math.PI * 2) * r * 0.75;
      if (landingOk(map, px, py) && reachableExit(map, px, py))
        return { x: px, y: py };
    }
  return nearestWalkable(map, x, y,
    { radius: PLAYER_R, extra: npcObstacles(map) });
}
export function arrivePoint(map, arrive) {
  return safeLanding(map, arrive.x, arrive.y);
}

// --- collision core (v1.10.0) ---
export function pointInPolygon(poly, x, y) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) &&
        x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function pointBlocked(map, x, y, extra) {
  const b = map.bounds;
  if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return true;
  if (map.walk && !map.walk.some((poly) => pointInPolygon(poly, x, y)))
    return true;
  const shapes = map.fountain ? [...map.ellipses, map.fountain] : map.ellipses;
  for (const e of shapes) {
    const dx = (x - e.x) / e.rx, dy = (y - e.y) / e.ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  for (const e of extra || []) {
    const dx = (x - e.x) / e.rx, dy = (y - e.y) / e.ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  for (const bl of map.blocks) {
    if (bl.rx) { const dx = (x - bl.x) / bl.rx, dy = (y - bl.y) / bl.ry;
      if (dx * dx + dy * dy < 1) return true; }
    else if (bl.poly) { if (pointInPolygon(bl.poly, x, y)) return true; }
    else if (x > bl.x0 && x < bl.x1 && y > bl.y0 && y < bl.y1) return true;
  }
  return false;
}
// opts: {radius, extra} - radius is the footprint (ellipse rx=radius,
// ry=radius*0.55, sampled at 8 compass points + center); extra is a
// list of dynamic ellipse obstacles (NPC bodies).
export function isBlocked(map, x, y, opts = {}) {
  const radius = opts.radius || 0, extra = opts.extra || null;
  if (pointBlocked(map, x, y, extra)) return true;
  if (!radius) return false;
  const ry = radius * 0.55;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    if (pointBlocked(map, x + Math.cos(a) * radius, y + Math.sin(a) * ry,
                     extra)) return true;
  }
  return false;
}
// NPC bodies as obstacles: player cannot walk through an NPC, NPCs are
// never pushed (they are static data), talk range 120 still reachable
// (min center distance ~70 in x / ~40 in y with the player footprint).
export function npcObstacles(map) {
  return map.npcs.map((n) => ({ kind: "npc", key: n.key, x: n.x, y: n.y,
                                rx: 44, ry: 26 }));
}
// Depth order (v1.11.0): entities and foreground occluders sorted by
// feet/base y; at equal y the occluder draws first (entity in front).
export function drawOrder(map, ents) {
  const items = [
    ...ents.map((e) => ({ kind: "entity", y: e.y, e })),
    ...(map.foreground || []).map((f) => ({ kind: "fg", y: f.baseY, f })),
  ];
  return items.sort((a, b) => a.y - b.y ||
    (a.kind === b.kind ? 0 : a.kind === "fg" ? -1 : 1));
}
// Nameplate occlusion (v1.12.0 fade was not enough - v1.13.0 return:
// plate still floated visibly over roofs/canopies). An entity behind a
// foreground occluder (baseY > e.y) whose plate segment / head / body
// sample points fall inside that occluder is truly occluded: main.js
// does not draw its nameplate/HP at all (same depth order as the body,
// foreground redraw covers it). In front of the object = full plate.
// v1.29.0 video fix: occlusion triggers on BODY-RECT overlap with
// the foreground polygon (not sparse sample points, which missed
// statue/tree/stall edges covering half the body). Rect = plate
// width x head-to-feet (includeFeet) or head-to-shins (plate).
function segIntersect(a, b, c, d) {
  const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) -
                             (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = cross(c, d, a), d2 = cross(c, d, b);
  const d3 = cross(a, b, c), d4 = cross(a, b, d);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
}
export function bodyRect(e, headOff = 168, includeFeet = false) {
  return { x0: e.x - 46, x1: e.x + 46,
           y0: e.y - headOff - 26, y1: includeFeet ? e.y : e.y - 30 };
}
export function rectPolyOverlap(r, poly) {
  const corners = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];
  if (corners.some(([x, y]) => pointInPolygon(poly, x, y))) return true;
  if (poly.some(([x, y]) => x >= r.x0 && x <= r.x1 &&
                            y >= r.y0 && y <= r.y1)) return true;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < poly.length; j++)
      if (segIntersect(corners[i], corners[(i + 1) % 4],
                       poly[j], poly[(j + 1) % poly.length])) return true;
  return false;
}
export function occludingForeground(map, e, headOff = 168,
                                    includeFeet = false) {
  const r = bodyRect(e, headOff, includeFeet);
  return (map.foreground || []).filter((f) => f.baseY > e.y &&
    rectPolyOverlap(r, f.poly));
}
export function plateOccluded(map, e, headOff = 168) {
  return occludingForeground(map, e, headOff).length > 0;
}
// Monster land clamp (v1.15.0): maps may define monsterZone (land
// only); monsters never chase/return outside it (pier deck, water).
export function inMonsterZone(map, x, y) {
  if (!map.monsterZone) return true;
  // one polygon, or a list of disjoint land polygons (v1.16.0 highland)
  const zones = Array.isArray(map.monsterZone[0][0])
    ? map.monsterZone : [map.monsterZone];
  return zones.some((poly) => pointInPolygon(poly, x, y));
}
export function nearestWalkable(map, x, y, opts = {}) {
  if (!isBlocked(map, x, y, opts)) return { x, y };
  for (let r = 12; r <= 720; r += 12)
    for (let a = 0; a < 24; a++) {
      const px = x + Math.cos(a / 24 * Math.PI * 2) * r;
      const py = y + Math.sin(a / 24 * Math.PI * 2) * r * 0.7;
      if (!isBlocked(map, px, py, opts)) return { x: px, y: py };
    }
  return { ...map.spawn };
}
export function sanitizePos(map, x, y) {
  // Old saves standing on a roof/in water/bench, or overlapping an NPC
  // (v1.27.0), land on the nearest safe ground: NPC center >=120 and
  // radius-60 clear, never pushed into obstacle/water/roof. A save
  // already clear (not overlapping) is left exactly where it was.
  const extra = npcObstacles(map);
  const npcDist = map.npcs.length
    ? Math.min(...map.npcs.map((n) => Math.hypot(x - n.x, y - n.y)))
    : Infinity;
  if (!isBlocked(map, x, y, { radius: PLAYER_R, extra }) && npcDist >= 70)
    return { x, y };
  for (let r = 10; r <= 1000; r += 10)
    for (let a = 0; a < 36; a++) {
      const px = x + Math.cos(a / 36 * Math.PI * 2) * r;
      const py = y + Math.sin(a / 36 * Math.PI * 2) * r * 0.75;
      if (!isBlocked(map, px, py, { radius: LANDING_CLEAR_R, extra }) &&
          map.npcs.every((n) =>
            Math.hypot(px - n.x, py - n.y) >= LANDING_NPC_R))
        return { x: px, y: py };
    }
  return nearestWalkable(map, x, y, { radius: PLAYER_R, extra });
}
// Axis-separated substep movement: each substep moves at most 8 units
// and an axis is only applied when the footprint stays unblocked, so
// the entity slides along walls/rails and can never tunnel through a
// thin fence or end a frame inside a block. Returns distance moved.
export function tryMove(e, map, dx, dy, opts = {}) {
  const radius = opts.radius ?? PLAYER_R, extra = opts.extra || null;
  // NPC collision only blocks ENTERING (v1.27.0): if already overlapped
  // (old save / data slip), any step that stays on static ground and
  // increases distance from the nearest NPC (or fully clears) is
  // allowed, so the player can always walk out - never locked.
  if (extra && isBlocked(map, e.x, e.y, { radius, extra }) &&
      !isBlocked(map, e.x, e.y, { radius })) {
    const npcD = (x, y) => Math.min(...extra.map((o) =>
      Math.hypot(x - o.x, y - o.y)));
    const steps = Math.max(1,
      Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8));
    let moved = 0;
    for (let i = 0; i < steps; i++) {
      const sx = dx / steps, sy = dy / steps;
      for (const [mx, my] of [[sx, sy], [sx, 0], [0, sy]]) {
        if (!mx && !my) continue;
        const nx = e.x + mx, ny = e.y + my;
        if (!isBlocked(map, nx, ny, { radius }) &&
            (npcD(nx, ny) > npcD(e.x, e.y) ||
             !isBlocked(map, nx, ny, { radius, extra }))) {
          e.x = nx; e.y = ny; moved += Math.hypot(mx, my); break;
        }
      }
    }
    return moved;
  }
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8));
  let moved = 0;
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps, sy = dy / steps;
    const before = moved;
    // diagonal first (follows the A* line exactly, no staircase corner
    // clipping); fall back to axis slides along the wall/rail/NPC.
    if (!isBlocked(map, e.x + sx, e.y + sy, { radius, extra })) {
      e.x += sx; e.y += sy; moved += Math.hypot(sx, sy); continue;
    }
    if (sx && !isBlocked(map, e.x + sx, e.y, { radius, extra })) {
      e.x += sx; moved += Math.abs(sx);
    }
    if (sy && !isBlocked(map, e.x, e.y + sy, { radius, extra })) {
      e.y += sy; moved += Math.abs(sy);
    }
    if (moved === before && (sx || sy)) {
      // corner unstuck: try compass nudges that still head the right way
      const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]
        .sort((a, b) => (b[0] * sx + b[1] * sy) - (a[0] * sx + a[1] * sy));
      for (const [ux, uy] of dirs) {
        if (ux * sx + uy * sy <= 0) continue;
        const nx = e.x + ux * 6, ny = e.y + uy * 6;
        if (!isBlocked(map, nx, ny, { radius, extra })) {
          e.x = nx; e.y = ny; moved += 6; break;
        }
      }
    }
  }
  return moved;
}
// Post-move correction (spawn/arrive/teleport): if the footprint is
// inside a block, settle on the nearest walkable ground.
export function collide(e, map = MAPS.town, opts = {}) {
  const radius = opts.radius ?? PLAYER_R;
  const extra = opts.extra ?? npcObstacles(map);
  if (isBlocked(map, e.x, e.y, { radius, extra })) {
    const p = sanitizePos(map, e.x, e.y);
    e.x = p.x; e.y = p.y;
  }
}

export function makeCamera() {
  return {
    x: 1536, y: 1000, scale: 1, vw: 1280, vh: 720,
    resize(w, h) {
      this.vw = w; this.vh = h;
      // portrait phones: fit ~760 world units across (playable,
      // body visible); landscape keeps the 1280x720 framing
      this.baseScale = h > w ? w / 760 : Math.max(w / 1280, h / 720);
      this.scale = this.baseScale;
      this.portrait = h > w;
    },
    follow(e, map = MAPS.town) {
      // v1.29.0 video fix: camera NEVER shows outside the map
      // (portrait view height 760*vh/vw exceeded 1152-tall maps =
      // green blank bands). Zoom in just enough that the view fits
      // inside the map, then clamp the center inside the map.
      this.scale = Math.max(this.baseScale || this.scale,
                            this.vw / map.w, this.vh / map.h);
      const hw = this.vw / this.scale / 2, hh = this.vh / this.scale / 2;
      this.x = map.w <= hw * 2 ? map.w / 2
        : Math.min(map.w - hw, Math.max(hw, e.x));
      this.y = map.h <= hh * 2 ? map.h / 2
        : Math.min(map.h - hh, Math.max(hh, e.y));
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

// --- auto-walk pathfinding: grid A* over the same collision data
// (footprint radius + NPC obstacles included), so click-to-move /
// tap-NPC routes around stalls, buildings, water and NPCs instead of
// sliding into a corner and sticking. Targets inside a block snap to
// the nearest walkable point (e.g. in front of a stall / beside NPC).
export const PATH_CELL = 20;
const gridCache = new Map();
function losClear(map, x0, y0, x1, y1, opts) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 3));
  for (let i = 1; i < n; i++)
    if (isBlocked(map, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, opts))
      return false;
  return true;
}
export function findPath(map, sx, sy, tx, ty, opts = {}) {
  const o = { radius: opts.radius ?? PLAYER_R, extra: opts.extra || null };
  const goal = nearestWalkable(map, tx, ty, o);
  if (losClear(map, sx, sy, goal.x, goal.y, o)) return [goal];
  const C = PATH_CELL, gw = Math.ceil(map.w / C), gh = Math.ceil(map.h / C);
  const cellOf = (x, y) => [Math.min(gw - 1, Math.max(0, Math.floor(x / C))),
                            Math.min(gh - 1, Math.max(0, Math.floor(y / C)))];
  const center = (cx, cy) => [(cx + 0.5) * C, (cy + 0.5) * C];
  // static collision per map: cache the free-cell grid (NPC obstacles
  // are static too), first search pays, later searches are fast
  const cacheKey = map.id + ":" + o.radius + ":" + (o.extra ? o.extra.length : 0);
  let grid = gridCache.get(cacheKey);
  if (!grid) { grid = new Int8Array(gw * gh).fill(-1); gridCache.set(cacheKey, grid); }
  const free = (cx, cy) => {
    if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) return false;
    const i = cy * gw + cx;
    if (grid[i] < 0) grid[i] = isBlocked(map, ...center(cx, cy), o) ? 0 : 1;
    return grid[i] === 1;
  };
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
  const heapPush = (item) => {
    open.push(item);
    let i = open.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (open[p][0] <= open[i][0]) break;
      [open[p], open[i]] = [open[i], open[p]]; i = p;
    }
  };
  const heapPop = () => {
    const top = open[0], last = open.pop();
    if (open.length) {
      open[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < open.length && open[l][0] < open[m][0]) m = l;
        if (r < open.length && open[r][0] < open[m][0]) m = r;
        if (m === i) break;
        [open[m], open[i]] = [open[i], open[m]]; i = m;
      }
    }
    return top;
  };
  const DIRS = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],
                [1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  let found = false, bestCell = [sxC, syC], bestH = Infinity;
  while (open.length) {
    const [, cx, cy] = heapPop();
    const h = Math.hypot(gxC - cx, gyC - cy);
    if (h < bestH) { bestH = h; bestCell = [cx, cy]; }
    if (cx === gxC && cy === gyC) { found = true; break; }
    const g = gScore.get(key(cx, cy)) ?? Infinity;
    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (!free(nx, ny)) continue;
      if (dx && dy && (!free(cx + dx, cy) || !free(cx, cy + dy))) continue;
      // adjacent cells both free is enough (20-unit step, footprint
      // already checked at both centers); LOS is for string-pulling.
      // Requiring LOS here falsely severed narrow bridge/plaza pinches.
      // clearance penalty: prefer cells not hugging a wall/edge, so
      // string-pulled paths do not scrape collision boundaries
      const hug = (!free(nx + 1, ny) || !free(nx - 1, ny) ||
                   !free(nx, ny + 1) || !free(nx, ny - 1)) ? 2.5 : 0;
      const ng = g + cost + hug;
      if (ng < (gScore.get(key(nx, ny)) ?? Infinity)) {
        gScore.set(key(nx, ny), ng);
        came.set(key(nx, ny), [cx, cy]);
        heapPush([ng + Math.hypot(gxC - nx, gyC - ny), nx, ny]);
      }
    }
  }
  // Unreachable goal (pinch point / snapped across a rail): walk to
  // the nearest reachable cell instead of beelining into the obstacle.
  // For NPC targets that still lands inside talk range.
  const endCell = found ? [gxC, gyC] : bestCell;
  const cells = [];
  let cur = endCell;
  while (cur) { cells.push(cur); cur = came.get(key(cur[0], cur[1])); }
  cells.reverse();
  const pts = cells.map(([cx, cy]) => { const [x, y] = center(cx, cy); return { x, y }; });
  if (found) pts.push(goal);
  const out = [];
  let ax = sx, ay = sy;
  for (let i = 0; i < pts.length; i++) {
    if (i === pts.length - 1 || !losClear(map, ax, ay, pts[i + 1].x, pts[i + 1].y, o)) {
      out.push(pts[i]); ax = pts[i].x; ay = pts[i].y;
    }
  }
  return out;
}
