/** Кровати, матрасы и постель. Изголовье — со стороны −z. */
import { roundedRect } from "../geometry.js";
import { bin, runners } from "./carcass.js";
import { tufts } from "./seating.js";
import { fill } from "./stuff.js";

/** Матрас, подушки и одеяло со складками. */
export function bedding(k, w, d, y, { pillows = w >= 1.2 ? 2 : 1, blanket = 0.62, z = 0, thick = 0.22, plaid = true, tuck = false } = {}) {
  k.cushion("sheet", [0, y, z], [w, thick, d], { r: 0.045, puff: [0.003, 0.012, 0.003], wrinkle: 0.0014, cells: 26 });
  const pw = Math.min(0.68, (w - 0.08) / pillows);
  for (let i = 0; i < pillows; i++) {
    const x = (i - (pillows - 1) / 2) * (pw + 0.02);
    k.at([x, y + thick - 0.01, z - d / 2 + 0.2], () => k.cushion("sheet", [0, 0, 0], [pw - 0.03, 0.12, 0.46], { r: 0.055, puff: [0, 0.045, 0], wrinkle: 0.004, cells: 24 }), { rx: 22 });
    if (w > 1.3)
      k.at([x * 0.92, y + thick + 0.03, z - d / 2 + 0.34], () => k.cushion("accent2", [0, 0, 0], [Math.min(0.5, pw - 0.06), 0.42, 0.11], { r: 0.05, puff: [0, 0, 0.05], wrinkle: 0.0035, cells: 20 }), { rx: -52 });
  }
  const length = d * blanket;
  const top = y + thick;
  // Одеяло лежит на матрасе и свисает по бокам, подворачиваясь у подушек.
  // В кровати с высокими бортами оно подоткнуто.
  const drop = tuck ? 0.05 : Math.min(0.24, thick + 0.03);
  const cover = (slot, from, to, lift, hang, foot) => {
    const half = w / 2 + 0.034 + lift;
    const end = d / 2 + 0.04 + lift;
    k.sheet(
      slot,
      [0, 0, z],
      (u, v) => {
        const s = (u - 0.5) * 2 * (half + hang);
        const t = from + (to + foot - from) * v;
        const [over, below] = [Math.max(0, Math.abs(s) - half), foot ? Math.max(0, t - end) : 0];
        const zz = Math.min(t, foot ? end : to);
        const down = Math.max(over, below);
        const fold = 0.008 * Math.sin((over > below ? zz : s) * 19 + Math.sign(s) * 1.7) * Math.min(1, down * 9);
        const soft = 0.026 * Math.max(0, 1 - (s / half) ** 4) ** 0.5 * (foot ? Math.max(0, 1 - Math.max(0, t / end) ** 6) ** 0.5 : 1);
        const wave = down ? 0 : 0.0052 * (Math.sin(s * 11 + zz * 5) + Math.sin(zz * 13 - s * 6));
        const hem = v < 0.03 ? (0.03 - v) * (foot ? 1.4 : 0.44) : !foot && v > 0.965 ? (v - 0.965) * 0.38 : 0;
        return [Math.sign(s) * (Math.min(Math.abs(s), half) + (over ? fold + 0.02 * over : 0)), top + lift + 0.0085 + soft + wave - down - hem, zz + (below ? fold + 0.02 * below : 0)];
      },
      72,
      foot ? 44 : 20,
      [2 * (half + hang), Math.abs(to - from)],
    );
  };
  cover("main2", d / 2 - length, d / 2, 0.012, drop, drop);
  k.sheet(
    "sheet",
    [0, 0, z],
    (u, v) => {
      const s = (u - 0.5) * (w + 0.06);
      const a = v * Math.PI;
      return [s, top + 0.04 + 0.018 * Math.sin(a) + 0.003 * Math.sin(s * 14), d / 2 - length + 0.13 * (v - 0.35) + 0.001];
    },
    60,
    14,
    [w, 0.2],
  );
  if (plaid) cover("accent", d / 2 - Math.min(0.62, d * 0.3), d / 2 - 0.16, 0.026, drop * 0.86, 0);
}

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

