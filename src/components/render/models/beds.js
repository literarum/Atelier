/** Кровати, матрасы и постель. Изголовье — со стороны −z. */
import { roundedRect } from "../geometry.js";
import { bin, run, runners } from "./carcass.js";
import { bedding } from "./bedding.js";
import { tufts } from "./seating.js";
import { fill } from "./stuff.js";

/** Подушки и набор под стать изголовью, пока их не выбрали. */
const DRESS = { soft: ["trio", "plain"], panel: ["pair", "piped"], channels: ["lumbar", "piped"], tiles: ["five", "hotel"], tufted: ["five", "hotel"], wings: ["trio", "hotel"], slats: ["pair", "boho"],
  cane: ["trio", "boho"],
  metal: ["bolster", "bolsters"], none: ["pair", "round"] };

const HEADBOARDS = {
  panel: (k, w, h) => k.box("legs", [0, 0.02, 0], [w, h - 0.02, 0.035], 0.005, { grain: "x" }),
  soft(k, w, h) {
    k.cushion("main", [0, 0.02, 0], [w, h - 0.02, 0.09], { r: 0.035, puff: [0.002, 0.004, 0.012], cells: 24 });
  },
  channels(k, w, h) {
    const n = Math.max(4, Math.round(w / 0.16));
    for (let i = 0; i < n; i++) k.cushion("main", [-w / 2 + (w * (i + 0.5)) / n, 0.02, 0], [w / n + 0.002, h - 0.02, 0.1], { r: 0.034, puff: [0, 0.004, 0.014] });
  },
  tiles(k, w, h) {
    const [nx, ny] = [Math.max(2, Math.round(w / 0.4)), Math.max(1, Math.round((h - 0.3) / 0.3))];
    k.box("main", [0, 0.02, -0.02], [w, h - 0.02, 0.04], 0.004);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) k.cushion("main", [-w / 2 + (w * (i + 0.5)) / nx, 0.3 + ((h - 0.3) * j) / ny, 0.02], [w / nx - 0.002, (h - 0.3) / ny - 0.002, 0.06], { r: 0.022, puff: [0, 0, 0.012] });
  },
  tufted(k, w, h) {
    k.cushion("main", [0, 0.02, 0], [w, h - 0.02, 0.1], { r: 0.036, puff: [0.002, 0.004, 0.018], cells: 26 });
    const low = Math.min(0.46, h * 0.5);
    k.at([0, low, 0.058], () => tufts(k, w - 0.06, h - low - 0.03, 0, 0.17));
  },
  wings(k, w, h) {
    HEADBOARDS.channels(k, w, h);
    for (const s of [-1, 1]) k.cushion("main", [s * (w / 2 + 0.03), 0.02, 0.13], [0.07, h - 0.02, 0.34], { r: 0.03, puff: [0.006, 0.004, 0.004] });
  },
  slats(k, w, h) {
    k.box("legs", [0, h - 0.09, 0], [w, 0.09, 0.035], 0.008, { steps: 3, grain: "x" });
    for (const s of [-1, 1]) k.box("legs", [s * (w / 2 - 0.03), 0, 0], [0.06, h - 0.05, 0.035], 0.005, { grain: "y" });
    const n = Math.round(w / 0.13);
    for (let i = 1; i < n; i++) k.box("legs", [-w / 2 + (w * i) / n, 0.3, 0], [0.036, h - 0.37, 0.016], 0.004, { grain: "y" });
  },
  cane(k, w, h) {
    k.box("legs", [0, h - 0.06, 0], [w, 0.06, 0.035], 0.006, { grain: "x" });
    k.box("legs", [0, 0.28, 0], [w, 0.06, 0.035], 0.006, { grain: "x" });
    for (const x of [-1, 0, 1]) k.box("legs", [x * (w / 2 - 0.03), 0, 0], [0.06, h - 0.03, 0.035], 0.005, { grain: "y" });
    k.box("cane", [0, 0.32, 0], [w - 0.1, h - 0.36, 0.008], 0.001);
  },
  metal(k, w, h) {
    k.pipe("metal", [[-w / 2 + 0.015, 0, 0], [-w / 2 + 0.015, h - 0.015, 0], [w / 2 - 0.015, h - 0.015, 0], [w / 2 - 0.015, 0, 0]], 0.015, 0.14);
    const n = Math.round(w / 0.15);
    for (let i = 1; i < n; i++) k.cyl("metal", [-w / 2 + (w * i) / n, 0.32, 0], 0.0065, h - 0.36, { sides: 16 });
    k.tube("metal", [[-w / 2 + 0.015, 0.32, 0], [w / 2 - 0.015, 0.32, 0]], 0.009);
  },
  none() {},
};

