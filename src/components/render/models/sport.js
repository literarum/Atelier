/** Тренажёры, питомцы, балкон. */
import { curve, ellipse, roundedRect } from "../geometry.js";
import { grate, knob, run } from "./carcass.js";

export function treadmill(k, o, p) {
  const { w, d, h } = o;
  if (p.folds) for (const s of [-1, 1]) k.cyl("dark", [s * w * 0.42 - 0.012, 0.045, -d / 2 + 0.1], 0.045, 0.024, { turn: [0, 0, -90], sides: 32 });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.box("print", [s * w * 0.4, 0.1502, -d * 0.3 + i * d * 0.09], [w * 0.09, 0.0008, 0.006], 0);
  if (p.holders !== false) for (const s of [-1, 1]) k.lathe("dark", [s * w * 0.4, h - 0.26, -d / 2 + 0.24], [[0, 0.004], [0.034, 0.004], [0.036, 0], [0.041, 0.075], [0.038, 0.075], [0.033, 0.008]], { sides: 32 });
  k.tube("pipered", [[0, h - 0.17, -d / 2 + 0.14], [0.01, h - 0.2, -d / 2 + 0.22], [0.03, h - 0.27, -d / 2 + 0.23], [0.05, h - 0.17, -d / 2 + 0.14]], 0.002, { sides: 6 });
  k.box("dark", [0, 0.05, 0.02], [w * 0.92, 0.09, d - 0.06], 0.02, { steps: 5 });
  k.box("black", [0, 0.135, 0.06], [w * 0.62, 0.008, d * 0.86], 0.003);
  // Полотно бежит: метки на ленте смещаются к хвосту, дека приподнимается на подъёме.
  k.moves(run({ kind: "slide", shift: [0, 0, d * 0.12] }), [0, 0.1432, 0], () => { for (let i = 0; i < 7; i++) k.box("dark", [0, 0, -d * 0.34 + i * d * 0.115], [w * 0.56, 0.0006, 0.012], 0); });
  for (const s of [-1, 1]) {
    k.box("metal", [s * w * 0.4, 0.12, 0.06], [w * 0.13, 0.03, d * 0.88], 0.008, { steps: 3 });
    k.at([s * w * 0.42, 0.1, -d / 2 + 0.24], () => k.box("main", [0, 0, 0], [0.06, h - 0.16, 0.09], 0.02, { steps: 5 }), { rx: -8 });
    k.pipe("dark", [[s * w * 0.42, h - 0.18, -d / 2 + 0.12], [s * w * 0.42, h - 0.24, -d / 2 + 0.52]], 0.018);
  }
  k.at(
    [0, h - 0.2, -d / 2 + 0.14],
    () => {
      k.box("main", [0, 0, 0], [w * 0.92, 0.2, 0.06], 0.02, { steps: 5 });
      k.box("tv", [0, 0.04, 0.03], [w * 0.5, 0.12, 0.003], 0.001);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.cyl(i === 5 && s > 0 ? "pipered" : "print", [s * w * (0.3 + (i % 3) * 0.045), 0.07 + Math.floor(i / 3) * 0.05, 0.03], 0.011, 0.003, { turn: [90, 0,
        0], sides: 24 });
      if (p.tablet) k.box("dark", [0, 0.19, 0.02], [w * 0.3, 0.012, 0.04], 0.004);
      k.moves(run({ kind: "show" }), [0, 0.046, 0.0318], () => { k.box("screen", [0, 0, 0], [w * 0.47, 0.108, 0.0006], 0); k.box("glow", [0, 0.05, 0.0006], [w * 0.2, 0.034, 0.0004], 0); });
    },
    { rx: -28 },
  );
}

