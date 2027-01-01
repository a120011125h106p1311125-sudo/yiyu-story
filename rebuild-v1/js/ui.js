// Input: virtual joystick + keyboard + click-to-move. Pure-axis input stays
// pure-axis (snap within 22.5 degrees) so up/down never drifts in x.
export const input = { x: 0, y: 0, target: null };

export function snap(x, y) {
  const m = Math.hypot(x, y);
  if (m < 0.18) return [0, 0];
  const ax = Math.abs(x), ay = Math.abs(y);
  if (ax > ay * 2.414) return [Math.sign(x), 0];       // within 22.5° of horizontal
  if (ay > ax * 2.414) return [0, Math.sign(y)];       // within 22.5° of vertical
  return [x / m, y / m];
}

export function initInput(canvas, camera, onTapWorld) {
  const joy = document.getElementById("joy");
  const knob = document.getElementById("joyKnob");
  let joyId = null;
  const joyMove = (t) => {
    const r = joy.getBoundingClientRect();
    let dx = (t.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (t.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    knob.style.transform = `translate(calc(-50% + ${dx * 36}px), calc(-50% + ${dy * 36}px))`;
    [input.x, input.y] = snap(dx, dy);
    if (input.x || input.y) input.target = null;
  };
  joy.addEventListener("pointerdown", (e) => { joyId = e.pointerId; joy.setPointerCapture(joyId); joyMove(e); });
  joy.addEventListener("pointermove", (e) => { if (e.pointerId === joyId) joyMove(e); });
  const joyEnd = (e) => {
    if (e.pointerId !== joyId) return;
    joyId = null; input.x = input.y = 0;
    knob.style.transform = "translate(-50%,-50%)";
  };
  joy.addEventListener("pointerup", joyEnd);
  joy.addEventListener("pointercancel", joyEnd);

  const keys = new Set();
  const keyVec = () => {
    let x = (keys.has("right") ? 1 : 0) - (keys.has("left") ? 1 : 0);
    let y = (keys.has("down") ? 1 : 0) - (keys.has("up") ? 1 : 0);
    if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    input.x = x; input.y = y;
    if (x || y) input.target = null;
  };
  const KEYMAP = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
                   w: "up", s: "down", a: "left", d: "right" };
  addEventListener("keydown", (e) => { const k = KEYMAP[e.key]; if (k) { keys.add(k); keyVec(); e.preventDefault(); } });
  addEventListener("keyup", (e) => { const k = KEYMAP[e.key]; if (k) { keys.delete(k); keyVec(); } });

  canvas.addEventListener("pointerdown", (e) => {
    const [wx, wy] = camera.toWorld(e.clientX, e.clientY);
    input.target = { x: wx, y: wy };
    onTapWorld?.(wx, wy);
  });
}