/** Матрас без кровати: стёганые верх и низ, кант по краям и тканевый борт с ручками. */
function mattress(k, { w, d, h }) {
  k.cushion("sheet", [0, 0.01, 0], [w, h - 0.02, d], { r: 0.04, puff: [0.003, 0.01, 0.003], wrinkle: 0.0012, cells: 30 });
  for (const y of [0.028, h - 0.028]) k.tube("accent2", rounded(w + 0.004, d + 0.004, 0.045).map(([x, z]) => [x, y, z]), 0.005, { closed: true, sides: 10 });
  for (const s of [-1, 1]) for (const z of [-d * 0.22, d * 0.22]) k.box("accent2", [s * (w / 2 + 0.002), h * 0.42, z], [0.006, 0.03, 0.2], 0.002);
}
const rounded = (w, d, r) => roundedRect(w, d, r, 8);

const SOFT_HEADS = new Set(["soft", "channels", "tiles", "tufted", "wings"]);
/** Из чего борта: обивка, металл или дерево. */
const frameOf = (kind, woodRail) => (SOFT_HEADS.has(kind) && !woodRail ? "main" : kind === "metal" ? "metal" : "legs");

export function bed(k, o, p) {
  if (p.kind === "mattress") return mattress(k, o);
  const { w, d, h } = o;
  const kind = p.head ?? "soft";
  const thick = kind === "none" ? 0 : SOFT_HEADS.has(kind) ? 0.09 : 0.035;
  const [rail, from] = p.podium ? [0.24, 0.05] : [0.3, 0.11];
  const slot = frameOf(kind, p.woodRail);
  k.at([0, 0, -d / 2 + thick / 2], () => HEADBOARDS[kind](k, w - (kind === "wings" ? 0.13 : 0), h));
  const length = d - thick;
  const zc = thick / 2;
  RAILS[slot](k, { w, d, length, zc, rail, from, lift: p.lift });
  if (p.podium) k.box("dark", [0, 0, 0.0], [w - 0.06, from + 0.006, d - 0.06], 0.004);
  else k.legs(w, d, () => (slot === "metal" ? k.cyl("metal", [0, 0, 0], 0.014, 0.26) : k.box("legs", [0, 0, 0], [0.05, from + 0.05, 0.05], 0.005)), 0.05);
  if (p.storage && !p.lift) drawers(k, slot, w, d);
  if (p.lift) box(k, w - 0.06, length - 0.06, from, zc);
  if (p.canopy) canopy(k, w, d, p.canopy === true ? h : p.canopy);
  const dress = [w - (slot === "main" ? 0.08 : 0.07), length - 0.08, rail - 0.05];
  const top = () => dressed(k, dress, zc, kind, p);
  if (p.lift) return lifted(k, { w, d, rail, thick, zc, dress }, top);
  if (slot !== "main") slats(k, w - 0.056, dress[1] + 0.05, dress[2] - 0.026, zc);
  // Средний лежень держит широкое основание.
  if (p.podium) k.box("legs", [0, from, zc], [0.06, dress[2] - from + 0.012, length - 0.06], 0.002, { grain: "z" });
  return top();
}
/** Борта и изножье. */
const RAILS = {
  main(k, { w, d, length, zc, rail, from, lift }) {
    if (!lift) return k.cushion("main", [0, from, zc], [w, rail - from, length], { r: 0.026, puff: [0.003, 0, 0.003], cells: 20 });
    // Под подъёмным основанием — короб, поэтому борта отдельные.
    for (const s of [-1, 1]) k.cushion("main", [s * (w / 2 - 0.03), from, zc], [0.06, rail - from, length], { r: 0.026, puff: [0.003, 0, 0], cells: 16 });
    return k.cushion("main", [0, from, d / 2 - 0.03], [w - 0.06, rail - from, 0.06], { r: 0.026, puff: [0, 0, 0.003], cells: 16 });
  },
  metal(k, { w, d, length, zc }) {
    for (const s of [-1, 1]) k.box("metal", [s * (w / 2 - 0.015), 0.25, zc], [0.03, 0.045, length], 0.004);
    k.box("metal", [0, 0.25, d / 2 - 0.015], [w, 0.045, 0.03], 0.004);
  },
  legs(k, { w, d, length, zc, rail }) {
    for (const s of [-1, 1]) k.box("legs", [s * (w / 2 - 0.014), rail - 0.17, zc], [0.028, 0.17, length], 0.004, { grain: "z" });
    k.box("legs", [0, rail - 0.17, d / 2 - 0.014], [w, 0.17, 0.028], 0.004, { grain: "x" });
  },
};
function canopy(k, w, d, y) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("legs", [x * (w / 2 - 0.025), 0, z * (d / 2 - 0.025)], [0.05, y, 0.05], 0.004, { grain: "y" });
  for (const x of [-1, 1]) k.box("legs", [x * (w / 2 - 0.025), y - 0.05, 0], [0.05, 0.05, d - 0.1], 0.004);
  for (const z of [-1, 1]) k.box("legs", [0, y - 0.05, z * (d / 2 - 0.025)], [w - 0.1, 0.05, 0.05], 0.004);
}
/** Матрас с бельём либо голый матрас. */
function dressed(k, dress, z, kind, p) {
  const thick = p.mattress ?? 0.22;
  if (p.bare) return k.at([0, dress[2], z], () => mattress(k, { w: dress[0], d: dress[1], h: thick }));
  const [set, style] = DRESS[kind] ?? DRESS.soft;
  return bedding(k, ...dress, { z, thick, set: p.set || set, style: p.pillowStyle || style, plaid: p.noplaid ? "none" : p.plaid, cover: p.cover, pillows: p.pillows, lay: p.lay });
}
/** Основание с матрасом поворачивается у изголовья: изножье уходит вверх. */
function lifted(k, { w, d, rail, thick, zc, dress }, top) {
  const hinge = [0, rail - 0.03, -d / 2 + thick + 0.12];
  for (const s of [-1, 1]) k.box("steel", [s * (w / 2 - 0.045), rail - 0.09, hinge[2]], [0.06, 0.06, 0.06], 0.003);
  return k.moves({ kind: "turn", axis: "x", angle: -38 }, hinge, () => k.at(hinge.map((v) => -v), () => {
    slats(k, dress[0], dress[1], dress[2] - 0.03, zc);
    top();
  }));
}
/** Ортопедическое основание: стальная рама и гнутые ламели. */
function slats(k, w, d, y, z) {
  for (const s of [-1, 1]) k.box("steel", [s * (w / 2 - 0.02), y, z], [0.03, 0.02, d], 0.002);
  for (const s of [-1, 1]) k.box("steel", [0, y, z + s * (d / 2 - 0.02)], [w, 0.02, 0.03], 0.002);
  const n = Math.round(d / 0.11);
  for (let i = 1; i < n; i++) k.box("cutwood", [0, y + 0.012, z - d / 2 + (d * i) / n], [w - 0.05, 0.008, 0.055], 0.002, { grain: "x" });
}
/** Короб под подъёмным основанием с газовыми упорами: внутри одеяла и коробки. */
function box(k, w, d, y, z) {
  k.inside(() => {
    k.box("inner", [0, y, z], [w, 0.012, d], 0.001);
    k.box("inner", [0, y + 0.012, z], [0.016, 0.12, d - 0.02], 0.001);
    for (const s of [-1, 1]) {
      fill(k, "clothes", { x: (s * w) / 4, y: y + 0.014, z: z + d * 0.22, w: w / 2 - 0.08, h: 0.15, d: 0.5 }, s + 2);
      fill(k, "boxes", { x: (s * w) / 4, y: y + 0.014, z: z - d * 0.16, w: w / 2 - 0.08, h: 0.16, d: 0.5 }, s + 1);
      k.tube("steel", [[s * (w / 2 - 0.02), y + 0.05, z + d * 0.1], [s * (w / 2 - 0.02), y + 0.42, z + d * 0.02]], 0.007, { sides: 14 });
      k.box("steel", [s * (w / 2 - 0.006), y + 0.03, z + d * 0.1], [0.06, 0.05, 0.05], 0.002);
    }
  });
}
/** Выкатные ящики в изножье: у широкой кровати два. */
function drawers(k, slot, w, d) {
  const n = w > 1.2 ? 2 : 1;
  const face = (w - 0.12 - (n - 1) * 0.004) / n;
  const [deep, tall] = [Math.min(0.6, d * 0.35), 0.15];
  for (let i = 0; i < n; i++) {
    const [motion, at] = [{ kind: "slide", shift: [0, 0, deep - 0.08], group: `drawer${i}` }, [(i - (n - 1) / 2) * (face + 0.004), 0.08, d / 2 - 0.004]];
    const [bw, z] = [face - 0.05, -deep / 2 - 0.008];
    k.moves(motion, at, () => {
      k.box(slot, [0, 0, 0], [face, 0.2, 0.016], 0.003, { grain: "x" });
      k.box("inner", [0, 0.02, z], [bw, 0.01, deep], 0.001);
      for (const s of [-1, 1]) k.box("inner", [s * (bw / 2 - 0.007), 0.02, z], [0.014, tall, deep], 0.001);
      k.box("inner", [0, 0.02, z - deep / 2 + 0.007], [bw - 0.03, tall, 0.014], 0.001);
    });
    k.moves({ ...motion, inside: true }, at, () => fill(k, "clothes", { x: 0, y: 0.03, z, w: bw - 0.06, h: tall, d: deep - 0.06 }, i));
  }
}