export function bike(k, o, p) {
  const { w, d, h } = o;
  for (const z of [-0.42, 0.42]) for (const s of [-1, 1]) k.cyl("rubber", [s * w * 0.42 - 0.014, 0.03, z * d], 0.034, 0.028, { turn: [0, 0, -90], sides: 28 });
  knob(k, "metal", [0, h * 0.5, 0.2 * d], 0.02, { deep: 0.03 }); k.cyl("pipered", [0, h * 0.62, -0.13 * d], 0.018, 0.034, { sides: 28, bevel: 0.004 });
  if (p.shroud) k.box("main", [0, 0.17, -d * 0.12], [0.05, 0.36, d * 0.46], 0.022, { steps: 5 });
  if (p.bottle) { k.tube("dark", [[0, h * 0.5, -0.1 * d], [0, h * 0.56, 0.0]], 0.006); k.lathe("accent", [0, h * 0.46, 0.02 * d], [[0, 0], [0.034, 0], [0.034, 0.12], [0.014, 0.15], [0.014, 0.17], [0, 0.17]], {
    sides: 32 }); }
  if (p.weights) for (const s of [-1, 1]) k.tube("dark", [[s * 0.06, h * 0.7, 0.42 * d], [s * 0.2, h * 0.7, 0.42 * d]], 0.022);
  for (const z of [-0.42, 0.42])
    k.tube("dark", [[-w * 0.45, 0.03, z * d], [w * 0.45, 0.03, z * d]], 0.028);
  k.pipe("main", [[0, 0.04, 0.42 * d], [0, 0.3, 0.1 * d], [0, 0.34, -0.12 * d], [0, 0.05, -0.42 * d]], 0.034, 0.12);
  k.moves(run({ kind: "spin", axis: "x", speed: 10 }), [0, 0.36, -d * 0.22], () => {
    k.cyl("metal", [-0.03, 0, 0], d * 0.2, 0.06, { turn: [0, 0, -90], sides: 88, bevel: 0.012 });
    for (let i = 0; i < 6; i++) k.at([0, 0, 0], () => k.box("dark", [0, d * 0.1, 0], [0.0615, d * 0.05, 0.03], 0.002), { rx: i * 60 });
  });
  k.tube("main", [[0, 0.32, 0.08 * d], [0, h * 0.72 + 0.03, 0.24 * d]], 0.024);
  k.cushion("dark", [0, h * 0.72, 0.26 * d], [0.16, 0.07, 0.26], { r: 0.034, puff: [0.004, 0.01, 0.006] });
  k.tube("main", [[0, 0.34, -0.1 * d], [0, h * 0.88, -0.24 * d]], 0.026);
  k.box("dark", [0, h * 0.86, -0.255 * d], [0.05, 0.09, 0.05], 0.008);
  k.cyl("metal", [-0.09, 0.32, 0.02 * d], 0.014, 0.18, { turn: [0, 0, -90], sides: 24 });
  k.pipe("dark", [[-w * 0.4, h * 0.94, -0.06 * d], [-w * 0.36, h * 0.88, -0.24 * d], [w * 0.36, h * 0.88, -0.24 * d], [w * 0.4, h * 0.94, -0.06 * d]], 0.0155, 0.06);
  k.at([0, h * 0.9, -0.28 * d], () => { k.box("tv", [0, 0, 0], [0.26, 0.17, 0.02], 0.006); k.box("screen", [0, 0.05, 0.0105], [0.21, 0.09, 0.0008], 0); for (let i = 0; i < 5; i++) k.cyl("print",
    [(i - 2) * 0.042, 0.026, 0.0105], 0.009, 0.0016, { turn: [90, 0, 0], sides: 20 }); }, { rx: -24 });
  for (const s of [-1, 1]) {
    k.at(
      [s * 0.08, 0.32, 0.02 * d],
      () => {
        k.box("metal", [0, 0, 0], [0.014, 0.17, 0.026], 0.006);
        k.box("dark", [s * 0.05, 0.16, 0], [0.085, 0.022, 0.1], 0.007);
      },
      { rx: s > 0 ? 25 : 205 },
    );
  }
}

