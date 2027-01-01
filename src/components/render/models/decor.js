/** Зеркала, картины, книги и мелочи. */
import { run } from "./carcass.js";
import { steps } from "./folding.js";
import { throwPillow } from "./pillows.js";
import { curve, ellipse, roundedRect } from "../geometry.js";
import { spray } from "./plants.js";

const TAU = Math.PI * 2;
/** Повторяемая псевдослучайность: растение при каждом открытии одно и то же. */
const dice = (seed) => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 374761393) >>> 0) / 4294967296;

/** Рама зеркала: толщина в долях глубины и ширина сечения. */
const MIRROR_FRAMES = { thin: { thick: 0.55, flat: 1 }, wide: { thick: 0.95, flat: 2 }, none: null };
export function mirror(k, o, p) {
  const { w, d, h } = o;
  const r = Math.min(0.016, d * 0.6);
  const outline =
    {
      round: () => ellipse(w / 2, h / 2, 112),
      arch: () => {
        const q = w / 2;
        return [
          [-q, -h / 2],
          ...Array.from({ length: 49 }, (_, i) => {
            const a = Math.PI - (i / 48) * Math.PI;
            return [Math.cos(a) * q, h / 2 - q + Math.sin(a) * q];
          }),
          [q, -h / 2],
        ];
      },
      soft: () => roundedRect(w, h, 0.08, 14),
      blob: () =>
        Array.from({ length: 128 }, (_, i) => {
          const a = (i / 128) * TAU;
          const q = 0.9 + 0.07 * Math.sin(a * 2 + 0.6) + 0.04 * Math.sin(a * 3);
          return [(Math.cos(a) * q * w) / 2, (Math.sin(a) * q * h) / 2];
        }),
    }[p.shape] ?? (() => roundedRect(w, h, 0.003, 2));
  const shape = outline();
  const lean = p.floor ? -5 : 0;
  k.at(
    [0, h / 2, -d / 2 + 0.004 + (p.floor ? h * 0.0436 : 0)],
    () => {
      k.slab("mirror", [0, 0, 0.012], shape.map(([x, y]) => [x * 0.995, -y * 0.995]), 0.005, { r: 0.001, turn: [90, 0, 0] });
      const band = MIRROR_FRAMES[p.frame ?? "thin"];
      if (band) {
        const [thick, flat] = [r * band.thick, band.flat];
        // Широкая рама идёт внутрь: наружный размер зеркала остаётся заданным.
        const inset = flat > 1 ? thick * flat : 0;
        k.tube("metal", shape.map(([x, y]) => [x * (1 - (2 * inset) / w), y * (1 - (2 * inset) / h), r * 0.9]), thick, { closed: true, sides: flat > 1 ? 24 : 14, flat });
      }
      if (p.light) {
        k.tube("glow", shape.map(([x, y]) => [x * 0.94, y * 0.94, 0.0184]), 0.0045, { closed: true, sides: 10, flat: 0.3 });
      }
    },
    { rx: lean },
  );
  if (p.light) k.light([0, h / 2, 0.4], { power: 700, kelvin: 4000 });
}

/** Картина, постер или галерея рам. */
export function picture(k, o, p) {
  const frame = (x, y, w, h, n) => {
    const t = p.frame === "wide" ? 0.045 : 0.018;
    if (p.frame !== "none")
      for (const s of [-1, 1]) {
        k.box("frame", [x + s * (w / 2 - t / 2), y, 0], [t, h, 0.026], 0.002, { grain: "y" });
        k.box("frame", [x, y + (s > 0 ? h - t : 0), 0], [w - 2 * t, t, 0.026], 0.002, { grain: "x" });
      }
    const e = p.frame === "none" ? 0 : t;
    if (p.mat !== false && p.frame !== "none") k.box("paper", [x, y + e, -0.004], [w - 2 * e, h - 2 * e, 0.004], 0.0005);
    const m = p.mat === false || p.frame === "none" ? 0 : Math.min(w, h) * 0.12;
    const [iw, ih] = [w - 2 * e - 2 * m, h - 2 * e - 2 * m];
    art(k, x, y + e + m, iw, ih, p.art ?? n, p.frame === "none" ? 0.012 : 0.0012);
  };
  if (!p.gallery) return frame(0, 0, o.w, o.h, 0);
  const plan = [[0, 0.52, 0.36, 0.48], [0, 0, 0.36, 0.48], [0.4, 0.34, 0.32, 0.66], [0.4, 0, 0.32, 0.3], [0.76, 0.6, 0.24, 0.4], [0.76, 0.0, 0.24, 0.56]];
  return plan.forEach(([x, y, w, h], i) => frame((x + w / 2 - 0.5) * o.w, y * o.h, w * o.w, h * o.h, i));
}