/** Двухъярусная кровать: подушки у торца, лестница у изножья. Собирается вдоль z, у широкой в плане всё повёрнуто. */
export function bunk(k, o, p) {
  const [w, d] = o.w > o.d ? [o.d, o.w] : [o.w, o.d];
  const build = () => bunkBody(k, { w, d, h: o.h }, p);
  if (o.w > o.d) k.at([0, 0, 0], build, { ry: -90 });
  else build();
}
function bunkBody(k, { w, d, h }, p) {
  const upper = h * 0.62;
  const [side, foot] = [w / 2 - 0.03, d / 2 - 0.27];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    k.box("legs", [x * side, 0, z * (d / 2 - 0.03)], [0.06, h, 0.06], 0.006, { steps: 3, grain: "y" });
    // Стяжные болты с заглушками на торцах.
    for (const y of [0.3, upper + 0.06]) k.cyl("metal", [x * side, y, z * (d / 2 - 0.0005) - (z < 0 ? 0.002 : 0)], 0.008, 0.0025, { turn: [90, 0, 0], sides: 18 });
  }
  for (const y of [0.24, upper]) {
    for (const x of [-1, 1]) k.box("legs", [x * side, y, 0], [0.025, 0.13, d - 0.12], 0.004, { grain: "z" });
    for (const z of [-1, 1]) k.box("legs", [0, y, z * (d / 2 - 0.03)], [w - 0.12, 0.13, 0.025], 0.004, { grain: "x" });
    for (let i = 0; i < 15; i++) k.box("cutwood", [0, y + 0.03, -d / 2 + 0.12 + ((d - 0.24) * i) / 14], [w - 0.09, 0.018, 0.07], 0.002, { grain: "x" });
    const low = y < 0.3;
    if (!p.bare) bedding(k, w - 0.12, d - 0.12, y + 0.05, { thick: p.mattress ?? 0.14, plaid: "none", pillows: 1, tuck: true, cover: p.cover ?? (low ? "open" : "turn"), set: p.set ?? (low ? "pair" : "none"),
      style: p.pillowStyle ?? "round" });
    else k.at([0, y + 0.05, 0], () => mattress(k, { w: w - 0.12, d: d - 0.12, h: p.mattress ?? 0.14 }));
  }
  const solid = p.guard === "solid";
  const rows = solid ? [[h - 0.29, 0.28]] : [[h - 0.08, 0.07], [h - 0.22, 0.07]];
  for (const [y, tall] of rows) {
    k.box("legs", [side, y, -0.22], [0.022, tall, d - 0.56], 0.004, { grain: "z" });
    k.box("legs", [-side, y, 0], [0.022, tall, d - 0.12], 0.004, { grain: "z" });
    for (const z of [-1, 1]) k.box("legs", [0, y, z * (d / 2 - 0.03)], [w - 0.12, tall, 0.022], 0.004, { grain: "x" });
  }
  k.box("legs", [side, h - 0.29, foot - 0.23], [0.03, 0.29, 0.045], 0.004, { grain: "y" });
  // Лестница у изножья: подняться можно, не наступая на подушку нижнего яруса.
  for (const z of [-0.17, 0.17]) k.box("legs", [w / 2 + 0.014, 0, foot + z], [0.028, h - 0.02, 0.045], 0.004, { grain: "y" });
  const steps = Math.round((upper + 0.05) / 0.24);
  for (let i = 1; i <= steps; i++) k.box("legs", [w / 2 + 0.014, ((upper + 0.05) * i) / steps - 0.03, foot], [p.flatSteps ? 0.075 : 0.026, 0.026, 0.3], 0.008, { steps: 3, grain: "z" });
  if (p.trundle) k.moves({ kind: "slide", shift: [w * 0.85, 0, 0] }, [0, 0, 0], () => {
    for (const x of [-1, 1]) k.box("legs", [x * (side - 0.02), 0.03, 0], [0.02, 0.16, d - 0.18], 0.003, { grain: "z" });
    for (const z of [-1, 1]) k.box("legs", [0, 0.03, z * (d / 2 - 0.1)], [w - 0.12, 0.16, 0.02], 0.003, { grain: "x" });
    k.cushion("sheet", [0, 0.06, 0], [w - 0.15, 0.12, d - 0.24], { r: 0.03, puff: [0.002, 0.006, 0.002] });
    k.box("legs", [0, 0.05, 0], [w - 0.12, 0.012, d - 0.19], 0.001);
    for (const x of [-0.36, 0.36]) for (const z of [-1, 1]) k.cyl("dark", [x * w, 0.02, z * (d / 2 - 0.1) - 0.012], 0.02, 0.024, { turn: [90, 0, 0], sides: 20 });
  });
}

