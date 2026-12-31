/** Холодильники, винные шкафы, стиральные, сушильные и посудомоечные машины — вместе с тем, что внутри. */
import { bin, bottle, holed, hollow, knob, run, runners, wireBasket } from "./carcass.js";

const DISPLAY = "screen";
const LAYOUTS = {
  combi: [[0, 0.36, 1, 0.64, "left"], [0, 0, 1, 0.355, "left", "ice"]],
  top: [[0, 0.72, 1, 0.28, "left", "ice"], [0, 0, 1, 0.715, "left"]],
  side: [[-0.25, 0, 0.5, 1, "left", "ice"], [0.25, 0, 0.5, 1, "right"]],
  french: [[-0.25, 0.36, 0.5, 0.64, "left"], [0.25, 0.36, 0.5, 0.64, "right"], [0, 0.18, 1, 0.175, "drawer"], [0, 0, 1, 0.175, "drawer"]],
  single: [[0, 0, 1, 1, "left"]],
  freezer: [[0, 0, 1, 1, "left", "ice"]],
};
const FOOD = ["pipered", "leaf", "bloom2", "wax", "pipeblue"];

/** Камера холодильника: полки, ящики для овощей, продукты, свет. */
function chamber(k, x, y, z, w, h, d, ice) {
  hollow(k, "main", [x, y, z], [w, h, d], 0.034, { lining: "ceramic", back: 0.05 });
  const [iw, id] = [w - 0.074, d - 0.07];
  const front = z + 0.022;
  const inside = h - 0.075;
  const cells = Math.max(1, Math.round(inside / (ice ? 0.2 : 0.27)));
  const step = inside / cells;
  for (let i = 0; i < cells; i++) {
    const at = y + 0.038 + step * i;
    if (ice || i === 0) k.moves({ kind: "slide", shift: [0, 0, id * 0.7], inside: true }, [x, at + 0.004, front], () => {
      const tall = Math.min(step - 0.02, 0.2);
      bin(k, "clearware", [0, 0, 0], [iw, tall, id - 0.02]);
      k.box("plate", [0, tall * 0.7, id / 2 - 0.006], [iw, tall * 0.3, 0.012], 0.003);
      for (let j = 0; j < 4; j++) k.ball(FOOD[(i + j) % 5], [-iw * 0.36 + iw * 0.24 * j, 0.042, id * (j % 2 ? 0.1 : -0.12)], 0.036, { sides: 12, rows: 7 });
    });
    if (i > 0) k.inside(() => shelf(k, [x, at, front], [iw, id], step, i, ice));
  }
  k.inside(() => k.box("glow", [x, y + h - 0.037, front - id * 0.2], [iw * 0.5, 0.003, 0.03], 0.001));
}
/** Стеклянная полка с продуктами. */
function shelf(k, [x, at, front], [iw, id], step, i, ice) {
  k.box("glass", [x, at - 0.006, front], [iw, 0.005, id - 0.02], 0.001);
  k.box("metal", [x, at - 0.008, front + id / 2 - 0.012], [iw, 0.01, 0.006], 0.001);
  if (ice) return;
  if (i % 2) for (let j = 0; j < Math.max(1, Math.floor(iw / 0.13)); j++) k.cyl(FOOD[(i + j) % 5], [x - iw / 2 + 0.07 + j * 0.13, at, front - 0.03], 0.036, Math.min(0.12, step * 0.5), { bevel: 0.004, sides: 26 });
  else {
    k.lathe("ceramic", [x - iw * 0.2, at, front], [[0, 0], [0.05, 0], [0.1, 0.05], [0.097, 0.05], [0.046, 0.006], [0, 0.005]], { sides: 36 });
    k.box("paper", [x + iw * 0.24, at, front], [Math.min(0.1, iw * 0.3), Math.min(0.17, step * 0.7), 0.07], 0.003);
  }
}
export function fridge(k, o, p) {
  const { w, d, h } = o;
  const door = 0.055;
  const full = h - 0.05;
  const body = d - door - 0.004;
  k.legs(w, d - 0.1, () => k.cyl("dark", [0, 0, 0], 0.02, 0.045));
  k.box("dark", [0, 0.03, d / 2 - door - 0.03], [w - 0.02, 0.014, 0.05], 0.001);
  for (const [cx, from, share, tall, side, ice] of LAYOUTS[p.kind ?? "combi"]) {
    const [dw, dh] = [w * share - 0.004, full * tall - 0.004];
    const y = 0.045 + full * from;
    const pull = side === "drawer";
    const sign = side === "right" ? 1 : -1;
    if (pull) hollow(k, "main", [cx * w, y, -door / 2 - 0.002], [w * share, full * tall, body], 0.034, { lining: "ceramic" });
    if (pull) runners(k, "steel", [cx * w, y + 0.045 + dh * 0.5, -door / 2 - 0.002], dw - 0.09, body - 0.05, 0.0145, 0.03);
    else chamber(k, cx * w, y, -door / 2 - 0.002, w * share, full * tall, body, ice);
    if (from) k.box("main", [cx * w, y - 0.012, -door / 2 - 0.002], [w * share, 0.014, body], 0.001);
    const pivot = pull ? 0 : (sign * dw) / 2;
    // Петля сверху двери: пластина прикручена к корпусу и держит дверь за ось.
    if (!pull) k.box("steel", [cx * w + pivot - sign * 0.018, y + dh + (p.retro ? -0.014 : 0.0005), d / 2 - door + 0.004], [0.032, p.retro ? 0.0175 : 0.003, 0.07], 0.0008);
    k.moves(pull ? { kind: "slide", shift: [0, 0, 0.4] } : { kind: "turn", axis: "y", angle: sign * 105 }, [cx * w + pivot, y, d / 2 - door / 2], () => {
      k.box("main", [-pivot, 0, 0], [dw, dh, door], p.retro ? 0.025 : 0.007, { steps: p.retro ? 6 : 3 });
      k.box("ceramic", [-pivot, 0.01, -door / 2 - 0.003], [dw - 0.05, dh - 0.02, 0.008], 0.002);
      // Магнитный уплотнитель по контуру двери.
      k.tube("print", [[-pivot - dw / 2 + 0.018, 0.016, -door / 2 - 0.004], [-pivot + dw / 2 - 0.018, 0.016, -door / 2 - 0.004], [-pivot + dw / 2 - 0.018, dh - 0.016, -door / 2 - 0.004],
        [-pivot - dw / 2 + 0.018, dh - 0.016,
        -door / 2 - 0.004]], 0.005, { closed: true, sides: 8 });
      if (pull) {
        bin(k, "ceramic", [0, 0.045, -door / 2 - (body - 0.09) / 2], [dw - 0.09, dh * 0.7, body - 0.09]);
        k.pipe("metal", [[-dw * 0.38, dh * 0.8, door / 2], [-dw * 0.38, dh * 0.8, door / 2 + 0.04], [dw * 0.38, dh * 0.8, door / 2 + 0.04], [dw * 0.38, dh * 0.8, door / 2]], 0.008, 0.015);
        return;
      }
      const shelves = ice ? 0 : Math.max(1, Math.round(dh / 0.32));
      for (let i = 0; i < shelves; i++) {
        const at = 0.05 + ((dh - 0.1) * i) / shelves;
        bin(k, "clearware", [-pivot, at, -door / 2 - 0.05], [dw - 0.09, 0.06, 0.085]);
        for (let j = 0; j < Math.floor((dw - 0.12) / 0.09); j++) bottle(k, FOOD[(i * 2 + j) % 5], [-pivot - dw / 2 + 0.1 + j * 0.09, at + 0.004, -door / 2 - 0.05], i === 0 ? 0.26 : 0.15 - (j % 2) * 0.03, 0.03);
      }
      const x = -pivot - sign * (dw / 2 - 0.045);
      const [a, b, reach] = p.retro ? [0.42, 0.62, 0.035] : [0.12, 0.88, 0.042];
      k.pipe("metal", [[x, dh * a, door / 2], [x, dh * a, door / 2 + reach], [x, dh * b, door / 2 + reach], [x, dh * b, door / 2]], p.retro ? 0.009 : 0.0085, 0.018);
      if (p.display && from > 0.3 && sign < 0) k.box(DISPLAY, [-pivot, dh * 0.62, door / 2], [dw * 0.3, 0.09, 0.003], 0.001);
    });
  }
}