function gymMat(k, { p, w, d, h }) {
  if (p.rolled) {
    // Свёрнут спиралью и стянут ремешком.
    const turns = 6;
    k.sheet("main", [0, 0.075, 0], (u, v) => { const a = u * turns * Math.PI * 2; const r = 0.012 + 0.06 * u; return [(v - 0.5) * w, Math.cos(a) * r, Math.sin(a) * r]; }, 150, 2, [2, w]);
    for (const s of [-1, 1]) k.tube("accent", ellipse(0.0745, 0.0745, 40).map(([a, b]) => [s * w * 0.28, 0.075 + a, b]), 0.0035, { closed: true, sides: 8, flat: 3 });
    return k.curve("accent", [[-w * 0.28, 0.148, 0], [0, 0.21, 0.02], [w * 0.28, 0.148, 0]], 0.0045, { flat: 0.4 });
  }
  k.slab("main", [0, 0, 0], roundedRect(w, d, 0.02), h, { r: h * 0.45, steps: 4 });
  if (p.lines) { k.box("accent", [0, h - 0.0002, 0], [w * 0.9, 0.0006, 0.004], 0); for (const s of [-1, 1]) { k.box("accent", [s * w * 0.3, h - 0.0002, 0], [0.004, 0.0006, d * 0.5], 0); k.tube("accent",
    ellipse(d * 0.16, d * 0.16, 48).map(([a, b]) => [s * w * 0.3 + a, h, b]), 0.0009, { closed: true, sides: 4 }); } }
  return k;
}

function gymBars(k, { p, w, d, h }) {
  for (const s of [-1, 1]) k.box("legs", [s * (w / 2 - 0.02), 0, -d * 0.2], [0.04, h, 0.12], 0.006, { grain: "y" });
  const n = p.n ?? Math.round(h / 0.17);
  if (p.pullup !== false) { for (const s of [-1, 1]) k.tube("metal", [[s * (w / 2 - 0.02), h - 0.06, -d * 0.1], [s * (w / 2 - 0.02), h - 0.02, d * 0.5 + 0.3]], 0.014); k.tube("rubber", [[-w * 0.5, h - 0.02,
    d * 0.5 + 0.3],
    [w * 0.5, h - 0.02, d * 0.5 + 0.3]], 0.0165); }
  // Без турника кольца висят на выносах от верхней перекладины.
  if (p.rings && p.pullup === false) for (const s of [-1, 1]) k.tube("metal", [[s * w * 0.24, h - 0.1, d * 0.05], [s * w * 0.24, h - 0.03, d * 0.5 + 0.29]], 0.013, { sides: 20 });
  if (p.rings) for (const s of [-1, 1]) { k.tube("rope", [[s * w * 0.24, h - 0.03, d * 0.5 + 0.28], [s * w * 0.24, h * 0.62, d * 0.5 + 0.28]], 0.006); k.tube("legs", ellipse(0.09, 0.09, 40).map(([a,
    b]) => [s * w * 0.24 + a, h * 0.62 - 0.09 + b, d * 0.5 + 0.28]), 0.014, { closed: true, sides: 14 }); }
  if (p.mat) k.box("accent", [0, 0, d * 0.5 + 0.5], [w * 1.1, 0.06, 0.95], 0.012, { steps: 3 });
  for (let i = 0; i < n; i++)
    k.tube("legs", [[-w / 2 + 0.03, 0.1 + ((h - 0.2) * i) / (n - 1), d * 0.05], [w / 2 - 0.03, 0.1 + ((h - 0.2) * i) / (n - 1), d * 0.05]], 0.0155, { sides: 20, flat: 1.25 });
  return k;
}

