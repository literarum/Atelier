/** Сантехника. Керамика строится сечениями, поэтому борта и чаши остаются гладкими. */
import * as G from "../geometry.js";
import { ellipse, roundedRect } from "../geometry.js";
import { plate } from "../plate.js";
import { run, stream } from "./carcass.js";

/** Чаша по сечениям: каждое — [высота, полуширина, полуглубина, сдвиг по z, «квадратность»]. */
function loft(k, slot, sections, at = [0, 0, 0], sides = 72) {
  const point = (s, v) => {
    const a = v * Math.PI * 2;
    const f = (q) => Math.sign(q) * Math.abs(q) ** (2 / (s[4] ?? 2));
    return [f(Math.cos(a)) * s[1], s[0], f(Math.sin(a)) * s[2] + (s[3] ?? 0)];
  };
  const steps = 4;
  const gap = (j) => (sections[j] && sections[j + 1] ? Math.sqrt(Math.max(1e-6, Math.hypot(...[0, 1, 2].map((q) => sections[j][q] - sections[j + 1][q])))) : 1e-3);
  k.sheet(
    slot,
    at,
    (u, v) => {
      const t = u * (sections.length - 1);
      const i = Math.min(sections.length - 2, Math.floor(t));
      const g = t - i;
      const pick = (j) => sections[Math.max(0, Math.min(sections.length - 1, j))];
      const [a, b, c, d] = [point(pick(i - 1), v), point(pick(i), v), point(pick(i + 1), v), point(pick(i + 2), v)];
      // Шаг между сечениями учитывается: иначе рядом с близкими сечениями кривая перехлёстывалась и на бортах появлялись складки.
      const [near, own, next] = [gap(i - 1), gap(i), gap(i + 1)];
      return b.map((q, n) => {
        const from = ((c[n] - a[n]) / (near + own)) * own;
        const to = ((d[n] - q) / (own + next)) * own;
        return q + from * g + (3 * (c[n] - q) - 2 * from - to) * g * g + (2 * (q - c[n]) + from + to) * g ** 3;
      });
    },
    (sections.length - 1) * steps,
    sides,
    [0.6, 1.4],
  );
}
const water = (k, at, rx, rz, power = 2) => k.slab("water", at, ellipse(rx, rz, 48, power), 0.002, { r: 0.0005, steps: 1 });

/** Крестовой или барашковый вентиль: ось вдоль y. */
const valveHead = (k, r = 0.024) => { k.lathe("metal", [0, 0, 0], [[0, 0], [0.017, 0], [0.017, 0.01], [0.011, 0.02], [0.011, 0.03], [0, 0.03]], { sides: 36 }); for (const a of [0, 90]) k.at([0, 0.036, 0],
  () => { k.tube("metal", [[-r, 0, 0], [r, 0, 0]], 0.0052, { sides: 16 }); for (const s of [-1, 1]) k.ball("metal", [s * r, 0, 0], [0.0078, 0.0078, 0.0078], { sides: 20 }); }, { ry: a + 45 }); k.cyl("metal", [0,
    0.03, 0], 0.009, 0.012, { sides: 28, bevel: 0.002 }); };
