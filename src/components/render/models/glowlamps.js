/** Необычные и служебные светильники: каскады, неон, ночники, подсветка мебели, ступеней и картин. */
import { bulb } from "./lampparts.js";
import { ellipse } from "../geometry.js";

const TAU = Math.PI * 2;
const canopy = (k, h, r = 0.06) => k.lathe("metal", [0, h - 0.03, 0], [[0, 0], [r, 0], [r, 0.03]], { sides: 48 });
const loop = (rx, rz, y, n = 64) => ellipse(rx, rz, n).map(([x, z]) => [x, y, z]);

const DROPS = {
  tulip: [[0, 0], [0.03, 0.006], [0.042, 0.04], [0.03, 0.09], [0.013, 0.1]],
  ball: [[0, 0], [0.026, 0.006], [0.045, 0.028], [0.05, 0.052], [0.044, 0.077], [0.026, 0.096], [0.013, 0.1]],
  tube: [[0, 0], [0.032, 0], [0.034, 0.003], [0.034, 0.096], [0.013, 0.1]],
  cone: [[0, 0], [0.05, 0.002], [0.052, 0.006], [0.013, 0.1]],
};
/** Буквы лайтбокса: ломаные в клетке 1 × 1. */
const LETTERS = {
  Н: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], А: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.36], [0.8, 0.36]]], Ш: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0.5, 0], [0.5, 1]]],
  М: [[[0, 0], [0, 1]], [[0, 1], [0.5, 0.4]], [[0.5, 0.4], [1, 1]], [[1, 1], [1, 0]]],
  И: [[[0, 0], [0, 1]], [[0, 0], [1, 1]], [[1, 0], [1, 1]]], Й: [[[0, 0], [0, 1]], [[0, 0], [1, 1]], [[1, 0], [1, 1]], [[0.3, 1.2], [0.7, 1.2]]],
  Л: [[[0, 0], [0.35, 1], [1, 1], [1, 0]]], Ы: [[[0, 1], [0, 0], [0.55, 0], [0.55, 0.5], [0, 0.5]], [[1, 0], [1, 1]]],
  Д: [[[0, -0.16], [0, 0], [1, 0], [1, -0.16]], [[0.15, 0], [0.4, 1], [0.85, 1], [0.85, 0]]], П: [[[0, 0], [0, 1], [1, 1], [1, 0]]], Р: [[[0, 0], [0, 1], [0.8, 1], [1, 0.85], [1, 0.6], [0.8, 0.45], [0, 0.45]]],
    Т: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  Е: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.8, 0.5]]], В: [[[0, 0.52], [0.8, 0.52], [0.9, 0.64], [0.9, 0.88], [0.8, 1], [0, 1], [0, 0], [0.85, 0], [1, 0.14], [1, 0.4], [0.8, 0.52]]],
  О: [[[0.3, 0], [0, 0.3], [0, 0.7], [0.3, 1], [0.7, 1], [1, 0.7], [1, 0.3], [0.7, 0], [0.3, 0]]],
};
const WORDS = { home: ["НАШ", "МИЛЫЙ", "ДОМ"], mir: ["ДОМ", "МИЛЫЙ", "ДОМ"], hello: ["", "ПРИВЕТ"], none: [] };
/** Плафоны открытых ламп: профиль вокруг лампы радиуса r, край смотрит вниз. */
const HOODS = {
  cone: [[2.1, -0.9], [0.5, 1.6], [0.34, 1.6], [1.95, -0.9], [2.1, -0.9]],
  bell: [[2, -1], [1.7, 0], [1.3, 0.9], [0.5, 1.6], [0.34, 1.6], [1.15, 0.85], [1.55, 0], [1.88, -1], [2, -1]],
};
const hood = (k, at, r, form) => HOODS[form] && k.lathe("metal", at, HOODS[form].map(([a, b]) => [a * r, b * r]), { sides: 40 });
/** Датчик движения: матовая линза на ободке, смотрит вперёд (или вниз). */
const sensorEye = (k, at, r, down = false) => k.at(at, () => {
  k.cyl("dark", [0, -0.001, 0], r, 0.003, { sides: 24 });
  k.ball("opal", [0, 0.002, 0], [r * 0.8, r * 0.5, r * 0.8], { sides: 20, rows: 12 });
}, { rx: down ? 180 : 90 });
const LAMPS = {
  cascade(k, { w, h }, { n = 7, drop = "tulip" }) {
    canopy(k, h, w * 0.4);
    for (let i = 0; i < n; i++) {
      const [x, z] = [Math.cos(i * 2.4) * w * 0.36 * Math.sqrt(i / n), Math.sin(i * 2.4) * w * 0.36 * Math.sqrt(i / n)];
      const y = h * (0.06 + (0.6 * ((i * 3) % n)) / n);
      k.tube("cord", [[x, y + 0.1, z], [x, h - 0.03, z]], 0.0016, { sides: 6 });
      k.cyl("metal", [x, y + 0.05, z], 0.011, 0.06);
      k.lathe("shadeglass", [x, y - 0.02, z], DROPS[drop], { sides: drop === "tube" ? 40 : 32 });
      bulb(k, [x, y + 0.036, z], 0.016);
    }
  },
  branch(k, { w, h }, { n = 5, drop = "ball", leaves }) {
    canopy(k, h);
    k.tube("metal", [[0, h * 0.285, 0], [0, h - 0.02, 0]], 0.007);
    for (let i = 0; i < n; i++) k.at([0, h * (0.3 + (i * 0.25) / n), 0], () => {
      k.tube("metal", [[0, 0, 0], [w * 0.24, 0, 0], [w * 0.42, h * 0.1, 0]], 0.006);
      if (drop === "ball") k.ball("shadeglass", [w * 0.42, h * 0.1 + 0.05, 0], 0.052, { sides: 36 });
      if (drop === "cup") k.lathe("shadeglass", [w * 0.42, h * 0.1 + 0.014, 0], [[0.008, 0], [0.034, 0.006], [0.05, 0.03], [0.056, 0.07], [0.053, 0.07], [0.046, 0.032], [0.032, 0.01], [0.008, 0.004]], { sides: 40 });
      if (leaves) for (const [t, side] of [[0.5, 1], [0.72, -1]]) k.at([w * (0.24 + (t - 0.5) * 0.36), h * (t - 0.5) * 0.2, 0], () => k.ball("metal", [0, 0.004, 0.026], [0.011, 0.003, 0.03], { sides: 16,
        rows: 10 }), { ry: side > 0 ? 40 : 140 });
      bulb(k, [w * 0.42, h * 0.1 + 0.05, 0], 0.018);
      k.cyl("metal", [w * 0.42, h * 0.1, 0], 0.011, 0.034);
    }, { ry: (i * 360) / n });
  },
  wheel(k, { w, h }, { n = 8, candles, second }) {
    canopy(k, h);
    k.tube("legs", loop(w / 2 - 0.02, w / 2 - 0.02, h * 0.1), 0.02, { closed: true });
    for (let i = 0; i < 4; i++) k.at([0, 0, 0], () => k.tube("metal", [[w / 2 - 0.02, h * 0.12, 0], [0, h * 0.62, 0]], 0.004), { ry: i * 90 });
    k.tube("metal", [[0, h * 0.6, 0], [0, h - 0.03, 0]], 0.005);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const [x, z] = [Math.cos(a) * (w / 2 - 0.02), Math.sin(a) * (w / 2 - 0.02)];
      k.cyl("metal", [x, h * 0.13, z], candles ? 0.021 : 0.013, candles ? 0.008 : 0.05);
      if (candles) k.cyl("wax", [x, h * 0.13 + 0.006, z], 0.0125, 0.06, { sides: 24 });
      bulb(k, [x, h * 0.13 + (candles ? 0.09 : 0.074), z], candles ? 0.017 : 0.022, candles ? { type: "candle", up: true } : {});
    }
    if (second) {
      const r = (w / 2 - 0.02) * 0.56;
      k.tube("legs", loop(r, r, h * 0.344), 0.015, { closed: true });
      for (let i = 0; i < 4; i++) {
        const a = ((i + 0.5) / 4) * TAU;
        k.cyl("metal", [Math.cos(a) * r, h * 0.344 + 0.01, Math.sin(a) * r], 0.012, 0.04);
        bulb(k, [Math.cos(a) * r, h * 0.344 + 0.07, Math.sin(a) * r], 0.018, { up: true });
      }
    }
  },
  lantern(k, { w, h, d }, { hang, bars = "none", inside = "candle" }) {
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
    const [cols, lines] = { none: [[], []], cross: [[0], [0.42]], lattice: [[-0.2, 0.2], [0.22, 0.42, 0.62]] }[bars];
    for (const turn of bars === "none" ? [] : [0, 90, 180, 270]) k.at([0, 0, 0], () => {
      const [side, out] = turn % 180 ? [d, w / 2] : [w, d / 2];
      for (const x of cols) k.box("metal", [x * side, 0.012, out - 0.003], [0.006, top * 0.81, 0.005], 0.001);
      for (const y of lines) k.box("metal", [0, top * y, out - 0.003], [side - 0.014, 0.006, 0.005], 0.001);
    }, { ry: turn });
    if (inside === "candle") {
      k.cyl("wax", [0, 0.014, 0], w * 0.18, top * 0.3, { sides: 32 });
      bulb(k, [0, top * 0.36, 0], 0.016);
    } else {
      k.cyl("metal", [0, 0.014, 0], 0.016, top * 0.16, { sides: 28 });
      bulb(k, [0, 0.014 + top * 0.16 + w * 0.16, 0], w * 0.13, { type: "edison", up: true });
    }
  },
  spider(k, { w, h }, { n = 6, drop = "none" }) {
    canopy(k, h);
    for (let i = 0; i < n; i++) k.at([0, 0, 0], () => {
      k.tube("cord", [[0.02, h - 0.02, 0], [w * 0.2, h - 0.1, 0], [w * 0.42, h - 0.012, 0], [w * 0.44, h * 0.3, 0]], 0.0025, { sides: 6 });
      k.cyl("metal", [w * 0.44, h * 0.2, 0], 0.016, h * 0.1);
      bulb(k, [w * 0.44, h * 0.2 - 0.034, 0], 0.032);
      hood(k, [w * 0.44, h * 0.2 - 0.034, 0], 0.032, drop);
    }, { ry: (i * 360) / n });
  },
  moon(k, { w, h }, { hang, craters = true, halo }) {
    const y = hang ? w / 2 : h - w / 2;
    k.ball("glow", [0, y, 0], w / 2, { sides: 56, rows: 40 });
    if (halo) k.tube("metal", loop(w / 2, w / 2, y), Math.max(0.003, w * 0.014), { closed: true, sides: 10 });
    if (craters) for (let i = 0; i < 16; i++) {
      const [a, b] = [i * 2.4, Math.asin(-0.85 + (1.7 * i) / 15)];
      const r = w * (0.05 + 0.03 * (i % 3));
      const q = Math.sqrt((w / 2) ** 2 - r * r) - r * 0.74;
      k.ball("shade", [Math.cos(a) * Math.cos(b) * q, y + Math.sin(b) * q, Math.sin(a) * Math.cos(b) * q], r, { sides: 20, rows: 14 });
    }
    if (hang) {
      k.tube("cord", [[0, w, 0], [0, h, 0]], 0.0016);
      canopy(k, h, 0.045);
    } else k.lathe("legs", [0, 0, 0], [[0, 0], [w * 0.26, 0], [w * 0.2, h - w + 0.01], [0, h - w + 0.01]], { sides: 40 });
  },
  tiffany(k, { w, h }, { n = 16, beads, chain }) {
    k.lathe("metal", [0, 0, 0], [[0, 0], [w * 0.26, 0], [w * 0.22, 0.02], [0.014, 0.05], [0.02, h * 0.3], [0.01, h * 0.64], [0.01, h * 0.7 - 0.026]], { sides: 44 });
    for (let i = 0; i < n; i++) k.at([0, h * 0.56, 0], () => k.sheet(["accent", "leaf", "wax", "pipeblue"][i % 4], [0, 0, 0], (u, v) => {
      const a = (v - 0.5) * (TAU / n);
      const r = 0.03 + (w / 2 - 0.03) * Math.sin(u * 1.45);
      return [Math.sin(a) * r, h * 0.42 * (1 - u) ** 0.9, Math.cos(a) * r];
    }, 12, 4, [0.2, 0.1]), { ry: (i * 360) / n });
    k.lathe("metal", [0, h * 0.975, 0], [[0.036, 0], [0.03, h * 0.01], [0, h * 0.018]], { sides: 32 });
    k.ball("metal", [0, h * 0.99, 0], 0.012);
    bulb(k, [0, h * 0.7, 0], 0.026);
    const edge = 0.03 + (w / 2 - 0.03) * Math.sin(1.45);
    if (beads) {
      k.tube("metal", loop(edge, edge, h * 0.56), 0.002, { closed: true, sides: 8 });
      for (let i = 0; i < n * 2; i++) k.ball(i % 2 ? "accent" : "wax", [Math.cos((i / n) * Math.PI) * edge, h * 0.56 - 0.006, Math.sin((i / n) * Math.PI) * edge], 0.006, { sides: 14, rows: 10 });
    }
    if (chain) {
      k.tube("metal", [[0, h * 0.62, 0], [w * 0.1, h * 0.62, 0], [w * 0.1, h * 0.42, 0]], 0.0014, { sides: 6 });
      k.ball("metal", [w * 0.1, h * 0.42, 0], 0.006, { sides: 16, rows: 12 });
    }
  },
  night(k, { w, h, d }, { form = "soft", sensor }) {
    const r = Math.min(w, h) / 2;
    if (form === "round") {
      k.cyl("metal", [0, h / 2, -d / 2], r, d, { turn: [90, 0, 0], sides: 56 });
      k.cyl("glow", [0, h / 2, d / 2 - 0.001], r * 0.72, 0.003, { turn: [90, 0, 0], sides: 48 });
    } else {
      k.box("metal", [0, 0, 0], [w, h, d], form === "slim" ? 0.002 : Math.min(w, h, d) * 0.4, { steps: 6 });
      k.box("glow", [0, h * 0.2, d / 2 - 0.001], [w * 0.62, h * 0.6, 0.003], 0.001);
    }
    if (sensor) sensorEye(k, [0, form === "round" ? h / 2 : h * 0.1, d / 2 + (form === "round" ? 0.002 : 0)], Math.min(0.006, h * 0.08));
  },
  salt(k, { w, h }, { form = "rock", knob }) {
    k.cyl("legs", [0, 0, 0], w * 0.44, 0.02, { sides: 40 });
    const rock = {
      rock: [[0, 0], [w * 0.42, 0.01], [w * 0.5, h * 0.3], [w * 0.38, h * 0.7], [w * 0.16, h * 0.94], [0, h * 0.97]],
      ball: [0, 0.18, 0.36, 0.5, 0.64, 0.82, 1].map((t) => [Math.sin(t * Math.PI) * w * 0.5, (1 - Math.cos(t * Math.PI)) * 0.5 * Math.min(w, h - 0.02)]),
      pyramid: [[0, 0], [w * 0.5, 0], [0, h - 0.02]],
    }[form];
    if (rock) k.lathe("glow", [0, 0.02, 0], rock, { sides: { rock: 7, ball: 12, pyramid: 4 }[form], smooth: false });
    else {
      k.lathe("legs", [0, 0.02, 0], [[0, 0], [w * 0.3, 0], [w * 0.46, h * 0.2], [w * 0.5, h * 0.42], [w * 0.47, h * 0.42], [w * 0.42, h * 0.2], [w * 0.26, 0.012], [0, 0.012]], { sides: 56 });
      k.ball("glow", [0, h * 0.25, 0], [w * 0.36, h * 0.14, w * 0.36], { sides: 24, rows: 14 });
      for (let i = 0; i < 9; i++) k.at([Math.cos(i * 2.4) * w * 0.1 * Math.sqrt(i), h * (0.45 - i * 0.008), Math.sin(i * 2.4) * w * 0.1 * Math.sqrt(i)], () => k.ball("glow", [0, 0, 0], w * 0.1, { sides: 6,
        rows: 4 }), { ry: i * 40, rx: i * 25 });
    }
    if (knob) k.cyl("metal", [0, 0.01, w * 0.43], 0.007, 0.014, { turn: [90, 0, 0], sides: 28 });
  },
  lava(k, { w, h }, { n = 6, form = "rocket" }) {
    k.lathe("metal", [0, 0, 0], [[0, 0], [w * 0.5, 0], [w * 0.28, h * 0.24], [w * 0.38, h * 0.32]], { sides: 48 });
    k.lathe("shadeglass", [0, h * 0.3, 0], form === "tube" ? [[w * 0.36, 0], [w * 0.36, h * 0.56]] : [[w * 0.38, 0], [w * 0.4, h * 0.1], [w * 0.22, h * 0.56]], { sides: 48 });
    for (let i = 0; i < n; i++) k.ball("glow", [Math.sin(i * 2) * w * 0.08, h * (0.36 + (i * 0.48) / n), Math.cos(i * 2) * w * 0.08], [w * (0.14 - (i * 0.072) / n), w * 0.13, w * 0.12], { sides: 20, rows: 14 });
    k.lathe("metal", [0, h * 0.85, 0], form === "tube" ? [[0, 0], [w * 0.38, 0], [w * 0.36, h * 0.1], [w * 0.2, h * 0.15], [0, h * 0.15]] : [[w * 0.23, 0], [w * 0.12, h * 0.15], [0, h * 0.15]], { sides: 40 });
  },
  neon(k, { w, h, d }, { sign = "wave", rim }) {
    if (rim) k.tube("metal", [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([x, y]) => [x * w * 0.5, y * h, -d * 0.3]), 0.004, { closed: true, sides: 10 });
    k.box("glass", [0, 0, -d * 0.3], [w, h, 0.006], 0.004);
    const paths = {
      wave: [Array.from({ length: 41 }, (_, i) => [(i / 40 - 0.5) * w * 0.86, h / 2 + Math.sin(i * 0.47) * h * 0.28])],
      heart: [Array.from({ length: 49 }, (_, i) => {
        const a = (i / 48) * TAU;
        return [Math.sin(a) ** 3 * w * 0.42, h * 0.54 + (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * h * 0.026];
      })],
      bolt: [[[w * 0.1, h * 0.92], [-w * 0.24, h * 0.46], [w * 0.06, h * 0.5], [-w * 0.1, h * 0.08], [w * 0.26, h * 0.6], [-w * 0.04, h * 0.56], [w * 0.1, h * 0.92]]],
      home: [[[-w * 0.36, h * 0.46], [0, h * 0.88], [w * 0.36, h * 0.46]], [[-w * 0.26, h * 0.52], [-w * 0.26, h * 0.12], [w * 0.26, h * 0.12], [w * 0.26, h * 0.52]]],
      star: [Array.from({ length: 11 }, (_, i) => [Math.sin((i / 10) * TAU) * w * (i % 2 ? 0.17 : 0.42), h * 0.48 + Math.cos((i / 10) * TAU) * h * (i % 2 ? 0.17 : 0.42)])],
      moon: [[...Array.from({ length: 31 }, (_, i) => [0.16 - Math.sin(0.5 + (i / 30) * 2.14) * 0.44, 0.5 + Math.cos(0.5 + (i / 30) * 2.14) * 0.386 / Math.cos(0.5)]),
        ...Array.from({ length: 24 }, (_, i) => [-0.051 - Math.sin(((i + 1) / 24) * Math.PI) * 0.1, 0.5 - Math.cos(((i + 1) / 24) * Math.PI) * 0.386])].map(([x, y]) => [x * w, y * h])],
      smile: [Array.from({ length: 49 }, (_, i) => [Math.sin((i / 48) * TAU) * w * 0.42, h * 0.5 + Math.cos((i / 48) * TAU) * h * 0.42]),
        Array.from({ length: 21 }, (_, i) => [(i / 20 - 0.5) * w * 0.44, h * (0.26 + 0.16 * (i / 10 - 1) ** 2)]), ...[-1, 1].map((s) => [[s * w * 0.14, h * 0.56], [s * w * 0.14, h * 0.74]])],
    }[sign];
    for (const path of paths) k.tube("glow", path.map(([x, y]) => [x, y, 0]), 0.007, { sides: 12 });
    // Прозрачные скобы держат трубку на стекле.
    for (const path of paths) for (let i = 0; i < 4; i++) {
      const [x, y] = path[Math.round(((i + 0.5) / 4) * (path.length - 1))];
      k.cyl("clearware", [x, y, -d * 0.3], 0.004, d * 0.3, { turn: [90, 0, 0] });
    }
    for (const x of [-1, 1]) for (const y of [0.06, 0.94]) k.cyl("metal", [x * w * 0.46, h * y, -d / 2], 0.006, d * 0.4, { turn: [90, 0, 0] });
  },
  lightbox(k, { w, h, d }, { text = "home", feet }) {
    if (feet) for (const x of [-1, 1]) k.box("metal", [x * w * 0.4, 0, 0], [0.012, 0.006, d + 0.05], 0.002);
    k.box("metal", [0, 0, -0.003], [w, h, d - 0.006], 0.004);
    k.box("glow", [0, 0.012, d / 2 - 0.004], [w - 0.024, h - 0.024, 0.002], 0);
    for (const y of [0.34, 0.66]) k.box("metal", [0, h * y, d / 2], [w - 0.02, 0.005, 0.006], 0.001);
    WORDS[text].forEach((word, row) => [...word].forEach((letter, i) => {
      const step = Math.min(0.16, 0.9 / word.length) * w;
      const [x, y] = [(i - word.length / 2) * step + step * 0.14, h * (0.72 - row * 0.32)];
      for (const line of LETTERS[letter]) k.tube("black", line.map(([a, b]) => [x + a * step * 0.72, y + b * h * 0.19, d / 2 + 0.0005]), w * 0.008, { sides: 6 });
    }));
  },
  profile(k, { w, h, d }, { lens = "flat", touch }) {
    const flat = w > h;
    const long = Math.max(w, h);
    const cross = Math.min(w, h);
    if (touch) k.at(flat ? [w / 2 - 0.03, h / 2, d * 0.2] : [0, 0.03, d * 0.2], () => k.cyl("dark", [0, 0, 0], Math.max(0.004, cross * 0.42), d * 0.28 + 0.004, { turn: [90, 0, 0], sides: 28 }));
    if (lens === "round") k.at([0, h / 2, d * 0.2], () => k.cyl("glow", [0, -long / 2 + 0.002, 0], cross * 0.42, long - 0.004, { sides: 28 }), { rz: flat ? 90 : 0 });
    if (lens === "dots") {
      const n = Math.max(3, Math.round(long / 0.03));
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n - 0.5) * (long - 0.01);
        k.box("glow", [flat ? t : 0, h / 2 + (flat ? 0 : t) - 0.003, d * 0.2], [0.006, 0.006, 0.003], 0.001);
      }
    }
    k.box("metal", [0, 0, -d * 0.15], [w, h, d * 0.7], Math.min(0.002, w * 0.1));
    if (lens !== "flat") return;
    if (flat) k.box("glow", [0, h * 0.1, d * 0.2 + 0.001], [w - 0.004, h * 0.8, d * 0.28], 0.002, { steps: 3 });
    else k.box("glow", [0, 0.002, d * 0.2 + 0.001], [w * 0.8, h - 0.004, d * 0.28], 0.002, { steps: 3 });
  },
  step(k, { w, h, d }, { form = "visor", sensor }) {
    const r = Math.min(w, h) / 2;
    if (form === "round") {
      k.cyl("metal", [0, h / 2, -d / 2], r, d, { turn: [90, 0, 0], sides: 56 });
      k.box("glow", [0, h / 2 - r * 0.5, d / 2 - 0.0006], [r * 1.3, r * 0.3, 0.002], 0.0005);
    } else {
      k.box("metal", [0, 0, 0], [w, h, d], 0.003);
      k.box("glow", [0, h * 0.18, d / 2 - 0.0006], [w * 0.8, h * (form === "louver" ? 0.56 : 0.2), 0.002], 0.0005);
    }
    if (form === "louver") for (let i = 0; i < 4; i++) k.at([0, h * (0.24 + i * 0.145), d / 2], () => k.box("metal", [0, 0, 0.003], [w * 0.84, 0.0016, 0.01], 0.0004), { rx: 30 });
    if (sensor) sensorEye(k, [form === "round" ? 0 : w * 0.38, h * (form === "round" ? 0.68 : 0.86), d / 2], Math.min(0.006, h * 0.08));
    if (form === "visor") k.at([0, h * 0.42, d / 2], () => k.box("metal", [0, 0, 0.004], [w * 0.86, 0.002, 0.014], 0.0005), { rx: 26 });
  },
  picturelight(k, { w, h, d }, { arms = "one", fins }) {
    k.box("metal", [0, h * 0.2, -d / 2 + 0.006], [w * 0.3, h * 0.5, 0.012], 0.003);
    for (const x of arms === "two" ? [-w * 0.12, w * 0.12] : [0]) k.pipe("metal", [[x, h * 0.4, -d / 2 + 0.01], [x, h * 0.86, -d * 0.1], [x, h * 0.86, d * 0.36]], 0.006, 0.03);
    if (fins) for (let i = 0; i < 9; i++) k.cyl("metal", [(i / 8 - 0.5) * w * 0.84 + 0.001, h * 0.86, d * 0.36], 0.0185, 0.002, { turn: [0, 0, 90], sides: 32 });
    k.cyl("metal", [w / 2, h * 0.86, d * 0.36], 0.016, w, { turn: [0, 0, 90], sides: 32 });
    k.box("glow", [0, h * 0.86 - 0.017, d * 0.36], [w * 0.92, 0.004, 0.016], 0.001);
  },
  bulbs(k, { w, h, d }, { n, rim }) {
    if (rim) k.tube("metal", [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([x, y]) => [x * w * 0.5, y * h, -d * 0.22]), 0.004, { closed: true, sides: 10 });
    const count = n ?? Math.max(3, Math.round(Math.max(w, h) / 0.14));
    k.box("metal", [0, 0, -d * 0.36], [w, h, d * 0.28], 0.006);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count - 0.5;
      const at = w > h ? [t * w, h / 2, d * 0.1] : [0, h / 2 + t * h, d * 0.1];
      k.cyl("metal", [at[0], at[1], -d * 0.24], 0.018, d * 0.12, { turn: [90, 0, 0] });
      k.ball("glow", at, Math.min(0.036, d * 0.36, (Math.max(w, h) / count) * 0.46), { sides: 32, rows: 22 });
    }
  },
  sealed(k, { w, h, d }, { clips = false, sensor, grid }) {
    const r = Math.min(w, d) / 2;
    if (clips) for (const x of w > d * 2 ? [-0.34, 0, 0.34] : [0]) for (const z of [-1, 1]) k.box("steel", [x * w, h * 0.42, z * d * 0.5], [0.014, h * 0.34, 0.004], 0.001);
    if (sensor) sensorEye(k, [w * 0.32, 0.001, 0], Math.min(0.016, r * 0.4), true);
    if (grid) {
      const n = Math.max(3, Math.round(w / 0.05));
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * w * 0.9;
        k.tube("metal", [[x, h * 0.52, -d * 0.47], [x, -0.004, -d * 0.45], [x, -0.004, d * 0.45], [x, h * 0.52, d * 0.47]], 0.0018, { sides: 8 });
      }
      k.tube("metal", [[-w * 0.47, h * 0.52, 0], [-w * 0.47, -0.006, 0], [w * 0.47, -0.006, 0], [w * 0.47, h * 0.52, 0]], 0.0018, { sides: 8 });
    }
    k.box("metal", [0, h * 0.5, 0], [w, h * 0.5, d], Math.min(0.02, r * 0.3), { steps: 4 });
    k.box("glow", [0, 0, 0], [w * 0.9, h * 0.56, d * 0.86], Math.min(0.03, h * 0.25), { steps: 5 });
  },
  ringfloor(k, { w, h, d }, { second, foot = "disc", knob }) {
    if (foot === "square") k.box("metal", [0, 0, 0], [d * 0.9, 0.02, d * 0.9], 0.004);
    else k.lathe("metal", [0, 0, 0], [[0, 0], [d * 0.48, 0], [d * 0.46, 0.02], [0, 0.02]], { sides: 48 });
    if (knob) k.cyl("dark", [0, h * 0.3, 0.005], 0.008, 0.01, { turn: [90, 0, 0], sides: 24 });
    const r = Math.min(w / 2, h * 0.42) - 0.01;
    k.tube("metal", ellipse(r, r, 80).map(([x, y]) => [x, h - r - 0.012 + y, 0]), 0.011, { closed: true });
    k.tube("glow", ellipse(r - 0.009, r - 0.009, 80).map(([x, y]) => [x, h - r - 0.012 + y, 0]), 0.007, { closed: true });
    k.tube("metal", [[0, 0.01, 0], [0, h - r * 2, 0]], 0.011);
    if (second) {
      const q = r * 0.55;
      const y = h - r * 2 - 0.012 + q + 0.012;
      k.tube("metal", ellipse(q, q, 64).map(([x, z]) => [x, y + z, 0]), 0.009, { closed: true });
      k.tube("glow", ellipse(q - 0.0075, q - 0.0075, 64).map(([x, z]) => [x, y + z, 0]), 0.006, { closed: true });
    }
  },
  corner(k, { w, h }, { foot = "disc", knob }) {
    if (foot === "square") k.box("metal", [0, 0, 0], [w, 0.016, w], 0.003);
    else k.lathe("metal", [0, 0, 0], [[0, 0], [w / 2, 0], [w / 2, 0.016], [0, 0.016]], { sides: 48 });
    if (knob) k.cyl("dark", [0.006, h * 0.42, -0.006], 0.005, 0.01, { turn: [0, 0, -90], sides: 24 });
    k.box("metal", [0, 0.012, -0.006], [0.018, h - 0.012, 0.012], 0.001);
    k.box("glow", [0, 0.02, 0.003], [0.013, h - 0.026, 0.007], 0.002);
  },
  uplight(k, { w, h }, { form = "cone", grid }) {
    k.lathe("metal", [0, 0, 0], [[0, 0], [w * (form === "tube" ? 0.5 : 0.32), 0], [w * 0.5, h * 0.94], [w * 0.5, h], [w * 0.4, h * 0.96], [w * 0.2, h * 0.5]], { sides: 48 });
    k.cyl("glow", [0, h * 0.55, 0], w * 0.26, 0.004, { sides: 40 });
    if (grid) for (let i = -2; i <= 2; i++) {
      const long = Math.sqrt(0.42 ** 2 - (i * 0.15) ** 2) * 2 * w;
      k.box("dark", [i * 0.15 * w, h * 0.94, 0], [0.002, 0.008, long], 0);
      k.box("dark", [0, h * 0.94, i * 0.15 * w], [long, 0.008, 0.002], 0);
    }
  },
  screenbar(k, { w, h, d }, { back, knob }) {
    if (back) k.box("glow", [0, h * 0.7 - 0.004, d * 0.2 - 0.0135], [w * 0.7, 0.008, 0.003], 0.001);
    if (knob) k.at([w * 0.3, h * 0.7 + 0.012, d * 0.2], () => {
      k.cyl("metal", [0, 0, 0], 0.016, 0.012, { sides: 40 });
      k.cyl("dark", [0, 0.012, 0], 0.013, 0.001, { sides: 36 });
    });
    k.cyl("metal", [w / 2, h * 0.7, d * 0.2], 0.013, w, { turn: [0, 0, 90], sides: 32 });
    k.box("glow", [0, h * 0.7 - 0.0135, d * 0.24], [w * 0.92, 0.003, 0.012], 0.001);
    k.box("metal", [0, 0, -d * 0.1], [0.05, h * 0.7, d * 0.5], 0.006);
  },
  string(k, { w, h }, { n = 12, drop = "none" }) {
    const at = (t) => [(t - 0.5) * w, h * (0.55 + 0.42 * (2 * t - 1) ** 2), 0];
    k.tube("cord", Array.from({ length: 33 }, (_, i) => at(i / 32)), 0.0035, { sides: 8 });
    for (let i = 0; i < n; i++) {
      const [x, y] = at((i + 0.5) / n);
      k.cyl("dark", [x, y - 0.05, 0], 0.014, 0.05);
      bulb(k, [x, y - 0.08, 0], 0.026);
      hood(k, [x, y - 0.066, 0], 0.026, drop);
      if (drop === "cage") for (let q = 0; q < 4; q++) k.at([x, y - 0.08, 0], () => k.tube("metal", [[0.012, 0.036, 0], [0.034, 0.012, 0], [0.034, -0.02, 0], [0, -0.042, 0]], 0.0012, { sides: 6 }), { ry: q * 90 });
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