function gymBench(k, { p, w, d, h }) {
  if (p.rack) { for (const s of [-1, 1]) { k.box("metal", [s * w * 0.42, 0, -d * 0.42], [0.05, h * 2.1, 0.05], 0.004); k.box("metal", [s * w * 0.42, h * 2.05, -d * 0.36], [0.05, 0.014, 0.1],
    0.003); k.box("metal", [s * w * 0.42, h * 2.05, -d * 0.31], [0.05, 0.05, 0.012], 0.003); } k.tube("steel", [[-0.95, h * 2.05 + 0.028, -d * 0.36], [0.95, h * 2.05 + 0.028, -d * 0.36]],
      0.0135); for (const s of [-1, 1]) for (const [q, r] of [0.21, 0.17].entries()) k.cyl("dark", [s * (0.68 + q * 0.045) - (s > 0 ? 0 : 0.04), h * 2.05 + 0.028, -d * 0.36], r, 0.04, { turn: [0, 0, -90],
        sides: 64, bevel: 0.008 }); }
  if (p.roller !== false) { k.box("metal", [0, 0.1, d * 0.46], [0.04, h - 0.18, 0.04], 0.003); k.box("metal", [0, h - 0.13, d * 0.36], [0.04, 0.04, d * 0.2], 0.003); }
  if (p.roller !== false) for (const y of [0.18, 0.34]) { k.tube("metal", [[-w * 0.3, y, d * 0.46], [w * 0.3, y, d * 0.46]], 0.012); for (const s of [-1, 1]) k.cyl("rubber", [s * w * 0.21 - 0.07, y, d * 0.46],
    0.045, 0.14, { turn: [0, 0, -90], sides: 32, bevel: 0.01 }); }
  k.cushion("main", [0, h - 0.09, d * 0.12], [w * 0.5, 0.075, d * 0.5], { r: 0.03, puff: [0.003, 0.006, 0.003] });
  k.at([0, h - 0.06, -d * 0.14], () => k.cushion("main", [0, 0, 0], [w * 0.5, d * 0.36, 0.075], { r: 0.03, puff: [0.003, 0.003, 0.006] }), { rx: -58 });
  for (const z of [-0.4, 0.4]) {
    k.tube("metal", [[-w * 0.4, 0.03, z * d], [w * 0.4, 0.03, z * d]], 0.024);
    k.tube("metal", [[0, 0.03, z * d], [0, h - 0.1, z * d * 0.55]], 0.024);
  }
  return k.tube("metal", [[0, h - 0.13, d * 0.3], [0, h - 0.13, -d * 0.22]], 0.026);
}

function gymDumbbells(k, { p, w, d, h }) {
  for (const z of [-1, 1]) k.box("metal", [0, h * 0.55, z * 0.105], [w, 0.03, 0.03], 0.003);
  for (const s of [-1, 1])
    k.pipe("metal", [[s * w * 0.44, 0.012, -d * 0.45], [s * w * 0.44, h * 0.58, -d * 0.24], [s * w * 0.44, h * 0.58, d * 0.24], [s * w * 0.44, 0.012, d * 0.45]], 0.014, 0.03);
  const n = p.n ?? Math.round(w / 0.17);
  for (let i = 0; i < n; i++)
    k.at([-w / 2 + (w * (i + 0.5)) / n, h * 0.55 + 0.028 + (0.032 + (0.03 * i) / n) * 0.866, 0], () => {
      const r = 0.032 + (0.03 * i) / n;
      k.tube("metal", [[0, 0, -0.1], [0, 0, 0.1]], 0.0145);
      for (const s of [-1, 1]) { k.cyl("dark", [0, 0, s * 0.105 - 0.028], r, 0.056, { turn: [90, 0, 0], sides: p.form === "round" ? 48 : 6, bevel: 0.008 }); k.cyl("steel", [0, 0,
        s * 0.105 + (s > 0 ? 0.0278 : -0.0288)], r * 0.55, 0.001, { turn: [90, 0, 0], sides: 32 }); }
    });
  return k;
}