/** Управление: рычаг, два вентиля, рычаг сбоку или сенсор. place — где рычаг у этого смесителя. */
function control(k, p, h, z, usual) {
  const kind = p.lever ?? "stick";
  if (kind === "stick") return usual();
  if (kind === "cross") {
    for (const s of [-1, 1]) {
      k.pipe("metal", [[0, 0.018, z], [s * 0.075, 0.018, z], [s * 0.075, 0.04, z]], 0.0125, 0.012, { sides: 20 });
      k.cyl("metal", [s * 0.075, 0, z], 0.021, 0.006, { sides: 40, bevel: 0.001 });
      k.moves(run({ kind: "turn", axis: "y", angle: s * 70 }), [s * 0.075, 0.04, z], () => { valveHead(k); k.cyl(s < 0 ? "pipered" : "pipeblue", [0, 0.0415, 0], 0.0045, 0.001, { sides: 16 }); });
    }
    return undefined;
  }
  if (kind === "side") {
    k.cyl("metal", [0.012, Math.min(0.06, h * 0.3), z], 0.014, 0.034, { turn: [0, 0, -90], sides: 32, bevel: 0.002 });
    return k.moves(run({ kind: "turn", axis: "x", angle: -32 }), [0.05, Math.min(0.06, h * 0.3), z], () => k.pipe("metal", [[-0.006, 0, 0], [0.006, 0, 0], [0.012, 0.085, -0.004]], 0.0052, 0.01, { sides: 16 }));
  }
  k.cyl("blackglass", [0, h * 0.14, z + 0.0195], 0.007, 0.003, { turn: [90, 0, 0], sides: 28 });
  return k.moves(run({ kind: "show" }), [0, h * 0.14, z + 0.0226], () => k.cyl("glowblue", [0, 0, 0], 0.0022, 0.0006, { turn: [90, 0, 0], sides: 14 }));
}
/** Смеситель: излив направлен на +z. */
export function faucet(k, o, p) {
  const h = o.h;
  const reach = o.d * 0.86;
  const z = -o.d / 2 + 0.03;
  const fall = p.fall ?? 0.1;
  const square = p.shape === "square";
  if (p.kind === "wall") return wallTap(k, o, p, fall);
  if (p.plate) k.slab("metal", [0, 0, z], roundedRect(0.24, 0.058, square ? 0.004 : 0.026), 0.005, { r: 0.0015 });
  if (square) k.box("metal", [0, 0, z], [0.042, h * 0.365, 0.042], 0.003);
  else k.lathe("metal", [0, 0, z], [[0, 0], [0.027, 0], [0.027, 0.004], [0.021, 0.009], [0.021, h * 0.34], [0.019, h * 0.36], [0, h * 0.365]], { sides: 40 });
  if (p.kind === "arc") {
    const r = reach * 0.42;
    const path = square ? [[0, h * 0.3, z], [0, h - 0.012, z], [0, h - 0.012, z + 2 * r], [0, h - r - 0.06, z + 2 * r]]
      : [[0, h * 0.3, z], [0, h - r, z], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI - (i / 12) * Math.PI * 1.02; return [0, h - r + Math.sin(a) * r, z + r + Math.cos(a) * r]; }), [0,
        h - r - 0.06, z + 2 * r]];
    if (square) k.pipe("metal", path, 0.0125, 0.02, { sides: 22 });
    else k.tube(p.spring ? "rubber" : "metal", path, p.spring ? 0.008 : 0.0125, { sides: 22 });
    if (p.spring) {
      const line = G.curve(path, 10);
      const turns = 46;
      k.tube("metal", Array.from({ length: turns * 14 }, (_, i) => {
        const t = (i / (turns * 14 - 1)) * (line.length - 1);
        const j = Math.min(line.length - 2, Math.floor(t));
        const [a, b] = [line[j], line[j + 1]];
        const [dy, dz] = [b[1] - a[1], b[2] - a[2]];
        const far = Math.hypot(dy, dz) || 1;
        const q = (i / 14) * Math.PI * 2;
        const across = Math.cos(q) * 0.0135;
        return [Math.sin(q) * 0.0135, a[1] + dy * (t - j) + (dz / far) * across, a[2] + dz * (t - j) - (dy / far) * across];
      }), 0.0014, { sides: 6 });
      k.pipe("metal", [[0, h * 0.36, z], [0, h * 0.62, z + 0.002], [0, h * 0.62, z + 2 * r - 0.016]], 0.0055, 0.014, { sides: 16 });
      k.lathe("metal", [0, h * 0.6, z + 2 * r], [[0.0165, 0], [0.0195, 0], [0.0195, h * 0.05], [0.0165, h * 0.05]], { sides: 36 });
    }
    const head = p.pull || p.spring;
    if (head) k.lathe("metal", [0, h - r - 0.14, z + 2 * r], [[0, 0], [0.018, 0], [0.0195, 0.004], [0.0165, 0.05], [0.0135, 0.09], [0, 0.09]], { sides: 40 });
    else if (square) k.box("metal", [0, h - r - 0.12, z + 2 * r], [0.028, 0.07, 0.028], 0.002);
    else k.cyl("metal", [0, h - r - 0.12, z + 2 * r], 0.0155, 0.07, { bevel: 0.003 });
    if (head) k.box("rubber", [0, h - r - 0.095, z + 2 * r + 0.0165], [0.009, 0.026, 0.004], 0.0015);
    control(k, p, h, z, () => k.moves(run({ kind: "turn", axis: "z", angle: -30 }), [0.02, h * 0.24, z], () => k.pipe("metal", [[0, 0, 0], [0.035, 0.006, 0], [0.05, 0.075, 0]], 0.0062, 0.015)));
    stream(k, [0, h - r - 0.12, z + 2 * r], h - r - 0.12 + fall, 0.0075);
    return undefined;
  }
  const open = p.shape === "open";
  k.at([0, h * 0.62, z], () => {
    if (open) { for (const s of [-1, 1]) k.box("metal", [s * 0.026, -0.011, reach * 0.42], [0.004, 0.02, reach], 0.001); k.box("metal", [0, -0.011, reach * 0.42], [0.05, 0.005, reach], 0.001); k.moves(run({
      kind: "show" }), [0, 0, 0], () => k.box("water", [0, -0.006, reach * 0.42], [0.046, 0.004, reach], 0.001)); }
    else if (p.shape === "round") k.pipe("metal", [[0, -0.02, -0.002], [0, 0, 0.012], [0, 0.004, reach * 0.8], [0, -0.022, reach * 0.88]], 0.0125, 0.03, { sides: 28 });
    else k.box("metal", [0, -0.011, reach * 0.42], [0.034, 0.022, reach], square ? 0.0015 : 0.009, { steps: 4 });
  }, { rx: square || open ? 0 : -6 });
  if (square) k.box("metal", [0, h * 0.36, z], [0.04, h * 0.34, 0.04], 0.002);
  else k.cyl("metal", [0, h * 0.36, z], 0.021, h * 0.34, { bevel: 0.004 });
  control(k, p, h, z, () => k.moves(run({ kind: "turn", axis: "x", angle: -24 }), [0, h * 0.72, z], () => k.box("metal", [0, 0, 0.032], [0.03, 0.01, 0.1], square ? 0.0012 : 0.0045, { steps: 3, turn: [-12, 0, 0] })));
  stream(k, [0, h * 0.62 - 0.012, z + reach * 0.84], h * 0.6 + fall, 0.007);
  return undefined;
}
/** Смеситель из стены: корпус-планка, излив и рычаг либо два вентиля. */
function wallTap(k, o, p, fall) {
  const [h, square, back] = [o.h, p.shape === "square", -o.d / 2];
  for (const s of [-1, 1]) k.lathe("metal", [s * 0.075, h / 2, back], [[0, 0], [0.032, 0], [0.032, 0.004], [0.022, 0.012], [0.013, 0.016], [0.013, 0.05]], { turn: [90, 0, 0] });
  if (square) k.box("metal", [0, h / 2 - 0.02, back + 0.055], [0.23, 0.04, 0.04], 0.002);
  else k.cyl("metal", [-0.11, h / 2, back + 0.055], 0.022, 0.22, { turn: [0, 0, -90], bevel: 0.006 });
  if (square) k.box("metal", [0, h / 2 - 0.044, 0.012], [0.03, 0.022, o.d - 0.06], 0.0015);
  else k.curve("metal", [[0, h / 2, back + 0.06], [0, h / 2 - 0.012, 0], [0, h / 2 - 0.02, o.d / 2 - 0.02], [0, h / 2 - 0.05, o.d / 2 - 0.01]], 0.011);
  if (p.lever === "cross") for (const s of [-1, 1]) k.at([s * 0.1095, h / 2, back + 0.055], () => k.moves(run({ kind: "turn", axis: "y", angle: 70 }), [0, 0, 0], () => valveHead(k)), { rz: -s * 90 });
  else k.moves(run({ kind: "turn", axis: "x", angle: 40 }), [0.125, h / 2, back + 0.055], () => k.box("metal", [0, 0, 0.03], [0.022, 0.008, 0.075], square ? 0.001 : 0.003, { steps: 3 }));
  if (p.hand) {
    k.lathe("metal", [0.2, h / 2 + 0.1, back], [[0, 0], [0.022, 0], [0.022, 0.008], [0.012, 0.012], [0.012, 0.045], [0, 0.045]], { turn: [90, 0, 0], sides: 36 });
    k.tube("metal", [[0.2, h / 2 + 0.02, back + 0.05], [0.2, h / 2 + 0.19, back + 0.07]], 0.0105, { sides: 24 });
    k.lathe("metal", [0.2, h / 2 + 0.18, back + 0.066], [[0, 0], [0.012, 0], [0.036, 0.024], [0.037, 0.034], [0, 0.036]], { sides: 48, turn: [58, 0, 0] });
    k.curve("steel", [[0.2, h / 2 + 0.02, back + 0.05], [0.21, h / 2 - 0.3, back + 0.06], [0.08, h / 2 - 0.42, back + 0.07], [0, h / 2 - 0.2, back + 0.06], [0, h / 2 - 0.02, back + 0.055]], 0.0066, { sides: 16 });
  }
  stream(k, [0, h / 2 - 0.05, o.d / 2 - 0.01], fall + 0.35, 0.008);
}