export function bed(k, o, p) {
  if (p.kind === "mattress") return mattress(k, o);
  const { w, d, h } = o;
  const kind = p.head ?? "soft";
  const soft = ["soft", "channels", "tiles", "tufted", "wings"].includes(kind);
  const thick = kind === "none" ? 0 : soft ? 0.09 : 0.035;
  const rail = p.podium ? 0.24 : 0.3;
  const from = p.podium ? 0.05 : 0.11;
  const slot = soft && !p.woodRail ? "main" : kind === "metal" ? "metal" : "legs";
  k.at([0, 0, -d / 2 + thick / 2], () => HEADBOARDS[kind](k, w - (kind === "wings" ? 0.13 : 0), h));
  const length = d - thick;
  const zc = thick / 2;
  if (slot === "main" && p.lift) {
    // Под подъёмным основанием — короб, поэтому борта отдельные.
    for (const s of [-1, 1]) k.cushion("main", [s * (w / 2 - 0.03), from, zc], [0.06, rail - from, length], { r: 0.026, puff: [0.003, 0, 0], cells: 16 });
    k.cushion("main", [0, from, d / 2 - 0.03], [w - 0.06, rail - from, 0.06], { r: 0.026, puff: [0, 0, 0.003], cells: 16 });
  } else if (slot === "main") {
    k.cushion("main", [0, from, zc], [w, rail - from, length], { r: 0.026, puff: [0.003, 0, 0.003], cells: 20 });
  } else if (slot === "metal") {
    for (const s of [-1, 1]) k.box("metal", [s * (w / 2 - 0.015), 0.25, zc], [0.03, 0.045, length], 0.004);
    k.box("metal", [0, 0.25, d / 2 - 0.015], [w, 0.045, 0.03], 0.004);
  } else {
    for (const s of [-1, 1]) k.box("legs", [s * (w / 2 - 0.014), rail - 0.17, zc], [0.028, 0.17, length], 0.004, { grain: "z" });
    k.box("legs", [0, rail - 0.17, d / 2 - 0.014], [w, 0.17, 0.028], 0.004, { grain: "x" });
  }
  if (p.podium) k.box("dark", [0, 0, 0.0], [w - 0.06, from + 0.006, d - 0.06], 0.004);
  else k.legs(w, d, (x, z) => (slot === "metal" ? k.cyl("metal", [0, 0, 0], 0.014, 0.26) : k.box("legs", [0, 0, 0], [0.05, from + 0.05, 0.05], 0.005)), 0.05);
  if (p.storage && !p.lift) drawers(k, slot, w, d);
  if (p.lift) box(k, w - 0.06, length - 0.06, from, zc);
  if (p.canopy) {
    const y = p.canopy === true ? o.h : p.canopy;
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("legs", [x * (w / 2 - 0.025), 0, z * (d / 2 - 0.025)], [0.05, y, 0.05], 0.004, { grain: "y" });
    for (const x of [-1, 1]) k.box("legs", [x * (w / 2 - 0.025), y - 0.05, 0], [0.05, 0.05, d - 0.1], 0.004);
    for (const z of [-1, 1]) k.box("legs", [0, y - 0.05, z * (d / 2 - 0.025)], [w - 0.1, 0.05, 0.05], 0.004);
  }
  const dress = [w - (slot === "main" ? 0.08 : 0.07), length - 0.08, rail - 0.05];
  const top = () => {
    if (p.bare) k.at([0, dress[2], zc], () => mattress(k, { w: dress[0], d: dress[1], h: p.mattress ?? 0.22 }));
    else bedding(k, ...dress, { z: zc, thick: p.mattress ?? 0.22, plaid: !p.noplaid });
  };
  if (!p.lift) {
    if (slot !== "main") slats(k, w - 0.056, dress[1] + 0.05, dress[2] - 0.026, zc);
    // Средний лежень держит широкое основание.
    if (p.podium) k.box("legs", [0, from, zc], [0.06, dress[2] - from + 0.012, length - 0.06], 0.002, { grain: "z" });
    return top();
  }
  // Основание с матрасом поворачивается у изголовья: изножье уходит вверх.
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

export function bunk(k, o) {
  const { w, d, h } = o;
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("legs", [x * (w / 2 - 0.03), 0, z * (d / 2 - 0.03)], [0.06, h, 0.06], 0.006, { steps: 3, grain: "y" });
  for (const y of [0.24, h * 0.62]) {
    for (const x of [-1, 1]) k.box("legs", [x * (w / 2 - 0.03), y, 0], [0.025, 0.13, d - 0.12], 0.004, { grain: "z" });
    for (const z of [-1, 1]) k.box("legs", [0, y, z * (d / 2 - 0.03)], [w - 0.12, 0.13, 0.025], 0.004, { grain: "x" });
    bedding(k, w - 0.17, d - 0.17, y + 0.05, { thick: 0.14, plaid: false, pillows: 1, tuck: true });
  }
  for (const y of [h - 0.08, h - 0.22]) {
    k.box("legs", [w / 2 - 0.03, y, 0.18], [0.022, 0.07, d - 0.48], 0.004, { grain: "z" });
    k.box("legs", [-w / 2 + 0.03, y, 0], [0.022, 0.07, d - 0.12], 0.004, { grain: "z" });
  }
  for (const z of [-0.18, 0.18]) k.box("legs", [w / 2 + 0.015, 0, -d / 2 + 0.24 + z], [0.028, h - 0.1, 0.05], 0.004, { grain: "y" });
  for (let i = 1; i < 6; i++) k.cyl("legs", [w / 2 + 0.015, (h - 0.2) * (i / 6), -d / 2 + 0.06], 0.015, 0.36, { turn: [90, 0, 0] });
}

export function crib(k, o) {
  const { w, d, h } = o;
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
export function daybed(k, o) {
  const { w, d, h } = o;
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
      for (const x of [-0.5, 0, 0.5]) k.cushion("main", [x * w * 0.56, 0, 0], [w * 0.27, h - 0.46, 0.15], { r: 0.055, puff: [0.006, 0.01, 0.045] });
    },
    { rx: -12 },
  );
}

export function changing(k, o) {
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