export function gym(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "mat") return gymMat(k, { p, w, d, h });
  if (p.kind === "ball") {
    const r = h / 2;
    k.ball("main", [0, r, 0], r, { sides: 72, rows: 48 });
    for (let i = -7; i <= 7; i++) { const a = i * 0.13; k.tube("main", ellipse(Math.cos(a) * r, Math.cos(a) * r, 80).map(([x, z]) => [x, r + Math.sin(a) * r, z]), 0.0032, { closed: true, sides: 6 }); }
    k.cyl("ceramic", [0, r, r - 0.003], 0.008, 0.005, { turn: [90, 0, 0], sides: 20 });
    if (p.ears) for (const s of [-1, 1]) k.curve("main", [[s * 0.05, h * 0.97, 0], [s * 0.075, h * 1.1, 0], [s * 0.02, h * 1.16, 0]], 0.014);
    if (p.ring) k.tube("accent", ellipse(r * 0.62, r * 0.62, 64).map(([x, z]) => [x, 0.035, z]), 0.036, { closed: true, sides: 20 });
    return k;
  }
  if (p.kind === "bars") return gymBars(k, { p, w, d, h });
  if (p.kind === "bench") return gymBench(k, { p, w, d, h });
  if (p.kind === "dumbbells") return gymDumbbells(k, { p, w, d, h });
  if (p.kind === "bag") {
    k.cyl("metal", [0, h - 0.02, 0], 0.05, 0.02);
    for (let i = 0; i < 4; i++)
      k.tube("metal", [[0, h - 0.02, 0], [Math.cos(i * 1.571) * w * 0.36, 0.098 + h * 0.72, Math.sin(i * 1.571) * w * 0.36]], 0.004);
    for (const y of [0.1 + h * 0.06, 0.1 + h * 0.66]) k.cyl("accent", [0, y, 0], w * 0.463, h * 0.03, { sides: 64, bevel: 0.001 });
    for (let i = 0; i < 4; i++) k.tube("steel", ellipse(0.016, 0.012, 20).map(([a, b]) => [Math.cos(i * 1.571) * w * 0.4, 0.1 + h * 0.715 + a, Math.sin(i * 1.571) * w * 0.4 + b]), 0.003, { closed: true, sides: 6 });
    if (p.gloves) for (const s of [-1, 1]) k.at([s * w * 0.32, h * 0.78, w * 0.3], () => { k.ball("pipered", [0, 0, 0], [0.065, 0.1, 0.06], { sides: 36 }); k.ball("pipered", [-s * 0.05, 0.02, 0.02], [0.025,
      0.055, 0.028], { sides: 24 }); k.cyl("dark", [0, 0.07, 0], 0.045, 0.06, { sides: 32 }); }, { rz: s * 10 });
    if (p.stand) { k.box("metal", [0, 0, -w * 1.1], [w * 2.6, 0.05, 0.08], 0.01); for (const s of [-1, 1]) k.box("metal", [s * w * 1.1, 0, -w * 0.4], [0.07, 0.05, w * 1.6], 0.01); k.pipe("metal", [[0, 0.04,
      -w * 1.1], [0, h + 0.03, -w * 1.1], [0, h + 0.03, 0]], 0.035, 0.12); }
    return k.cyl("main", [0, 0.1, 0], w * 0.46, h * 0.72, { bevel: 0.03, sides: 64 });
  }
  k.box("main", [0, 0, 0], [w, h, d], 0.006);
  return k;
}

function outdoorHammock(k, { p, w, d, h }) {
  if (p.pillow !== false) k.at([-w * 0.3, h * 0.62, 0], () => k.pillow("accent", [0, -0.02, 0], [0.42, 0.3, 0.12]), { rz: 40, rx: -70 });
  if (p.fringe) for (let i = 0; i < Math.round(w / 0.035); i++) for (const s of [-1, 1]) { const x = -1 + (2 * (i + 0.5)) / Math.round(w / 0.035); if (Math.abs(x) < 0.94) { const [px, py, pz] = [x * w * 0.47,
    h * (0.42 + 0.5 * x ** 2) + 0.1 * (1 - x * x), s * d * 0.44 * (1 - x ** 6) ** 0.7]; k.tube("fringe", [[px, py, pz], [px + 0.004, py - 0.09, pz + s * 0.006]], 0.0032, { sides: 5 }); } }
  for (const s of [-1, 1]) {
    k.curve("legs", [[s * w * 0.48, h, 0], [s * w * 0.4, h * 0.4, 0], [s * w * 0.12, 0.06, 0], [0, 0.06, 0]], 0.028);
    k.box("legs", [s * w * 0.12, 0, 0], [0.07, 0.05, d], 0.01, { steps: 3 });
  }
  return k.sheet(
    "main",
    [0, 0, 0],
    (u, v) => {
      const x = (u - 0.5) * 2;
      const s = (v - 0.5) * 2;
      return [x * w * 0.47, h * (0.42 + 0.5 * x ** 2) + 0.1 * s ** 2 * (1 - x * x), s * d * 0.44 * (1 - x ** 6) ** 0.7];
    },
    48,
    20,
    [w, d],
  );
}