export function toilet(k, o, p) {
  const { w, d, h } = o;
  const z = p.wall ? -d / 2 : -d / 2 + 0.17;
  const bowl = d / 2 - z;
  const zc = (d / 2 + z) / 2;
  const [a, b] = [w / 2, bowl / 2];
  const rim = 0.4;
  const y0 = p.wall ? 0.09 : 0;
  loft(
    k,
    "main",
    [
      [y0, a * (p.wall ? 0.35 : 0.6), b * (p.wall ? 0.4 : 0.66), -b * (p.wall ? 0.5 : 0.2), 2.6],
      [y0 + 0.02, a * 0.62, b * 0.68, -b * 0.22, 2.6],
      [y0 + 0.14, a * 0.66, b * 0.72, -b * 0.18, 2.4],
      [rim - 0.11, a * 0.92, b * 0.95, -b * 0.03, 2.3],
      [rim - 0.03, a, b, 0, 2.3],
      [rim, a * 0.99, b * 0.99, 0, 2.3],
      [rim + 0.002, a * 0.78, b * 0.8, 0.012, 2.2],
      [rim - 0.02, a * 0.74, b * 0.77, 0.014, 2.2],
      [rim - 0.13, a * 0.55, b * 0.55, 0.0, 2],
      [rim - 0.2, a * 0.3, b * 0.3, -0.02, 2],
      [rim - 0.22, a * 0.02, b * 0.02, -0.02, 2],
    ],
    [0, 0, zc],
  );
  water(k, [0, rim - 0.19, zc - 0.018], a * 0.33, b * 0.33);
  for (const s of [-1, 1]) k.cyl("metal", [s * a * 0.42 - 0.02, rim + 0.012, z + 0.06], 0.012, 0.04, { turn: [0, 0, -90], sides: 20 });
  k.moves({ kind: "turn", axis: "x", angle: -98 }, [0, rim + 0.012, z + 0.06], () => {
    k.slab("seat", [0, 0.008, zc - z - 0.06 + 0.01], ellipse(a * 1.0, b * 0.98, 72, 2.3), 0.018, { r: 0.008, steps: 5 });
  });
  k.moves({ kind: "turn", axis: "x", angle: -96 }, [0, rim + 0.002, z + 0.06], () => k.add("seat", plate(ellipse(a * 0.99, b * 0.97, 72, 2.3), [ellipse(a * 0.66, b * 0.68, 72, 2.2)], 0.014, 0.003), [0, 0,
    zc - z - 0.05]));
  k.moves(run({ kind: "show" }), [0, rim - 0.16, zc - 0.018], () => k.tube("water", Array.from({ length: 40 }, (_, i) => [Math.cos(i * 0.5) * a * (0.65 - i * 0.008), -i * 0.0012 + 0.08,
    Math.sin(i * 0.5) * b * (0.65 - i * 0.008)]), 0.007, { sides: 8 }));
  if (p.wall) {
    k.box("plate", [0, 1.0, -d / 2 + 0.004], [0.245, 0.165, 0.012], 0.004);
    for (const [x, r] of p.flush === "one" ? [[0, 0.04]] : [[-0.05, 0.035], [0.055, 0.026]])
      k.moves(run({ kind: "slide", shift: [0, 0, -0.004] }), [x, 1.082, -d / 2 + 0.01], () => (p.flush === "square" ? k.box("metal", [0, -0.056, 0.003], [r * 2.6, 0.112, 0.006], 0.0015) : k.cyl("metal", [0, 0,
        0], r, 0.006, { turn: [90, 0, 0] })));
    if (p.box) k.box("panel", [0, 0, -d / 2 - 0.0], [Math.max(w, 0.9), 1.14, 0.004], 0.001);
  } else {
    k.box("main", [0, rim - 0.02, -d / 2 + 0.09], [w * 0.98, h - rim - 0.014, 0.165], 0.03, { steps: 6 });
    // Крышка бачка снимается: под ней поплавок, колонна слива и вода.
    k.moves({ kind: "slide", shift: [0, 0.16, 0], group: "tank" }, [0, h - 0.032, -d / 2 + 0.09], () => k.box("main", [0, 0, 0], [w, 0.03, 0.175], 0.012, { steps: 5 }));
    k.moves({ kind: "slide", shift: [0, 0.16, 0], group: "tank" }, [0, h - 0.004, -d / 2 + 0.09], () => { if (p.flush === "square") for (const q of [-1, 1]) k.box("metal", [q * 0.02, 0, 0], [0.037, 0.008,
      0.036], 0.0015); else if (p.flush !== "one") for (const q of [-1, 1]) k.slab("metal", [q * 0.0012, 0, 0], Array.from({ length: 21 }, (_, i) => {
        const a = (i / 20 - 0.5) * Math.PI; return [q * Math.cos(a) * 0.024, Math.sin(a) * 0.024]; }), 0.008, { r: 0.0012 }); else k.cyl("metal", [0, 0, 0], 0.022, 0.008); });
    k.inside(() => {
      k.box("water", [0, h - 0.034, -d / 2 + 0.09], [w * 0.88, 0.003, 0.14], 0.001);
      k.cyl("pipeblue", [0, h - 0.034, -d / 2 + 0.09], 0.03, 0.05);
      k.box("plate", [w * 0.3, h - 0.034, -d / 2 + 0.09], [0.06, 0.03, 0.05], 0.004);
    });
    k.box("main", [0, 0.12, -d / 2 + 0.14], [w * 0.52, rim - 0.12, 0.16], 0.02, { steps: 4 });
  }
}