export function crib(k, o, p) {
  const { w, d, h } = o;
  if (p.wheels) for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("rubber", [x * (w / 2 - 0.02) - 0.01, 0.0, z * (d / 2 - 0.02)], 0.026, 0.02, { turn: [0, 0, -90], sides: 28 });
  if (p.bumper) for (const [x, z, a, b] of [[0, -1, w - 0.1, 0.03], [-1, 0, 0.03, d - 0.1], [1, 0, 0.03, d - 0.1]]) k.cushion("accent2", [x * (w / 2 - 0.05), 0.42, z * (d / 2 - 0.05)], [a, 0.2, b], { r: 0.014,
    puff: z ? [0, 0.01, 0.01] : [0.01, 0.01, 0] });
  if (p.drawer) k.moves({ kind: "slide", shift: [0, 0, d * 0.6] }, [0, 0.05, 0], () => { k.box("legs", [0, 0, d / 2 - 0.03], [w - 0.081, 0.16, 0.018], 0.003, { grain: "x" }); bin(k, "legs", [0, 0.01, -0.002],
    [w - 0.11, 0.12, d - 0.076]); k.box("metal", [0, 0.08, d / 2 - 0.012], [0.12, 0.01, 0.018], 0.004); });
  if (p.mobile) {
    k.pipe("legs", [[-w / 2 + 0.03, h - 0.02, -d * 0.2], [-w / 2 + 0.03, h + 0.52, -d * 0.2], [-w * 0.1, h + 0.52, -d * 0.1]], 0.009, 0.12);
    k.moves(run({ kind: "spin", axis: "y", speed: 0.6 }), [-w * 0.1, h + 0.508, -d * 0.1], () => { for (const a of [0, 90]) k.at([0, 0, 0], () => k.tube("legs", [[-0.16, 0, 0], [0.16, 0, 0]], 0.005), {
      ry: a }); for (let i = 0; i < 4; i++) k.at([0, 0, 0], () => { k.tube("cord", [[0.155, 0, 0], [0.155, -0.14, 0]], 0.001, { sides: 5 }); if (i % 2) k.ball(["accent", "accent2", "wax", "pipeblue"][i], [0.155,
        -0.16, 0], [0.034, 0.022, 0.02], { sides: 22 }); else k.plate("wax", [0.155, -0.17, -0.005], Array.from({ length: 10 }, (_, q) => { const r = q % 2 ? 0.014 : 0.032; return [Math.sin(q * 0.6283) * r,
          Math.cos(q * 0.6283) * r]; }), 0.01, { r: 0.003 }); }, { ry: i * 90 }); });
  }
  if (p.canopy) k.sheet("tulle", [-w * 0.42, h + 0.7, 0], (u, v) => { const a = (v - 0.5) * 2.6; const q = 0.05 + u ** 0.8 * 0.5; return [Math.cos(a) * q * 0.3 - 0.02 + 0.012 * Math.sin(v * 60) * u,
    -u * (h + 0.35), Math.sin(a) * q * (d * 1.05)]; }, 20, 90, [1.4, 1.6]);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) k.box("legs", [x * (w / 2 - 0.02), 0, z * (d / 2 - 0.02)], [0.04, h, 0.04], 0.008, { steps: 3, grain: "y" });
    for (const y of [0.24, h - 0.045]) k.box("legs", [x * (w / 2 - 0.02), y, 0], [0.022, 0.045, d - 0.08], 0.008, { steps: 3, grain: "z" });
    const n = Math.round(d / 0.075);
    for (let i = 1; i < n; i++) k.cyl("legs", [x * (w / 2 - 0.02), 0.26, -d / 2 + (d * i) / n], 0.0068, h - 0.29, { sides: 16 });
  }
  const side = (z) => {
    for (const y of [0.24, h - 0.045]) k.box("legs", [0, y, z * (d / 2 - 0.02)], [w - 0.08, 0.045, 0.022], 0.008, { steps: 3, grain: "x" });
    const n = Math.round(w / 0.075);
    for (let i = 1; i < n; i++) k.cyl("legs", [-w / 2 + (w * i) / n, 0.26, z * (d / 2 - 0.02)], 0.0068, h - 0.29, { sides: 16 });
  };
  side(-1);
  // Передний борт опускается по направляющим.
  k.moves({ kind: "slide", shift: [0, -0.22, 0.026] }, [0, 0, 0], () => side(1));
  k.cushion("sheet", [0, 0.3, 0], [w - 0.07, 0.11, d - 0.07], { r: 0.03, puff: [0, 0.008, 0] });
  k.cushion("accent", [0, 0.41, d * 0.12], [w - 0.12, 0.035, d * 0.56], { r: 0.016, puff: [0, 0.014, 0], wrinkle: 0.004 });
  k.cushion("accent2", [0, 0.4, -d * 0.34], [w * 0.6, 0.06, 0.24], { r: 0.028, puff: [0, 0.02, 0] });
}

