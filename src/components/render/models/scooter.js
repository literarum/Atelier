/** Электросамокаты: деки, вилки, подвеска, тормоза, свет, экран, сложенное положение. Едет в сторону +x. */
import { ellipse, roundedRect } from "../geometry.js";
import { run } from "./carcass.js";

const Z = { turn: [90, 0, 0] };
/** Колесо: покрышка с протектором, обод, спицы или литой диск, тормозной диск. */
function wheel(k, x, r, wide, p, front) {
  const rim = r * (p.tyre === "solid" ? 0.8 : 0.66);
  k.moves(run({ kind: "spin", axis: "z", speed: -7 }), [x, r, 0], () => {
    k.lathe("rubber", [0, 0, -wide / 2], [[rim, wide * 0.1], [r * 0.86, 0], [r * 0.96, wide * 0.14], [r, wide * 0.38], [r, wide * 0.62], [r * 0.96, wide * 0.86], [r * 0.86, wide], [rim, wide * 0.9], [rim,
      wide * 0.1]], { ...Z,
      sides: 72 });
    const lugs = p.tyre === "knobby" ? 30 : p.tyre === "solid" ? 0 : 44;
    for (let i = 0; i < lugs; i++) for (const s of [-1, 1]) k.at([0, 0, s * wide * (i % 2 ? 0.16 : 0.27)], () => k.box("rubber", [0, r * (p.tyre === "knobby" ? 0.94 : 0.98), 0], [r * (p.tyre === "knobby" ? 0.12 : 0.05),
      r * (p.tyre === "knobby" ? 0.06 : 0.02), wide * 0.24], 0.001), { rz: (i * 360) / lugs });
    if (p.tyre === "solid") for (let i = 0; i < 20; i++) k.at([0, 0, 0], () => k.cyl("dark", [0, r * 0.89, -wide * 0.505], r * 0.035, wide * 1.01, { ...Z, sides: 12 }), { rz: i * 18 });
    k.lathe("metal", [0, 0, -wide * 0.4], [[rim * 0.86, wide * 0.1], [rim, 0], [rim * 1.02, wide * 0.1], [rim * 1.02, wide * 0.7], [rim, wide * 0.8], [rim * 0.86, wide * 0.7], [rim * 0.86, wide * 0.1]], { ...Z,
      sides: 56 });
    // Мотор-колесо — глухой диск, второе — на спицах.
    if ((p.drive === "both") || (p.drive === "front" ? front : !front)) {
      k.lathe("steel", [0, 0, -wide * 0.36], [[0, 0], [rim * 0.4, 0], [rim * 0.86, wide * 0.12], [rim * 0.86, wide * 0.6], [rim * 0.4, wide * 0.72], [0, wide * 0.72]], { ...Z, sides: 48 });
      for (let i = 0; i < 6; i++) k.at([0, 0, wide * 0.36], () => k.cyl("dark", [0, rim * 0.6, -0.002], 0.0032, 0.003, { ...Z, sides: 6 }), { rz: i * 60 });
    } else {
      for (let i = 0; i < 5; i++) k.at([0, 0, 0], () => k.box("metal", [0, rim * 0.16, 0], [rim * 0.2, rim * 0.72, wide * 0.3], 0.003), { rz: i * 72 });
      k.cyl("metal", [0, 0, -wide * 0.36], rim * 0.24, wide * 0.72, { ...Z, sides: 32 });
    }
  });
  if (p.brake !== "none") {
    k.lathe("steel", [x, r, wide * 0.56], [[0.004, 0], [rim * 0.7, 0], [rim * 0.7, 0.0018], [0.004, 0.0018]], { ...Z, sides: 48 });
    k.box("accent", [x - rim * 0.66, r + rim * 0.1, wide * 0.6], [rim * 0.34, rim * 0.5, 0.018], 0.003);
  }
  k.cyl("steel", [x, r, -wide * 0.9], 0.0062, wide * 1.8, { ...Z, sides: 20 });
  for (const s of [-1, 1]) k.cyl("steel", [x, r, s * wide * 0.38 - 0.006], 0.016, 0.012, { ...Z, sides: 28 });
  for (const s of [-1, 1]) k.cyl("steel", [x, r, s * wide * 0.92 - 0.005], 0.0085, 0.01, { ...Z, sides: 6 });
}
/** Крыло колеса дугой. */
function guard(k, x, r, wide, from, to) {
  const n = 18;
  k.sheet("dark", [x, r, 0], (u, v) => {
    const a = ((from + (to - from) * u) * Math.PI) / 180;
    const q = r + 0.016 - 0.007 * Math.abs(v - 0.5) * 2;
    return [Math.cos(a) * q, Math.sin(a) * q, (v - 0.5) * wide * 1.3];
  }, n, 6, [0.2, wide]);
}
/** Пружина подвески с амортизатором между двумя точками. */
function spring(k, a, b, r) {
  const n = 90;
  const at = (t, q, w) => { const [dx, dy] = [b[0] - a[0], b[1] - a[1]]; const l = Math.hypot(dx, dy); return [a[0] + dx * t - (dy / l) * q, a[1] + dy * t + (dx / l) * q, a[2] + w]; };
  k.tube("steel", [a, b], r * 0.45, { sides: 16 });
  k.tube("accent", Array.from({ length: n + 1 }, (_, i) => at(0.14 + (0.72 * i) / n, Math.cos(i * 0.5) * r, Math.sin(i * 0.5) * r)), r * 0.17, { sides: 8 });
  for (const t of [0.12, 0.88]) k.ball("dark", at(t, 0, 0), [r * 1.05, r * 1.05, r * 1.05], { sides: 16, rows: 10 });
}

