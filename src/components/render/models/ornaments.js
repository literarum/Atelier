/** Декор с характером: вазы, фигурки, свечи, часы, шкатулки, рамки, настенные панно. */
import { ellipse, roundedRect } from "../geometry.js";
import { run } from "./carcass.js";
import { STATUETTES } from "./statuettes.js";

const TAU = Math.PI * 2;
const bell = (x, middle, wide) => Math.exp(-(((x - middle) / wide) ** 2));
/** Точка лица бюста: a — угол вокруг головы, t — от подбородка до темени. Нос, глазницы и губы — плавные выступы. */
function faceAt(a, t, w, h, d) {
  const front = Math.max(0, Math.cos(a));
  const side = Math.abs(((a + Math.PI) % TAU) - Math.PI);
  const nose = 0.13 * bell(t, 0.42, 0.1) * front ** 24;
  const eye = -0.07 * bell(t, 0.54, 0.06) * bell(side, 0.42, 0.2);
  const lip = 0.045 * bell(t, 0.24, 0.035) * front ** 12;
  const e = Math.sin(Math.PI * (0.12 + t * 0.88)) ** 0.8 * (1 + nose + eye + lip);
  return [Math.sin(a) * w * 0.4 * e * (0.78 + 0.22 * t), (0.94 - Math.cos(Math.PI * (0.12 + t * 0.88))) * 0.3605 * h, Math.cos(a) * d * 0.46 * e];
}
/** Точка маски: овал лица, выпуклость щёк и нос. x — от −1 до 1. */
function maskAt(y, x, w, h, d) {
  const wide = Math.sqrt(Math.max(0.02, Math.sin(Math.PI * (0.02 + y * 0.96))));
  const bulge = Math.cos((x * Math.PI) / 2) ** 0.7;
  const nose = 0.35 * bell(x, 0, 0.12) * bell(y, 0.5, 0.16);
  return [x * wide * w * 0.48, y * h, -d / 2 + d * (0.62 * bulge + nose)];
}
const Z = { turn: [90, 0, 0] };
/** Силуэты ваз: [доля радиуса, доля высоты]. */
const VASES = {
  classic: [[0.5, 0], [0.56, 0.02], [0.96, 0.34], [1, 0.48], [0.8, 0.7], [0.42, 0.84], [0.4, 0.9], [0.56, 1]], bottle: [[0.72, 0], [0.86, 0.02], [1, 0.22], [0.92, 0.42], [0.3, 0.6], [0.24, 0.72], [0.24, 0.96], [0.3, 1]],
  amphora: [[0.36, 0], [0.42, 0.03], [0.7, 0.3], [1, 0.6], [0.86, 0.76], [0.4, 0.87], [0.38, 0.95], [0.52, 1]], cylinder: [[0.96, 0], [1, 0.012], [1, 0.99], [0.98, 1]], cone: [[0.4, 0], [0.44, 0.01], [1, 0.98],
    [0.98, 1]],
  bubble: [[0.5, 0], [0.9, 0.1], [0.96, 0.22], [0.6, 0.36], [0.92, 0.52], [0.9, 0.66], [0.44, 0.78], [0.42, 0.86], [0.5, 1]], ball: [[0.4, 0], [0.7, 0.05], [1, 0.42], [0.86, 0.72], [0.44, 0.9], [0.42, 1]],
    tulip: [[0.5, 0], [0.62, 0.03], [0.96, 0.3], [0.7, 0.62], [0.78, 0.86], [1, 1]],
};
/** Ветки и цветы в вазе. y — горлышко. */
function bouquet(k, y, r, h, kind) {
  const n = kind === "pampas" ? 7 : kind === "eucalyptus" ? 6 : kind === "cotton" ? 5 : kind === "tulips" ? 9 : 8;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const out = r * (0.7 + 0.9 * ((i * 0.618) % 1)) + h * 0.12;
    const top = y + h * (0.72 + 0.28 * ((i * 0.38) % 1));
    const tip = [Math.cos(a) * out, top, Math.sin(a) * out];
    const mid = [Math.cos(a) * out * 0.45, y + (top - y) * 0.55, Math.sin(a) * out * 0.45];
    k.curve(kind === "pampas" || kind === "cotton" ? "bark" : "stem", [[Math.cos(a) * r * 0.2, 0.003, Math.sin(a) * r * 0.2], [Math.cos(a) * r * 0.3, y, Math.sin(a) * r * 0.3], mid, tip], 0.0018, {
      sides: 6, steps: 6 });
    if (kind === "pampas") for (let j = 0; j < 130; j++) { const t = j / 130; const b = j * 2.4; const s = h * 0.075 * Math.sin(Math.PI * Math.min(1,
      t * 0.9 + 0.12)); const c = [mid[0] + (tip[0] - mid[0]) * (0.5 + t * 0.62), mid[1] + (tip[1] - mid[1]) * (0.5 + t * 0.62), mid[2] + (tip[2] - mid[2]) * (0.5 + t * 0.62)]; k.tube("bloom2", [c,
        [c[0] + Math.cos(b) * s * 0.6, c[1] + s * 0.9, c[2] + Math.sin(b) * s * 0.6]], (q) => 0.0046 * (1 - q * 0.75), { sides: 5 }); }
    else if (kind === "eucalyptus") for (let j = 0; j < 9; j++) { const t = 0.12 + j * 0.1; const c = mid.map((v, q) => v + (tip[q] - v) * t); k.at(c, () => k.ball("leaf", [0.017, 0, 0], [0.0165, 0.0018,
      0.0145], { sides: 14, rows: 6 }), { ry: j * 137, rz: 24 }); }
    else if (kind === "cotton") { for (let j = 0; j < 4; j++) k.ball("ceramic", [tip[0] + Math.cos(j * 1.57) * 0.012, tip[1], tip[2] + Math.sin(j * 1.57) * 0.012], [0.0155, 0.0165, 0.0155], { sides: 16, rows: 10 }); }
    else if (kind === "tulips") { k.lathe(i % 3 ? "bloom" : "accent", tip, [[0, 0], [0.012, 0.003], [0.0165, 0.018], [0.0145, 0.036], [0.009, 0.041]], { sides: 18, smooth: 3 }); k.at([Math.cos(a) * r * 0.3, y,
      Math.sin(a) * r * 0.3], () => k.sheet("leaf", [0, 0, 0], (u, v) => [(v - 0.5) * 0.024 * Math.sin(Math.PI * Math.min(1, u + 0.12)), u * h * 0.5, u * u * h * 0.18], 10, 4, [0.2, 0.03]), { ry: i * 71 }); }
    else for (let j = 0; j < 8; j++) k.at([tip[0], tip[1] - 0.004, tip[2]], () => k.ball(i % 2 ? "bloom" : "accent", [0.0125, 0.004, 0], [0.0135, 0.0045, 0.008], { sides: 12, rows: 6 }), { ry: j * 45, rz: 20 });
  }
}
/** Свеча с расплавленным краем, фитилём и пламенем. */
function candle(k, [x, y, z], r, h, slot = "wax", lit = true) {
  k.lathe(slot, [x, y, z], [[0, 0], [r, 0], [r * 1.005, h * 0.9], [r * 0.97, h * 0.985], [r * 0.86, h], [r * 0.62, h * 0.965], [0, h * 0.95]], { sides: 40 });
  k.tube("dark", [[x, y + h * 0.95, z], [x + 0.0008, y + h * 0.95 + 0.011, z]], 0.0008, { sides: 6 });
  if (!lit) return;
  k.lathe("flame", [x, y + h * 0.95 + 0.009, z], [[0, 0], [0.0036, 0.004], [0.0042, 0.009], [0.0022, 0.019], [0, 0.027]], { sides: 16, smooth: 3 });
}

