/** Строительные элементы: балки, ригели, колонны, арки, пандусы, ступени, подиумы, короба, ниши и перегородки. */
import { layers } from "./floor-layers.js";
import { runners } from "./carcass.js";
import { fill } from "./stuff.js";

const BLOCK = { steps: 1 };
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));

const BEAMS = {
  rect: (k, w, h, d, r) => k.box("main", [0, 0, 0], [w, h, d], r, { grain: "x" }),
  /** Ригель с полками под плиты. */
  ledge(k, w, h, d, r) {
    k.box("main", [0, 0, 0], [w, h * 0.45, d], r, BLOCK);
    k.box("main", [0, h * 0.45, 0], [w, h * 0.55, d * 0.55], r, BLOCK);
  },
  ibeam(k, w, h, d) {
    const t = Math.max(0.006, d * 0.09);
    for (const y of [0, h - t]) k.box("main", [0, y, 0], [w, t, d], 0.0015, BLOCK);
    k.box("main", [0, t, 0], [w, h - 2 * t, t * 0.8], 0.001, BLOCK);
  },
  channel(k, w, h, d) {
    const t = Math.max(0.006, d * 0.11);
    for (const y of [0, h - t]) k.box("main", [0, y, 0], [w, t, d], 0.0015, BLOCK);
    k.box("main", [0, 0, -d / 2 + t / 2], [w, h, t], 0.0015, BLOCK);
  },
  /** Декоративная балка: пустотелый П-образный короб с прожилками и железными стяжками. */
  timber(k, w, h, d) {
    k.box("main", [0, 0, 0], [w, h, d], 0.008, { steps: 3, grain: "x" });
    const n = Math.max(2, Math.round(w / 1.4));
    for (let i = 0; i < n; i++) k.box("metal", [-w / 2 + 0.2 + ((w - 0.4) * i) / (n - 1), -0.003, 0], [0.05, h + 0.006, d + 0.006], 0.001, BLOCK);
  },
  truss(k, w, h, d) {
    for (const y of [0, h - 0.04]) k.box("main", [0, y, 0], [w, 0.04, Math.min(d, 0.06)], 0.003, BLOCK);
    const n = Math.max(2, Math.round(w / h / 1.6)) * 2;
    for (let i = 0; i < n; i++) k.pipe("main", [[-w / 2 + (w * i) / n, i % 2 ? h - 0.02 : 0.02, 0], [-w / 2 + (w * (i + 1)) / n, i % 2 ? 0.02 : h - 0.02, 0]], 0.011);
  },
};
const COLUMNS = {
  rect: (k, w, h, d, r) => k.box("main", [0, 0, 0], [w, h, d], r, BLOCK),
  round: (k, w, h, d) => k.at([0, 0, 0], () => k.cyl("main", [0, 0, 0], w / 2, h, { sides: 64, bevel: 0.001 }), { s: [1, 1, d / w] }),
  ibeam: (k, w, h, d) => {
    const t = Math.max(0.008, w * 0.08);
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - t / 2), 0, 0], [t, h, d], 0.0015, BLOCK);
    k.box("main", [0, 0, 0], [w - 2 * t, h, t * 0.8], 0.001, BLOCK);
    for (const s of [-1, 1]) for (const z of [-1, 1]) k.cyl("metal", [s * w * 0.3, 0.012, z * d * 0.3], 0.011, 0.014, { sides: 6 });
    k.box("main", [0, 0, 0], [w * 1.35, 0.012, d * 1.35], 0.001, BLOCK);
  },
  classic(k, w, h, d) {
    const r = w * 0.36;
    k.box("main", [0, 0, 0], [w, 0.06, d], 0.004);
    k.box("main", [0, h - 0.06, 0], [w, 0.06, d], 0.004);
    k.lathe("main", [0, 0.06, 0], [[r * 1.3, 0], [r * 1.3, 0.03], [r * 1.12, 0.05], [r * 1.18, 0.075], [r, 0.1], [r * 0.86, h - 0.26], [r * 0.98, h - 0.235], [r * 0.9, h - 0.21], [r * 1.28, h - 0.15], [r * 1.28,
      h - 0.12]], { sides: 56 });
    for (const [x, , z] of ring(18, (a) => [Math.cos(a), 0, Math.sin(a)])) k.cyl("main", [x * r * 0.9, 0.18, z * r * 0.9], r * 0.09, h - 0.52, { sides: 10 });
  },
};

