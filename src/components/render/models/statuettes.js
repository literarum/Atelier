/** Статуэтки настольные: сова, черепаха, лошадь, танцовщица, пара, камни, маяк, ананас, капля, книгодержатели. */
import { ellipse } from "../geometry.js";

const TAU = Math.PI * 2;
const m = "main";

export const STATUETTES = {
  owl(k, { w, h, d }) {
    k.lathe(m, [0, 0, 0], [[0, 0], [w * 0.3, 0], [w * 0.42, h * 0.12], [w * 0.46, h * 0.4], [w * 0.4, h * 0.64], [w * 0.41, h * 0.78], [w * 0.32, h * 0.92], [0, h * 0.96]], { sides: 56, sz: (d / w) * 0.95, smooth: 5 });
    for (const s of [-1, 1]) {
      k.at([s * w * 0.27, h * 0.86, 0], () => k.lathe(m, [0, 0, 0], [[w * 0.1, 0], [0, h * 0.15]], { sides: 20 }), { rz: -s * 16 });
      k.ball("ivory", [s * w * 0.17, h * 0.74, d * 0.33], [w * 0.15, w * 0.15, d * 0.08]); k.ball("dark", [s * w * 0.16, h * 0.74, d * 0.4], [w * 0.07, w * 0.07, d * 0.03]);
      for (let i = 0; i < 4; i++) k.at([s * w * 0.4, h * (0.52 - i * 0.09), d * 0.05], () => k.ball(m, [0, 0, 0], [w * 0.09, h * 0.12, d * 0.3]), { rz: s * 10 });
      for (let i = -1; i <= 1; i++) k.ball("metal", [s * w * 0.14 + i * w * 0.06, h * 0.02, d * 0.37], [w * 0.03, h * 0.022, d * 0.1]);
    }
    k.at([0, h * 0.69, d * 0.43], () => k.lathe("metal", [0, 0, 0], [[w * 0.05, 0], [0, w * 0.16]], { sides: 16 }), { rx: 160 });
    for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - (row % 2); i++) k.ball(m, [(i - (4 - (row % 2)) / 2) * w * 0.13, h * (0.22 + row * 0.09), d * 0.415], [w * 0.07, h * 0.045, d * 0.05], { sides: 18,
      rows: 10 });
  },
  turtle(k, { w, h, d }) {
    k.ball(m, [0, h * 0.42, 0], [w * 0.38, h * 0.55, d * 0.42], { from: 0.4, to: 1 }); k.lathe("legs", [0, h * 0.3, 0], [[w * 0.3, 0], [w * 0.4, h * 0.04], [w * 0.41, h * 0.1], [w * 0.36, h * 0.16]], {
      sides: 56, sz: d / w * 1.08 });
    for (const [r, y, n] of [[0.0, 0.93, 1], [0.2, 0.86, 6], [0.32, 0.66, 10]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; k.ball("accent", [Math.cos(a) * w * r, h * y, Math.sin(a) * d * r * 1.1],
      [w * 0.075, h * 0.06, d * 0.085], { sides: 6, rows: 6 }); }
    for (const s of [-1, 1]) for (const z of [-1, 1]) k.at([s * w * 0.33, h * 0.14, z * d * 0.26], () => k.ball("legs", [0, 0, 0], [w * 0.15, h * 0.14, d * 0.09]), { ry: -s * z * 30 });
    k.ball("legs", [0, h * 0.44, d * 0.46], [w * 0.13, h * 0.18, d * 0.13]); k.curve("legs", [[0, h * 0.28, d * 0.3], [0, h * 0.34, d * 0.4], [0, h * 0.42, d * 0.45]], w * 0.08);
    for (const s of [-1, 1]) k.ball("dark", [s * w * 0.09, h * 0.5, d * 0.54], 0.0026);
  },
  horse(k, { w, h, d }) {
    k.ball(m, [0, h * 0.5, 0], [w * 0.3, h * 0.145, d * 0.26]); k.ball(m, [0, h * 0.52, d * 0.18], [w * 0.27, h * 0.14, d * 0.13]); k.ball(m, [0, h * 0.53, -d * 0.19], [w * 0.3, h * 0.145, d * 0.13]);
    k.curve(m, [[0, h * 0.54, d * 0.2], [0, h * 0.7, d * 0.29], [0, h * 0.86, d * 0.31]], (t) => w * (0.26 - t * 0.12), { sides: 28 });
    k.at([0, h * 0.87, d * 0.35], () => k.lathe(m, [0, 0, 0], [[0, 0], [w * 0.13, h * 0.01], [w * 0.15, h * 0.05], [w * 0.1, h * 0.14], [w * 0.09, h * 0.18], [0, h * 0.2]], { sides: 32, smooth: 3 }), { rx: 124 });
    for (const s of [-1, 1]) {
      k.lathe(m, [s * w * 0.07, h * 0.86, d * 0.315], [[w * 0.045, 0], [0, h * 0.075]], { sides: 12 });
      k.curve(m, [[s * w * 0.16, h * 0.46, d * 0.2], [s * w * 0.17, h * 0.26, d * (s > 0 ? 0.3 : 0.21)], [s * w * 0.17, h * (s > 0 ? 0.13 : 0.02), d * (s > 0 ? 0.24 : 0.2)]], (t) => w * (0.11 - t * 0.055), {
        sides: 18 });
      k.curve(m, [[s * w * 0.18, h * 0.48, -d * 0.2], [s * w * 0.18, h * 0.25, -d * 0.18], [s * w * 0.18, h * 0.15, -d * 0.25], [s * w * 0.18, h * 0.02, -d * 0.22]], (t) => w * (0.14 - t * 0.085), { sides: 18 });
    }
    k.curve("legs", [[0, h * 0.95, d * 0.28], [0, h * 0.82, d * 0.17], [0, h * 0.66, d * 0.13]], (t) => w * (0.05 + t * 0.03), { flat: 0.6, sides: 14 });
    k.curve("legs", [[0, h * 0.58, -d * 0.3], [0, h * 0.5, -d * 0.42], [0, h * 0.26, -d * 0.44]], (t) => w * (0.05 + Math.sin(t * 2.6) * 0.06), { sides: 16 });
    k.box("metal", [0, 0, 0], [w * 0.9, h * 0.025, d * 0.72], 0.002);
  },
  /** Танцовщица: вытянутый силуэт с юбкой колоколом. */
  dancer(k, { w, h, d }) {
    k.lathe("metal", [0, 0, 0], [[0, 0], [w * 0.3, 0], [w * 0.3, h * 0.02], [0, h * 0.024]], { sides: 48 });
    k.curve(m, [[0, h * 0.02, 0], [w * 0.01, h * 0.24, 0], [0, h * 0.46, 0]], (t) => w * (0.022 + t * 0.05), { sides: 20 });
    k.curve(m, [[0, h * 0.44, 0], [w * 0.12, h * 0.32, -d * 0.06], [w * 0.02, h * 0.23, d * 0.04]], (t) => w * (0.07 - t * 0.045), { sides: 18 });
    k.sheet("accent", [0, h * 0.5, 0], (u, v) => { const a = v * TAU; const r = 0.07 + u * 0.4; return [Math.cos(a) * w * r, -u * h * 0.05 - Math.cos(a * 9) * u * h * 0.014, Math.sin(a) * d * r]; }, 16, 120,
      [w * 0.5, w * 3]);
    k.lathe(m, [0, h * 0.47, 0], [[0, 0], [w * 0.1, h * 0.01], [w * 0.075, h * 0.08], [w * 0.1, h * 0.16], [w * 0.09, h * 0.2], [w * 0.03, h * 0.225], [w * 0.028, h * 0.26]], { sides: 36, sz: 0.7, smooth: 4 });
    k.ball(m, [0, h * 0.765, 0], [w * 0.06, h * 0.046, w * 0.065]); k.ball("legs", [0, h * 0.805, -w * 0.03], [w * 0.035, h * 0.02, w * 0.035]);
    for (const s of [-1, 1]) k.curve(m, [[s * w * 0.09, h * 0.66, 0], [s * w * 0.26, h * 0.74, 0], [s * w * 0.24, h * 0.88, 0], [s * w * 0.04, h * 0.98, 0]], (t) => w * (0.028 - t * 0.014), { sides: 14 });
  },
  /** Двое, обнявшись: гладкие вытянутые фигуры. */
  couple(k, { w, h, d }) {
    for (const [s, tall, slot] of [[-1, 1, m], [1, 0.92, "accent"]]) {
      k.curve(slot, [[s * w * 0.2, 0, 0], [s * w * 0.28, h * 0.22 * tall, 0], [s * w * 0.17, h * 0.55 * tall, 0], [s * w * 0.11, h * 0.76 * tall, 0]], (t) => w * (0.14 + 0.06 * Math.sin(t * 4.2) - t * 0.075), {
        sides: 32 });
      k.ball(slot, [s * w * 0.12, h * 0.855 * tall, 0], [w * 0.12, h * 0.09, d * 0.3]);
      k.curve(slot, [[s * w * 0.2, h * 0.68 * tall, d * 0.05], [s * w * 0.12, h * 0.56 * tall, d * 0.36], [-s * w * 0.18, h * 0.5 * tall, d * 0.32]], (t) => w * (0.055 - t * 0.02), { sides: 16 });
    }
    k.box("legs", [0, 0, 0], [w * 0.95, h * 0.03, d * 0.9], 0.002);
  },
  stones(k, { w, h, d }) {
    let y = 0;
    [[0.48, 0.2], [0.4, 0.17], [0.33, 0.19], [0.24, 0.15], [0.17, 0.16], [0.1, 0.13]].forEach(([r, t], i) => {
      k.at([Math.sin(i * 2.3) * w * 0.03, y + (h * t) / 2, 0], () => k.ball([m, "accent", "legs"][i % 3], [0, 0, 0], [w * r, (h * t) / 2, d * r * 0.9]), { ry: i * 47 });
      y += h * t * 0.985;
    });
  },
  lighthouse(k, { w, h }) {
    k.lathe("legs", [0, 0, 0], [[0, 0], [w * 0.5, 0], [w * 0.46, h * 0.05], [w * 0.3, h * 0.08]], { sides: 9 });
    for (let i = 0; i < 6; i++) { const r = (t) => w * (0.27 - t * 0.11); k.lathe(i % 2 ? "accent" : m, [0, h * (0.07 + i * 0.1), 0], [[r(i / 6), 0], [r((i + 1) / 6), h * 0.1]], { sides: 48 }); }
    k.cyl("dark", [0, h * 0.67, 0], w * 0.24, h * 0.02, { sides: 48 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; k.cyl("metal", [Math.cos(a) * w * 0.22, h * 0.69, Math.sin(a) * w * 0.22], 0.0012,
      h * 0.055, { sides: 8 }); }
    k.tube("metal", ellipse(w * 0.22, w * 0.22, 48).map(([a, b]) => [a, h * 0.745, b]), 0.0016, { closed: true, sides: 8 });
    k.cyl("glow", [0, h * 0.69, 0], w * 0.08, h * 0.13, { sides: 32 }); k.cyl("clearware", [0, h * 0.69, 0], w * 0.135, h * 0.14, { sides: 40 });
    k.lathe("accent", [0, h * 0.83, 0], [[0, 0], [w * 0.18, 0], [w * 0.17, h * 0.02], [w * 0.05, h * 0.12], [0.003, h * 0.13], [0.002, h * 0.17], [0, h * 0.17]], { sides: 40 });
    k.box("dark", [0, h * 0.075, w * 0.262], [w * 0.1, h * 0.075, 0.004], 0.001); for (const y of [0.3, 0.5]) k.box("dark", [0, h * y, w * (0.262 - y * 0.18)], [w * 0.055, h * 0.035, 0.006], 0.001);
  },
  pineapple(k, { w, h }) {
    const body = h * 0.62;
    const at = (t) => w * 0.44 * Math.sin(Math.PI * (0.12 + t * 0.8)) ** 0.7;
    k.lathe(m, [0, 0, 0], [[0, 0], ...Array.from({ length: 13 }, (_, i) => [at(i / 12) * 0.95, (body * i) / 12]), [0, body]], { sides: 48, smooth: 2 });
    for (let row = 0; row < 10; row++) for (let i = 0; i < 12; i++) { const t = (row + 0.6) / 10.4; const a = ((i + (row % 2) / 2) / 12) * TAU; k.at([Math.cos(a) * at(t) * 0.94, body * t,
      Math.sin(a) * at(t) * 0.94], () => k.ball(m, [0, 0, 0], [at(t) * 0.25, body * 0.055,
      w * 0.05], { sides: 4, rows: 4 }), { ry: 90 - (a * 180) / Math.PI }); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4; const q = 1 - i / 26; k.at([0, body * 0.96, 0], () => k.sheet("accent", [0, 0, 0], (u, v) => [(v - 0.5) * w * 0.17 * (1 - u) ** 0.6,
      u * h * (0.4 - q * 0.17), w * 0.04 + (u * (0.1 + q * 0.3) + u * u * q * 0.14) * w - Math.abs(v - 0.5) * 0.004], 10, 4,
      [h * 0.3, w * 0.15]), { ry: (a * 180) / Math.PI }); }
  },
  drop(k, { w, h, d }) {
    k.box("legs", [0, 0, 0], [w * 0.5, h * 0.05, d], 0.003);
    k.tube(m, Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * TAU; const lift = (1 + Math.cos(a)) / 2; return [Math.sin(a) * w * 0.4 * (1 - lift ** 1.5 * 0.92), h * (0.09 + 0.86 * lift), 0]; }),
      (t) => Math.min(w, d) * (0.1 + 0.09 * Math.sin(Math.PI * t) ** 2), { closed: true, sides: 28 });
    k.ball("metal", [0, h * 0.215, 0], w * 0.13);
  },
  /** Держатели для книг с книгами между ними. */
  bookends(k, { w, h, d }) {
    for (const s of [-1, 1]) {
      k.box("legs", [s * (w / 2 - 0.008), 0, 0], [0.016, h * 0.8, d], 0.002); k.box("legs", [s * (w / 2 - 0.05), 0, 0], [0.09, 0.012, d], 0.002);
      k.ball(m, [s * (w / 2 - 0.052), 0.012 + h * 0.23, 0], h * 0.23, { sides: 48 });
    }
    const from = -w / 2 + 0.056 + h * 0.23; const room = -from * 2;
    for (let n = Math.max(1, Math.floor(room / 0.026)), i = 0; i < n; i++) {
      const tall = h * (0.82 + 0.18 * ((i * 0.618) % 1)); const t = room / n; const x = from + t * (i + 0.5); k.box(["accent", "ivory", "pipeblue", "metal", "leaf"][i % 5], [x, 0.0005, 0], [t * 0.94, tall, d * 0.92],
      0.0015); k.box("paper", [x, 0.003, -0.002], [t * 0.7, tall - 0.004, d * 0.92 + 0.0008], 0); }
  },
};