export function washer(k, o, p) {
  const { w, d, h } = o;
  const z = d / 2 - 0.012;
  const r = Math.min(w * 0.31, h * 0.24);
  const cy = h * 0.49;
  hollow(k, "main", [0, 0.012, -0.008], [w, h - 0.012, d - 0.014], 0.006, { lining: "dark" });
  k.legs(w, d, () => k.cyl("dark", [0, 0, 0], 0.018, 0.014), 0.06);
  holed(k, "main", [0, 0.012, z], [w, h * 0.85 - 0.012], [0, cy - 0.012], r * 0.96);
  k.box("main", [0, h * 0.862, z - 0.004], [w, h * 0.138, 0.012], 0.002);
  // Резиновая манжета, барабан с отверстиями и рёбрами.
  k.at([0, cy, z], () => {
    k.lathe("print", [0, 0, 0], [[r * 0.98, 0.002], [r * 0.9, 0.012], [r * 0.82, -0.01], [r * 0.86, -0.05], [r * 0.96, -0.06]], { sides: 64, turn: [90, 0, 0] });
    const [big, deep] = [Math.min(w * 0.44, r * 1.4), d * 0.62];
    k.moves(run({ kind: "spin", axis: "z", speed: 3 }), [0, 0, -0.06], () => {
      k.lathe("steel", [0, 0, 0], [[r * 0.96, 0], [big, -0.02], [big, -deep], [0, -deep - 0.01]], { sides: 72, turn: [90, 0, 0] });
      for (let i = 0; i < 3; i++) k.at([0, 0, 0], () => k.box("steel", [0, -big + 0.002, -deep / 2], [0.05, 0.035, deep * 0.8], 0.014, { steps: 4 }), { rz: i * 120 });
      for (let i = 0; i < 18; i++) for (let j = 0; j < 4; j++) k.at([0, 0, 0], () => k.box("dark", [0, -big + 0.0005, -deep * (0.18 + 0.2 * j)], [0.005, 0.001, 0.005], 0), { rz: i * 20 + (j % 2) * 10 });
      if (p.load !== false) k.cushion("sheet", [0.02, -big + 0.004, -deep * 0.5], [big, 0.07, deep * 0.6], { r: 0.03, puff: [0.02, 0.02, 0.02], wrinkle: 0.01 });
    });
  });
  if (p.control === "keys") for (let i = 0; i < 7; i++) k.cyl(i === 3 ? "metal" : "print", [-w * 0.13 + i * w * 0.036, h * 0.925, z + 0.0015], i === 3 ? 0.011 : 0.006, 0.0012, { turn: [90, 0, 0], sides: 24 });
  else if (p.control === "strip") { k.box("blackglass", [w * 0.17, h * 0.882, z + 0.0016], [w * 0.6, h * 0.09, 0.0024], 0.0006); for (let i = 0; i < 6; i++) k.cyl("print", [-w * 0.06 + i * w * 0.035, h * 0.925,
    z + 0.0029], 0.0045, 0.0004, { turn: [90, 0, 0], sides: 18 }); }
  else knob(k, "metal", [0, h * 0.925, z + 0.002], 0.026, { angle: 140 });
  k.box(DISPLAY, [w * 0.27, h * 0.9, z + (p.control === "strip" ? 0.0034 : 0.002)], [w * 0.24, 0.042, 0.002], 0.0006);
  k.moves({ kind: "slide", shift: [0, 0, 0.16] }, [-w * 0.3, h * 0.882, z], () => {
    k.box("main", [0, 0, 0.002], [w * 0.28, h * 0.09, 0.006], 0.002);
    bin(k, "ceramic", [0, 0.004, -0.1], [w * 0.24, h * 0.065, 0.19]);
    for (const s of [-1, 1]) k.box("ceramic", [s * w * 0.04, 0.004, -0.1], [0.003, h * 0.06, 0.18], 0);
  });
  k.moves({ kind: "turn", axis: "x", angle: 80 }, [-w * 0.32, h * 0.035, z + 0.001], () => k.box("main", [0, 0, 0], [0.12, 0.1, 0.004], 0.002));
  k.cyl("dark", [-w * 0.32, h * 0.035 + 0.05, z - 0.03], 0.034, 0.026, { turn: [90, 0, 0] });
  k.at([0, cy, z + 0.004], () => {
    k.lathe("steel", [0, 0, 0.001], [[r * 0.99, -0.007], [r * 1.14, -0.007], [r * 1.14, 0.004], [r * 1.0, 0.007]], { sides: 64, turn: [90, 0, 0] });
    k.box("steel", [-r * 1.08, -0.035, 0.006], [0.022, 0.07, 0.012], 0.002);
    k.moves({ kind: "turn", axis: "y", angle: -115 }, [-r * 1.05, 0, 0.004], () => {
      k.lathe(p.dark ? "dark" : "steel", [r * 1.05, 0, 0], [[r * 0.72, 0.004], [r * 0.74, 0.012], [r * 0.78, 0.026], [r * 0.9, 0.03], [r * 1.02, 0.02], [r * 1.04, 0.004], [r * 1.0, 0]], { sides: 64, turn: [90, 0, 0] });
      k.lathe("smoke", [r * 1.05, 0, 0], [[r * 0.74, 0.01], [r * 0.7, -0.05], [r * 0.4, -0.075], [0, -0.08]], { sides: 56, turn: [90, 0, 0] });
      k.box("dark", [r * 1.94, -0.05, 0.026], [0.014, 0.1, 0.018], 0.004);
    });
  });
}