const KINDS = {
  vase(k, { w, h, d }, p) {
    const line = VASES[p.form] ?? VASES.classic;
    const r = w / 2;
    const tall = p.bouquet && p.bouquet !== "none" ? h * 0.52 : h;
    const mouth = line.at(-1)[0] * r;
    const wall = Math.max(0.0025, r * 0.05);
    k.lathe("main", [0, 0, 0], [[0, 0], ...line.map(([a, b]) => [a * r, b * tall]), [mouth - wall, tall], ...line.slice(1, -1).reverse().map(([a, b]) => [Math.max(0.001, a * r - wall), Math.max(0.006,
      b * tall)]), [0, 0.006]], { sides: 80, smooth: 4, sz: d / w });
    if (p.relief === "ribs") for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; k.curve("main", line.slice(1, -1).map(([q, y]) => [Math.cos(a) * q * r, y * tall, (Math.sin(a) * q * r * d) / w]), r * 0.028,
      { sides: 8 }); }
    if (p.relief === "rings") for (let i = 1; i < 14; i++) { const t = i / 14; const j = line.findIndex(([, y]) => y >= t); const [a, b] = [line[j - 1] ?? line[0],
      line[j]]; const q = (a[0] + ((b[0] - a[0]) * (t - a[1])) / (b[1] - a[1] || 1)) * r; k.tube("main", ellipse(q, (q * d) / w, 60).map(([x, z]) => [x, t * tall, z]), r * 0.026, { closed: true, sides: 8 }); }
    if (p.handles) {
      // Ручки идут от горла к плечу и отходят от самой широкой точки между ними.
      const at = (t) => { const j = Math.max(1, line.findIndex(([, y]) => y >= t)); const [a, b] = [line[j - 1], line[j]]; return a[0] + ((b[0] - a[0]) * (t - a[1])) / (b[1] - a[1] || 1); };
      const out = Math.min(1.1, Math.max(at(0.9), at(0.76), at(0.62)) + 0.3);
      for (const s of [-1, 1]) k.curve("main", [[s * r * (at(0.88) - 0.05), tall * 0.88, 0], [s * r * out * 0.93, tall * 0.94, 0], [s * r * Math.max(out, at(0.76) + 0.14), tall * 0.76, 0],
        [s * r * (at(0.64) - 0.05), tall * 0.64, 0]], r * 0.07,
        { sides: 14 });
    }
    if (p.bouquet && p.bouquet !== "none") bouquet(k, tall, mouth, h - tall, p.bouquet);
  },
  candle(k, { w, h, d }, p) {
    const lit = p.lit !== false;
    if (p.form === "jar") {
      k.lathe("glass", [0, 0, 0], [[0, 0], [w * 0.48, 0], [w * 0.5, 0.004], [w * 0.5, h], [w * 0.47, h], [w * 0.465, 0.007], [0, 0.007]], { sides: 56 });
      candle(k, [0, 0.008, 0], w * 0.455, h * 0.62, "accent", lit);
      k.sheet("paper", [0, 0, 0], (u, v) => { const a = (0.5 - v) * 1.7; return [Math.sin(a) * w * 0.503, h * (0.2 + u * 0.4), Math.cos(a) * w * 0.503]; }, 1, 20, [h * 0.4, w * 0.8]);
    } else if (p.form === "stick") {
      const n = p.n ?? 1;
      for (let i = 0; i < n; i++) { const at = n === 1 ? 0 : -w / 2 + (w * (i + 0.5)) / n; const tall = h * (n === 1 ? 0.5 : 0.36 + 0.18 * ((i * 2) % 3) / 2); const r = Math.min(d, w / n) * 0.44; k.lathe("main",
        [at, 0, 0], [[0, 0], [r, 0], [r, 0.004], [r * 0.4, 0.012], [r * 0.16, 0.03], [r * 0.24, tall * 0.44], [r * 0.14, tall * 0.5], [r * 0.16, tall * 0.86], [r * 0.42, tall * 0.92], [r * 0.42, tall], [0.009,
          tall - 0.003], [0, tall - 0.004]], {
          sides: 44, smooth: 2 }); candle(k, [at, tall - 0.006, 0], 0.0105, h * 0.42, "accent", lit); }
    } else if (p.form === "menorah") {
      k.lathe("main", [0, 0, 0], [[0, 0], [d * 0.48, 0], [d * 0.4, 0.012], [0.01, 0.03], [0.01, h * 0.62]], { sides: 40 });
      for (const s of [1, 2]) for (const q of [-1, 1]) k.curve("main", [[0, h * 0.3, 0], [(q * s * w) / 5.4, h * 0.34, 0], [(q * s * w) / 4.4, h * 0.62, 0]], 0.0055, { sides: 14 });
      for (let i = -2; i < 3; i++) { k.lathe("main", [(i * w) / 4.4, h * 0.6, 0], [[0, 0], [0.018, 0.006], [0.016, 0.014], [0.012, 0.022]], { sides: 28 }); candle(k, [(i * w) / 4.4, h * 0.62, 0], 0.0095,
        h * 0.3, "accent", lit); }
    } else {
      const n = p.n ?? 3;
      k.slab("main", [0, 0, 0], ellipse(w / 2, d / 2, 72), 0.012, { r: 0.004 });
      for (let i = 0; i < n; i++) { const a = i * 2.2 + 0.4; const q = n === 1 ? 0 : Math.min(w, d) * 0.25; const r = Math.min(w, d) * (n === 1 ? 0.3 : 0.15); const tall = (h - 0.05) * [1, 0.62, 0.8, 0.45,
        0.7][i % 5]; if (p.form === "twist") { k.sheet("accent", [Math.cos(a) * q, 0.012, Math.sin(a) * q], (u, v) => {
          const b = v * TAU + u * 5; const e = r * (0.8 + 0.2 * Math.cos(v * TAU * 6)); return [Math.cos(b) * e, u * tall, Math.sin(b) * e]; }, 30, 60, [tall, 0.2]); k.tube("dark", [[Math.cos(a) * q,
            tall + 0.01, Math.sin(a) * q], [Math.cos(a) * q, tall + 0.022, Math.sin(a) * q]], 0.0009, { sides: 6 }); k.lathe("flame", [Math.cos(a) * q,
            tall + 0.018, Math.sin(a) * q], [[0, 0], [0.004, 0.006], [0, 0.026]], { sides: 14 }); k.cyl("accent", [Math.cos(a) * q, tall + 0.008, Math.sin(a) * q], r * 0.78, 0.004); } else candle(k,
              [Math.cos(a) * q, 0.012, Math.sin(a) * q], r, tall, "accent", lit); }
    }
    if (lit) k.light([0, h + 0.03, 0], { power: 12 * (p.form === "menorah" ? 5 : p.n ?? 1), kelvin: 1900 });
  },
  /** Фигурки животных и абстракции. */
  figure(k, o, p) {
    if (STATUETTES[p.form]) return STATUETTES[p.form](k, o);
    const { w, h, d } = o;
    const m = "main";
    if (p.form === "elephant") {
      k.ball(m, [0, h * 0.56, -d * 0.04], [w * 0.3, h * 0.26, d * 0.3]);
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.lathe(m, [x * w * 0.16, 0, z * d * 0.18 - d * 0.04], [[0, 0], [w * 0.1, 0], [w * 0.105, h * 0.05], [w * 0.09, h * 0.3], [w * 0.1, h * 0.46]], { sides: 32 });
      k.ball(m, [0, h * 0.72, d * 0.28], [w * 0.19, h * 0.2, d * 0.17]);
      for (const s of [-1, 1]) { k.at([s * w * 0.24, h * 0.72, d * 0.2], () => k.ball(m, [0, 0, 0], [w * 0.17, h * 0.18, d * 0.03]), { ry: s * -28 }); k.curve("ivory", [[s * w * 0.09, h * 0.6, d * 0.4],
        [s * w * 0.12, h * 0.52, d * 0.48], [s * w * 0.1, h * 0.54, d * 0.56]], (t) => w * 0.022 * (1 - t * 0.8), { sides: 12 }); k.ball("dark", [s * w * 0.12, h * 0.78, d * 0.41], [0.0032, 0.0032, 0.0032]); }
      return k.curve(m, [[0, h * 0.7, d * 0.4], [0, h * 0.48, d * 0.5], [0, h * 0.24, d * 0.47], [0, h * 0.16, d * 0.56]], (t) => w * 0.075 * (1 - t * 0.6), { sides: 24 });
    }
    if (p.form === "cat") {
      k.lathe(m, [0, 0, -d * 0.05], [[0, 0], [w * 0.36, 0], [w * 0.4, h * 0.08], [w * 0.36, h * 0.3], [w * 0.2, h * 0.58], [w * 0.15, h * 0.7]], { sides: 48, smooth: 4 });
      k.ball(m, [0, h * 0.78, d * 0.05], [w * 0.23, h * 0.13, w * 0.21]);
      for (const s of [-1, 1]) { k.lathe(m, [s * w * 0.14, h * 0.86, d * 0.03], [[w * 0.085, 0], [0, h * 0.13]], { sides: 4 }); k.lathe(m, [s * w * 0.14, 0, d * 0.26], [[0, 0], [w * 0.1, 0], [w * 0.075,
        h * 0.05], [w * 0.06, h * 0.4], [0, h * 0.46]], { sides: 28, smooth: 3 }); k.ball("dark", [s * w * 0.09, h * 0.8, d * 0.05 + w * 0.185], [0.003, 0.0046, 0.002]); }
      return k.curve(m, [[w * 0.3, h * 0.04, -d * 0.2], [w * 0.5, h * 0.06, d * 0.1], [w * 0.3, h * 0.04, d * 0.4]], (t) => w * 0.055 * (1 - t * 0.4), { sides: 20 });
    }
    if (p.form === "bird") {
      k.at([0, h * 0.5, 0], () => { k.ball(m, [0, 0, 0], [w * 0.44, h * 0.32, d * 0.36]); k.ball(m, [w * 0.24, h * 0.26, 0], [w * 0.19, h * 0.18, d * 0.26]); k.at([w * 0.42, h * 0.27, 0], () => k.lathe("metal",
        [0, 0, 0], [[w * 0.045, 0], [0, w * 0.13]], { sides: 18 }), { rz: -92 }); k.at([-w * 0.36, h * 0.06, 0], () => k.box(m, [0, 0, 0], [d * 0.3, h * 0.44, d * 0.08], 0.006), { rz: 62 }); for (const s of [-1,
          1]) { k.ball("dark", [w * 0.34, h * 0.32, s * d * 0.18], [0.0028, 0.0028, 0.0028]); k.at([-w * 0.04, 0, s * d * 0.31], () => k.ball(m, [0, 0, 0], [w * 0.3, h * 0.18, d * 0.07]), { rz: 14 }); } });
      for (const s of [-1, 1]) k.tube("metal", [[0, 0.004, s * d * 0.1], [0, h * 0.24, s * d * 0.08]], 0.0022);
      return k.slab("legs", [0, 0, 0], ellipse(w * 0.3, d * 0.42), 0.008, { r: 0.002 });
    }
    if (p.form === "head") {
      k.lathe(m, [0, 0, 0], [[0, 0], [w * 0.42, 0], [w * 0.4, h * 0.05], [w * 0.2, h * 0.14], [w * 0.17, h * 0.34]], { sides: 48, sz: 0.86, smooth: 3 });
      k.sheet(m, [0, h * 0.3, 0], (u, v) => faceAt(v * TAU, u, w, h, d), 60, 90, [h * 0.7, w * 3]);
      return k;
    }
    if (p.form === "knot") return k.tube(m, Array.from({ length: 180 }, (_, i) => { const t = (i / 180) * TAU; const q = 0.62 + 0.3 * Math.cos(3 * t); return [Math.cos(2 * t) * q * w * 0.46,
      h * 0.5 + Math.sin(2 * t) * q * h * 0.46, Math.sin(3 * t) * d * 0.3]; }), Math.min(w, h) * 0.085, { closed: true, sides: 28 });
    if (p.form === "chain") { for (let i = 0; i < 5; i++) k.at([-w * 0.36 + i * w * 0.18, h * (i % 2 ? 0.2 : 0.445), 0], () => k.tube(m, roundedRect(w * 0.28, h * 0.72, h * 0.3).map(([a, b]) => [a, b, 0]), h * 0.09, {
      closed: true, sides: 22 }), { rx: i % 2 ? 74 : 12 }); return k; }
    if (p.form === "arches") { for (let i = 0; i < 4; i++) { const r = w * (0.44 - i * 0.105); k.tube(["main", "accent", "ivory", "legs"][i], [[-r, 0, 0], [-r, h - w * 0.5, 0], ...Array.from({ length: 21 }, (_,
      j) => { const a = Math.PI - (j / 20) * Math.PI; return [Math.cos(a) * r, h - w * 0.5 + Math.sin(a) * r, 0]; }), [r, 0, 0]], w * 0.047, { sides: 20 }); } return k; }
    // Дракон, медведь и олень собраны из граней: полигональная скульптура.
    const facet = { sides: 6, rows: 5 };
    k.ball(m, [0, h * 0.42, -d * 0.02], [w * 0.24, h * 0.2, d * 0.4], facet);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.lathe(m, [x * w * 0.13, 0, z * d * 0.24], [[0, 0], [w * 0.06, 0], [w * 0.085, h * 0.34], [0, h * 0.42]], { sides: 5 });
    k.lathe(m, [0, h * 0.42, d * 0.3], [[w * 0.13, 0], [w * 0.09, h * 0.26], [0, h * 0.3]], { sides: 6 });
    k.ball(m, [0, h * 0.7, d * 0.4], [w * 0.11, h * 0.085, d * 0.17], facet);
    for (const s of [-1, 1]) { k.curve(m, [[s * w * 0.05, h * 0.76, d * 0.32], [s * w * 0.24, h * 0.86, d * 0.26], [s * w * 0.3, h, d * 0.3]], (t) => w * 0.024 * (1 - t * 0.7), { sides: 8 }); k.curve(m,
      [[s * w * 0.2, h * 0.84, d * 0.27], [s * w * 0.18, h * 0.94, d * 0.34]], (t) => w * 0.018 * (1 - t * 0.7), { sides: 8 }); }
    return k;
  },
  /** Шкатулка: крышка открывается, внутри бархат и украшения. */
  casket(k, { w, h, d }, p) {
    const body = h * 0.68;
    if (p.form === "round") k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.47, 0], [w * 0.49, 0.004], [w * 0.49, body], [w * 0.45, body], [w * 0.45, 0.01], [0, 0.01]], { sides: 64, sz: d / w });
    else { k.box("main", [0, 0, 0], [w, 0.008, d], 0.002); for (const s of [-1, 1]) { k.box("main", [s * (w / 2 - 0.004), 0.008, 0], [0.008, body - 0.008, d], 0.0015); k.box("main", [0, 0.008,
      s * (d / 2 - 0.004)], [w - 0.016, body - 0.008, 0.008], 0.0015); } if (p.metal !== false) for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("metal", [x * (w / 2 - 0.009), 0, z * (d / 2 - 0.009)],
        [0.022, 0.022, 0.022], 0.003); }
    k.inside(() => { k.box("accent", [0, 0.008, 0], [w * 0.86, body * 0.4, d * 0.84], 0.004); for (let i = 0; i < 4; i++) k.tube(i % 2 ? "metal" : "uiamber", ellipse(0.0095, 0.0095, 28).map(([a,
      b]) => [-w * 0.3 + i * w * 0.14 + a, body * 0.4 + 0.012 + b, d * 0.15]), 0.0014, { closed: true, sides: 10 }); k.tube("ceramic", Array.from({ length: 60 }, (_,
        i) => [Math.cos(i * 0.21) * w * 0.17 + w * 0.12, body * 0.4 + 0.011, Math.sin(i * 0.42) * d * 0.18 - d * 0.12]), (t) => 0.0022 + 0.0011 * Math.abs(Math.sin(t * 95)), { sides: 10 }); });
    k.moves({ kind: "turn", axis: "x", angle: -98 }, [0, body, -d / 2], () => {
      if (p.form === "round") k.lathe("main", [0, 0, d / 2], [[w * 0.5, 0], [w * 0.5, h * 0.14], [w * 0.4, h * 0.27], [0, h * 0.31]], { sides: 64, sz: d / w, smooth: 2 });
      else if (p.form === "chest") k.sheet("main", [0, 0, d / 2], (u, v) => [(v - 0.5) * w, Math.sin(u * Math.PI) * h * 0.32, Math.cos(u * Math.PI) * d * 0.5], 20, 1, [d * 1.4, w]);
      else k.box("main", [0, 0, d / 2], [w + 0.004, h * 0.3, d + 0.004], 0.004);
      if (p.form === "chest") for (const x of [-0.32, 0.32]) k.tube("metal", Array.from({ length: 21 }, (_, i) => [x * w, Math.sin((i / 20) * Math.PI) * (h * 0.32 + 0.001),
        d / 2 + Math.cos((i / 20) * Math.PI) * (d * 0.5 + 0.001)]), 0.0035, { sides: 8, flat: 2.4 });
      k.box("metal", [0, -0.016, d + 0.003], [0.024, 0.03, 0.004], 0.002);
      k.cyl("metal", [0, 0.002, d + 0.005], 0.0045, 0.005, { ...Z, sides: 20 });
    });
  },
  /** Часы: настольные, маятник, солнце, песочные, перекидные. */
  clock(k, { w, h, d }, p) {
    const dial = (at, r, marks = 12) => k.at(at, () => { k.cyl("paper", [0, 0, 0], r, 0.0015, { ...Z, sides: 72 }); for (let i = 0; i < marks; i++) k.at([0, 0, 0.0018], () => k.box("ink", [0, r * 0.78, 0],
      [i % 3 ? 0.0016 : 0.004, r * 0.14, 0.0008], 0), { rz: i * 30 }); k.at([0, 0, 0.003], () => k.box("ink", [0, -r * 0.08, 0], [r * 0.05, r * 0.6, 0.001], 0), { rz: 55 }); k.at([0, 0, 0.0045],
        () => k.box("ink", [0, -r * 0.1, 0], [r * 0.034, r * 0.88, 0.001], 0), { rz: -60 }); k.moves(run({ kind: "spin", axis: "z", speed: -0.105 }), [0, 0, 0.006], () => k.box("pipered", [0, -r * 0.16, 0],
          [r * 0.014, r * 0.98, 0.0008], 0)); k.cyl("metal", [0, 0, 0.002], r * 0.045, 0.007, { ...Z, sides: 20 }); });
    if (p.form === "hourglass") { for (const y of [0, h - 0.014]) k.cyl("main", [0, y, 0], w * 0.48, 0.014, { sides: 48, bevel: 0.003 }); for (let i = 0; i < 3; i++) k.cyl("main", [Math.cos(i * 2.094) * w * 0.4,
      0.014, Math.sin(i * 2.094) * w * 0.4], 0.005, h - 0.028, { sides: 16 }); const g = (h - 0.028) / 2; k.lathe("clearware", [0, 0.014, 0], [[0, 0], [w * 0.28, 0.002], [w * 0.31, g * 0.4], [w * 0.2, g * 0.8],
        [0.0035, g], [w * 0.2, g * 1.2], [w * 0.31, g * 1.6], [w * 0.28, g * 1.99], [0, g * 2]], { sides: 48, smooth: 4 }); k.lathe("accent", [0, 0.017, 0], [[0, 0], [w * 0.27, 0], [w * 0.27, g * 0.16], [0,
          g * 0.42]], { sides: 40 }); return k.lathe("accent", [0, 0.014, 0], [[0.002, g * 1.03], [w * 0.17, g * 1.24], [0, g * 1.2]], { sides: 40 }); }
    if (p.form === "sun") { for (let i = 0; i < 36; i++) k.at([0, h / 2, -d * 0.2], () => k.tube("metal", [[0, w * 0.18, 0], [0, w * (i % 2 ? 0.5 : 0.4), 0]], (t) => 0.004 * (1 - t * 0.75), { sides: 10 }), {
      rz: i * 10 }); k.lathe("metal", [0, h / 2, -d * 0.4], [[0, 0], [w * 0.2, 0], [w * 0.2, d * 0.5], [w * 0.18, d * 0.6]], { ...Z, sides: 64 }); return dial([0, h / 2, d * 0.16], w * 0.175); }
    if (p.form === "pendulum") { k.box("main", [0, 0, -d * 0.44], [w, h, d * 0.1], 0.003); for (const s of [-1, 1]) k.box("main", [s * w * 0.475, 0, 0], [w * 0.05, h, d * 0.9], 0.002); for (const y of [0,
      h - 0.018]) k.box("main", [0, y, 0], [w * 1.06, 0.018, d], 0.004); k.cyl("dark", [0, h - w * 0.55, -d * 0.4], w * 0.36, d * 0.205, { ...Z, sides: 56 }); k.cyl("metal", [0, h * 0.62, -d * 0.4], 0.0045,
        d * 0.31, { ...Z, sides: 16 }); dial([0, h - w * 0.55, -d * 0.2], w * 0.4); k.moves(run({ kind: "turn", axis: "z", angle: 9, loop: 3.6 }), [0, h * 0.62, -d * 0.12],
        () => { k.box("metal", [0, -h * 0.42, 0], [0.005, h * 0.42, 0.002], 0); k.cyl("metal", [0, -h * 0.44, 0], w * 0.15, 0.006, { ...Z, sides: 48 }); }); return k.box("glass", [0, 0.018, d * 0.44], [w * 0.9,
          h - 0.036, 0.003], 0.0005); }
    if (p.form === "flip") { k.slab("main", [0, 0, 0], roundedRect(w, d, 0.02), h, { r: 0.012, steps: 4 }); for (const [i, t] of ["1", "2", "3", "8"].entries()) { const x = [-0.33, -0.12, 0.12,
      0.33][i] * w; k.box("dark", [x, h * 0.18, d / 2], [w * 0.19, h * 0.64, 0.002], 0.001); k.box("ink", [x, h * 0.497, d / 2 + 0.0014], [w * 0.19, 0.0016, 0.001], 0); for (const s of DIGITS[t]) { const [a, b,
        c, e] = SEG[s]; k.box("plate", [x + a * w * 0.1, h * (0.5 + b * 0.4), d / 2 + 0.0013], [w * c * 0.1, h * e * 0.4, 0.0009], 0); } } return k; }
    // Настольный будильник на ножках с колокольчиками.
    k.cyl("main", [0, h * 0.5, -d * 0.34], w * 0.42, d * 0.62, { ...Z, sides: 72, bevel: 0.004 });
    dial([0, h * 0.5, d * 0.285], w * 0.37);
    k.tube("metal", ellipse(w * 0.4, w * 0.4, 72).map(([a, b]) => [a, h * 0.5 + b, d * 0.29]), 0.004, { closed: true });
    for (const s of [-1, 1]) { k.tube("metal", [[s * w * 0.24, h * 0.18, 0], [s * w * 0.34, 0, 0]], 0.005); k.at([s * w * 0.24, h * 0.84, 0], () => k.lathe("metal", [0, 0, 0], [[w * 0.17, 0], [w * 0.15,
      h * 0.07], [0, h * 0.12]], { sides: 36, smooth: 3 }), { rz: s * -28 }); }
    return k.pipe("metal", [[-0.014, h * 0.9, 0], [-0.014, h, 0], [0.014, h, 0], [0.014, h * 0.9, 0]], 0.0028, 0.01);
  },
  /** Настенные панно: макраме, тарелки, маска, буквы, ловец снов, рельеф. */
  wallart(k, { w, h, d }, p) {
    const back = -d / 2;
    if (p.form === "plates") { const n = p.n ?? 6; const cols = Math.ceil(Math.sqrt((n * w) / h)); const rows = Math.ceil(n / cols); for (let i = 0; i < n; i++) { const r = Math.min(w / cols, h / rows) * [0.46,
      0.36, 0.42][i % 3]; const at = [-w / 2 + (w * ((i % cols) + 0.5)) / cols, h - (h * (Math.floor(i / cols) + 0.5)) / rows, back]; k.lathe(["main", "accent", "ivory"][i % 3], at, [[0, 0.004], [r * 0.6,
        0.004], [r * 0.7, 0.008], [r, 0.02], [r, 0.023], [r * 0.7, 0.012], [r * 0.6, 0.008], [0, 0.008]], { ...Z, sides: 56 }); k.tube("metal", ellipse(r * 0.97, r * 0.97, 56).map(([a, b]) => [at[0] + a,
          at[1] + b, back + 0.0232]), 0.0008, { closed: true, sides: 5 }); } return k; }
    if (p.form === "dream") { const r = w * 0.42; const y = h - r - 0.02; k.tube("legs", ellipse(r, r, 72).map(([a, b]) => [a, y + b, 0]), 0.006, { closed: true }); for (let q = 0; q < 5; q++) { const [r1,
      r2] = [r * (1 - q * 0.19), r * (0.81 - q * 0.19)]; for (let i = 0; i < 12; i++) { const a = ((i + q * 0.5) / 12) * TAU; for (const s of [-1, 1]) k.tube("cord", [[Math.cos(a) * r1, y + Math.sin(a) * r1, 0],
        [Math.cos(a + (s * TAU) / 24) * r2, y + Math.sin(a + (s * TAU) / 24) * r2, 0]], 0.0007, { sides: 4 }); } } for (const s of [-1, 0, 1]) {
          const x = s * r * 0.7; const y0 = y - Math.sqrt(r * r - x * x); k.tube("cord", [[x, y0, 0], [x, y0 - h * 0.18, 0]], 0.001); for (let i = 0; i < 3; i++) k.ball(["accent", "legs", "ivory"][i], [x,
            y0 - h * (0.05 + i * 0.035), 0], [0.006, 0.006, 0.006], { sides: 16, rows: 10 }); k.sheet("main", [x, y0 - h * 0.17, 0], (u, v) => [(v - 0.5) * w * 0.12 * Math.sin(Math.PI * Math.min(1,
              u * 0.92 + 0.08)), -u * h * 0.24, 0.006 * Math.sin(v * 3 + u * 2)], 16, 8, [0.2, 0.04]); } return k; }
    if (p.form === "mask") {
      k.sheet("main", [0, 0, 0], (u, v) => maskAt(u, v * 2 - 1, w, h, d), 40, 40, [h, w]);
      for (const s of [-1, 1]) {
        k.at([s * w * 0.19, h * 0.6, d * 0.04], () => k.ball("dark", [0, 0, 0], [w * 0.1, h * 0.02, d * 0.12]), { rz: s * 8 });
        k.at([s * w * 0.19, h * 0.68, d * 0.06], () => k.ball("legs", [0, 0, 0], [w * 0.13, h * 0.012, d * 0.12]), { rz: s * -10 });
      }
      k.ball("legs", [0, h * 0.26, d * 0.12], [w * 0.12, h * 0.03, d * 0.12]);
      return k;
    }
    if (p.form === "relief") { k.box("main", [0, 0, back + 0.008], [w, h, 0.016], 0.002); for (let i = 0; i < 7; i++) k.sheet("main", [0, 0, 0], (u, v) => [(v - 0.5) * w * 0.94,
      h * (0.06 + i * 0.125) + Math.sin(v * 5 + i * 0.7) * h * 0.045 + u * h * 0.115, back + 0.016 + Math.sin(u * Math.PI) * d * 0.34], 10, 50, [h * 0.12, w]); for (const s of [-1, 1]) { k.box("legs",
        [s * (w / 2 + 0.008), -0.016, 0], [0.016, h + 0.032, d], 0.002); k.box("legs", [0, s > 0 ? h : -0.016, 0], [w, 0.016, d], 0.002); } return k; }
    // Макраме: узлы и кисти на ветке.
    k.curve("legs", [[-w / 2, h - 0.012, 0], [-w * 0.1, h - 0.004, 0.002], [w / 2, h - 0.014, 0]], 0.0095, { sides: 16 });
    k.pipe("cord", [[-w * 0.42, h - 0.01, 0], [0, h + 0.14, back + 0.004], [w * 0.42, h - 0.01, 0]], 0.0016, 0.01);
    const n = Math.round(w / 0.022);
    for (let i = 0; i < n; i++) { const x = -w * 0.46 + (w * 0.92 * i) / (n - 1); const low = h * (0.12 + 0.42 * Math.abs((i / (n - 1)) * 2 - 1)); const s = i % 2 ? 1 : -1; k.curve("main", [[x, h - 0.012, 0],
      [x + s * 0.011, h * 0.82, 0.004], [x - s * 0.011, h * 0.7, 0], [x + s * 0.011, h * 0.58, 0.004], [x, Math.max(low + 0.03, h * 0.46), 0]], 0.0034, { sides: 7,
        steps: 7 }); for (let j = 0; j < 4; j++) k.tube("main", [[x, Math.max(low + 0.03, h * 0.46), 0], [x + (j - 1.5) * 0.0034, low * ((j % 2) * 0.05 + 0.95), 0.002 * (j % 2)]], 0.0014, {
          sides: 5 }); k.ball("main", [x + s * 0.011, h * 0.82, 0.004], [0.0075, 0.0085, 0.0075], { sides: 12, rows: 8 }); k.ball("main", [x - s * 0.011, h * 0.7, 0.004], [0.0075, 0.0085, 0.0075], { sides: 12,
            rows: 8 }); }
    return k;
  },
  /** Диффузор с палочками, благовония, снежный шар, модель корабля, самолёт, пластинки. */
  curio(k, { w, h, d }, p) {
    if (p.form === "globe") { k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.44, 0], [w * 0.46, 0.006], [w * 0.38, h * 0.22], [0, h * 0.24]], { sides: 56 }); k.ball("clearware", [0, h * 0.6, 0], [w * 0.42, h * 0.4,
      w * 0.42]); k.slab("ceramic", [0, h * 0.25, 0], ellipse(w * 0.27, w * 0.27), h * 0.05, { r: 0.004 }); for (const [x, z, s] of [[-0.09, 0, 1], [0.1, 0.05, 0.7]]) for (let i = 0; i < 3; i++) k.lathe("leaf",
        [x * w, h * (0.3 + i * 0.09 * s), z * w], [[w * 0.12 * s * (1 - i * 0.22), 0], [0, h * 0.15 * s]], { sides: 18 }); for (let i = 0; i < 40; i++) {
          const a = i * 2.4; const q = 0.32 * Math.sqrt((i % 17) / 17); k.ball("ceramic", [Math.cos(a) * w * q, h * (0.42 + 0.4 * ((i * 0.618) % 1)), Math.sin(a) * w * q], [0.0011, 0.0011, 0.0011], { sides: 6,
            rows: 4 }); } return k; }
    if (p.form === "ship") { k.sheet("main", [0, h * 0.12, 0], (u, v) => { const [x, a] = [u * 2 - 1, (v - 0.5) * Math.PI]; const q = (1 - Math.abs(x) ** 2.6) ** 0.6; return [x * w * 0.4,
      (0.1 * x * x + 0.02) * h - Math.cos(a) * h * 0.1 * q + h * 0.1, Math.sin(a) * d * 0.36 * q]; }, 40, 16, [w, d]); k.sheet("legs", [0, h * 0.21, 0], (u, v) => {
        const x = u * 2 - 1; const q = (1 - Math.abs(x) ** 2.6) ** 0.6; return [x * w * 0.39, 0.1 * x * x * h, (0.5 - v) * d * 0.7 * q]; }, 30, 4, [w, d]); for (const [x, t] of [[-0.18, 0.82], [0.02, 1], [0.2,
          0.84]]) { k.tube("legs", [[x * w, h * 0.2, 0], [x * w, h * t, 0]], 0.0028); for (let i = 0; i < 2; i++) { const [y0, q] = [h * (0.3 + i * 0.27) * t, (0.36 - i * 0.08) * t]; k.sheet("accent", [x * w,
            y0, 0], (u, v) => [Math.sin(u * Math.PI) * w * 0.05, u * h * 0.24 * t, (v - 0.5) * d * q * 2.2 * (1 - u * 0.2)], 12, 8, [0.1, 0.1]); } } for (const s of [-1, 1]) k.box("legs", [s * w * 0.16, 0, 0],
              [0.01, h * 0.16, d * 0.5], 0.002); return k.box("legs", [0, 0, 0], [w * 0.5, 0.01, d * 0.6], 0.002); }
    if (p.form === "plane") { k.lathe("main", [-w * 0.42, h * 0.62, 0], [[0, 0], [w * 0.02, w * 0.02], [w * 0.062, w * 0.4], [w * 0.066, w * 0.66], [w * 0.05, w * 0.8], [0, w * 0.82]], { turn: [0, 0, -90],
      sides: 36, smooth: 3 }); for (const y of [0.52, 0.86]) k.box("accent", [w * 0.18, h * y, 0], [w * 0.17, 0.007, d], 0.003); for (const s of [-1, 1]) for (const x of [0.11, 0.25]) k.tube("legs", [[w * x,
        h * 0.52, s * d * 0.34], [w * x, h * 0.86, s * d * 0.34]], 0.0018); k.tube("legs", [[w * 0.18, h * 0.52, 0], [w * 0.18, h * 0.62, 0]], 0.0025); k.box("accent", [-w * 0.37, h * 0.62, 0], [w * 0.1, 0.005,
          d * 0.34], 0.002); k.box("accent", [-w * 0.38, h * 0.62, 0], [w * 0.09,
          h * 0.24, 0.005], 0.002); k.moves(run({ kind: "spin", axis: "x", speed: 14 }), [w * 0.415, h * 0.62, 0], () => k.box("legs", [0, -h * 0.26, 0], [0.004, h * 0.52, 0.014], 0.0015)); for (const s of [-1,
            1]) { k.tube("legs", [[w * 0.18, h * 0.52, s * d * 0.08], [w * 0.2, h * 0.16, s * d * 0.12]], 0.0025); k.cyl("rubber", [w * 0.2, h * 0.13, s * d * 0.12 - 0.004], h * 0.13, 0.008, { ...Z,
              sides: 28 }); } return k; }
    if (p.form === "vinyl") { for (let i = 0; i < 14; i++) k.box(["accent", "main", "ivory", "legs", "pipeblue"][i % 5], [-w / 2 + (w * (i + 0.5)) / 14, 0.012, 0], [(w / 14) * 0.8, h * 0.94, d * 0.94], 0.0006, {
      turn: [0, 0, ((i * 7) % 5) - 2] }); k.box("legs", [0, 0, 0], [w + 0.02, 0.012, d], 0.002); for (const s of [-1, 1]) k.box("legs", [s * (w / 2 + 0.014), 0, 0], [0.012, h * 0.5, d], 0.002); return k; }
    if (p.form === "incense") { k.box("main", [0, 0, 0], [w, 0.008, d], 0.003); for (let i = 0; i < 3; i++) k.tube("bark", [[-w * 0.4, 0.008, (i - 1) * 0.01], [w * 0.3, h * 0.9, (i - 1) * 0.022]], 0.0011, {
      sides: 6 }); return k.lathe("metal", [-w * 0.4, 0.008, 0], [[0, 0], [0.012, 0], [0.009, 0.008], [0, 0.009]], { sides: 24 }); }
    k.lathe(p.form === "stone" ? "main" : "glass", [0, 0, 0], [[0, 0], [w * 0.46, 0], [w * 0.5, 0.006], [w * 0.5, h * 0.36], [w * 0.2, h * 0.46], [w * 0.2, h * 0.52], [w * 0.15, h * 0.52], [w * 0.15, h * 0.42],
      [0, h * 0.41]], { sides: 52 });
    k.cyl("accent", [0, 0.005, 0], w * 0.45, h * 0.2, { sides: 44 });
    for (let i = 0; i < 7; i++) k.tube("bark", [[Math.cos(i * 0.9) * w * 0.1, 0.01, Math.sin(i * 0.9) * w * 0.1], [Math.cos(i * 0.9 + 3) * w * 0.44, h, Math.sin(i * 0.9 + 3) * w * 0.44]], 0.0014, { sides: 6 });
    return k.lathe("metal", [0, h * 0.5, 0], [[w * 0.205, 0], [w * 0.23, 0.002], [w * 0.23, h * 0.05], [w * 0.205, h * 0.052]], { sides: 40 });
  },
};
/** Сегменты цифры: [x, y, ширина, высота] в долях половины. */
const SEG = [[0, 0.62, 1, 0.12], [0.5, 0.06, 0.16, 0.62], [0.5, -0.62, 0.16, 0.62], [0, -0.68, 1, 0.12], [-0.5, -0.62, 0.16, 0.62], [-0.5, 0.06, 0.16, 0.62], [0, -0.02, 1, 0.12]];
const DIGITS = { 1: [1, 2], 2: [0, 1, 6, 4, 3], 3: [0, 1, 6, 2, 3], 8: [0, 1, 2, 3, 4, 5, 6] };
export function ornament(k, o, p) {
  (KINDS[p.kind] ?? KINDS.vase)(k, o, p);
}
