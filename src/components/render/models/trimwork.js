/** Погонаж и лепнина отдельными предметами: плинтусы, карнизы, молдинги, пороги, розетки, стеновые панели. Стена сзади. */
import { ellipse } from "../geometry.js";

const TAU = Math.PI * 2;
/** Сечения в долях: [вылет от стены, высота], обход начинается у стены внизу. */
const PLINTH = {
  modern: [[0, 0], [1, 0], [1, 0.97], [0.9, 1], [0, 1]],
  euro: [[0, 0], [1, 0], [1, 0.08], [0.9, 0.5], [0.72, 0.86], [0.5, 0.98], [0.3, 1], [0, 1]],
  classic: [[0, 0], [1, 0], [1, 0.52], [0.86, 0.56], [0.86, 0.6], [0.98, 0.64], [0.96, 0.7], [0.72, 0.78], [0.52, 0.88], [0.5, 0.94], [0.36, 1], [0, 1]],
  stepped: [[0, 0], [1, 0], [1, 0.34], [0.76, 0.36], [0.76, 0.66], [0.5, 0.68], [0.5, 1], [0, 1]],
};
const CORNICE = {
  cove: [[0, 0], [0.1, 0], [0.12, 0.08], ...Array.from({ length: 11 }, (_, i) => [1 - 0.86 * Math.cos((i / 10) * Math.PI * 0.5), 0.1 + 0.78 * Math.sin((i / 10) * Math.PI * 0.5)]), [1, 0.92], [1, 1], [0, 1]],
  classic: [[0, 0], [0.12, 0], [0.14, 0.12], [0.26, 0.16], [0.28, 0.26], [0.34, 0.36], [0.46, 0.5], [0.62, 0.6], [0.7, 0.64], [0.72, 0.76], [0.88, 0.8], [0.9, 0.9], [1, 0.92], [1, 1], [0, 1]],
  step: [[0, 0], [0.24, 0], [0.24, 0.3], [0.5, 0.32], [0.5, 0.62], [0.76, 0.64], [0.76, 0.86], [1, 0.88], [1, 1], [0, 1]],
};
const RAIL = [[0, 0], [0.5, 0], [0.62, 0.1], [0.6, 0.2], [0.94, 0.34], [1, 0.5], [0.94, 0.66], [0.6, 0.8], [0.62, 0.9], [0.5, 1], [0, 1]];