/** Абстрактные композиции из цветных форм: собственные, без чужих изображений. */
function art(k, x, y, w, h, n, z) {
  k.box("canvas", [x, y, z - 0.002], [w, h, 0.004], 0.0004);
  const disc = (slot, cx, cy, r, lift) => k.cyl(slot, [x + (cx - 0.5) * w, y + cy * h, z + lift], r * Math.min(w, h), 0.0006, { turn: [90, 0, 0], sides: 72, bevel: 0.0001 });
  const block = (slot, x0, y0, a, b, lift) => k.box(slot, [x + (x0 + a / 2 - 0.5) * w, y + y0 * h, z + lift], [a * w, b * h, 0.0006], 0.0001);
  const wave = (slot, base, amp, f, lift) => k.sheet(slot, [x, y, z + lift + 0.0004], (u, v) => [(v - 0.5) * w, u * h * (base + amp * Math.sin(v * f + n)), 0], 2, 40, [1, 1]);
  const styles = [
    () => {
      disc("accent", 0.62, 0.66, 0.2, 0);
      wave("accent2", 0.42, 0.08, 5, 0.001);
      wave("ink", 0.22, 0.05, 7, 0.002);
    },
    () => {
      block("accent2", 0.1, 0.12, 0.42, 0.52, 0);
      block("accent", 0.4, 0.36, 0.46, 0.5, 0.001);
      disc("ink", 0.34, 0.7, 0.1, 0.002);
    },
    () => {
      for (let i = 0; i < 6; i++) block(i % 2 ? "accent" : "ink", 0.12 + i * 0.13, 0.14, 0.05 + 0.02 * (i % 3), 0.3 + 0.09 * ((i * 5) % 6), i * 0.0001);
    },
    () => {
      disc("accent", 0.4, 0.52, 0.32, 0);
      disc("canvas", 0.47, 0.57, 0.26, 0.0012);
      disc("ink", 0.68, 0.32, 0.07, 0.002);
    },
    () => {
      wave("accent2", 0.68, 0.06, 4, 0);
      wave("accent", 0.5, 0.07, 6, 0.0009);
      wave("ink", 0.28, 0.05, 5, 0.0018);
    },
    () => {
      for (let i = 0; i < 4; i++) disc(i % 2 ? "accent2" : "accent", 0.5, 0.5, 0.42 - i * 0.1, i * 0.0008);
    },
  ];
  styles[n % styles.length]();
}

const book = (k, x, y, z, t, h, d, n, turn = 0) =>
  k.at(
    [x, y, z],
    () => {
      const slot = ["accent", "accent2", "ink", "main", "paper"][n % 5];
      for (const s of [-1, 1]) k.box(slot, [s * (t / 2 - 0.0012), 0, 0], [0.0024, h, d], 0.0006);
      k.box(slot, [0, 0, d / 2 - 0.0012], [t, h, 0.0024], 0.0008);
      k.box("paper", [0, 0.003, -0.002], [t - 0.0052, h - 0.006, d - 0.006], 0.0004);
    },
    { rz: turn },
  );