/** Высота свода арки над пятой: t от −1 до 1 поперёк проёма. */
const VAULTS = {
  round: (t) => Math.sqrt(1 - t * t), ellipse: (t) => Math.sqrt(1 - t * t), segment: (t) => 1 - t * t, gothic: (t) => Math.sqrt(4 - (1 + Math.abs(t)) ** 2) / Math.sqrt(3),
  portal: () => 1, trapeze: (t) => Math.min(1, (1 - Math.abs(t)) / 0.35),
};
function arch(k, { w, h, d }, { vault = "round", post = 0.12, rise, keystone }) {
  const half = w / 2 - post;
  const lift = Math.min(h * 0.6, rise ?? { round: half, ellipse: half * 0.6, segment: half * 0.35, gothic: half * 1.5, portal: 0, trapeze: half * 0.4 }[vault]);
  const base = h - post - lift;
  for (const s of [-1, 1]) k.box("main", [s * (w / 2 - post / 2), 0, 0], [post, h, d], 0.002, { steps: 1, grain: "x" });
  const y = (v) => base + lift * VAULTS[vault](Math.max(-1, Math.min(1, v)));
  for (const s of [-1, 1]) k.sheet("main", [0, 0, 0], (u, v) => {
    const t = s * (2 * v - 1);
    return [t * half, y(t) + (h - y(t)) * u, s * (d / 2 - 0.0005)];
  }, 1, 56, [h - base, 2 * half]);
  k.sheet("main", [0, 0, 0], (u, v) => [(1 - 2 * v) * half, y(1 - 2 * v), (0.5 - u) * d], 1, 56, [d, 2 * half + lift]);
  k.box("main", [0, h - 0.002, 0], [2 * half, 0.002, d], 0.0004, BLOCK);
  if (keystone) k.box("main", [0, y(0) - 0.04, 0], [0.13, Math.min(0.3, h - y(0)) + 0.02, d + 0.03], 0.006, { steps: 3 });
  // Замковый камень клинчатый: по бокам — два скошенных соседа.
  if (keystone) for (const s of [-1, 1]) k.at([s * 0.1, y(0) - 0.025, 0], () => k.box("main", [0, 0, 0], [0.07, Math.min(0.27, h - y(0) - 0.01), d + 0.018], 0.005, { steps: 3 }), { rz: -s * 7 });
}

