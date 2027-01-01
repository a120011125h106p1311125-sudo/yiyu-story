// World = painted map image (2048x1152). Screen y is depth (z):
// moving up/down changes y only, left/right changes x only.
export const WORLD = { w: 2048, h: 1152 };
export const AGGRO_R = 340;
export const DROP_LABEL_R = 280; // rare-drop label shows only within this

// Map names are original (similar feel, not RO names) per owner decision.
export const MAPS = {
  town: {
    id: "town", name: "洛德拉城", img: "town.webp",
    bounds: { x0: 110, x1: 1938, y0: 455, y1: 1095 },
    fountain: { x: 1024, y: 655, rx: 345, ry: 158 },
    blocks: [
      { x0: 90, y0: 470, x1: 430, y1: 640 },
      { x0: 1560, y0: 470, x1: 1900, y1: 650 },
      { x0: 1500, y0: 760, x1: 2048, y1: 1152 },
      { x0: 0, y0: 640, x1: 300, y1: 880 },
    ],
    spawn: { x: 1024, y: 905 },
    safe: { x: 1024, y: 905, r: 240 },
    portal: { x: 1024, y: 1065, r: 68, to: "field", arrive: { x: 1024, y: 450 } },
    npcs: [
      { key: "town:guard", type: "guard", name: "洛德拉守衛", x: 720, y: 820 },
      { key: "town:resident", type: "resident", name: "居民小葵", x: 1330, y: 860 },
    ],
    monsters: [
      { key: "town:poring1", type: "poring", x: 1420, y: 960 },
    ],
  },
  field: {
    id: "field", name: "洛德拉南郊", img: "field.webp",
    bounds: { x0: 110, x1: 1938, y0: 270, y1: 1095 },
    fountain: null,
    blocks: [
      { x0: 1400, y0: 560, x1: 2048, y1: 880 },
      { x0: 560, y0: 300, x1: 760, y1: 430 },
      { x0: 1280, y0: 300, x1: 1480, y1: 420 },
      { x0: 90, y0: 380, x1: 330, y1: 560 },
      { x0: 1760, y0: 300, x1: 2048, y1: 520 },
    ],
    spawn: { x: 1024, y: 450 },
    safe: { x: 1024, y: 450, r: 240 },
    portal: { x: 1024, y: 325, r: 68, to: "town", arrive: { x: 1024, y: 955 } },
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

// Monster sheets: cells 256x192 foot 175 displayH 96 (scale 0.5).
// headOffs = bodyTopWorld - 8 per frame (measured frame h x 0.5), so the
// HP-bar bottom sits a fixed 4 world units above the body top.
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
export const NPC_TYPES = { guard: { img: "guard.webp" }, resident: { img: "resident.webp" } };

export const SPAWN = MAPS.town.spawn;
export const SAFE_R = MAPS.town.safe.r;
export const PORING_HOME = { x: 1420, y: 960 };

export function inSafeZone(x, y, map = MAPS.town) {
  return Math.hypot(x - map.safe.x, y - map.safe.y) <= map.safe.r;
}
export function dropLabelVisible(dist) { return dist <= DROP_LABEL_R; }
export function portalAt(map, x, y) {
  const p = map.portal;
  return Math.hypot(x - p.x, y - p.y) <= p.r ? p : null;
}

export function collide(e, map = MAPS.town) {
  const b = map.bounds;
  e.x = Math.min(b.x1, Math.max(b.x0, e.x));
  e.y = Math.min(b.y1, Math.max(b.y0, e.y));
  const f = map.fountain;
  if (f) {
    const dx = (e.x - f.x) / f.rx, dy = (e.y - f.y) / f.ry;
    const d2 = dx * dx + dy * dy;
    if (d2 < 1 && d2 > 0.0001) {
      const d = Math.sqrt(d2);
      e.x = f.x + (dx / d) * f.rx;
      e.y = f.y + (dy / d) * f.ry;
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
    x: 1024, y: 700, scale: 1, vw: 1280, vh: 720,
    resize(w, h) {
      this.vw = w; this.vh = h;
      this.scale = Math.max(w / 1280, h / 720);
    },
    follow(e) {
      const hw = this.vw / this.scale / 2, hh = this.vh / this.scale / 2;
      this.x = WORLD.w <= hw * 2 ? WORLD.w / 2 : Math.min(WORLD.w - hw, Math.max(hw, e.x));
      this.y = WORLD.h <= hh * 2 ? WORLD.h / 2 : Math.min(WORLD.h - hh, Math.max(hh, e.y));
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