/** Диван-кушетка с одеялом, низкая тахта. */
export function daybed(k, o, p) {
  const { w, d, h } = o;
  if (p.throwOver) k.sheet("accent", [w * 0.2, 0.488, d * 0.06], (u, v) => { const z = (u - 0.4) * d * 1.05; const over = Math.max(0, z - d * 0.42); return [(v - 0.5) * w * 0.26 + 0.006 * Math.sin(u * 9),
    0.006 * Math.sin(v * 16) - over * 0.9, Math.min(z, d * 0.42 + over * 0.12)]; }, 36, 20, [d, 0.6]);
  if (p.rail !== false) for (const s of [-1, 1]) k.box("legs", [s * (w / 2 - 0.012), 0.27, 0], [0.024, 0.2, d * 0.92], 0.006, { grain: "z" });
  k.box("legs", [0, 0.2, 0], [w, 0.07, d], 0.006, { grain: "x" });
  k.legs(
    w,
    d,
    (x, z) =>
      k.at(
        [0, 0, 0],
        () =>
          k.lathe("legs", [0, 0, 0], [[0, 0], [0.013, 0], [0.024, 0.21], [0, 0.21]], { sides: 28 }),
        { rx: -z * 7, rz: x * 7 },
      ),
    0.12,
  );
  k.cushion("main", [0, 0.27, 0], [w - 0.02, 0.17, d - 0.02], { r: 0.045, puff: [0.003, 0.02, 0.003], cells: 28 });
  for (const s of [-1, 1]) k.cyl("main", [s * (w / 2 - 0.11), 0.53, -d / 2 + 0.06], 0.095, d - 0.12, { turn: [90, 0, 0], bevel: 0.02 });
  k.at(
    [0, 0.44, -d / 2 + 0.1],
    () => {
      const n = p.n ?? 3;
      for (let i = 0; i < n; i++) k.cushion("main", [(i - (n - 1) / 2) * ((w * 0.83) / n), 0, 0], [(w * 0.8) / n, h - 0.46, 0.15], { r: 0.055, puff: [0.006, 0.01, 0.045] });
    },
    { rx: -12 },
  );
}

