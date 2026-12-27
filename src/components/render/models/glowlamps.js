/** Необычные и служебные светильники: каскады, неон, ночники, подсветка мебели, ступеней и картин. */
import { ellipse } from "../geometry.js";

const TAU = Math.PI * 2;
const bulb = (k, at, r = 0.024) => k.ball("glow", at, [r, r * 1.2, r], { sides: 24, rows: 16 });
const canopy = (k, h, r = 0.06) => k.lathe("metal", [0, h - 0.03, 0], [[0, 0], [r, 0], [r, 0.03]], { sides: 48 });
const loop = (rx, rz, y, n = 64) => ellipse(rx, rz, n).map(([x, z]) => [x, y, z]);

/** Буквы лайтбокса: ломаные в клетке 1 × 1. */
const LETTERS = {
  Н: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], А: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.36], [0.8, 0.36]]], Ш: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0.5, 0], [0.5, 1]]],
  М: [[[0, 0], [0, 1]], [[0, 1], [0.5, 0.4]], [[0.5, 0.4], [1, 1]], [[1, 1], [1, 0]]],
  И: [[[0, 0], [0, 1]], [[0, 0], [1, 1]], [[1, 0], [1, 1]]], Й: [[[0, 0], [0, 1]], [[0, 0], [1, 1]], [[1, 0], [1, 1]], [[0.3, 1.2], [0.7, 1.2]]],
  Л: [[[0, 0], [0.35, 1], [1, 1], [1, 0]]], Ы: [[[0, 1], [0, 0], [0.55, 0], [0.55, 0.5], [0, 0.5]], [[1, 0], [1, 1]]],
  Д: [[[0, -0.16], [0, 0], [1, 0], [1, -0.16]], [[0.15, 0], [0.4, 1], [0.85, 1], [0.85, 0]]], О: [[[0.3, 0], [0, 0.3], [0, 0.7], [0.3, 1], [0.7, 1], [1, 0.7], [1, 0.3], [0.7, 0], [0.3, 0]]],
};
const LAMPS = {
  cascade(k, { w, h }, { n = 7 }) {
    canopy(k, h, w * 0.4);
    for (let i = 0; i < n; i++) {
      const [x, z] = [Math.cos(i * 2.4) * w * 0.36 * Math.sqrt(i / n), Math.sin(i * 2.4) * w * 0.36 * Math.sqrt(i / n)];
      const y = h * (0.06 + (0.6 * ((i * 3) % n)) / n);
      k.tube("cord", [[x, y + 0.1, z], [x, h - 0.03, z]], 0.0016, { sides: 6 });
      k.cyl("metal", [x, y + 0.05, z], 0.011, 0.06);
      k.lathe("shadeglass", [x, y - 0.02, z], [[0, 0], [0.03, 0.006], [0.042, 0.04], [0.03, 0.09], [0.013, 0.1]], { sides: 32 });
      bulb(k, [x, y + 0.036, z], 0.016);
    }
  },
  branch(k, { w, h }) {
    canopy(k, h);
    k.tube("metal", [[0, h * 0.34, 0], [0, h - 0.02, 0]], 0.007);
    for (let i = 0; i < 5; i++) k.at([0, h * (0.3 + i * 0.05), 0], () => {
      k.tube("metal", [[0, 0, 0], [w * 0.24, 0, 0], [w * 0.42, h * 0.1, 0]], 0.006);
      k.ball("shadeglass", [w * 0.42, h * 0.1 + 0.05, 0], 0.052, { sides: 36 });
      bulb(k, [w * 0.42, h * 0.1 + 0.05, 0], 0.018);
      k.cyl("metal", [w * 0.42, h * 0.1, 0], 0.011, 0.034);
    }, { ry: i * 72 });
  },
  wheel(k, { w, h }, { n = 8 }) {
    canopy(k, h);
    k.tube("legs", loop(w / 2 - 0.02, w / 2 - 0.02, h * 0.1), 0.02, { closed: true });
    for (let i = 0; i < 4; i++) k.at([0, 0, 0], () => k.tube("metal", [[w / 2 - 0.02, h * 0.12, 0], [0, h * 0.62, 0]], 0.004), { ry: i * 90 });
    k.tube("metal", [[0, h * 0.6, 0], [0, h - 0.03, 0]], 0.005);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      k.cyl("metal", [Math.cos(a) * (w / 2 - 0.02), h * 0.13, Math.sin(a) * (w / 2 - 0.02)], 0.013, 0.05);
      bulb(k, [Math.cos(a) * (w / 2 - 0.02), h * 0.13 + 0.074, Math.sin(a) * (w / 2 - 0.02)], 0.022);
    }
  },
  lantern(k, { w, h, d }, { hang }) {
    const top = hang ? h * 0.6 : h;
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("metal", [x * (w / 2 - 0.006), 0, z * (d / 2 - 0.006)], [0.012, top * 0.84, 0.012], 0.002);
    for (const y of [0, top * 0.82]) k.box("metal", [0, y, 0], [w, 0.014, d], 0.002);
    for (const z of [-1, 1]) k.box("glass", [0, 0.014, z * (d / 2 - 0.006)], [w - 0.024, top * 0.8, 0.003], 0);
    for (const x of [-1, 1]) k.box("glass", [x * (w / 2 - 0.006), 0.014, 0], [0.003, top * 0.8, d - 0.024], 0);
    k.lathe("metal", [0, top * 0.83, 0], [[w * 0.62, 0], [w * 0.2, top * 0.12], [0, top * 0.13]], { sides: 4, turn: [0, 45, 0] });
    if (hang) {
      k.tube("cord", [[0, top * 0.95, 0], [0, h, 0]], 0.0025);
      canopy(k, h, 0.05);
    }
    k.cyl("wax", [0, 0.014, 0], w * 0.18, top * 0.3, { sides: 32 });
    bulb(k, [0, top * 0.36, 0], 0.016);
  },
  spider(k, { w, h }, { n = 6 }) {
    canopy(k, h);
    for (let i = 0; i < n; i++) k.at([0, 0, 0], () => {
      k.tube("cord", [[0.02, h - 0.02, 0], [w * 0.2, h - 0.1, 0], [w * 0.42, h - 0.012, 0], [w * 0.44, h * 0.3, 0]], 0.0025, { sides: 6 });
      k.cyl("metal", [w * 0.44, h * 0.2, 0], 0.016, h * 0.1);
      bulb(k, [w * 0.44, h * 0.2 - 0.034, 0], 0.032);
    }, { ry: (i * 360) / n });
  },
  moon(k, { w, h }, { hang }) {
    const y = hang ? w / 2 : h - w / 2;
    k.ball("glow", [0, y, 0], w / 2, { sides: 56, rows: 40 });
    for (let i = 0; i < 16; i++) {
      const [a, b] = [i * 2.4, Math.asin(-0.85 + (1.7 * i) / 15)];
      const r = w * (0.05 + 0.03 * (i % 3));
      const q = Math.sqrt((w / 2) ** 2 - r * r) - r * 0.92;
      k.ball("shade", [Math.cos(a) * Math.cos(b) * q, y + Math.sin(b) * q, Math.sin(a) * Math.cos(b) * q], r, { sides: 20, rows: 14 });
    }
    if (hang) {
      k.tube("cord", [[0, w, 0], [0, h, 0]], 0.0016);
      canopy(k, h, 0.045);
    } else k.lathe("legs", [0, 0, 0], [[0, 0], [w * 0.26, 0], [w * 0.2, h - w + 0.01], [0, h - w + 0.01]], { sides: 40 });
  },
  tiffany(k, { w, h }) {
    k.lathe("metal", [0, 0, 0], [[0, 0], [w * 0.26, 0], [w * 0.22, 0.02], [0.014, 0.05], [0.02, h * 0.3], [0.01, h * 0.64], [0.01, h * 0.7 - 0.026]], { sides: 44 });
    for (let i = 0; i < 16; i++) k.at([0, h * 0.56, 0], () => k.sheet(["accent", "leaf", "wax", "pipeblue"][i % 4], [0, 0, 0], (u, v) => {
      const a = (v - 0.5) * (TAU / 16);
      const r = 0.03 + (w / 2 - 0.03) * Math.sin(u * 1.45);
      return [Math.sin(a) * r, h * 0.42 * (1 - u) ** 0.9, Math.cos(a) * r];
    }, 12, 4, [0.2, 0.1]), { ry: i * 22.5 });
    k.lathe("metal", [0, h * 0.975, 0], [[0.036, 0], [0.03, h * 0.01], [0, h * 0.018]], { sides: 32 });
    k.ball("metal", [0, h * 0.99, 0], 0.012);
    bulb(k, [0, h * 0.7, 0], 0.026);
  },
  night(k, { w, h, d }) {
    k.box("metal", [0, 0, 0], [w, h, d], Math.min(w, h, d) * 0.4, { steps: 6 });
    k.box("glow", [0, h * 0.2, d / 2 - 0.001], [w * 0.62, h * 0.6, 0.003], 0.001);
  },
  salt(k, { w, h }) {
    k.cyl("legs", [0, 0, 0], w * 0.44, 0.02, { sides: 40 });
    k.lathe("glow", [0, 0.02, 0], [[0, 0], [w * 0.42, 0.01], [w * 0.5, h * 0.3], [w * 0.38, h * 0.7], [w * 0.16, h * 0.94], [0, h * 0.97]], { sides: 7, smooth: false });
  },
  lava(k, { w, h }) {
    k.lathe("metal", [0, 0, 0], [[0, 0], [w * 0.5, 0], [w * 0.28, h * 0.24], [w * 0.38, h * 0.32]], { sides: 48 });
    k.lathe("shadeglass", [0, h * 0.3, 0], [[w * 0.38, 0], [w * 0.4, h * 0.1], [w * 0.22, h * 0.56]], { sides: 48 });
    for (let i = 0; i < 6; i++) k.ball("glow", [Math.sin(i * 2) * w * 0.08, h * (0.36 + i * 0.08), Math.cos(i * 2) * w * 0.08], [w * (0.14 - i * 0.012), w * 0.13, w * 0.12], { sides: 20, rows: 14 });
    k.lathe("metal", [0, h * 0.85, 0], [[w * 0.23, 0], [w * 0.12, h * 0.15], [0, h * 0.15]], { sides: 40 });
  },
  neon(k, { w, h, d }, { sign = "wave" }) {
    k.box("glass", [0, 0, -d * 0.3], [w, h, 0.006], 0.004);
    const paths = {
      wave: [Array.from({ length: 41 }, (_, i) => [(i / 40 - 0.5) * w * 0.86, h / 2 + Math.sin(i * 0.47) * h * 0.28])],
      heart: [Array.from({ length: 49 }, (_, i) => {
        const a = (i / 48) * TAU;
        return [Math.sin(a) ** 3 * w * 0.42, h * 0.54 + (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * h * 0.026];
      })],
      bolt: [[[w * 0.1, h * 0.92], [-w * 0.24, h * 0.46], [w * 0.06, h * 0.5], [-w * 0.1, h * 0.08], [w * 0.26, h * 0.6], [-w * 0.04, h * 0.56], [w * 0.1, h * 0.92]]],
      home: [[[-w * 0.36, h * 0.46], [0, h * 0.88], [w * 0.36, h * 0.46]], [[-w * 0.26, h * 0.52], [-w * 0.26, h * 0.12], [w * 0.26, h * 0.12], [w * 0.26, h * 0.52]]],
    }[sign];
    for (const path of paths) k.tube("glow", path.map(([x, y]) => [x, y, 0]), 0.007, { sides: 12 });
    // Прозрачные скобы держат трубку на стекле.
    for (const path of paths) for (let i = 0; i < 4; i++) {
      const [x, y] = path[Math.round(((i + 0.5) / 4) * (path.length - 1))];
      k.cyl("clearware", [x, y, -d * 0.3], 0.004, d * 0.3, { turn: [90, 0, 0] });
    }
    for (const x of [-1, 1]) for (const y of [0.06, 0.94]) k.cyl("metal", [x * w * 0.46, h * y, -d / 2], 0.006, d * 0.4, { turn: [90, 0, 0] });
  },
  lightbox(k, { w, h, d }) {
    k.box("metal", [0, 0, -0.003], [w, h, d - 0.006], 0.004);
    k.box("glow", [0, 0.012, d / 2 - 0.004], [w - 0.024, h - 0.024, 0.002], 0);
    for (const y of [0.34, 0.66]) k.box("metal", [0, h * y, d / 2], [w - 0.02, 0.005, 0.006], 0.001);
    ["НАШ", "МИЛЫЙ", "ДОМ"].forEach((word, row) => [...word].forEach((letter, i) => {
      const [x, y] = [(i - word.length / 2) * w * 0.16 + w * 0.022, h * (0.72 - row * 0.32)];
      for (const line of LETTERS[letter]) k.tube("black", line.map(([a, b]) => [x + a * w * 0.115, y + b * h * 0.19, d / 2 + 0.0005]), w * 0.008, { sides: 6 });
    }));
  },
  profile(k, { w, h, d }) {
    k.box("metal", [0, 0, -d * 0.15], [w, h, d * 0.7], Math.min(0.002, w * 0.1));
    if (w > h) k.box("glow", [0, h * 0.1, d * 0.2 + 0.001], [w - 0.004, h * 0.8, d * 0.28], 0.002, { steps: 3 });
    else k.box("glow", [0, 0.002, d * 0.2 + 0.001], [w * 0.8, h - 0.004, d * 0.28], 0.002, { steps: 3 });
  },
  step(k, { w, h, d }) {
    k.box("metal", [0, 0, 0], [w, h, d], 0.003);
    k.box("glow", [0, h * 0.18, d / 2 - 0.0006], [w * 0.8, h * 0.2, 0.002], 0.0005);
    k.at([0, h * 0.42, d / 2], () => k.box("metal", [0, 0, 0.004], [w * 0.86, 0.002, 0.014], 0.0005), { rx: 26 });
  },
  picturelight(k, { w, h, d }) {
    k.box("metal", [0, h * 0.2, -d / 2 + 0.006], [w * 0.3, h * 0.5, 0.012], 0.003);
    k.pipe("metal", [[0, h * 0.4, -d / 2 + 0.01], [0, h * 0.86, -d * 0.1], [0, h * 0.86, d * 0.36]], 0.006, 0.03);
    k.cyl("metal", [w / 2, h * 0.86, d * 0.36], 0.016, w, { turn: [0, 0, 90], sides: 32 });
    k.box("glow", [0, h * 0.86 - 0.017, d * 0.36], [w * 0.92, 0.004, 0.016], 0.001);
  },
  bulbs(k, { w, h, d }, { n }) {
    const count = n ?? Math.max(3, Math.round(Math.max(w, h) / 0.14));
    k.box("metal", [0, 0, -d * 0.36], [w, h, d * 0.28], 0.006);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count - 0.5;
      const at = w > h ? [t * w, h / 2, d * 0.1] : [0, h / 2 + t * h, d * 0.1];
      k.cyl("metal", [at[0], at[1], -d * 0.24], 0.018, d * 0.12, { turn: [90, 0, 0] });
      k.ball("glow", at, Math.min(0.036, d * 0.36), { sides: 32, rows: 22 });
    }
  },
  sealed(k, { w, h, d }) {
    const r = Math.min(w, d) / 2;
    k.box("metal", [0, h * 0.5, 0], [w, h * 0.5, d], Math.min(0.02, r * 0.3), { steps: 4 });
    k.box("glow", [0, 0, 0], [w * 0.9, h * 0.56, d * 0.86], Math.min(0.03, h * 0.25), { steps: 5 });
  },
  ringfloor(k, { w, h, d }) {
    k.lathe("metal", [0, 0, 0], [[0, 0], [d * 0.48, 0], [d * 0.46, 0.02], [0, 0.02]], { sides: 48 });
    const r = Math.min(w / 2, h * 0.42) - 0.01;
    k.tube("metal", ellipse(r, r, 80).map(([x, y]) => [x, h - r - 0.012 + y, 0]), 0.011, { closed: true });
    k.tube("glow", ellipse(r - 0.009, r - 0.009, 80).map(([x, y]) => [x, h - r - 0.012 + y, 0]), 0.007, { closed: true });
    k.tube("metal", [[0, 0.01, 0], [0, h - r * 2, 0]], 0.011);
  },
  corner(k, { w, h }) {
    k.lathe("metal", [0, 0, 0], [[0, 0], [w / 2, 0], [w / 2, 0.016], [0, 0.016]], { sides: 48 });
    k.box("metal", [0, 0.012, -0.006], [0.018, h - 0.012, 0.012], 0.001);
    k.box("glow", [0, 0.02, 0.003], [0.013, h - 0.026, 0.007], 0.002);
  },
  uplight(k, { w, h }) {
    k.lathe("metal", [0, 0, 0], [[0, 0], [w * 0.32, 0], [w * 0.5, h * 0.94], [w * 0.5, h], [w * 0.4, h * 0.96], [w * 0.2, h * 0.5]], { sides: 48 });
    k.cyl("glow", [0, h * 0.55, 0], w * 0.26, 0.004, { sides: 40 });
  },
  screenbar(k, { w, h, d }) {
    k.cyl("metal", [w / 2, h * 0.7, d * 0.2], 0.013, w, { turn: [0, 0, 90], sides: 32 });
    k.box("glow", [0, h * 0.7 - 0.0135, d * 0.24], [w * 0.92, 0.003, 0.012], 0.001);
    k.box("metal", [0, 0, -d * 0.1], [0.05, h * 0.7, d * 0.5], 0.006);
  },
  string(k, { w, h }, { n = 12 }) {
    const at = (t) => [(t - 0.5) * w, h * (0.55 + 0.42 * (2 * t - 1) ** 2), 0];
    k.tube("cord", Array.from({ length: 33 }, (_, i) => at(i / 32)), 0.0035, { sides: 8 });
    for (let i = 0; i < n; i++) {
      const [x, y] = at((i + 0.5) / n);
      k.cyl("dark", [x, y - 0.05, 0], 0.014, 0.05);
      bulb(k, [x, y - 0.08, 0], 0.026);
    }
  },
};
const POWER = { cascade: 1800, branch: 2200, wheel: 2400, lantern: 300, spider: 2600, moon: 260, tiffany: 500, night: 25, salt: 40, lava: 60, neon: 160, lightbox: 120, profile: 1200, step: 80, picturelight: 350,
  bulbs: 1500,
  sealed: 2000, ringfloor: 1600, corner: 1200, uplight: 700, screenbar: 400, string: 480 };
export function glowlamp(k, o, p) {
  LAMPS[p.kind](k, o, p);
  const low = ["cascade", "branch", "wheel", "spider", "sealed", "step", "picturelight", "screenbar"].includes(p.kind);
  const front = ["night", "neon", "lightbox", "profile", "bulbs"].includes(p.kind) ? o.d / 2 + 0.06 : 0;
  k.light([0, low ? -0.04 : o.h * 0.7, front], { power: p.lm ?? POWER[p.kind], kelvin: p.k ?? (p.kind === "salt" ? 2200 : 2900) });
}