/** Опорные размеры: колёса, дека, просвет. */
function frameOf({ w, d }, p) {
  const r = (p.wheel ?? 0.254) / 2;
  const wide = p.tyre === "knobby" ? 0.09 : p.kids ? 0.034 : 0.058;
  const [xb, xf] = [-w / 2 + r, w / 2 - r];
  const deckY = Math.max(0.055, p.dual ? r * 1.05 : r * 0.62);
  const deckW = Math.min(d * 0.42, p.kids ? 0.13 : p.dual ? 0.25 : 0.18);
  const [d0, d1] = [xb + r * 1.12, xf - r * 1.55];
  const long = d1 - d0;
  const thick = p.kids ? 0.03 : p.dual ? 0.095 : 0.062;
  return { d, r, wide, xb, xf, deckY, deckW, d0, d1, long, thick };
}
function wheels(k, { d, r, wide, xb, xf }, p) {
  wheel(k, xb, r, wide, p, false);
  if (!p.three) wheel(k, xf, r, wide, p, true);
  else for (const s of [-1, 1]) k.at([0, 0, s * d * 0.24], () => wheel(k, xf, r, wide, { ...p, drive: "rear", brake: "none" }, true));
  if (p.three) { k.cyl("metal", [xf, r, -d * 0.24], 0.012, d * 0.48, { ...Z, sides: 20 }); k.tube("main", [[xf - r * 0.42, r * 2 + 0.05, 0], [xf, r, 0]], 0.019, { sides: 24 }); k.tube("main", [[xf, r, 0],
    [xf - r * 1.6, r * 0.62 + 0.02, 0]], 0.017, { sides: 24 }); }
}
function deck(k, { deckY, deckW, d0, d1, long, thick }, p) {
  // Дека: корпус с батареей, резиновое покрытие с рифлением, подсветка по борту, подножка.
  k.at([(d0 + d1) / 2, deckY, 0], () => {
    k.box("main", [0, 0, 0], [long, thick, deckW], Math.min(0.014, thick * 0.3), { steps: 4 });
    k.slab("dark", [0, thick, 0], roundedRect(long * 0.95, deckW * 0.9, 0.02), 0.0035, { r: 0.0012 });
    const ribs = Math.round((long * 0.88) / 0.014);
    if (p.grip === "dots") for (let i = 0; i < ribs; i++) for (let j = 0; j < 7; j++) k.cyl("rubber", [(-0.44 + (0.88 * i) / (ribs - 1)) * long, thick + 0.0032, (j / 6 - 0.5) * deckW * 0.72], 0.0026, 0.0014, {
      sides: 8 });
    else for (let i = 0; i < 9; i++) k.box("rubber", [0, thick + 0.0032, (i / 8 - 0.5) * deckW * 0.74], [long * 0.88, 0.0015, 0.004], 0.0005);
    if (p.glow) for (const s of [-1, 1]) k.box("glowblue", [0, 0.004, s * (deckW / 2 + 0.0006)], [long * 0.8, 0.006, 0.0022], 0.0005);
    for (const s of [-1, 1]) k.box("steel", [0, thick * 0.42, s * (deckW / 2 + 0.0002)], [long * 0.7, 0.003, 0.002], 0.0005);
    k.cyl("dark", [-long * 0.3, thick * 0.55, deckW / 2 - 0.002], 0.009, 0.005, { ...Z, sides: 20 });
  });
  k.moves({ kind: "turn", axis: "z", angle: 78 }, [d0 + long * 0.42, deckY + 0.008, deckW * 0.42], () => k.tube("steel", [[0, 0, 0], [0.012, -deckY + 0.002, 0.05]], 0.0055, { sides: 14 }));
}
function rearEnd(k, { r, wide, xb, deckY, deckW, d0, thick }, p) {
  // Задний узел: перья к оси, крыло-тормоз, красный фонарь, номер.
  for (const s of [-1, 1]) k.pipe("main", [[d0 + 0.02, deckY + thick * 0.5, s * deckW * 0.36], [d0 - r * 0.35, deckY + thick * 0.5, s * wide * 0.95], [xb, r, s * wide * 0.78]], p.dual ? 0.013 : 0.0095, 0.02, {
    sides: 18 });
  guard(k, xb, r, wide, 32, 168);
  // Крыло держат кронштейн от деки и две тяги к оси.
  k.pipe("dark", [[d0 + 0.015, deckY + thick * 0.8, 0], [xb + r * 1.02, r * 1.45, 0], [xb + (r + 0.012) * 0.82, r + (r + 0.012) * 0.57, 0]], 0.006, 0.01, { sides: 12 });
  for (const s of [-1, 1]) k.tube("steel", [[xb, r, s * wide * 0.8], [xb - (r + 0.009) * 0.94, r + (r + 0.009) * 0.34, s * wide * 0.62]], 0.0024, { sides: 10 });
  k.box("glowred", [xb - (r + 0.014) * 0.91, r + (r + 0.014) * 0.41 - 0.009, 0], [0.01, 0.018, wide * 0.8], 0.002);
  if (p.dual || p.spring) for (const s of p.dual ? [-1, 1] : [1]) spring(k, [xb + r * 0.2, r * 1.15, s * wide * 0.95], [d0 + 0.03, deckY + thick + 0.055, s * wide * 0.95], 0.017);
}
function neck(k, { r, wide, xf, deckY, d1, thick }, p) {
  // Шея и стойка руля. Складывается у основания: стойка ложится на деку и цепляется за крыло.
  const [nx, ny] = [d1 + 0.03, deckY + thick + 0.02];
  k.pipe("main", [[d1 - 0.05, deckY + thick * 0.55, 0], [nx, ny, 0], [xf - r * 0.42, r * 2 + 0.045, 0]], p.dual ? 0.034 : 0.026, 0.05, { sides: 28 });
  k.cyl("metal", [xf - r * 0.4, r * 2 + 0.01, 0], p.dual ? 0.03 : 0.024, 0.09, { sides: 32, bevel: 0.003 });
  if (!p.three) for (const s of [-1, 1]) {
    k.pipe("main", [[xf - r * 0.38, r * 2 + 0.03, s * wide * 0.4], [xf - r * 0.2, r * 1.8, s * wide * 0.86], [xf, r, s * wide * 0.86]], p.dual ? 0.013 : 0.011, 0.024, { sides: 18 });
    if (p.dual || p.spring) spring(k, [xf - r * 0.02, r * 1.12, s * wide * 1.16], [xf - r * 0.36, r * 2.05, s * wide * 1.16], 0.0145);
  }
  if (!p.three) guard(k, xf, r, wide, 28, 128);
}
/** Рукоять с рычагом тормоза; s — сторона. */
function grip(k, lean, y, half, s, mirrors) {
  k.cyl("rubber", [lean, y, s > 0 ? half - 0.115 : -half], 0.0158, 0.115, { ...Z, sides: 28 });
  for (let i = 0; i < 9; i++) k.tube("rubber", ellipse(0.0162, 0.0162, 24).map(([a, b]) => [lean + a, y + b, s * (half - 0.012 - i * 0.0115)]), 0.0011, { closed: true, sides: 6 });
  k.pipe("metal", [[lean + 0.012, y - 0.006, s * (half - 0.135)], [lean + 0.045, y - 0.012, s * (half - 0.12)], [lean + 0.05, y - 0.024, s * (half - 0.03)]], 0.0042, 0.012, { sides: 12 });
  if (mirrors) { k.pipe("dark", [[lean, y, s * half * 0.8], [lean + 0.01, y + 0.11, s * half * 0.92]], 0.0035, 0.01); k.at([lean + 0.01, y + 0.125, s * half * 0.95], () => k.slab("mirror", [0, 0, 0],
    roundedRect(0.055, 0.1, 0.02), 0.004, { r: 0.001 }), { rz: 90 }); }
}
function gauges(k, lean, top, half, big) {
  // Экран, курок, звонок, фара и трос тормоза.
  k.at([lean, top + 0.014, 0], () => {
    k.box("dark", [0, 0, 0], [0.06, 0.02, big ? 0.11 : 0.055], 0.007);
    k.box("screen", [-0.002, 0.0198, 0], [0.044, 0.0012, big ? 0.092 : 0.042], 0);
  }, { rz: 24 });
  k.box("dark", [lean + 0.024, top - 0.02, half - 0.15], [0.02, 0.026, 0.012], 0.004);
  k.lathe("metal", [lean, top + 0.012, -half + 0.16], [[0.016, 0], [0.0155, 0.007], [0.009, 0.0135], [0, 0.015]], { sides: 28 });
  k.lathe("dark", [lean * 0.85 + 0.018, top * 0.86, 0], [[0, 0], [0.02, 0], [0.024, 0.012], [0.024, 0.028], [0.021, 0.03]], { turn: [0, 0, -90], sides: 36 });
  k.cyl("glow", [lean * 0.85 + 0.0475, top * 0.86, 0], 0.0195, 0.002, { turn: [0, 0, -90], sides: 32 });
  k.curve("cord", [[lean + 0.03, top - 0.012, half * 0.5], [lean + 0.09, top - 0.08, half * 0.22], [lean + 0.05, top - 0.22, 0.012], [0.026, 0.12, 0.022]], 0.0024, { sides: 8 });
}
function basket(k, lean, top) {
  for (const t of [0.09, 0.165]) k.tube("metal", [[lean * 0.7, top * 0.62 + t, 0], [0.06 + lean * 0.7, top * 0.62 + t, 0]], 0.006, { sides: 12 });
  const q = roundedRect(0.24, 0.3, 0.04); for (const [t, s] of [[0, 0.82], [0.5, 0.92], [1, 1]]) k.tube("metal", q.map(([a, b]) => [0.17 + lean * 0.7 + a * s, top * 0.62 + t * 0.17, b * s]),
    0.003, { closed: true, sides: 8 }); q.forEach(([a, b], i) => i % 3 === 0 && k.tube("metal", [[0.17 + lean * 0.7 + a * 0.82, top * 0.62, b * 0.82], [0.17 + lean * 0.7 + a, top * 0.62 + 0.17, b]], 0.0018, {
      sides: 6 }));
}
/** Стойка руля от шарнира вверх. */
function stem(k, d, top, lean, p) {
  k.tube("main", [[0, 0, 0], [lean, top - 0.004, 0]], p.dual ? 0.026 : p.kids ? 0.015 : 0.0205, { sides: 32 });
  k.box("accent", [-0.004, 0.012, 0.024], [0.018, 0.075, 0.012], 0.004);
  const half = d / 2;
  k.tube("metal", [[lean, top, -half * 0.96], [lean, top, half * 0.96]], 0.0115, { sides: 24 });
  for (const s of [-1, 1]) grip(k, lean, top, half, s, p.mirrors);
  gauges(k, lean, top, half, p.screen === "big");
  if (p.bag) k.box("fabric", [lean * 0.55 + 0.075, top * 0.42, 0], [0.11, 0.24, 0.15], 0.03, { steps: 5 });
  if (p.basket) basket(k, lean, top);
}
function saddle(k, { deckY, d0, long, thick }) {
  const sx = d0 + long * 0.22;
  k.tube("metal", [[sx, deckY + thick, 0], [sx - 0.03, deckY + thick + 0.42, 0]], 0.0155, { sides: 24 });
  k.cyl("accent", [sx - 0.012, deckY + thick + 0.18, 0], 0.021, 0.03, { sides: 24 });
  for (const s of [-1, 1]) spring(k, [sx - 0.05, deckY + thick + 0.4, s * 0.045], [sx - 0.055, deckY + thick + 0.48, s * 0.05], 0.013);
  k.box("steel", [sx - 0.04, deckY + thick + 0.394, 0], [0.07, 0.012, 0.13], 0.003); k.box("steel", [sx - 0.05, deckY + thick + 0.474, 0], [0.12, 0.012, 0.14], 0.003);
  k.cushion("leather", [sx - 0.04, deckY + thick + 0.48, 0], [0.28, 0.07, 0.2], { r: 0.03, puff: [0.02, 0.012, 0.02] });
}
export function scooter(k, size, p) {
  const { d, h } = size;
  const base = frameOf(size, p);
  const { xf, r } = base;
  wheels(k, base, p);
  deck(k, base, p);
  rearEnd(k, base, p);
  neck(k, base, p);
  const [bx, by] = [xf - r * 0.4, r * 2 + 0.1];
  const top = h - by;
  const lean = -Math.min(0.12, top * 0.13);
  k.cyl("accent", [bx, by - 0.012, -0.03], 0.011, 0.06, { ...Z, sides: 20 });
  const reach = Math.hypot(top, lean);
  const down = (Math.asin(Math.min(1, (by - r * 2 - 0.05) / reach)) * 180) / Math.PI;
  const folded = 90 + (Math.atan2(lean, top) * 180) / Math.PI + down;
  const build = () => stem(k, d, top, lean, p);
  if (p.folded) k.at([bx, by, 0], build, { rz: folded });
  else k.moves({ kind: "turn", axis: "z", angle: folded }, [bx, by, 0], build);
  if (p.seat) saddle(k, base);
}