export function changing(k, o, p) {
  if (p.basket) { k.at([-o.w * 0.3, 0.878, -o.d * 0.3], () => bin(k, "cane", [0, 0, 0], [0.24, 0.1, 0.16], 0.006)); for (let i = 0; i < 3; i++) k.lathe(["pipeblue", "paper", "bloom"][i],
    [-o.w * 0.3 + (i - 1) * 0.07, 0.885, -o.d * 0.3], [[0, 0], [0.026, 0], [0.026, 0.12], [0.01, 0.14], [0.01, 0.16], [0, 0.16]], { sides: 24 }); }
  if (p.wheels) for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("rubber", [x * (o.w / 2 - 0.02) - 0.01, 0, z * (o.d / 2 - 0.04)], 0.03, 0.02, { turn: [0, 0, -90], sides: 28 });
  if (p.lamp) { k.ball("glow", [o.w * 0.36, 0.947, -o.d * 0.28], [0.06, 0.07, 0.06], { sides: 32 }); k.light([o.w * 0.36, 0.98, -o.d * 0.24], { power: 80, kelvin: 2400 }); }
  k.box("main", [0, 0.86, 0], [o.w, 0.018, o.d], 0.002);
  for (const x of [-1, 1]) k.box("main", [x * (o.w / 2 - 0.009), 0, 0], [0.018, o.h, o.d], 0.004);
  k.box("main", [0, 0.87, -o.d / 2 + 0.009], [o.w - 0.036, o.h - 0.87, 0.018], 0.003);
  for (const y of [0.1, 0.45]) k.box("main", [0, y, 0], [o.w - 0.036, 0.018, o.d - 0.01], 0.001);
  // Внизу два ящика с пелёнками, наверху открытая полка.
  k.box("main", [0, 0.12, -o.d / 2 + 0.008], [o.w - 0.036, 0.33, 0.006], 0.001);
  for (const i of [0, 1]) runners(k, "metal", [0, 0.17 + i * 0.165, 0], o.w - 0.074, o.d - 0.03, 0.019);
  for (const i of [0, 1]) k.moves({ kind: "slide", shift: [0, 0, o.d * 0.62] }, [0, 0.12 + i * 0.165, 0], () => {
    const wide = o.w - 0.044;
    k.box("main", [0, 0.002, o.d / 2 - 0.009], [wide, 0.16, 0.018], 0.002);
    k.cyl("metal", [0, 0.085, o.d / 2], 0.012, 0.02, { turn: [90, 0, 0] });
    bin(k, "inner", [0, 0.012, -0.004], [wide - 0.03, 0.115, o.d - 0.028], 0.002);
    for (let j = 0; j < 4; j++) k.cushion(j % 2 ? "sheet" : "accent", [(j - 1.5) * wide * 0.23, 0.02, 0], [wide * 0.2, 0.08, o.d * 0.6], { r: 0.02, puff: [0, 0.006, 0] });
  });
  k.slab("accent", [0, 0.878, 0.01], roundedRect(o.w - 0.08, o.d - 0.08, 0.06), 0.05, { r: 0.022, steps: 6 });
  for (const s of [-1, 1]) k.cushion("sheet", [s * o.w * 0.2, 0.468, 0], [o.w * 0.34, 0.16, o.d * 0.6], { r: 0.04, puff: [0.004, 0.01, 0.004] });
}