const DECORS = {
  books(k, { p, w, d, h, rnd }) {
    let x = -w / 2;
    let n = 0;
    while (x < w / 2 - 0.05 && (!p.n || n < p.n)) {
      const t = 0.016 + rnd() * 0.026;
      book(k, x + t / 2, 0, 0, t, h * (0.76 + 0.24 * rnd()), d * (0.8 + 0.2 * rnd()), n++);
      x += t + 0.0006;
    }
  },
  stack(k, { p, w, d, h }) {
    let y = 0;
    const count = p.n ?? 4;
    for (let i = 0; i < count; i++) {
      const t = h / count - 0.001;
      k.at([0, y + t / 2, 0], () => book(k, 0, -d * (0.44 - i * 0.02), 0, t, d * (0.88 - i * 0.04), w * (0.98 - i * 0.05), i + 1), { rz: -90, ry: 90 + i * 5 });
      y += t;
    }
  },
  vase(k, { p, w, h }) {
    const r = w / 2;
    const forms = {
      tall: [
        [0, 0],
        [r * 0.6, 0],
        [r * 0.62, 0.004],
        [r * 0.95, h * 0.4],
        [r, h * 0.55],
        [r * 0.5, h * 0.84],
        [r * 0.42, h * 0.9],
        [r * 0.56, h],
        [r * 0.5, h],
        [r * 0.36, h * 0.9],
      ],
      round: [[0, 0], [r * 0.42, 0], [r * 0.46, 0.004], [r, h * 0.42], [r * 0.95, h * 0.6], [r * 0.36, h * 0.86], [r * 0.38, h], [r * 0.32, h], [r * 0.3, h * 0.88]],
      bottle: [[0, 0], [r * 0.9, 0], [r, 0.01], [r, h * 0.42], [r * 0.24, h * 0.66], [r * 0.2, h * 0.96], [r * 0.26, h], [r * 0.18, h]],
      ring: null,
    };
    if (p.form === "ring") {
      k.tube("main", ellipse(r * 0.78, h * 0.39, 64).map(([x, y]) => [x, y + h * 0.44, 0]), r * 0.2, { closed: true, sides: 28 });
      k.cyl("main", [0, h * 0.82, 0], r * 0.16, h * 0.18, { sides: 32 });
    } else k.lathe("main", [0, 0, 0], forms[p.form ?? "tall"], { sides: 72, smooth: 6 });
    if (p.flowers && p.flowers !== "none") {
      // Букет: стебли из горла, головки разной высоты, листья на стеблях.
      const [n, tint] = [p.flowers === "tulips" ? 9 : 7, { tulips: "pipered", roses: "bloom", daisies: "ceramic" }[p.flowers]];
      for (let i = 0; i < n; i++) {
        const [a, q] = [i * 2.4, 0.03 + 0.09 * Math.sqrt(i / n)];
        const tip = [Math.cos(a) * q, h * 1.5 + (i % 3) * 0.035 - q * 0.4, Math.sin(a) * q];
        const stalk = [...(p.form === "ring" ? [[0, h * 0.86, 0]] : [[0, 0.002, 0], [0, h * 0.5, 0]]), [tip[0] * 0.3, h * 1.05, tip[2] * 0.3], tip];
        k.curve("stem", stalk, 0.0022, { sides: 7 });
        k.at(curve(stalk, 10).at(-6), () => k.ball("leaf", [0.03, 0, 0], [0.032, 0.0025, 0.011], { sides: 12, rows: 7 }), { ry: -a * 57 + 40, rz: 48, order: "YXZ" });
        k.at(tip, () => {
          if (p.flowers === "tulips") for (let j = 0; j < 6; j++) k.at([0, 0, 0], () => k.ball(i % 3 ? tint : "wax", [0.009, 0.02, 0], [0.007, 0.022, 0.013], { sides: 14, rows: 9 }), { ry: j * 60 });
          else if (p.flowers === "roses") { k.ball(tint, [0, 0.014, 0], [0.018, 0.019, 0.018], { sides: 20 }); for (let j = 0; j < 9; j++) k.at([0, 0.006, 0], () => k.ball(tint, [0.017, 0.007, 0], [0.006,
            0.016, 0.017], { sides: 12, rows: 8 }), { ry: j * 137, rz: -10 - (j % 3) * 14, order: "YXZ" }); }
          else { k.ball("uiamber", [0, 0.003, 0], [0.01, 0.006, 0.01], { sides: 16 }); for (let j = 0; j < 14; j++) k.at([0, 0, 0], () => k.ball(tint, [0.021, 0, 0], [0.014, 0.0016, 0.0045], { sides: 10,
            rows: 6 }), { ry: j * 25.7 }); }
        }, { rx: Math.sin(a) * 24, rz: -Math.cos(a) * 24 });
      }
    }
    if (p.branch)
      spray(k, 7, 71, (i, q) => {
        const a = i * 2.4;
        const path = [
          [0, h * 0.5, 0],
          [Math.cos(a) * 0.02, h * 1.1, Math.sin(a) * 0.02],
          [Math.cos(a) * (0.1 + q() * 0.08), h * (1.6 + q() * 0.6), Math.sin(a) * (0.1 + q() * 0.08)],
        ];
        k.curve("grass", path, 0.0014, { steps: 7, sides: 5 });
        const twig = curve(path, 16);
        for (let j = 0; j < 16; j++) {
          k.ball("grass", twig[17 + j].map((v) => v + (q() - 0.5) * 0.006), [0.0045, 0.008, 0.0045], { sides: 8, rows: 6 });
        }
      });
  },
  candles(k, { p, w, d, h }) {
    for (const [x, z, a] of [[-0.3, 0, 1], [0.05, 0.2, 0.7], [0.32, -0.12, 0.5], [0.02, -0.26, 0.86], [-0.16, 0.34, 0.4]].slice(0, p.n ?? 3)) {
      k.cyl("wax", [x * w, 0, z * d], w * 0.15, h * a - 0.02, { bevel: 0.004 });
      k.tube("dark", [[x * w, h * a - 0.022, z * d], [x * w + 0.001, h * a - 0.006, z * d]], 0.001, { sides: 6 });
      if (p.lit !== false) k.lathe("flame", [x * w, h * a - 0.01, z * d], [[0, 0], [0.0045, 0.006], [0.0035, 0.016], [0, 0.028]], { sides: 16 });
    }
  },
  bowl(k, { p, w, h }) {
    k.lathe(
      "main",
      [0, 0, 0],
      [[0, 0], [w * 0.2, 0], [w * 0.21, 0.006], [w * 0.4, h * 0.5], [w * 0.5, h * 0.98], [w * 0.49, h], [w * 0.38, h * 0.52], [w * 0.16, 0.014], [0, 0.012]],
      { sides: 72 },
    );
    if (p.keys) { k.tube("steel", ellipse(0.02, 0.02, 24).map(([a, b]) => [a, h * 0.2, b]), 0.0014, { closed: true, sides: 6 }); for (let i = 0; i < 3; i++) k.at([0.02, h * 0.2, 0], () => k.box("steel",
      [0.026, 0, 0], [0.05, 0.002, 0.012], 0.0006), { ry: i * 24 }); }
    // Пять плодов лежат на стенке чаши, шестой — на них.
    const low = 0.044 + 0.23 * (h * 0.52 - 0.014);
    const lift = Math.sqrt(Math.max(0.0009, 0.0049 - (w * 0.21) ** 2));
    if (p.fruit)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.257;
        k.ball(i % 2 ? "accent" : "bloom", [Math.cos(a) * w * (i ? 0.21 : 0), i ? low : low + lift, Math.sin(a) * w * (i ? 0.21 : 0)], [0.037, 0.034, 0.037]);
        k.tube("bark", [[Math.cos(a) * w * (i ? 0.21 : 0), (i ? low : low + lift) + 0.031, Math.sin(a) * w * (i ? 0.21 : 0)], [Math.cos(a) * w * (i ? 0.21 : 0) + 0.004, (i ? low : low + lift) + 0.046,
          Math.sin(a) * w * (i ? 0.21 : 0)]], 0.0013, { sides: 6 });
      }
  },
  clock(k, { p, w, d, h }) {
    if (p.form === "square") { k.box("main", [0, 0, -d * 0.15], [w, h, d * 0.7], 0.006); k.box("paper", [0, h * 0.04, d * 0.2 - 0.0005], [w * 0.92, h * 0.92, 0.002], 0.001); }
    else if (p.form === "sun") { k.cyl("main", [0, h / 2, -d / 2], w * 0.26, d * 0.7, { turn: [90, 0, 0], sides: 72 }); k.cyl("paper", [0, h / 2, d * 0.2 - 0.0005], w * 0.24, 0.002, { turn: [90, 0, 0],
      sides: 72 }); for (let i = 0; i < 24; i++) k.at([0, h / 2, -d * 0.2], () => k.box("main", [0, w * 0.25, 0], [0.007, w * (i % 2 ? 0.17 : 0.25), 0.005], 0.0015), { rz: i * 15 }); }
    else { k.cyl("main", [0, h / 2, -d / 2], w / 2, d * 0.7, { turn: [90, 0, 0], sides: 96, bevel: 0.003 }); k.cyl("paper", [0, h / 2, d * 0.2 - 0.0005], w * 0.46, 0.002, { turn: [90, 0, 0], sides: 96 }); }
    k.at([0, h / 2, d * 0.2 + 0.002], () => {
      const own = p.form === "sun" ? w * 0.52 : w;
      for (let i = 0; i < 12; i++) k.at([0, 0, 0], () => k.box("ink", [0, own * 0.38, 0], [i % 3 ? 0.003 : 0.006, own * 0.055, 0.0015], 0.0003), { rz: i * 30 });
      if (p.minutes) for (let i = 0; i < 60; i++) if (i % 5) k.at([0, 0, 0], () => k.box("ink", [0, own * 0.42, 0], [0.0014, own * 0.016, 0.0012], 0), { rz: i * 6 });
      if (p.second !== false) k.moves(run({ kind: "spin", axis: "z", speed: -0.105 }), [0, 0, 0.0066], () => k.box("pipered", [0, -own * 0.06, 0], [0.0018, own * 0.44, 0.001], 0.0002));
      k.at([0, 0, 0.002], () => k.box("ink", [0, -0.015, 0], [0.0075, own * 0.27, 0.002], 0.0006), { rz: 55 });
      k.at([0, 0, 0.0045], () => k.box("ink", [0, -0.02, 0], [0.0048, own * 0.4, 0.002], 0.0006), { rz: -60 });
      k.cyl("metal", [0, 0, 0], 0.008, 0.009, { turn: [90, 0, 0] });
    });
  },
  sculpture(k, { p, w, d, h }) {
    if (p.base !== false) { if (p.round) k.cyl("base", [0, 0, 0], w * 0.32, h * 0.1, { sides: 56 }); else k.box("base", [0, 0, 0], [w * 0.6, h * 0.1, d * 0.6], 0.003); }
    if (p.form === "stones") { let y = h * 0.1; for (let i = 0; i < 5; i++) { const t = h * (0.2 - i * 0.022); k.ball("main", [(i % 2 ? 1 : -1) * w * 0.02, y + t / 2, 0], [w * (0.36 - i * 0.055),
      t / 2 + 0.002, d * (0.34 - i * 0.05)], { sides: 40 }); y += t - 0.003; } return; }
    if (p.form === "ring") { k.tube("main", ellipse(w * 0.36, h * 0.4, 72).map(([a, b], i) => [a, h * 0.52 + b, Math.sin((i / 72) * Math.PI * 4) * d * 0.08]), (t) => Math.min(w,
      d) * (0.08 + 0.05 * Math.sin(t * Math.PI * 2)), { closed: true, sides: 24 }); return; }
    if (p.form === "wave") { for (let i = 0; i < 9; i++) k.at([(i - 4) * w * 0.095, h * 0.1, 0], () => k.box("main", [0, 0, 0], [w * 0.035, h * (0.5 + 0.38 * Math.sin(i * 0.7)), d * 0.44], 0.004), {
      ry: i * 7 - 28 }); return; }
    k.curve(
      "main",
      [
        [0, h * 0.1, 0],
        [w * 0.36, h * 0.3, d * 0.1],
        [w * 0.3, h * 0.62, -d * 0.1],
        [-w * 0.22, h * 0.66, d * 0.12],
        [-w * 0.34, h * 0.36, -d * 0.1],
        [0, h * 0.28, 0],
        [w * 0.12, h * 0.6, 0],
        [0, h * 0.94, 0],
      ],
      (t) => Math.min(w, d) * 0.12 * (0.75 + 0.4 * Math.sin(t * Math.PI)),
      { steps: 14, sides: 28 },
    );
  },
  tray(k, { p, w, d, h }) {
    if (p.empty) { k.slab("main", [0, 0, 0], roundedRect(w, d, 0.04), 0.012, { r: 0.004 }); k.tube("main", roundedRect(w - 0.01, d - 0.01, 0.036).map(([x, z]) => [x, h * 0.4, z]), 0.006, {
      closed: true }); k.sheet("main", [0, 0, 0], (u, v) => { const q = roundedRect(w - 0.01, d - 0.01, 0.036); const m = q[Math.round(v * q.length) % q.length]; return [m[0], 0.006 + u * (h * 0.4 - 0.006),
        m[1]]; }, 1, 44, [0.03, 1.4]); return; }
    // На подносе — свеча в стакане, ваза с веткой и две книги.
    k.box("pipeblue", [w * 0.2, 0.012, d * 0.05], [0.13, 0.018, 0.17], 0.002, { turn: [0, 14, 0] });
    k.box("ivory", [w * 0.2, 0.03, d * 0.05], [0.115, 0.016, 0.15], 0.002, { turn: [0, 6, 0] });
    k.lathe("ceramic", [-w * 0.24, 0.012, -d * 0.12], [[0, 0], [0.03, 0], [0.043, 0.03], [0.036, 0.07], [0.014, 0.1], [0.016, 0.116], [0.012, 0.116], [0.011, 0.09]], { sides: 40, smooth: 4 });
    for (let i = 0; i < 3; i++) k.tube("stem", [[-w * 0.24, 0.1, -d * 0.12], [-w * 0.24 + Math.cos(i * 2.1) * 0.03, h * 0.8, -d * 0.12 + Math.sin(i * 2.1) * 0.02], [-w * 0.24 + Math.cos(i * 2.1) * 0.06,
      h * 1.1, -d * 0.12 + Math.sin(i * 2.1) * 0.04]],
      0.0014, { sides: 6 });
    for (let i = 0; i < 12; i++) k.ball("bloom2", [-w * 0.24 + Math.cos(i * 2.1) * (0.03 + 0.03 * (i / 11)), h * (0.8 + 0.3 * (i / 11)), -d * 0.12 + Math.sin(i * 2.1) * (0.02 + 0.02 * (i / 11))], [0.009,
      0.012, 0.009], { sides: 12 });
    k.cyl("wax", [-w * 0.04, 0.014, d * 0.2], 0.03, 0.045, { sides: 32 });
    k.lathe("glass", [-w * 0.04, 0.012, d * 0.2], [[0, 0], [0.034, 0], [0.036, 0.07], [0.034, 0.07], [0.032, 0.003], [0, 0.003]], { sides: 32 });
    k.cyl("dark", [-w * 0.04, 0.058, d * 0.2], 0.001, 0.009, { sides: 6 });
    k.slab("main", [0, 0, 0], roundedRect(w, d, 0.04), 0.012, { r: 0.004 });
    k.tube("main", roundedRect(w - 0.01, d - 0.01, 0.036).map(([x, z]) => [x, h * 0.7, z]), 0.006, { closed: true });
    k.sheet(
      "main",
      [0, 0, 0],
      (u, v) => {
        const q = roundedRect(w - 0.01, d - 0.01, 0.036);
        const m = q[Math.round(v * q.length) % q.length];
        return [m[0], 0.006 + u * (h * 0.7 - 0.006), m[1]];
      },
      1,
      44,
      [0.03, 1.4],
    );
  },
  basket(k, { p, w, d, h }) {
    const r = w / 2;
    if (p.lid) k.moves(steps([{ shift: [0, 0.05, d + 0.04], from: 0, to: 0.6 }, { shift: [0, -h - 0.051, 0], from: 0.6, to: 1 }]), [0, h - 0.004, 0], () => { k.lathe("main", [0, 0, 0], [[r * 0.98, 0], [r * 0.9,
      0.02], [r * 0.4, 0.032], [0, 0.034]], { sides: 56,
      sz: d / w }); k.ball("main", [0, 0.04, 0], 0.014); });
    for (let j = 0; j < 14; j++) {
      const y = 0.008 + (j / 13) * (h - 0.016);
      const q = r * (0.82 + 0.18 * Math.sin((j / 13) * Math.PI * 0.75));
      k.tube(
        "main",
        Array.from({ length: 72 }, (_, i) => {
          const a = (i / 72) * TAU;
          const c = q + 0.0035 * Math.sin(a * 18 + (j % 2) * Math.PI);
          return [Math.cos(a) * c, y, Math.sin(a) * c * (d / w)];
        }),
        h / 25,
        { closed: true, sides: 8 },
      );
    }
    k.cyl("main", [0, 0, 0], r * 0.8, 0.012, { sides: 48 });
    if (p.handles !== false) for (const s of [-1, 1])
      k.curve("main", [[s * r * 0.96, h * 0.9, -0.05], [s * r * 1.04, h * 1.02, -0.03], [s * r * 1.04, h * 1.02, 0.03], [s * r * 0.96, h * 0.9, 0.05]], 0.007);
    if (p.blanket) k.cushion("accent", [0, h * 0.5, 0], [w * 0.7, h * 0.66, d * 0.7], { r: 0.08, puff: [0.02, 0.03, 0.02], wrinkle: 0.009 });
  },
  pillow(k, { p, w, d, h }) {
    k.at([0, 0.004, d * 0.2], () => throwPillow(k, "main", w, { h: p.shape === "round" ? w : h, t: Math.max(0.1, d), chop: p.chop ? 0.08 : 0, shape: p.shape, edge: p.edge, tuft: p.tuft }), {
      rx: ["bolster", "knot"].includes(p.shape) ? 0 : -14 });
  },
  plaid(k, { p, w, d, h }) {
    k.sheet(
      "main",
      [0, 0, 0],
      (u, v) => [(v - 0.5) * w + 0.012 * Math.sin(u * 12), 0.016 + h * 0.5 * Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.sin(v * 9 + u * 5)) + 0.006 * Math.sin(v * 26), (u - 0.5) * d + 0.01 * Math.sin(v * 14)],
      40,
      48,
      [d * 1.2, w * 1.2],
    );
    // Бахрома или кант по коротким краям.
    if (p.edge === "fringe") for (let i = 0; i < Math.round(w / 0.016); i++) for (const s of [-1, 1]) k.curve("fringe", [[-w / 2 + (i + 0.5) * 0.016, 0.02, s * d * 0.49], [-w / 2 + (i + 0.5) * 0.016 + 0.002,
      0.012, s * (d * 0.49 + 0.03)], [-w / 2 + (i + 0.5) * 0.016 - 0.002 * s, 0.004, s * (d * 0.49 + 0.06)]], 0.0018, { sides: 5 });
  },
  partition(k, { p, w, h }) {
    const n = p.n ?? 3;
    const pw = w / n;
    for (let i = 0; i < n; i++)
      k.at(
        [-w / 2 + pw * (i + 0.5), 0, 0],
        () => {
          for (const s of [-1, 1]) k.box("legs", [s * (pw / 2 - 0.018), 0, 0], [0.036, h, 0.026], 0.004, { grain: "y" });
          for (const y of [0.08, h * 0.5, h - 0.05]) k.box("legs", [0, y, 0], [pw - 0.07, 0.04, 0.026], 0.004, { grain: "x" });
          for (const y of [0.3, h - 0.3]) if (i) k.cyl("metal", [-pw / 2, y, 0], 0.006, 0.07, { sides: 16 });
          if (p.fill === "cloth") k.box("sheet", [0, 0.12, 0], [pw - 0.068, h - 0.17, 0.004], 0.001);
          else if (p.fill === "solid") k.box("main", [0, 0.12, 0], [pw - 0.068, h - 0.17, 0.012], 0.002, { grain: "y" });
          else if (p.fill === "cane" || (p.cane && !p.fill)) k.box("cane", [0, 0.12, 0], [pw - 0.068, h - 0.17, 0.006], 0.001);
          else for (let j = 0; j < (p.bars ?? 9); j++) k.box("legs", [-pw / 2 + 0.06 + (j * (pw - 0.12)) / ((p.bars ?? 9) - 1), 0.12, 0], [0.012, h - 0.17, 0.014], 0.003, { grain: "y" });
        },
        { ry: i % 2 ? 16 : -16 },
      );
  },
  slats(k, { p, w, d, h }) {
    const n = p.n ?? Math.max(2, Math.round(w / 0.04));
    for (let i = 0; i < n; i++) k.box("main", [-w / 2 + (w * (i + 0.5)) / n, 0, 0], [Math.min(0.021, (w / n) * 0.6), h, d * (p.wave ? 0.6 + 0.4 * Math.sin(i * 0.5) ** 2 : 1)], p.round ? 0.009 : 0.002, { grain: "y" });
    if (p.back !== false) k.box("dark", [0, 0, -d / 2 + 0.003], [w, h, 0.006], 0.001);
  },
  shelfledge(k, { p, w, d, h }) {
    k.box("main", [0, 0, 0], [w, h, d], 0.0025, { grain: "x" });
    if (p.items) for (let i = 0; i < Math.min(4, Math.floor(w / 0.22)); i++) k.at([-w / 2 + 0.13 + i * 0.24, h, -d * 0.2], () => { k.box("dark", [0, 0, 0], [0.18, 0.24 - (i % 2) * 0.05, 0.012],
      0.002); k.box("paper", [0, 0.012, 0.0062], [0.156, 0.216 - (i % 2) * 0.05, 0.001], 0); k.box(["bloom", "uisky", "leaf", "lid"][i], [0, 0.05, 0.0068], [0.09, 0.13 - (i % 2) * 0.05, 0.001], 0); }, { rx: -7 });
    if (p.lip) k.box("main", [0, h * 0.6, d / 2 - 0.006], [w, h * 0.9, 0.012], 0.002, { grain: "x" });
  },
  bracketshelf(k, { p, w, d, h }) {
    if (p.brackets === "solid") for (const s of [-1, 1]) k.plate("metal", [s * w * 0.36 - 0.002, h - 0.03, 0], [[-0.012, 0], [0.012, 0], [0.012, -0.004], [-0.012, -0.004]], 0.004);
    if (p.items) { for (let i = 0; i < 4; i++) k.box(["accent", "ink", "pipeblue", "paper"][i], [-w * 0.3 + i * 0.027, h, -d * 0.1], [0.024, 0.2 - i * 0.012, d * 0.6], 0.002); k.lathe("ceramic", [w * 0.24, h,
      0], [[0, 0], [0.034, 0], [0.05, 0.05], [0.02, 0.1], [0.024, 0.12], [0.018, 0.12], [0.014, 0.1]], { sides: 32, smooth: 3 }); }
    k.box("main", [0, h - 0.03, 0], [w, 0.03, d], 0.004, { grain: "x" });
    for (const s of [-1, 1])
      k.pipe("metal", [[s * w * 0.36, 0, -d / 2 + 0.006], [s * w * 0.36, h - 0.034, -d / 2 + 0.006], [s * w * 0.36, h - 0.034, d / 2 - 0.02]], 0.0062, 0.012);
  },
  moss(k, { p, w, d, h }) {
    k.box("leaf", [0, 0, -d * 0.3], [w, h, d * 0.3], 0.002);
    spray(k, Math.min(900, Math.round(w * h * 900)), 83, (i, q) =>
      k.ball(p.mix && i % 4 === 0 ? "stem" : p.mix && i % 7 === 0 ? "grass" : "leaf", [(q() - 0.5) * (w - 0.04), 0.02 + q() * (h - 0.04), -d * 0.1], [0.03 + q() * 0.034, 0.028 + q() * 0.032,
        d * (0.2 + q() * 0.34)], { sides: 12, rows: 7 }),
    );
  },
  default(k, { w, d, h }) {
    k.box("main", [0, 0, 0], [w, h, d], 0.006);
  },
};

/** Мелочи для полок и столов. */
export function decor(k, o, p) {
  const { w, d, h } = o;
  const rnd = dice(17);
  (DECORS[p.kind] ?? DECORS.default)(k, { p, w, d, h, rnd });
}