/** Протягивает сечение вдоль x: from и to — концы, вылет d, высота h, запил концов под угол cut. */
function draw(k, slot, section, [from, to], { y = 0, back, d, h, cut = 0 }) {
  const n = section.length;
  const at = (i) => section[((i % n) + n) % n];
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    if (a[0] === 0 && b[0] === 0) continue;
    const side = Math.hypot((b[0] - a[0]) * d, (b[1] - a[1]) * h);
    k.sheet(slot, [0, 0, 0], (u, v) => {
      const [out, up] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      const shift = cut * up * h;
      return [from + shift + (to - from - shift * 2) * (1 - v), y + up * h, back + out * d];
    }, 1, 1, [side, to - from]);
  }
  // Торцы закрыты веером из середины спинки.
  for (const s of [-1, 1]) for (let i = 0; i < n - 1; i++) {
    const [a, b] = s > 0 ? [at(i), at(i + 1)] : [at(i + 1), at(i)];
    k.sheet(slot, [0, 0, 0], (u, v) => {
      const p = [(a[0] + (b[0] - a[0]) * v) * u, 0.5 + (a[1] + (b[1] - a[1]) * v - 0.5) * u];
      const shift = cut * p[1] * h;
      return [s > 0 ? to - shift : from + shift, y + p[1] * h, back + p[0] * d];
    }, 1, 1, [h, d]);
  }
}
/** Рамка из молдинга: четыре стороны с запилом на ус. */
function frame(k, x, y, w, h, back, d, wide) {
  const sides = [[0, 0, w], [90, 0, h], [180, 0, w], [270, 0, h]];
  for (const [turn, , long] of sides) {
    const across = turn % 180 ? w : h;
    k.at([x, y + h / 2, 0], () => draw(k, "main", RAIL, [-long / 2, long / 2], { y: -across / 2, back, d, h: wide, cut: 1 }), { rz: turn });
  }
}
/** Вылет кронштейна на глубине t сверху вниз, в долях. */
const CORBELS = {
  scroll: (t) => 0.92 - 0.72 * t ** 0.7 + 0.07 * Math.sin(t * TAU),
  straight: (t) => 0.92 - 0.78 * t,
  steps: (t) => 0.92 - 0.25 * Math.min(3, Math.floor(t * 4)),
};
const KINDS = {
  plinth(k, { w, d, h }, p) {
    const channel = p.channel ? 0.012 : 0;
    draw(k, "main", PLINTH[p.form] ?? PLINTH.modern, [-w / 2, w / 2], { back: -d / 2, d, h });
    if (p.lit) { k.box("glow", [0, h, -d / 2 + d * 0.3], [w - 0.01, 0.003, d * 0.34], 0.001); k.light([0, h + 0.02, 0], { power: 160 * w, kelvin: 3000 }); }
    if (channel) for (const s of [-1, 1]) k.box("steel", [s * w * 0.32, h * 0.3, d / 2], [0.007, 0.007, 0.0008], 0.0003);
  },
  cornice(k, { w, d, h }, p) {
    const gap = p.lit ? h * 0.16 : 0;
    draw(k, "main", CORNICE[p.form] ?? CORNICE.cove, [-w / 2, w / 2], { back: -d / 2, d, h: h - gap });
    if (p.dentils) for (let n = Math.floor(w / (h * 0.36)), i = 0; i < n; i++) k.box("main", [-w / 2 + (w * (i + 0.5)) / n, h * 0.04, -d / 2 + d * 0.2], [(w / n) * 0.55, h * 0.2, d * 0.18], 0.0015);
    if (p.lit) { k.box("glow", [0, h - gap, -d / 2 + d * 0.3], [w - 0.01, 0.004, d * 0.22], 0.001); k.light([0, h, 0], { power: 320 * w, kelvin: 3000 }); }
  },
  /** Молдинг: рейка по горизонтали или рамки; двойная рамка — вторая внутри первой. */
  molding(k, { w, d, h }, p) {
    if (p.form !== "frame") return draw(k, "main", RAIL, [-w / 2, w / 2], { back: -d / 2, d, h });
    const n = p.n ?? 1;
    const wide = Math.min(0.045, h * 0.12, w * 0.12);
    const each = (w - (n - 1) * 0.08) / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + each / 2 + i * (each + 0.08);
      frame(k, x, 0, each, h, -d / 2, d, wide);
      if (p.double) frame(k, x, wide * 2, each - wide * 4, h - wide * 4, -d / 2, d * 0.7, wide * 0.5);
    }
    return undefined;
  },
  /** Порожек: алюминиевый профиль с рифлением и крепежом, h — толщина. */
  threshold(k, { w, d, h }, p) {
    const step = p.form === "step";
    k.sheet("main", [0, 0, 0], (u, v) => [w * (0.5 - v), h * Math.sin(Math.PI * u) ** 0.45 * (step && u > 0.5 ? 1 : 1) + (step ? h * 0.8 * (1 - u) : 0), d * (u - 0.5)], 18, 1, [d, w]);
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.0008), 0, 0], [0.0016, h * 0.6, d * 0.7], 0);
    for (let i = -3; i <= 3; i++) if (i) k.box("dark", [0, h * 0.97 - Math.abs(i) * h * 0.035 + (step ? h * 0.4 - i * h * 0.06 : 0), (i * d) / 13], [w - 0.004, 0.0006, 0.0011], 0);
    for (let n = Math.max(2, Math.round(w / 0.3)), i = 0; i < n; i++) k.cyl("steel", [-w / 2 + (w * (i + 0.5)) / n, h * (step ? 1.36 : 0.96), 0], 0.004, 0.0012, { sides: 24 });
  },
  /** Потолочная розетка: круги и лепестки, h — вылет вниз от потолка. */
  rosette(k, { w, h }, p) {
    const r = w / 2;
    const y = (v) => h * (1 - v);
    k.lathe("main", [0, 0, 0], [[r * 0.14, y(0.92)], [r * 0.2, y(1)], [r * 0.26, y(0.9)], [r * 0.3, y(0.5)], [r * 0.66, y(0.4)], [r * 0.72, y(0.66)], [r * 0.79, y(0.72)], [r * 0.85, y(0.5)], [r * 0.92, y(0.4)],
      [r, y(0.12)],
      [r, y(0)], [r * 0.14, y(0)]], { sides: 96 });
    const n = p.n ?? 12;
    if (p.form !== "rings") for (let i = 0; i < n; i++) k.at([0, 0, 0], () => {
      k.ball("main", [0, y(0.5), r * 0.47], [Math.min(r * 0.085, (r * 1.3) / n), h * 0.32, r * 0.17], { sides: 24, rows: 16 });
      k.ball("main", [0, y(0.45), r * 0.88], [r * 0.03, h * 0.2, r * 0.03], { sides: 16, rows: 10 });
    }, { ry: (i * 360) / n });
    if (p.form === "rings") for (const q of [0.4, 0.48, 0.56]) k.tube("main", ellipse(r * q, r * q, 90).map(([a, b]) => [a, y(0.46), b]), h * 0.1, { closed: true, sides: 12 });
  },
  /** Гипсовые и деревянные панели с объёмным рисунком. */
  relief(k, { w, d, h }, p) {
    const [back, cell] = [-d / 2, p.cell ?? 0.3];
    const base = d * 0.35;
    k.box("main", [0, 0, back + base / 2], [w, h, base], 0.001);
    const lift = d - base;
    const f = {
      waves: (x, y) => 0.5 + 0.5 * Math.sin(((y + Math.sin((x / cell) * TAU * 0.5) * cell * 0.18) / cell) * TAU * 2),
      diamonds: (x, y) => { const [a, b] = [x / cell, y / cell].map((q) => Math.abs((((q % 1) + 1) % 1) - 0.5) * 2); return Math.max(0, 1 - a - b) + Math.max(0, a + b - 1); },
      bubbles: (x, y) => { const [a, b] = [x / cell, y / cell].map((q) => (((q % 1) + 1) % 1) - 0.5); return Math.sqrt(Math.max(0, 1 - (a * a + b * b) * 4.6)); },
      flutes: (x) => Math.abs(Math.sin((x / cell) * TAU)),
    }[p.form ?? "waves"];
    const [rows, cols] = [Math.min(180, Math.round((h / cell) * 20)), Math.min(180, Math.round((w / cell) * 20))];
    // У краёв рельеф сходит на нет: панель плотно встаёт к соседней.
    const calm = (q, all) => Math.min(1, Math.min(q, all - q) / 0.012);
    k.sheet("main", [0, 0, 0], (u, v) => [w * (v - 0.5), h * u, back + base + lift * f(w * v, h * u) * Math.max(0, calm(w * v, w) * calm(h * u, h))], rows, cols, [h, w]);
  },
  /** Кронштейн-консоль: завиток под полку или карниз. */
  corbel(k, { w, d, h }, p) {
    if (p.shelf !== false) k.box("main", [0, h * 0.92, 0], [w, h * 0.08, d], 0.002, { steps: 3 });
    const side = Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [d * CORBELS[p.form ?? "scroll"](t), h * 0.92 * (1 - t)]; });
    k.at([0, 0, -d / 2], () => k.plate("main", [0, 0, -w * 0.4], [[0, 0], [0, h * 0.92], ...side], w * 0.8, { r: 0.003 }), { ry: -90, rz: 0 });
    const ribs = p.n ?? 3;
    for (let j = 0; j < ribs; j++) k.curve("main", side.filter((_, i) => i % 4 === 0).map(([z, y]) => [(j - (ribs - 1) / 2) * Math.min(0.2, 0.6 / ribs) * w, y, -d / 2 + z]), w * 0.05, { sides: 12, steps: 4 });
  },
};
export function trimwork(k, o, p) {
  (KINDS[p.kind] ?? KINDS.plinth)(k, o, p);
}