export function bidet(k, o, p) {
  if (p.lid) k.moves({ kind: "turn", axis: "x", angle: -96 }, [0, o.h + 0.002, -o.d * 0.24], () => k.slab("main", [0, 0, o.d * 0.36], ellipse(o.w * 0.48, o.d * 0.37, 56, 2.4), 0.02, { r: 0.008 }));
  if (p.towel) k.pipe("metal", [[o.w * 0.24, o.h * 0.64, -0.15], [o.w * 0.5 + 0.004, o.h * 0.64, -0.15], [o.w * 0.5 + 0.004, o.h * 0.64, 0.15]], 0.005, 0.01);
  if (p.towel) k.sheet("accent", [o.w * 0.5, o.h * 0.65, 0], (u, v) => [0.004 + 0.006 * Math.sin(v * 12), -u * o.h * 0.5, (v - 0.5) * 0.26], 12, 16, [0.3, 0.3]);
  k.cyl("metal", [0, o.h - 0.128, 0.05], 0.02, 0.003, { sides: 32 });
  const { w, d } = o;
  const [a, b, y] = [w / 2, d / 2, o.h];
  loft(k, "main", [
    [0, a * 0.6, b * 0.7, -b * 0.1, 2.6],
    [0.03, a * 0.62, b * 0.72, -b * 0.1, 2.6],
    [y - 0.12, a * 0.9, b * 0.94, 0, 2.4],
    [y - 0.02, a, b, 0, 2.4],
    [y, a * 0.98, b * 0.98, 0, 2.4],
    [y - 0.004, a * 0.76, b * 0.68, 0.05, 2.2],
    [y - 0.09, a * 0.6, b * 0.52, 0.05, 2],
    [y - 0.13, a * 0.05, b * 0.05, 0.05, 2],
  ]);
  k.at([0, y - 0.004, -d / 2 + 0.09], () => faucet(k, { w: 0.05, d: 0.14, h: p.tall ? 0.2 : 0.13 }, {}));
}

