/** Дверная фурнитура: ручки, замки и петли. Полотно толщиной t стоит серединой в z = 0. */
const FACES = [-1, 1];
/** Диск, прилегающий к полотну: y — ось, z — сторона. */
const disc = (k, x, y, s, t, r, h, slot = "handle") => k.cyl(slot, [x, y, s > 0 ? t / 2 : -t / 2 - h], r, h, { turn: [90, 0, 0], bevel: Math.min(0.002, h / 3) });

const GRIPS = {
  round(k, { x, y, side, t }, s) {
    disc(k, x, y, s, t, 0.026, 0.008);
    k.pipe("handle", [[x, y, s * (t / 2 + 0.006)], [x, y, s * (t / 2 + 0.042)], [x + side * 0.115, y, s * (t / 2 + 0.042)]], 0.0088, 0.014);
  },
  square(k, { x, y, side, t }, s) {
    k.box("handle", [x, y - 0.026, s * (t / 2 + 0.004)], [0.052, 0.052, 0.008], 0.0015);
    k.box("handle", [x, y - 0.009, s * (t / 2 + 0.024)], [0.018, 0.018, 0.034], 0.0015);
    k.box("handle", [x + side * 0.052, y - 0.009, s * (t / 2 + 0.042)], [0.124, 0.018, 0.012], 0.002);
  },
  plate(k, at, s) {
    k.box("handle", [at.x, at.y - 0.17, s * (at.t / 2 + 0.003)], [0.042, 0.24, 0.006], 0.0025, { steps: 3 });
    k.pipe("handle", [[at.x, at.y, s * (at.t / 2 + 0.006)], [at.x, at.y, s * (at.t / 2 + 0.04)], [at.x + at.side * 0.11, at.y, s * (at.t / 2 + 0.04)]], 0.009, 0.014);
  },
  knob(k, { x, y, t }, s) {
    disc(k, x, y, s, t, 0.03, 0.007);
    disc(k, x, y, s, t, 0.011, 0.034);
    k.ball("handle", [x, y, s * (t / 2 + 0.047)], [0.027, 0.027, 0.02]);
  },
  bar: (k, at, s) => rod(k, at, s, 0.32),
  long: (k, at, s) => rod(k, at, s, Math.min(1.8, at.height - 0.3)),
  flush(k, { x, y, t }, s) {
    k.box("handle", [x, y - 0.08, s * (t / 2)], [0.05, 0.16, 0.004], 0.0015);
    k.box("dark", [x, y - 0.065, s * (t / 2 + 0.0012)], [0.03, 0.13, 0.003], 0.001);
  },
};
function rod(k, { x, y, t, height }, s, length) {
  const low = Math.min(Math.max(0.1, y - length / 2), height - length - 0.05);
  k.cyl("handle", [x, low, s * (t / 2 + 0.05)], 0.011, length, { bevel: 0.002 });
  for (const share of [0.12, 0.88]) disc(k, x, low + length * share, s, t, 0.007, 0.05);
}
const LOCKS = {
  key: (k, { x, y, t }, s) => {
    disc(k, x, y - 0.075, s, t, 0.0175, 0.006);
    k.box("dark", [x, y - 0.083, s * (t / 2 + 0.0062)], [0.003, 0.014, 0.0012], 0.0003);
  },
  bath(k, { x, y, t, flip }, s) {
    disc(k, x, y - 0.075, s, t, 0.0175, 0.006);
    if (s === flip) k.box("handle", [x, y - 0.088, s * (t / 2 + 0.014)], [0.007, 0.026, 0.018], 0.002);
    else k.box("dark", [x, y - 0.078, s * (t / 2 + 0.0062)], [0.012, 0.003, 0.0012], 0.0003);
  },
  smart(k, { x, y, t }, s) {
    k.box("dark", [x, y + 0.05, s * (t / 2 + 0.011)], [0.066, 0.15, 0.022], 0.008, { steps: 4 });
    k.box("glowblue", [x, y + 0.165, s * (t / 2 + 0.0224)], [0.03, 0.003, 0.0008], 0.0002);
  },
  latch: () => {},
};
/** Ручка с обеих сторон полотна, замок и защёлка на торце. */
export function buildLever(k, fit, at, latch = true) {
  for (const s of FACES) {
    GRIPS[fit.lever]?.(k, at, s);
    LOCKS[fit.lock](k, at, s);
  }
  if (fit.lever === "none" || !latch) return;
  const edge = at.x - at.side * 0.055;
  k.box("handle", [edge, at.y - 0.11, 0], [0.002, 0.2, 0.02], 0.0004);
  k.box("handle", [edge - at.side * 0.001, at.y - 0.008, 0], [0.004, 0.018, 0.012], 0.0008);
}

/** Вторая карта каждой петли — на стойке коробки. x — плоскость стойки, z — ось петли. */
export function hingePlates(k, { hinges: kind, hingeN: n }, { x, z, side, flip, base, height }) {
  if (kind !== "card" && kind !== "butterfly") return;
  for (let i = 0; i < n; i++) k.box("handle", [x - side * 0.0004, base + 0.17 + ((height - 0.44) * i) / (n - 1), z - flip * 0.016], [0.0014, 0.1, 0.03], 0.0004);
}
/** Петли на оси x, z: шарнир на створке и карты на торце. */
export function hinges(k, { hinges: kind, hingeN: n }, { x, z, side, flip, height, t }) {
  const places = Array.from({ length: n }, (_, i) => 0.22 + ((height - 0.44) * i) / (n - 1));
  for (const y of places) {
    if (kind === "hidden") {
      k.box("handle", [x - side * 0.0014, y - 0.055, z - flip * (t / 2)], [0.002, 0.11, Math.min(0.022, t * 0.6)], 0.0005);
      continue;
    }
    const high = kind === "screw" ? 0.05 : 0.1;
    k.cyl("handle", [x, y - high / 2, z], kind === "screw" ? 0.0065 : 0.0058, high, { sides: 20, bevel: 0.0012 });
    for (const end of [-1, 1]) k.ball("handle", [x, y + (end * high) / 2, z], [0.0052, 0.004, 0.0052]);
    if (kind === "screw") k.cyl("handle", [x - side * 0.004, y - 0.012, z - flip * 0.012], 0.003, 0.012, { turn: [90, 0, 0] });
    else k.box("handle", [x - side * 0.0014, y - high / 2, z - flip * 0.016], [0.0016, high, 0.03], 0.0005);
  }
}