function outdoorSwing(k, { p, w, d, h }) {
  for (let i = 0; i < 18; i++)
    k.at(
      [0, h * 0.5, 0],
      () =>
        k.curve("main", [[0, -h * 0.34, 0], [w * 0.4, -h * 0.24, 0], [w * 0.46, h * 0.05, 0], [w * 0.3, h * 0.3, 0], [0, h * 0.38, 0]], 0.0058, { sides: 9 }),
      { ry: 90 + (i - 8.5) * 13.5 + 90 },
    );
  // Кольца лежат на прутьях: радиус и высота берутся с той же кривой.
  const ribs = curve([[0, -h * 0.34, 0], [w * 0.4, -h * 0.24, 0], [w * 0.46, h * 0.05, 0], [w * 0.3, h * 0.3, 0], [0, h * 0.38, 0]], 10);
  for (let j = 0; j < 8; j++) {
    const t = j / 7;
    const r = ribs[Math.round(2 + t * 34)];
    k.tube(
      "main",
      Array.from({ length: 32 }, (_, i) => {
        const a = Math.PI + (i / 31 - 0.5) * Math.PI * 1.32 + Math.PI / 2 + Math.PI;
        return [Math.cos(a) * r[0], h * 0.5 + r[1], Math.sin(a) * r[0]];
      }),
      0.0052,
      { sides: 8 },
    );
  }
  k.slab("main", [0, h * 0.175, 0], ellipse(w * 0.27, w * 0.27, 40), h * 0.045, { r: 0.01 });
  if (p.stand) { k.tube("metal", ellipse(w * 0.56, w * 0.56, 72).map(([a, b]) => [a, 0.02, b]), 0.02, { closed: true }); k.pipe("metal", [[0, 0.02, -w * 0.56], [0, h * 0.6, -w * 0.7], [0, h + 0.06, -w * 0.4],
    [0, h + 0.02, 0]], 0.026, 0.3); }
  if (p.cushion !== false) k.cushion("accent", [0, h * 0.2, 0], [w * 0.66, 0.14, d * 0.6], { r: 0.06, puff: [0.02, 0.03, 0.02] });
  return k.tube("metal", [[0, h * 0.88, 0], [0, h, 0]], 0.006);
}