export function basin(k, o, p) {
  const { w, d, h } = o;
  const power = p.round ? 2 : p.square ? 7 : 3.2;
  const [a, b] = [w / 2, d / 2];
  const deep = Math.min(0.13, h * 0.8);
  if (p.kind === "vessel") {
    loft(k, "main", [
      [0, a * 0.55, b * 0.55, 0, power],
      [0.004, a * 0.62, b * 0.62, 0, power],
      [h * 0.5, a * 0.9, b * 0.9, 0, power],
      [h - 0.004, a, b, 0, power],
      [h, a * 0.985, b * 0.985, 0, power],
      [h - 0.004, a * 0.955, b * 0.955, 0, power],
      [h * 0.45, a * 0.82, b * 0.82, 0, power],
      [0.03, a * 0.5, b * 0.5, 0, 2.4],
      [0.022, a * 0.04, b * 0.04, 0, 2],
    ]);
    k.cyl("metal", [0, 0.022, 0], 0.022, 0.004);
    return;
  }
  const y = h;
  const inner = [
    [y - 0.012, a * 0.99, b, 0, 9],
    [y, a * 0.975, b * 0.975, 0, 9],
    [y - 0.001, a * 0.84, b * 0.7, b * 0.14, power],
    [y - 0.02, a * 0.8, b * 0.66, b * 0.14, power],
    [y - deep, a * 0.62, b * 0.5, b * 0.14, power],
    [y - deep - 0.012, a * 0.04, b * 0.04, b * 0.14, 2],
  ];
  const body =
    p.kind === "pedestal"
      ? [
          [y - 0.19, a * 0.3, b * 0.42, -b * 0.1, 3],
          [y - 0.13, a * 0.8, b * 0.82, 0, 4],
        ]
      : [
          [y - 0.11, a * 0.93, b * 0.93, 0, 8],
          [y - 0.1, a * 0.985, b * 0.985, 0, 9],
        ];
  loft(k, "main", [...body, ...inner], [0, 0, 0], 96);
  if (p.kind === "pedestal")
    k.lathe("main", [0, 0, -b * 0.1], [[0, 0], [0.105, 0], [0.108, 0.01], [0.082, 0.12], [0.07, y * 0.5], [0.085, y - 0.18]], { sides: 48 });
  k.cyl("metal", [0, y - deep - 0.01, b * 0.14], 0.022, 0.004);
  if (p.tap !== false) k.at([0, y - 0.002, -b + 0.075], () => faucet(k, { w: 0.05, d: 0.15, h: 0.16 }, { kind: p.tap, fall: deep }));
}