/** Корзина посудомойки с тарелками или чашками. */
function rack(k, w, d, cups) {
  wireBasket(k, "print", [0, 0, 0], [w, 0.09, d], 0.045);
  // Продольный пруток держит тарелки за нижний край.
  if (!cups) k.tube("print", [[-w / 2, 0.004, d * 0.12], [w / 2, 0.004, d * 0.12]], 0.004, { sides: 8 });
  const n = Math.floor((w - 0.08) / (cups ? 0.1 : 0.036));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.05 + i * (cups ? 0.1 : 0.036);
    if (cups) for (const s of [-1, 1]) k.lathe("ceramic", [x, 0.002, s * d * 0.24], [[0.034, 0], [0.038, 0.05], [0.03, 0.078], [0, 0.08]], { sides: 24 });
    else k.lathe("ceramic", [x, 0.113, d * 0.12], [[0, 0], [0.07, 0.002], [0.115, 0.014], [0.114, 0.017], [0.068, 0.005], [0, 0.004]], { sides: 36, turn: [0, 0, 80] });
  }
}
export function dishwasher(k, o, p = {}) {
  const { w, d, h } = o;
  k.box("dark", [0, 0, -0.03], [w * 0.96, 0.09, d * 0.86], 0.002);
  hollow(k, "main", [0, 0.09, -0.012], [w, h - 0.09, d - 0.024], 0.022, { lining: "steel" });
  const [iw, id] = [w - 0.07, d - 0.13];
  for (const at of [0.13, h * 0.5]) k.moves(run({ kind: "spin", axis: "y", speed: 4 }), [0, at, -0.01], () => {
    k.box("print", [0, 0, 0], [iw * 0.8, 0.014, 0.03], 0.006, { steps: 3 });
    k.cyl("print", [0, -0.01, 0], 0.03, 0.03);
  });
  // Лопасти сидят на подводе воды: нижняя — в поддоне, верхняя — на трубке от задней стенки.
  k.cyl("print", [0, 0.11, -0.01], 0.02, 0.013);
  k.tube("print", [[0, h * 0.5 - 0.013, -d / 2 + 0.02], [0, h * 0.5 - 0.013, 0]], 0.007, { sides: 14 });
  for (const at of [0.205, h * 0.53 + 0.05, h - 0.122]) runners(k, "steel", [0, at, -0.01], iw, id, 0.0135, 0.014);
  [[0.16, false], [h * 0.53, true]].forEach(([at, cups]) => k.moves({ kind: "slide", shift: [0, 0, d * 0.72], inside: true }, [0, at, -0.01], () => rack(k, iw, id, cups)));
  k.moves({ kind: "slide", shift: [0, 0, d * 0.6], inside: true }, [0, h - 0.13, -0.01], () => {
    bin(k, "print", [0, 0, 0], [iw, 0.03, id]);
    for (let i = 0; i < 14; i++) k.box("metal", [-iw / 2 + 0.03 + i * 0.034, 0.0035, i % 2 ? -0.05 : 0.05], [0.012, 0.003, 0.18], 0.001);
  });
  k.moves({ kind: "turn", axis: "x", angle: 88 }, [0, 0.1, d / 2 - 0.02], () => {
    k.box("main", [0, 0, 0.008], [w - 0.004, h - 0.105, 0.022], 0.003);
    k.box("steel", [0, 0.02, -0.004], [w - 0.05, h - 0.15, 0.004], 0.001);
    k.box("print", [w * 0.12, h * 0.34, -0.008], [0.16, 0.09, 0.008], 0.003);
    if (p.panel !== "hidden") {
      k.box("black", [0, h - 0.18, 0.0185], [w - 0.02, 0.055, 0.002], 0.0006); k.box(DISPLAY, [0, h - 0.167, 0.0195], [0.09, 0.026, 0.002], 0.0004);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.cyl("print", [s * w * (0.16 + i * 0.075), h - 0.153, 0.0205], 0.0055, 0.0008, { turn: [90, 0, 0], sides: 18 });
    } else for (let i = 0; i < 6; i++) k.cyl("print", [(i - 2.5) * 0.05, h - 0.106, 0.004], 0.006, 0.0014, { turn: [0, 0, 0], sides: 18 });
    if (p.beam) k.cyl("glowred", [w * 0.4, 0.004, 0.012], 0.004, 0.002, { sides: 14 });
    const grip = p.grip ?? "round";
    if (grip === "round") k.pipe("metal", [[-w * 0.36, h - 0.23, 0.018], [-w * 0.36, h - 0.23, 0.052], [w * 0.36, h - 0.23, 0.052], [w * 0.36, h - 0.23, 0.018]], 0.007, 0.012);
    if (grip === "flat") { k.box("metal", [0, h - 0.24, 0.05], [w * 0.8, 0.02, 0.009], 0.003); for (const s of [-1, 1]) k.box("metal", [s * w * 0.36, h - 0.236, 0.033], [0.014, 0.012, 0.03], 0.003); }
    if (grip === "recess") k.box("dark", [0, h - 0.225, 0.0185], [w * 0.4, 0.03, 0.0014], 0.0005);
  });
}
/** Винный шкаф: деревянные полки с бутылками за стеклянной дверью. */
export function winecooler(k, o, p) {
  const { w, d, h } = o;
  k.box("dark", [0, 0.004, d / 2 - 0.052], [w - 0.06, 0.02, 0.004], 0.001); for (let i = 0; i < 9; i++) k.box("black", [(i - 4) * (w / 11), 0.007, d / 2 - 0.0498], [w / 16, 0.014, 0.001], 0);
  hollow(k, "main", [0, 0.03, -0.02], [w, h - 0.03, d - 0.04], 0.03, { lining: "dark" });
  k.box("dark", [0, 0, -0.03], [w - 0.04, 0.03, d - 0.1], 0.002);
  const n = p.n ?? Math.max(2, Math.floor((h - 0.12) / 0.12));
  const across = Math.max(1, Math.floor((w - 0.08) / 0.092));
  for (let i = 0; i < n; i++) k.moves({ kind: "slide", shift: [0, 0, d * 0.45] }, [0, 0.07 + ((h - 0.12) * i) / n, -0.02], () => {
    for (const z of [-0.36, -0.12, 0.12, 0.36]) k.box("legs", [0, 0, z * (d - 0.12)], [w - 0.07, 0.014, 0.03], 0.002, { grain: "x" });
    for (const s of [-1, 1]) k.box("legs", [s * (w / 2 - 0.05), 0.003, 0], [0.02, 0.011, d - 0.12], 0.001, { grain: "z" });
    k.box("legs", [0, 0, (d - 0.12) / 2], [w - 0.07, 0.03, 0.016], 0.002, { grain: "x" });
    if (!p.empty) for (let j = 0; j < across; j++) k.at([-(across - 1) * 0.046 + j * 0.092, 0.05, -(d - 0.14) / 2], () => bottle(k, j % 3 ? "leaf" : "pipered", [0, 0, 0], Math.min(0.31, d - 0.16), 0.037), { rx: 90 });
  });
  k.box(p.light === "warm" ? "glow" : p.light === "red" ? "glowred" : "glowblue", [0, h - 0.034, 0], [w * 0.6, 0.003, 0.02], 0.001);
  for (const y of [0.026, h - 0.0036]) k.box("metal", [-w / 2 + 0.012, y, d / 2 - 0.03], [0.024, y > 0.1 ? 0.003 : 0.006, 0.05], 0.001);
  k.moves({ kind: "turn", axis: "y", angle: -105 }, [-w / 2, 0.03, d / 2 - 0.02], () => {
    for (const x of [0.02, w - 0.02]) k.box("main", [x, 0, 0], [0.04, h - 0.03, 0.036], 0.003);
    for (const y of [0, h - 0.07]) k.box("main", [w / 2, y, 0], [w - 0.08, 0.04, 0.036], 0.002);
    k.box("smoke", [w / 2, 0.04, 0], [w - 0.08, h - 0.11, 0.016], 0.001);
    if (p.display !== false) k.box(DISPLAY, [w / 2, h - 0.063, 0.0182], [0.07, 0.022, 0.0012], 0);
    k.box("metal", [w - 0.02, h * 0.3, 0.04], [0.014, h * 0.35, 0.014], 0.004);
    for (const s of [0.32, 0.62]) k.box("metal", [w - 0.02, h * s, 0.026], [0.01, 0.014, 0.018], 0.001);
  });
}
