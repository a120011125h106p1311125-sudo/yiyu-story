// World = the painted town image (2048x1152). Screen y is depth (z):
// moving up/down changes y only, left/right changes x only.
export const WORLD = { w: 2048, h: 1152 };
// Spawn / revive point is a safe zone: monsters never chase or hurt the
// player inside it, so standing at spawn can never get you killed.
export const SPAWN = { x: 1024, y: 905 };
export const SAFE_R = 240;
export const PORING_HOME = { x: 1420, y: 960 }; // 404 from spawn
export const AGGRO_R = 340;                      // < spawn distance
export function inSafeZone(x, y) {
  return Math.hypot(x - SPAWN.x, y - SPAWN.y) <= SAFE_R;
}
const BOUNDS = { x0: 110, x1: 1938, y0: 455, y1: 1095 };
const FOUNTAIN = { x: 1024, y: 655, rx: 345, ry: 158 };
const BLOCKS = [ // market stalls / benches / bridge rail approximations
  { x0: 90, y0: 470, x1: 430, y1: 640 },
  { x0: 1560, y0: 470, x1: 1900, y1: 650 },
  { x0: 1500, y0: 760, x1: 2048, y1: 1152 },
  { x0: 0, y0: 640, x1: 300, y1: 880 },
];

export function collide(e) {
  e.x = Math.min(BOUNDS.x1, Math.max(BOUNDS.x0, e.x));
  e.y = Math.min(BOUNDS.y1, Math.max(BOUNDS.y0, e.y));
  // fountain ellipse: push out along the shallower axis
  const dx = (e.x - FOUNTAIN.x) / FOUNTAIN.rx;
  const dy = (e.y - FOUNTAIN.y) / FOUNTAIN.ry;
  const d2 = dx * dx + dy * dy;
  if (d2 < 1 && d2 > 0.0001) {
    const d = Math.sqrt(d2);
    e.x = FOUNTAIN.x + (dx / d) * FOUNTAIN.rx;
    e.y = FOUNTAIN.y + (dy / d) * FOUNTAIN.ry;
  }
  for (const b of BLOCKS) {
    if (e.x > b.x0 && e.x < b.x1 && e.y > b.y0 && e.y < b.y1) {
      const push = [
        [e.x - b.x0, () => { e.x = b.x0; }], [b.x1 - e.x, () => { e.x = b.x1; }],
        [e.y - b.y0, () => { e.y = b.y0; }], [b.y1 - e.y, () => { e.y = b.y1; }],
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