function rail(k, [x0, y0], [x1, y1], z, slot = "metal") {
  k.tube(slot, [[x0 - 0.12, y0 + 0.9, z], [x0, y0 + 0.9, z], [x1, y1 + 0.9, z], [x1 + 0.12, y1 + 0.9, z]], 0.02);
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.9));
  for (let i = 0; i <= n; i++) k.cyl(slot, [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, z], 0.014, 0.9, { sides: 18 });
}
function ramp(k, { w, h, d }, { rails, land = 0 }) {
  const run = w - land;
  const q = (y) => [[-w / 2, 0], [-w / 2 + run, y], [w / 2, y]];
  const top = q(h);
  for (let i = 0; i < 2; i++) {
    const [[x0, y0], [x1, y1]] = [top[i], top[i + 1]];
    if (x1 - x0 < 0.001) continue;
    k.sheet("main", [0, 0, 0], (u, v) => [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, (u - 0.5) * d], 1, 1, [d, x1 - x0]);
    for (const s of [-1, 1]) k.sheet("main", [0, 0, 0], (u, v) => {
      const t = s > 0 ? v : 1 - v;
      return [x0 + (x1 - x0) * t, (y0 + (y1 - y0) * t) * u, (s * d) / 2];
    }, 1, 1, [h, x1 - x0]);
  }
  k.sheet("main", [0, 0, 0], (u, v) => [w / 2, h * u, (0.5 - v) * d], 1, 1, [h, d]);
  if (rails) for (const s of [-1, 1]) {
    rail(k, [-w / 2 + 0.05, 0], [-w / 2 + run, h], s * (d / 2 - 0.04));
    k.box("main", [0, 0, s * (d / 2 - 0.015)], [0.001, 0.001, 0.001], 0);
  }
}
/** Ступени поднимаются вдоль x; open — без подступенков, на косоурах. */
function steps(k, { w, h, d }, { n = 3, open, rails, lit }) {
  const [run, up] = [w / n, h / n];
  const thick = Math.min(0.02, up * 0.6);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + run * (i + 0.5);
    if (open) k.box("main", [x + 0.01, up * (i + 1) - Math.min(0.04, up), 0], [run + 0.03, Math.min(0.04, up), d], 0.004, { steps: 3, grain: "z" });
    else {
      k.box("base", [x, 0, 0], [run, up * (i + 1) - thick, d - 0.01], 0.002, BLOCK);
      k.box("main", [x - 0.01, up * (i + 1) - thick, 0], [run + 0.02, thick, d], 0.004, { steps: 3, grain: "z" });
    }
    if (lit) k.box("glow", [x - run / 2 - 0.004, up * (i + 1) - Math.min(0.026, up * 0.9), 0], [0.006, 0.005, d - 0.04], 0.001);
  }
  if (open) for (const s of [-1, 1]) k.pipe("metal", [[-w / 2 + 0.03, 0.03, s * d * 0.32], [w / 2, h - 0.06, s * d * 0.32]], 0.03);
  if (rails) for (const s of [-1, 1]) rail(k, [-w / 2 + 0.05, up], [w / 2 - 0.05, h], s * (d / 2 - 0.05));
}
function platform(k, { w, h, d }, { drawers = 0, lit, round }) {
  if (round) k.at([0, 0, 0], () => k.cyl("main", [0, 0, 0], w / 2, h, { sides: 72, bevel: 0.003 }), { s: [1, 1, d / w] });
  else {
    // С ящиками подиум пустотелый: рама с перегородками, внутрь которой они задвигаются.
    if (drawers) {
      k.box("base", [0, 0, -d / 2 + 0.024], [w - 0.03, h - 0.022, 0.018], 0.002);
      for (let i = 0; i <= drawers; i++) k.box("base", [(w - 0.048) * (i / drawers - 0.5), 0, -0.002], [0.018, h - 0.022, d - 0.034], 0.001);
      k.box("base", [0, 0, 0], [w - 0.03, 0.012, d - 0.034], 0.001);
    } else k.box("base", [0, 0, 0], [w - 0.03, h - 0.022, d - 0.03], 0.002, BLOCK);
    k.box("main", [0, h - 0.022, 0], [w, 0.022, d], 0.004, { steps: 3, grain: "x" });
  }
  if (lit) k.box("glow", [0, h - 0.03, d / 2 - 0.012], [w - 0.06, 0.006, 0.006], 0.001);
  const own = w / Math.max(1, drawers);
  const long = Math.min(0.65, d * 0.65);
  for (let i = 0; i < drawers; i++) runners(k, "steel", [-w / 2 + own * (i + 0.5), h * 0.3, d / 2 - 0.012 - long / 2], own - 0.05, long, 0.018);
  for (let i = 0; i < drawers; i++) {
    const [motion, at] = [{ kind: "slide", shift: [0, 0, long - 0.08], group: `drawer${i}` }, [-w / 2 + own * (i + 0.5), 0.03, d / 2 - 0.012]];
    k.moves(motion, at, () => {
    k.box("base", [0, 0, 0], [own - 0.02, h - 0.07, 0.018], 0.002);
    k.box("base", [0, 0.01, -long / 2], [own - 0.06, 0.012, long], 0.001);
    for (const s of [-1, 1]) k.box("base", [s * (own / 2 - 0.03), 0.01, -long / 2], [0.012, (h - 0.07) * 0.75, long], 0.001);
    k.box("dark", [0, h - 0.1, 0.006], [0.14, 0.018, 0.008], 0.004);
    });
    k.moves({ ...motion, inside: true }, at, () => fill(k, i % 2 ? "boxes" : "clothes", { x: 0, y: 0.022, z: -long / 2, w: own - 0.09, h: h - 0.09, d: long - 0.06 }, i));
  }
}
/** Стенка с нишами: rows × n проёмов, глухая задняя часть. */
function niches(k, { w, h, d }, { n: wide = 2, rows: tall = 2, lit, deep = 0.8, arched }) {
  const [side, bottom] = [Math.min(0.14, w * 0.12), Math.min(0.35, h * 0.14)];
  // Ниша меньше 12 см уже не ниша: лишние ряды и столбцы в стену не помещаются.
  const fits = (long, edge, count) => Math.max(1, Math.min(count, Math.floor((long - edge * 2 + side) / (side + 0.12))));
  const [n, rows] = [fits(w, side, wide), fits(h, bottom, tall)];
  const [cw, ch] = [(w - side * (n + 1)) / n, (h - bottom * 2 - side * (rows - 1)) / rows];
  const cut = d * deep;
  k.box("main", [0, 0, -d / 2 + (d - cut) / 2], [w, h, d - cut], 0.001, BLOCK);
  const z = d / 2 - cut / 2;
  for (let i = 0; i <= n; i++) k.box("main", [-w / 2 + side / 2 + i * (cw + side), 0, z], [side, h, cut], 0.0015, BLOCK);
  for (let j = 0; j <= rows; j++) {
    const y = j === 0 ? 0 : bottom + j * ch + (j - 1) * side;
    const high = j === 0 || j === rows ? bottom : side;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + side + cw / 2 + i * (cw + side);
      k.box("main", [x, y, z], [cw + 0.002, high, cut], 0.0015, BLOCK);
      if (lit && j > 0) k.box("glow", [x, y - 0.006, z + cut * 0.3], [cw - 0.04, 0.005, 0.01], 0.001);
      if (lit && j > 0) k.light([x, y - 0.05, z + cut * 0.2], { power: 160, kelvin: 3000, down: true });
      if (arched && j < rows) {
        const top = y + high + ch;
        const rise = Math.min(cw / 2, ch * 0.75);
        k.sheet("main", [x, 0, d / 2 - 0.001], (u, v) => {
          const t = 2 * v - 1;
          const low = top - rise + rise * Math.sqrt(1 - t * t);
          return [(t * cw) / 2, low + (top - low) * u, 0];
        }, 1, 32, [cw / 2, cw]);
      }
    }
  }
}
function screen(k, { w, h, d }, { panel = "glass", n = 4, rows = 3, door }) {
  if (panel === "slats") {
    const count = Math.max(3, Math.round(w / 0.09));
    for (let i = 0; i < count; i++) k.box("main", [-w / 2 + ((i + 0.5) * w) / count, 0, 0], [0.032, h, d], 0.003, { grain: "y" });
    return;
  }
  if (panel === "blocks") {
    const [nx, ny] = [Math.max(1, Math.round(w / 0.19)), Math.max(1, Math.round(h / 0.19))];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) k.box("frosted", [-w / 2 + ((i + 0.5) * w) / nx, (j * h) / ny + 0.003, 0], [w / nx - 0.008, h / ny - 0.008, d], 0.012, { steps: 3 });
    // Швы — рёбрами между блоками, чтобы сквозь стекло был виден свет.
    for (let i = 0; i <= nx; i++) k.box("main", [-w / 2 + (i * w) / nx, 0, 0], [0.009, h, d * 0.72], 0.001, BLOCK);
    for (let j = 0; j <= ny; j++) k.box("main", [0, (j * h) / ny - (j ? 0.0045 : 0), 0], [w, 0.009, d * 0.72], 0.001, BLOCK);
    return;
  }
  const bar = 0.04;
  const wing = (x, width) => k.at([x, 0, 0], () => {
    for (const s of [-1, 1]) k.box("main", [s * (width / 2 - bar / 2), 0, 0], [bar, h, d], 0.002, { grain: "y" });
    for (const y of [0, h - bar]) k.box("main", [0, y, 0], [width - 2 * bar, bar, d], 0.002);
    k.box(panel === "frost" ? "frosted" : "glass", [0, bar, 0], [width - 2 * bar, h - 2 * bar, 0.008], 0.0006);
    const inner = Math.max(1, Math.round((width / w) * n));
    for (let i = 1; i < inner; i++) k.box("main", [-width / 2 + (width * i) / inner, bar, 0], [0.018, h - 2 * bar, d * 0.7], 0.001);
    for (let j = 1; j < rows; j++) k.box("main", [0, (h * j) / rows, 0], [width - 2 * bar, 0.018, d * 0.7], 0.001);
  });
  if (!door) return wing(0, w);
  const leaf = Math.min(0.9, w * 0.45);
  wing(-leaf / 2, w - leaf);
  k.moves({ kind: "slide", shift: [-leaf + 0.05, 0, 0] }, [w / 2 - leaf / 2, 0, d], () => {
    wing(0, leaf);
    k.box("metal", [-leaf / 2 + 0.06, 0.9, d / 2 + 0.012], [0.014, 0.3, 0.014], 0.003);
    for (const y of [0.92, 1.166]) k.box("metal", [-leaf / 2 + 0.06, y, d / 2 - 0.002], [0.01, 0.014, 0.036], 0.001);
  });
  return null;
}
/** Труба, стояк или вентканал. */
function shaft(k, { w, h, d }, { hatch }) {
  if (!hatch) {
    k.box("main", [0, 0, 0], [w, h, d], 0.0015, BLOCK);
    return;
  }
  // За лючком — настоящая ниша со стояками, а не нарисованный прямоугольник.
  const [a, b, deep] = [Math.min(0.4, w - 0.08), 0.5, Math.min(0.12, d * 0.6)];
  const face = d / 2 - deep / 2;
  k.box("main", [0, 0, -deep / 2], [w, h, d - deep], 0.0015, BLOCK);
  k.box("main", [0, 0, face], [w, 0.75, deep], 0.0015, BLOCK);
  k.box("main", [0, 0.756 + b, face], [w, h - 0.756 - b, deep], 0.0015, BLOCK);
  for (const s of [-1, 1]) k.box("main", [s * (w / 4 + a / 4 + 0.0015), 0.75, face], [(w - a) / 2 - 0.003, b + 0.006, deep], 0.0015, BLOCK);
  k.moves({ kind: "turn", axis: "y", angle: -100 }, [-a / 2, 0.753, d / 2 + 0.001], () => k.box("main", [a / 2, 0, 0], [a, b, 0.004], 0.001));
  for (const [x, slot] of [[-0.07, "pipeblue"], [0.07, "pipered"]]) k.cyl(slot, [x, 0.74, d / 2 - deep * 0.55], 0.013, b + 0.03, { sides: 16 });
}
/** Филёнка в рамке из молдинга. */
function panel(k, x, y, z, a, tall) {
  for (const e of [-1, 1]) { k.box("main", [x + (e * a) / 2, y, z], [0.022, tall, 0.014], 0.005, { steps: 3 }); k.box("main", [x, y + (e > 0 ? tall - 0.022 : 0), z], [a, 0.022, 0.014], 0.005, { steps: 3 }); }
}
/** Кладка с перевязкой: кирпич либо газоблок. */
const course = (a, b, gap) => (k, w, h, d) => {
  k.box("plaster", [0, 0, 0], [w - 0.008, h - 0.002, d - 0.008], 0, BLOCK);
  const rowsOf = Math.max(1, Math.round(h / (b + gap)));
  const step = h / rowsOf;
  for (let j = 0; j < rowsOf; j++) {
    // Перевязка: каждый второй ряд сдвинут на полкамня, крайние камни подрезаны.
    let x = -w / 2 - (j % 2 ? (a + gap) / 2 : 0);
    for (; x < w / 2 - 0.004; x += a + gap) {
      const [l, r] = [Math.max(x, -w / 2), Math.min(x + a, w / 2)];
      if (r - l > 0.012) k.box("main", [(l + r) / 2, j * step + gap / 2, 0], [r - l, step - gap, d], 0.0025, BLOCK);
    }
  }
};
const solid = (k, w, h, d) => k.box("main", [0, 0, 0], [w, h, d], 0.002, BLOCK);
/** Тело перегородки: гладкая, кладка с раствором, газоблок, каркас с листом, рейки, филёнки. */
const MASONRY = {
  plain: solid,
  brick: course(0.25, 0.065, 0.01),
  block: course(0.6, 0.25, 0.003),
  frame(k, w, h, d) {
    // Со стороны спинки лист снят: видны стойки, направляющие и вата.
    for (const y of [0, h - 0.04]) k.box("steel", [0, y, 0], [w, 0.04, d - 0.026], 0.001, BLOCK);
    const n = Math.max(2, Math.ceil(w / 0.6) + 1);
    for (let i = 0; i < n; i++) k.box("steel", [-w / 2 + 0.025 + ((w - 0.05) * i) / (n - 1), 0.04, 0], [0.048, h - 0.08, d - 0.03], 0.001, BLOCK);
    for (let i = 0; i < n - 1; i++) k.cushion("insulation", [-w / 2 + 0.025 + ((w - 0.05) * (i + 0.5)) / (n - 1), 0.045, 0], [(w - 0.05) / (n - 1) - 0.056, h - 0.09, d - 0.04], { r: 0.012, puff: [0, 0, 0.004] });
    k.box("main", [0, 0, d / 2 - 0.00625], [w, h, 0.0125], 0.001, BLOCK);
  },
  slats(k, w, h, d) {
    solid(k, w, h, d - 0.03);
    const n = Math.max(3, Math.round(w / 0.045));
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) k.box("top", [-w / 2 + (w * (i + 0.5)) / n, 0, s * (d / 2 - 0.0075)], [(w / n) * 0.6, h, 0.015], 0.002, { steps: 1, grain: "y" });
  },
  panels(k, w, h, d) {
    solid(k, w, h, d - 0.03);
    const n = Math.max(1, Math.round(w / 0.7));
    const wide = w / n;
    const rows = h > 1.6 ? [[0.1, 0.7], [0.92, h - 1.02]] : [[0.1, h - 0.2]];
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (const [y, tall] of rows) panel(k, -w / 2 + wide * (i + 0.5), y, s * (d / 2 - 0.009), wide - 0.16, tall);
  },
};
function masonry(k, w, h, d, { finish = "plain", skirt }) {
  if (skirt) for (const s of [-1, 1]) k.box("top", [0, 0, s * (d / 2 + 0.006)], [w, 0.08, 0.012], 0.003, { steps: 2, grain: "x" });
  MASONRY[finish](k, w, h, d);
}
const KINDS = {
  layers,
  beam: (k, o, p) => BEAMS[p.profile ?? "rect"](k, o.w, o.h, o.d, 0.003),
  column: (k, o, p) => COLUMNS[p.profile ?? "rect"](k, o.w, o.h, o.d, 0.002),
  arch, ramp, steps, platform, niches, screen, shaft,
  wall(k, { w, h, d }, p) {
    const top = p.shelf ? h - 0.03 : h;
    masonry(k, w, top, d, p);
    if (p.shelf) k.box("top", [0, top, 0], [w + 0.02, 0.03, d + 0.06], 0.005, { steps: 3, grain: "x" });
  },
  halfwall(k, { w, h, d }, p) {
    masonry(k, w, h - 0.03, d, p);
    if (p.shelf) k.box("top", [0, h, 0], [w * 0.9, 0.22, 0.02], 0.004, { steps: 2, grain: "x" });
    k.box("top", [0, h - 0.03, 0], [w + 0.02, 0.03, d + 0.04], 0.005, { steps: 3, grain: "x" });
  },
  curve(k, { w, h, d }, { depth = 0.4 }) {
    const at = (t, off) => {
      const a = (t - 0.5) * Math.PI * 0.9;
      const [sx, sz] = [w / 2 / Math.sin(Math.PI * 0.45), depth];
      return [Math.sin(a) * (sx + off), 0, Math.cos(a) * (sz + off)];
    };
    for (const s of [-1, 1]) k.sheet("main", [0, 0, -depth / 2], (u, v) => {
      const [x, , z] = at(s > 0 ? v : 1 - v, (s * d) / 2);
      return [x, u * h, z];
    }, 1, 48, [h, w * 1.3]);
    k.sheet("main", [0, 0, -depth / 2], (u, v) => {
      const [x, , z] = at(v, (0.5 - u) * d);
      return [x, h, z];
    }, 1, 48, [d, w * 1.3]);
  },
};
export const structure = (k, o, p) => KINDS[p.kind](k, o, p);