function outdoorGrill(k, { p, w, h }) {
  if (p.table) { k.box("legs", [w * 0.77, h * 0.6 + 0.17, 0], [w * 0.5, 0.02, w * 0.6], 0.004, { grain: "x" }); for (const s of [-1, 1]) k.tube("metal", [[w * 0.44, h * 0.6 + 0.148, s * w * 0.15], [w * 0.95,
    h * 0.6 + 0.163, s * w * 0.15]], 0.009); }
  if (p.wheels) for (const s of [-1, 1]) k.cyl("rubber", [s * w * 0.3 - 0.015, 0.08, -w * 0.4], 0.08, 0.03, { turn: [0, 0, -90], sides: 40 });
  if (p.wheels) k.pipe("metal", [[-w * 0.3, 0.08, -w * 0.4], [0, h * 0.215, -w * 0.4], [w * 0.3, 0.08, -w * 0.4]], 0.009, 0.05);
  k.lathe("black", [0, h * 0.6, 0], [[0, 0], [w * 0.3, 0.03], [w * 0.47, 0.14], [w * 0.5, 0.2]], { sides: 64, smooth: 6 });
  // Крышка снимается за ручку; под ней решётка и нагреватель.
  k.inside(() => {
    grate(k, "steel", [0, h * 0.6 + 0.185, 0], [w * 0.62, w * 0.62], 0.022);
    for (const at of [[1, 0], [0, 1]]) k.tube("steel", [-0.492, 0.492].map((s) => [at[0] * w * s, h * 0.6 + 0.184, at[1] * w * s]), 0.004, { sides: 8 });
    for (const r of [0.14, 0.22, 0.3]) k.tube("glowred", ellipse(w * r, w * r, 48).map(([x, z]) => [x, h * 0.6 + 0.14, z]), 0.005, { closed: true, sides: 8 });
    for (const at of [[1, 0], [0, 1]]) k.tube("steel", [at.map((v) => -v * w * 0.47), at.map((v) => v * w * 0.47)].map(([x, z]) => [x, h * 0.6 + 0.136, z]), 0.004, { sides: 8 });
    for (const [x, z] of [[-0.12, 0.05], [0.1, -0.08], [0.06, 0.14]]) k.cushion("bark", [x * w * 1.6, h * 0.6 + 0.19, z * w * 1.4], [0.1, 0.025, 0.07], { r: 0.0121, puff: [0.004, 0.004, 0.004], cells: 8 });
  });
  k.box("steel", [0, h * 0.6 + 0.18, -w * 0.5], [0.09, 0.04, 0.016], 0.003);
  k.moves({ kind: "turn", axis: "x", angle: -82, group: "lid" }, [0, h * 0.6 + 0.21, -w * 0.48], () => k.at([0, -h * 0.6 - 0.21, w * 0.48], () => {
  k.lathe("black", [0, h * 0.6 + 0.2, 0], [[w * 0.5, 0], [w * 0.46, 0.08], [w * 0.28, 0.17], [0, 0.2]], { sides: 64, smooth: 6 });
    k.pipe("legs", [[-0.05, h * 0.6 + 0.386, 0], [-0.05, h * 0.6 + 0.45, 0], [0.05, h * 0.6 + 0.45, 0], [0.05, h * 0.6 + 0.386, 0]], 0.009, 0.02);
  }));
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5;
    k.tube("metal", [[Math.cos(a) * w * 0.27, h * 0.63, Math.sin(a) * w * 0.27], [Math.cos(a) * w * 0.46, 0.012, Math.sin(a) * w * 0.46]], 0.0105);
  }
  return k;
}

function outdoorBox(k, { p, w, d, h }) {
  k.box("main", [0, 0, 0], [w, h * 0.7, d], 0.008);
  k.box("soil", [0, h * 0.68, 0], [w - 0.03, 0.02, d - 0.03], 0.003);
  if (p.slats) for (let i = 1; i < 4; i++) for (const s of [-1, 1]) k.box("dark", [0, (h * 0.7 * i) / 4, (s * d) / 2], [w - 0.02, 0.004, 0.0012], 0);
  if (p.trellis) { for (let i = 0; i < Math.round(w / 0.14) + 1; i++) k.box("main", [-w / 2 + 0.02 + (i * (w - 0.04)) / Math.round(w / 0.14), h * 0.6, -d / 2 + 0.012], [0.018, 1.2, 0.012],
    0.002); for (let i = 0; i < 8; i++) k.box("main", [0, h * 0.75 + i * 0.15, -d / 2 + 0.022], [w, 0.018, 0.01], 0.002); }
  for (let i = 0; i < Math.round(w * (p.planting === "sparse" ? 16 : p.planting === "none" ? 0 : 40)); i++) {
    const x = ((i * 0.618034) % 1) - 0.5;
    const z = ((i * 0.381966 * 1.7) % 1) - 0.5;
    const y = h * (0.86 + (0.14 * ((i * 3) % 5)) / 5);
    k.tube("stem", [[x * w * 0.94, h * 0.68, z * d * 0.7], [x * w * 0.96, y, z * d * 0.86]], 0.0015, { sides: 5 });
    for (let j = 0; j < 5; j++) k.ball(i % 4 ? "leaf" : "bloom", [x * w * 0.96 + Math.cos(j * 1.26) * 0.016, y, z * d * 0.86 + Math.sin(j * 1.26) * 0.016], [0.0135, 0.006, 0.0135], { sides: 10, rows: 6 });
  }
  return k;
}

/** Балкон и сад. */
export function outdoor(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "hammock") return outdoorHammock(k, { p, w, d, h });
  if (p.kind === "swing") return outdoorSwing(k, { p, w, d, h });
  if (p.kind === "grill") return outdoorGrill(k, { p, w, h });
  if (p.kind === "box") return outdoorBox(k, { p, w, d, h });
  return k;
}