export function bathtub(k, o, p) {
  const { w, d, h } = o;
  const [a, b] = [w / 2, d / 2];
  const free = p.kind === "free" || p.kind === "claw";
  const power = free ? 2.6 : 5;
  const wall = free ? 0.03 : 0.06;
  const low = p.kind === "claw" ? 0.13 : 0;
  if (free)
    loft(
      k,
      "main",
      [
        [low, a * 0.72, b * 0.6, 0, power],
        [low + 0.02, a * 0.78, b * 0.7, 0, power],
        [h * 0.6, a * 0.93, b * 0.92, 0, power],
        [h - 0.02, a, b, 0, power],
        [h, a * 0.985, b * 0.97, 0, power],
        [h - 0.008, a - wall - 0.01, b - wall - 0.01, 0, power],
        [h * 0.5, a * 0.8, b * 0.74, 0, power],
        [low + 0.08, a * 0.62, b * 0.48, 0, power],
        [low + 0.06, a * 0.02, b * 0.02, 0, 2],
      ],
      [0, 0, 0],
      96,
    );
  else {
    loft(
      k,
      "main",
      [
        [h - 0.05, a, b, 0, 14],
        [h - 0.004, a, b, 0, 14],
        [h, a - 0.004, b - 0.004, 0, 14],
        [h - 0.002, a - wall, b - wall, 0, power],
        [h - 0.03, a - wall - 0.02, b - wall - 0.015, 0, power],
        [0.2, a * 0.78, b * 0.7, 0, power],
        [0.12, a * 0.68, b * 0.56, 0, power],
        [0.11, a * 0.02, b * 0.02, 0, 2],
      ],
      [0, 0, 0],
      96,
    );
    k.box("panel", [0, 0.02, b - 0.02], [w - 0.01, h - 0.06, 0.02], 0.003);
    for (const s of [-1, 1]) k.box("panel", [s * (a - 0.02), 0.02, 0], [0.02, h - 0.06, d - 0.05], 0.003);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("dark", [x * a * 0.6, 0, z * b * 0.38], 0.02, 0.125, { sides: 20 });
  }
  if (p.kind === "claw")
    k.legs(
      w * 0.6,
      d * 0.56,
      (x, z) =>
        k.curve(
          "metal",
          [[-x * 0.02, low + 0.03, -z * 0.05], [x * 0.03, low - 0.03, z * 0.03], [x * 0.01, 0.045, z * 0.01], [x * 0.03, 0.02, z * 0.03]],
          (t) => 0.022 - 0.004 * Math.sin(t * Math.PI) + 0.006 * t,
        ),
      0.02,
    );
  k.cyl("metal", [free ? 0 : -a * 0.62, low + (free ? 0.058 : 0.112), 0], 0.03, 0.005);
  // Перелив лежит на стенке чаши: она наклонная, поэтому место считается по её профилю.
  const [y0, x0, y1, x1] = free ? [h * 0.5, a * 0.8, h - 0.008, a - wall - 0.01] : [0.2, a * 0.78, h - 0.03, a - wall - 0.02];
  k.at([-x0 - ((x1 - x0) * (h * 0.76 - y0)) / (y1 - y0) - 0.002, h * 0.76, 0], () => k.cyl("metal", [0, 0, 0], 0.03, 0.008), { rz: -90 + (Math.atan2(x1 - x0, y1 - y0) * 180) / Math.PI });
  if (p.tap === "floor") {
    stream(k, [a * 0.3, h + 0.33, -b + 0.13], h * 0.6 + 0.2, 0.01);
    k.moves(run({ kind: "turn", axis: "z", angle: -40 }), [a * 0.3 + 0.02, h + 0.18, -b - 0.06], () => k.box("metal", [0.03, 0, 0], [0.07, 0.012, 0.016], 0.004));
    k.lathe("metal", [a * 0.3, 0, -b - 0.06], [[0, 0], [0.055, 0], [0.055, 0.006], [0.02, 0.012], [0.017, 0.03], [0.017, h + 0.3]], { sides: 36 });
    k.curve("metal", [[a * 0.3, h + 0.28, -b - 0.06], [a * 0.3, h + 0.4, -b - 0.02], [a * 0.3, h + 0.4, -b + 0.09], [a * 0.3, h + 0.33, -b + 0.13]], 0.014);
  }
  if (p.tap === "wall") {
    k.at([a * 0.55, h - 0.004, free ? -b * 0.9 + 0.085 : -b + 0.05], () => faucet(k, { w: 0.05, d: 0.2, h: 0.17 }, { fall: p.water ? h * 0.6 : h - low - 0.072 }));
  }
  if (p.water) {
    // Кромка воды заходит в стенку чаши на высоте налива.
    const t = 0.16 / (0.5 - 0.008 / h);
    water(k, [0, h * 0.66, 0], a * 0.8 + (a * 0.2 - wall - 0.01) * t + 0.008, b * 0.74 + (b * 0.26 - wall - 0.01) * t + 0.008, power);
  }
}

/** Угловая ванна: четверть круга с чашей. */
export function cornerbath(k, o, p) {
  if (p.jets) for (let i = 0; i < 7; i++) { const a = 0.2 + i * 0.75; k.at([-0.09 * o.w + Math.cos(a) * o.w * 0.35, o.h - 0.11, -0.09 * o.d + Math.sin(a) * o.d * 0.35], () => { k.cyl("metal", [0, 0, 0], 0.024,
    0.008, { turn: [90, 0, 0], sides: 32 }); k.cyl("dark", [0, 0, 0.008], 0.01, 0.0012, { turn: [90, 0, 0], sides: 20 }); }, { ry: -90 - (a * 180) / Math.PI }); }
  if (p.pillow) k.cushion("dark", [-o.w * 0.33, o.h - 0.02, -o.d * 0.33], [0.3, 0.07, 0.14], { r: 0.032, puff: [0.004, 0.012, 0.004], turn: [0, 45, 0] });
  if (p.lights) for (const [x, z] of [[-0.09, -0.462], [-0.462, -0.09]]) k.cyl("glowblue", [x * o.w, o.h - 0.076, z * o.d], 0.02, 0.006, { sides: 24 });
  k.cyl("metal", [-o.w * 0.4, o.h - 0.002, -o.d * 0.4], 0.022, 0.012, { sides: 32 });
  const { w, d, h } = o;
  const arc = (r) => [
    [-w / 2, -d / 2],
    ...Array.from({ length: 33 }, (_, i) => {
      const a = ((i / 32) * Math.PI) / 2;
      return [-w / 2 + Math.cos(a) ** 0.7 * w * r, -d / 2 + Math.sin(a) ** 0.7 * d * r];
    }),
  ];
  k.slab("panel", [0, 0, 0], arc(0.985), h - 0.04, { r: 0.006 });
  const at = -0.09;
  loft(
    k,
    "main",
    [
      [h - 0.001, 0.42 * w, 0.42 * d, 0, 2.6],
      [h - 0.02, 0.4 * w, 0.4 * d, 0, 2.6],
      [h - 0.12, 0.35 * w, 0.35 * d, 0, 2.4],
      [h - 0.2, 0.05 * w, 0.05 * d, 0, 2],
    ].map((s) => [s[0] + 0.006, ...s.slice(1)]),
    [at * w, 0, at * d],
    96,
  );
  k.slab("main", [0, h - 0.04, 0], arc(1), 0.04, { r: 0.014, steps: 6 });
  water(k, [at * w, h + 0.004, at * d], 0.38 * w, 0.38 * d, 2.6);
}
