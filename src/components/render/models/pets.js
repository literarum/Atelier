/** Всё для животных: лежанки, когтеточки, туалеты, миски, домики, переноски и аквариумы с рыбами. */
import { ellipse, roundedRect } from "../geometry.js";
import { bin, hollow, run } from "./carcass.js";

const TAU = Math.PI * 2;
const Z = { turn: [90, 0, 0] };
/** Столбик в сизале: канат лежит витками. */
function post(k, [x, y, z], r, h) {
  k.cyl("rope", [x, y, z], r * 0.94, h, { sides: 32 });
  const n = Math.round(h / 0.0125);
  k.tube("rope", Array.from({ length: n * 14 + 1 }, (_, i) => { const a = (i / 14) * TAU; return [x + Math.cos(a) * r, y + 0.006 + ((h - 0.012) * i) / (n * 14), z + Math.sin(a) * r]; }), 0.0066, { sides: 7 });
}
/** Помпон или мышка на верёвочке качается. */
function dangler(k, [x, y, z], long, slot = "accent") {
  k.moves(run({ kind: "turn", axis: "z", angle: 14, loop: 2.2 }), [x, y, z], () => { k.tube("cord", [[0, 0, 0], [0, -long, 0]], 0.0012, { sides: 6 }); k.ball(slot, [0, -long - 0.018, 0], [0.02, 0.02, 0.02], {
    sides: 20, rows: 14 }); });
}
/** Дупло: обивка с круглым входом. */
function den(k, [x, y, z], [w, h, d], door) {
  k.box("main", [x, y, z], [w, h, d], 0.03, { steps: 6 });
  k.cyl("dark", [x, y + h * 0.5, z + d / 2 + 0.0004], door, 0.0012, { ...Z, sides: 48 });
  k.tube("accent", ellipse(door, door, 48).map(([a, b]) => [x + a, y + h * 0.5 + b, z + d / 2 + 0.002]), 0.007, { closed: true, sides: 10 });
}

const BEDS = {
  ring(k, { w, d, h }) { k.tube("main", ellipse(w * 0.41, d * 0.41, 64).map(([x, z]) => [x, h * 0.5, z]), Math.min(w, d) * 0.11, { closed: true, sides: 28 }); k.cushion("accent", [0, 0.021, 0], [w * 0.72,
    h * 0.55, d * 0.72], { r: 0.05, puff: [0.02, 0.02, 0.02], wrinkle: 0.005 }); },
  sofa(k, { w, d, h }) { k.cushion("main", [0, 0.03, 0], [w * 0.96, h * 0.4, d * 0.94], { r: 0.04, puff: [0.01, 0.02, 0.01] }); k.cushion("main", [0, h * 0.3, -d * 0.4], [w * 0.98, h * 0.7, d * 0.18], { r: 0.05,
    puff: [0.01, 0.015, 0.015] }); for (const s of [-1, 1]) k.cushion("main", [s * w * 0.42, h * 0.3, 0.02], [w * 0.15, h * 0.5, d * 0.88], { r: 0.045, puff: [0.012, 0.015, 0.01] }); k.cushion("accent", [0,
      h * 0.36, 0.03], [w * 0.68, h * 0.24, d * 0.72], { r: 0.03, puff: [0.012, 0.02, 0.012] }); k.legs(w * 0.9, d * 0.9, () => k.cyl("legs", [0, 0, 0], 0.014, 0.036, { sides: 20 }), 0.02); },
  mat(k, { w, d, h }) { k.cushion("main", [0, 0.012, 0], [w * 0.98, h * 0.8, d * 0.97], { r: h * 0.36, puff: [0.01, 0.02, 0.01], wrinkle: 0.004 }); for (const x of [-0.25, 0, 0.25]) for (const z of [-0.2,
    0.2]) k.cyl("accent", [x * w, h * 0.5, z * d], 0.012, h * 0.58, { sides: 20, bevel: 0.002 }); },
  house(k, { w, d, h }) { den(k, [0, 0, 0], [w, h * 0.68, d], Math.min(w, h) * 0.24); for (const z of [-1, 1]) k.plate("main", [0, h * 0.655, z * d * 0.485], [[-w * 0.49, 0], [w * 0.49, 0], [0, h * 0.325]],
    0.012); k.box("legs", [0, h * 0.955, 0], [0.024, 0.024, d * 1.04], 0.003); k.sheet("accent", [0, h * 0.66, 0], (u, v) => [(v - 0.5) * w * 1.04, h * 0.34 * (1 - Math.abs(u * 2 - 1)),
    (0.5 - u) * d * 1.08], 24, 2, [d * 1.3, w]); for (const s of [-1, 1]) k.sheet("main", [(s * w) / 2, h * 0.66, 0], (u, v) => [0, u * h * 0.33 * (1 - Math.abs(v * 2 - 1)), (v - 0.5) * d * s * -1], 8, 24,
      [h * 0.3, d]); },
  hang(k, { w, d, h }) { k.box("metal", [0, h * 0.86, -d * 0.48], [w * 0.8, h * 0.1, 0.012], 0.002); for (const s of [-1, 1]) k.pipe("metal", [[s * w * 0.34, h * 0.9, -d * 0.48], [s * w * 0.34, h * 0.5,
    -d * 0.2], [s * w * 0.34, h * 0.5, d * 0.46]], 0.007, 0.03); k.sheet("main", [0, h * 0.5, 0], (u, v) => [(v - 0.5) * w * 0.94, -Math.sin(v * Math.PI) * h * 0.34 + 0.01, (0.5 - u) * d * 0.9], 16, 26, [d,
      w]); k.cushion("accent", [0, h * 0.2, 0], [w * 0.5, 0.05, d * 0.66], { r: 0.02, puff: [0.02, 0.02, 0.02] }); },
};

/** Когтеточка собирается по ярусам: полки, домик, гамак, лестница, игрушки. */
function tree(k, { w, d, h }, p) {
  const levels = p.levels ?? Math.max(1, Math.round(h / 0.45));
  k.box("main", [0, 0, 0], [w, 0.045, d], 0.01, { steps: 3 });
  if (levels === 1) { post(k, [0, 0.045, 0], 0.045, h - 0.09); k.box("main", [0, h - 0.05, 0], [Math.min(w, 0.3), 0.045, Math.min(d, 0.3)], 0.018, { steps: 5 }); return dangler(k, [w * 0.13, h - 0.05, 0], 0.16); }
  const spots = [[-0.27, -0.2], [0.25, -0.14], [-0.2, 0.16], [0.24, 0.18]];
  const den1 = p.den !== false;
  if (den1) den(k, [w * 0.12, 0.045, -d * 0.06], [w * 0.62, h * 0.2, d * 0.74], Math.min(h * 0.075, 0.09));
  for (let i = 0; i < levels; i++) {
    const [px, pz] = spots[i % 4];
    const top = h * (0.34 + (0.66 * (i + 1)) / levels) - 0.05;
    const inDen = den1 && i % 2 === 1;
    const y0 = inDen ? 0.045 + h * 0.2 : 0.045;
    if (top - y0 > 0.08) post(k, [px * w, y0, pz * d], 0.043, top - y0);
    const last = i === levels - 1;
    if (last && p.top !== "flat") { k.tube("main", ellipse(w * 0.23, d * 0.27, 48).map(([a, b]) => [px * w + a, top + 0.06, pz * d + b]), 0.034, { closed: true, sides: 20 }); k.slab("main", [px * w, top,
      pz * d], ellipse(w * 0.23, d * 0.27, 48), 0.035, { r: 0.01 }); k.cushion("accent", [px * w, top + 0.032, pz * d], [w * 0.38, 0.035, d * 0.44], { r: 0.014, puff: [0.01, 0.012, 0.01] }); }
    else k.box("main", [px * w * 0.82, top, pz * d * 0.8], [w * 0.52, 0.045, d * 0.58], 0.02, { steps: 5 });
    if (i % 2 === 0 && !(last && p.top !== "flat")) dangler(k, [px * w * 0.82 + w * 0.2, top, pz * d * 0.8 + d * 0.2], 0.12, "accent2");
  }
  if (p.hammock) { const y = h * 0.42; k.tube("metal", ellipse(w * 0.2, d * 0.24, 44).map(([a, b]) => [w * 0.26 + a, y, d * 0.24 + b]), 0.005, { closed: true, sides: 10 }); k.sheet("accent", [w * 0.26, y,
    d * 0.24], (u, v) => [Math.cos(v * TAU) * w * 0.2 * u, -0.07 * (1 - u * u), Math.sin(v * TAU) * d * 0.24 * u], 10, 40, [0.3, 0.9]); }
  if (p.ramp) { k.at([-w * 0.42, 0.045, d * 0.44], () => { k.box("main", [0, 0, 0], [0.16, h * 0.4, 0.022], 0.006); for (let i = 1; i < 6; i++) k.box("rope", [0, h * 0.066 * i, 0.012], [0.15, 0.016, 0.014],
    0.004); }, { rx: -34 }); }
  return k;
}

const KINDS = {
  bed: (k, o, p) => (BEDS[p.form] ?? BEDS.ring)(k, o),
  tree,
  /** Лежачая картонная когтеточка. */
  scratch(k, { w, d, h }, p) {
    if (p.ball) { k.ball("accent", [0, h * 0.42 + 0.024, d * 0.1], 0.022, { sides: 24 }); k.curve("cord", [[0, h * 0.42 + 0.04, d * 0.1], [w * 0.2, h * 0.7, d * 0.2], [w * 0.4, h * 0.95, d * 0.2]], 0.0014, {
      sides: 6 }); }
    if (p.catnip) for (let i = 0; i < 60; i++) k.ball("leaf", [(((i * 0.618) % 1) - 0.5) * w * 0.5, h * (0.42 + 0.5 * (((i * 0.618) % 1) - 0.5) ** 2) + 0.0015, (((i * 0.755) % 1) - 0.5) * d * 0.5], [0.003,
      0.001, 0.0024], { sides: 6, rows: 4 });
    k.sheet("cardboard", [0, 0, 0], (u, v) => [(v - 0.5) * w, h * (0.42 + 0.5 * (v * 2 - 1) ** 2) + 0.0014 * Math.sin(u * 260), (0.5 - u) * d], 120, 40, [d, w]); for (const s of [-1, 1]) k.sheet("main", [0, 0,
      s * d / 2], (u, v) => [(v - 0.5) * w * s, u * h * (0.44 + 0.5 * (v * 2 - 1) ** 2), 0], 4, 40, [h, w]); for (const s of [-1, 1]) k.box("main", [s * w * 0.497, 0, 0], [0.005, h * 0.93, d], 0.001); },
  litter(k, { w, d, h }, p) {
    if (p.form === "open") { bin(k, "main", [0, 0, 0], [w, h, d], 0.008); k.box("soil", [0, 0.01, 0], [w - 0.02, h * 0.36, d - 0.02], 0.002); return k.at([w * 0.2, h * 0.38, 0], () => { k.box("accent", [0, 0,
      0], [0.09, 0.012, 0.12], 0.004); k.tube("accent", [[0, 0.01, 0.05], [0, 0.03, 0.2]], 0.008); }); }
    if (p.form === "auto") { k.box("main", [0, 0, 0], [w, h * 0.3, d], 0.04, { steps: 6 }); k.at([0, h * 0.62, 0], () => { k.moves(run({ kind: "spin", axis: "z", speed: 0.3 }), [0, 0, 0], () => k.lathe("main",
      [0, 0, -d * 0.44], [[0, 0.002], [w * 0.3, 0], [w * 0.44, d * 0.16], [w * 0.47, d * 0.44], [w * 0.44, d * 0.7], [w * 0.34, d * 0.84]], { ...Z, sides: 64, smooth: 3 })); k.lathe("accent", [0, 0, d * 0.39],
        [[w * 0.27, 0], [w * 0.35, 0], [w * 0.35, 0.02], [w * 0.27, 0.02], [w * 0.27, 0]], { ...Z, sides: 60 }); k.cyl("dark", [0, 0, d * 0.392], w * 0.275, 0.002, { ...Z,
          sides: 48 }); }); return k.box("screen", [0, h * 0.18, d / 2], [w * 0.18, 0.03, 0.002], 0.0005); }
    bin(k, "main", [0, 0, 0], [w, h * 0.36, d], 0.008);
    k.inside(() => { k.box("soil", [0, 0.01, 0], [w - 0.02, h * 0.2, d - 0.02], 0.002); k.box("accent", [w * 0.2, h * 0.2 + 0.012, 0], [0.09, 0.01, 0.12], 0.003); k.tube("accent", [[w * 0.2, h * 0.2 + 0.02,
      0.05], [w * 0.2, h * 0.34, 0.16]], 0.008); });
    return k.moves({ kind: "slide", shift: [0, h * 0.75, 0], group: "hood" }, [0, 0, 0], () => {
      k.box("main", [0, h * 0.36 - 0.048, 0], [w, h * 0.64 + 0.048, d], 0.05, { steps: 8 });
      k.slab("smoke", [0, h * 0.66, d / 2 + 0.001], roundedRect(w * 0.56, h * 0.47, 0.06), 0.004, Z);
      k.tube("accent", roundedRect(w * 0.58, h * 0.49, 0.062).map(([x, y]) => [x, h * 0.66 - y, d / 2 + 0.003]), 0.005, { closed: true, sides: 10 });
      k.pipe("accent", [[-w * 0.16, h * 0.99, 0], [-w * 0.16, h * 1.06, 0], [w * 0.16, h * 1.06, 0], [w * 0.16, h * 0.99, 0]], 0.008, 0.02);
    });
  },
  bowls(k, { w, d, h }, p) {
    const n = p.n ?? 2;
    k.box("legs", [0, h * 0.5, 0], [w, 0.02, d], 0.006, { steps: 3 });
    k.legs(w, d, () => k.box("legs", [0, 0, 0], [0.02, h * 0.5, 0.02], 0.003), 0.03);
    const r = Math.min((w / n) * 0.44, d * 0.46);
    for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; k.lathe(p.form === "ceramic" ? "main" : "steel", [x, h * 0.5, 0], [[0, 0.022], [r * 0.7, 0.022], [r * 0.9, h * 0.44], [r, h * 0.48], [r,
      h * 0.45]], { sides: 56 }); if (i % 2) k.cyl("water", [x, h * 0.5 + h * 0.3, 0], r * 0.82, 0.002, { sides: 44 }); else for (let j = 0; j < 60; j++) {
        const q = r * 0.74 * Math.sqrt(((j * 0.618) % 1)); k.ball("bark", [x + Math.cos(j * 2.4) * q, h * 0.5 + 0.026 + (1 - q / r) * 0.014, Math.sin(j * 2.4) * q], [0.0052, 0.0034, 0.0052], { sides: 8, rows: 5 }); } }
  },
  /** Автокормушка и поилка-фонтан. */
  feeder(k, { w, d, h }, p) {
    if (p.form === "fountain") { k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.44, 0], [w * 0.5, 0.01], [w * 0.5, h * 0.52], [w * 0.46, h * 0.54], [w * 0.45, h * 0.44], [0, h * 0.44]], { sides: 64,
      sz: d / w }); k.cyl("water", [0, h * 0.48, 0], w * 0.44, 0.002, { sides: 56 }); k.cyl("steel", [0, h * 0.4, -d * 0.1], 0.012, h * 0.5, { sides: 20 }); k.lathe("accent", [0, h * 0.84, -d * 0.1], [[0,
        0.004], [w * 0.14, 0], [w * 0.17, 0.012], [w * 0.12, 0.02], [0, 0.016]], { sides: 40 }); return k.moves(run({ kind: "slide", shift: [0, 0.004, 0], loop: 5 }), [0, h * 0.48, 0], () => {
          for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; k.curve("water", [[Math.cos(a) * w * 0.15, h * 0.37, -d * 0.1 + Math.sin(a) * w * 0.15], [Math.cos(a) * w * 0.19, h * 0.28,
            -d * 0.1 + Math.sin(a) * w * 0.19], [Math.cos(a) * w * 0.2, 0, -d * 0.1 + Math.sin(a) * w * 0.2]], 0.0032, { sides: 8 }); } }); }
    k.box("main", [0, 0, -d * 0.14], [w * 0.94, h * 0.46, d * 0.7], 0.022, { steps: 5 });
    k.slab("smoke", [0, h * 0.46, -d * 0.14], roundedRect(w * 0.88, d * 0.64, 0.04), h * 0.44, { r: 0.008 }); k.slab("bark", [0, h * 0.462, -d * 0.14], roundedRect(w * 0.82, d * 0.58, 0.036), h * 0.24, {
      r: 0.004 }); k.slab("main", [0, h * 0.9, -d * 0.14], roundedRect(w * 0.94, d * 0.7, 0.044), h * 0.1, { r: 0.012 });
    k.box("dark", [0, h * 0.18, d * 0.205], [w * 0.36, h * 0.13, 0.008], 0.004); k.box("screen", [0, h * 0.34, d * 0.2105], [w * 0.3, h * 0.06, 0.001], 0);
    return k.lathe("steel", [0, 0, d * 0.34], [[0, 0.006], [w * 0.2, 0.006], [w * 0.28, h * 0.12], [w * 0.31, h * 0.13], [w * 0.31, 0.004]], { sides: 52 });
  },
  /** Переноска, клетка-вольер, будка. */
  carrier(k, { w, d, h }, p) {
    if (p.form === "crate") {
      const wire = (a, b) => k.tube("metal", [a, b], 0.0017, { sides: 7 });
      for (const y of [0.0045, 0.02, h]) k.tube("metal", roundedRect(w, d, 0.01).map(([x, z]) => [x, y, z]), 0.0034, { closed: true, sides: 9 });
      for (let x = -w / 2; x <= w / 2 + 0.001; x += w / Math.round(w / 0.045)) { for (const s of [-1, 1]) wire([x, 0.0045, (s * d) / 2], [x, h, (s * d) / 2]); wire([x, h, -d / 2], [x, h, d / 2]); }
      for (let z = -d / 2; z <= d / 2 + 0.001; z += d / Math.round(d / 0.045)) for (const s of [-1, 1]) wire([(s * w) / 2, 0.02, z], [(s * w) / 2, h, z]);
      for (const y of [0.34, 0.67]) k.tube("metal", roundedRect(w, d, 0.01).map(([x, z]) => [x, h * y, z]), 0.0024, { closed: true, sides: 7 });
      k.box("dark", [0, 0, 0], [w * 0.98, 0.026, d * 0.97], 0.006); k.cushion("accent", [0, 0.026, 0], [w * 0.88, 0.05, d * 0.84], { r: 0.02, puff: [0.01, 0.012, 0.01] });
      return k.box("metal", [w * 0.28, h * 0.5, d / 2 + 0.004], [0.07, 0.008, 0.01], 0.002);
    }
    if (p.form === "bag") { k.cushion("main", [0, 0, 0], [w, h * 0.78, d], { r: 0.05, puff: [0.01, 0.012, 0.01] }); k.slab("mesh", [0, h * 0.4, d / 2 + 0.009], roundedRect(w * 0.66, h * 0.44, 0.05), 0.002,
      Z); k.tube("accent", roundedRect(w * 0.67, h * 0.45, 0.052).map(([x, y]) => [x, h * 0.4 + y, d / 2 + 0.01]), 0.004, { closed: true, sides: 8 }); for (const s of [-1, 1]) k.pipe("accent", [[-w * 0.2,
        h * 0.6, s * d * 0.5], [-w * 0.16, h, s * 0.02], [w * 0.16, h, s * 0.02], [w * 0.2, h * 0.6, s * d * 0.5]], 0.009, 0.06, { flat: 0.4 }); return k; }
    k.box("main", [0, 0, 0], [w, h * 0.44, d], 0.05, { steps: 7 }); k.box("accent", [0, h * 0.4, 0], [w * 0.98, h * 0.48, d * 0.98], 0.07, { steps: 8 }); k.box("main", [0, h * 0.405, 0], [w * 1.02, 0.02,
      d * 1.02], 0.008);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.box("dark", [-w * 0.28 + i * w * 0.1, h * 0.56, s * d * 0.4905], [w * 0.03, h * 0.18, 0.002], 0.0008);
    k.at([w / 2 + 0.002, h * 0.46, 0], () => { k.box("dark", [0, -h * 0.32, 0], [0.002, h * 0.62, d * 0.68], 0.0005); for (let i = 0; i < 9; i++) k.tube("metal", [[0.006, -h * 0.32,
      -d * 0.31 + (i * d * 0.62) / 8], [0.006, h * 0.3, -d * 0.31 + (i * d * 0.62) / 8]], 0.0024); for (const y of [-0.3, 0, 0.29]) k.tube("metal", [[0.008, h * y, -d * 0.33], [0.008, h * y, d * 0.33]], 0.0028); });
    return k.pipe("dark", [[-w * 0.16, h * 0.86, 0], [-w * 0.13, h, 0], [w * 0.13, h, 0], [w * 0.16, h * 0.86, 0]], 0.0105, 0.03);
  },
  /** Игрушки, поводок на крючке, корм в мешке. */
  toys(k, { w, d, h }, p) {
    if (p.form === "food") { k.cushion("main", [0, 0, 0], [w, h * 0.94, d], { r: 0.05, puff: [0.014, 0.004, 0.02], wrinkle: 0.005 }); k.box("main", [0, h * 0.9, 0], [w * 0.94, h * 0.1, 0.006],
      0.002); k.box("accent", [0, h * 0.3, d / 2 + 0.0245], [w * 0.5, h * 0.34, 0.001], 0); for (const [x, y, r] of [[0, 0.42, 0.1], [-0.12, 0.53, 0.045], [-0.045, 0.57, 0.045], [0.045, 0.57, 0.045], [0.12,
        0.53, 0.045]]) k.cyl("paper", [x * w, h * y, d / 2 + 0.0252], r * w, 0.0008, { ...Z, sides: 28 }); return k; }
    if (p.form === "wheel") { const r = Math.min(w, h * 0.94) / 2; k.moves(run({ kind: "spin", axis: "z", speed: 2.4 }), [0, r + h * 0.05, 0], () => { k.sheet("main", [0, 0, 0], (u, v) => [Math.cos(v * TAU) * r,
      Math.sin(v * TAU) * r, (0.5 - u) * d * 0.8], 2, 90, [d, r * 6]); k.sheet("accent", [0, 0, 0], (u, v) => [Math.cos(v * TAU) * r * 0.985, Math.sin(v * TAU) * r * 0.985, (u - 0.5) * d * 0.8], 2, 90, [d,
        r * 6]); for (let i = 0; i < 6; i++) k.at([0, 0, -d * 0.4], () => k.box("main", [0, 0, 0], [0.03, r, 0.012], 0.003), { rz: i * 60 }); }); k.box("legs", [0, 0, 0], [w * 0.7, 0.03, d],
          0.006); return k.box("legs", [0, 0, -d * 0.46], [0.07, h * 0.52, 0.03], 0.004); }
    bin(k, "legs", [0, 0, 0], [w, h * 0.7, d], 0.01);
    k.cushion("sheet", [0, h * 0.3, 0], [w * 0.92, h * 0.36, d * 0.9], { r: 0.03, puff: [0.01, 0.02, 0.01], wrinkle: 0.006 }); k.ball("accent", [-w * 0.24, h * 0.72, 0], 0.045); k.ball("accent2", [w * 0.02,
      h * 0.74, d * 0.12], 0.038);
    k.at([w * 0.22, h * 0.74, 0], () => { k.tube("ivory", [[-0.05, 0, 0], [0.05, 0, 0]], 0.012); for (const s of [-1, 1]) for (const q of [-1, 1]) k.ball("ivory", [s * 0.056, q * 0.012, 0], 0.0165); }, { rz: 24,
      ry: 30 });
    return k.curve("rope", [[-w * 0.4, h * 0.7, -d * 0.2], [-w * 0.1, h * 0.86, -d * 0.3], [w * 0.3, h * 0.7, -d * 0.24], [w * 0.46, h * 0.5, -d * 0.52]], 0.0095);
  },
};
export function pet(k, o, p) {
  (KINDS[p.kind] ?? KINDS.bed)(k, o, p);
}

/** Рыба: тело веретеном, хвост и плавники, полоса. Плывёт по кругу. */
function fish(k, l, slot, stripe) {
  k.sheet(slot, [0, 0, 0], (u, v) => { const t = u; const q = Math.sin(Math.PI * t ** 0.72) ** 0.8 * 0.2 + 0.012; return [(0.5 - t) * l, Math.cos(v * TAU) * q * l * 1.25, Math.sin(v * TAU) * q * l * 0.62]; },
    18, 20, [l, l]);
  k.sheet(slot, [-l * 0.46, 0, 0], (u, v) => [-u * l * 0.34, (v - 0.5) * l * (0.08 + u * 0.56), 0.003 * Math.sin(u * 6)], 5, 8, [0.02, 0.02]);
  k.sheet(slot, [0, l * 0.2, 0], (u, v) => [(0.2 - v * 0.42) * l - u * l * 0.08, u * l * 0.17 * Math.sin(Math.PI * (0.15 + v * 0.8)), 0], 4, 8, [0.02, 0.02]);
  if (stripe) for (const x of [0.12, -0.1]) k.tube("ivory", ellipse(l * 0.115, l * 0.232, 28).map(([a, b]) => [x * l, b, a]), l * 0.028, { closed: true, sides: 6 });
  for (const s of [-1, 1]) k.ball("dark", [l * 0.32, l * 0.05, s * l * 0.078], l * 0.024, { sides: 10, rows: 6 });
}
function bowl(k, w, h) {
  k.lathe("clearware", [0, 0, 0], [[0, 0], [w * 0.3, 0], [w * 0.42, h * 0.14], [w * 0.5, h * 0.48], [w * 0.42, h * 0.82], [w * 0.33, h * 0.97], [w * 0.35, h]], { sides: 72,
    smooth: 3 }); k.lathe("water", [0, 0.004, 0], [[0, 0], [w * 0.28, 0], [w * 0.4, h * 0.14], [w * 0.48, h * 0.48], [w * 0.42, h * 0.78], [0, h * 0.78]], { sides: 64, smooth: 3 }); k.lathe("soil", [0, 0.005,
      0], [[0, 0], [w * 0.29, 0], [w * 0.36, h * 0.08], [0, h * 0.1]], { sides: 48 });
}
function hood(k, w, d, h) {
  for (const s of [-1, 1]) k.box("dark", [s * w * 0.36, h - 0.056, -d / 2 + 0.007], [0.04, 0.02, 0.014], 0.002);
  k.moves({ kind: "turn", axis: "x", angle: -70, group: "hood" }, [0, h - 0.05, -d / 2], () => { k.box("dark", [0, 0.003, d / 2], [w, 0.047, d], 0.004); k.box("glow", [0, 0, d / 2], [w * 0.86, 0.004,
    d * 0.4], 0.001); });
}
/** Лампа на стойках над открытым аквариумом. */
function hungLamp(k, w, d, h) {
  k.box("metal", [0, h * 1.12, 0], [w * 0.8, 0.012, 0.07], 0.004); k.box("glow", [0, h * 1.12 - 0.002, 0], [w * 0.76, 0.003, 0.05], 0.0005); for (const s of [-1, 1]) k.pipe("metal", [[s * w * 0.36,
      h * 1.12, 0], [s * w * 0.49, h * 1.12, 0], [s * w * 0.49, h * 0.96, 0]], 0.004, 0.02);
}
function glassBox(k, { w, d, h }, open) {
  k.box("dark", [0, 0, 0], [w, 0.03, d], 0.004);
  (open ? hungLamp : hood)(k, w, d, h);
  const tall = open ? h - 0.034 : h - 0.08;
  for (const s of [-1, 1]) { k.box("glass", [0, 0.03, s * (d / 2 - 0.004)], [w - 0.004, tall, 0.008], 0.001); k.box("glass", [s * (w / 2 - 0.004), 0.03, 0], [0.008, tall, d - 0.018], 0.001); }
  k.sheet("soil", [0, 0, 0], (u, v) => [(v - 0.5) * (w - 0.02), 0.06 + 0.018 * Math.sin(v * 9) * Math.cos(u * 5) + (1 - u) * 0.02, (u - 0.5) * (d - 0.02)], 16, 32, [d, w]);
  k.box("water", [0, 0.034, 0], [w - 0.02, h * 0.82, d - 0.02], 0.001);
}
function weeds(k, [rw, rd], y0, h, n, reef) {
  for (let i = 0; i < n; i++) {
    const x = ((i * 0.618) % 1) - 0.5; const z = ((i * 0.38) % 1) - 0.5; const t = h * (0.24 + (0.3 * ((i * 7) % 5)) / 5); k.curve(reef && i % 2 ? ["accent", "bloom", "uiamber"][i % 3] : "leaf",
      [[x * rw, y0, z * rd], [x * rw + 0.012, y0 + t * 0.5, z * rd], [x * rw - 0.012, y0 + t, z * rd]], (q) => (reef ? 0.0075 : 0.005) * (1 - q * 0.6), { flat: reef ? 1 : 0.3, sides: 8 }); }
}
function castle(k, rw, y0, h) {
  for (const [x, t] of [[-0.12, 0.42], [0.08, 0.56], [0.24, 0.34]]) { k.cyl("ivory", [x * rw, y0 + 0.02, 0], Math.min(0.035, rw * 0.07), h * t, { sides: 28 }); k.lathe("accent", [x * rw,
    y0 + 0.02 + h * t, 0], [[Math.min(0.042, rw * 0.085), 0], [0, h * 0.12]], { sides: 28 }); k.box("dark", [x * rw, y0 + h * t * 0.6, Math.min(0.035, rw * 0.07)], [0.008, 0.018, 0.001], 0); }
}
function tank(k, size, p) {
  const { w, d, h } = size;
  const round = p.form === "bowl";
  const y0 = round ? h * 0.06 : 0.034;
  if (round) bowl(k, w, h);
  else glassBox(k, size, p.lid === "none");
  const [rw, rd] = round ? [w * 0.5, w * 0.5] : [w * 0.9, d * 0.7];
  // Камни, коряга, кораллы, замок и растения.
  for (const [x, z, s] of [[-0.3, 0.1, 1], [-0.2, -0.2, 0.7], [0.28, 0.16, 0.8]]) k.ball("print", [x * rw, y0 + 0.03, z * rd], [0.045 * s, 0.032 * s, 0.036 * s], { sides: 9, rows: 6 });
  if (p.deco === "castle") castle(k, rw, y0, h);
  else weeds(k, [rw, rd], y0, h, round ? 8 : Math.round(w * 40), p.deco === "reef");
  if (!round) k.curve("bark", [[-rw * 0.1, y0 + 0.02, -rd * 0.2], [rw * 0.05, y0 + h * 0.2, -rd * 0.1], [rw * 0.22, y0 + h * 0.3, rd * 0.05], [rw * 0.36, y0 + h * 0.46, 0]], (t) => 0.018 * (1 - t * 0.75), { sides: 14 });
  shoal(k, { w, h, rw, rd, y0, round }, p.fish ?? (round ? 1 : Math.min(12, Math.round(w * 7))));
  if (!round && p.air !== false) k.moves(run({ kind: "slide", shift: [0, 0.05, 0], loop: 1.4 }), [rw * 0.42, 0, -rd * 0.36], () => { for (let i = 0; i < 26; i++) k.ball("clearware", [0.012 * Math.sin(i * 2.1),
    y0 + 0.03 + (i * h * 0.68) / 26, 0.012 * Math.cos(i * 1.7)], 0.0022 + 0.0016 * (i % 3) * 0.6, { sides: 8, rows: 6 }); });
}
function shoal(k, { w, h, rw, rd, y0, round }, n) {
  for (let i = 0; i < n; i++) { const l = round ? w * 0.24 : 0.05 + 0.022 * (i % 3); const q = Math.max(0.01, Math.min(rw, rd) * (0.16 + 0.05 * (i % 4))); const x = ((i * 0.618 + 0.3) % 1) - 0.5; k.moves(run({
    kind: "spin", axis: "y", speed: i % 2 ? 0.55 : -0.45 }), [round ? 0 : x * (rw - q * 2), y0 + h * (0.3 + 0.4 * ((i * 0.38) % 1)), 0], () => k.at([0, 0, q], () => fish(k, l,
      ["accent", "uiamber", "pipeblue", "bloom"][i % 4], i % 4 === 0), { ry: i % 2 ? 0 : 180 })); }
}
export function aquarium(k, o, p = {}) {
  const { w, d, h } = o;
  // Высокий аквариум стоит на тумбе: за дверцами фильтр, корм и инвентарь.
  const low = h > 0.9 ? h * 0.55 : 0;
  if (low) {
    hollow(k, "main", [0, 0, 0], [w, low, d], 0.018);
    k.inside(() => {
      k.cyl("dark", [-w * 0.24, 0.02, 0], Math.min(0.09, d * 0.28), low * 0.5, { bevel: 0.01 });
      k.curve("smoke", [[-w * 0.2, low * 0.5, 0], [-w * 0.16, low * 0.75, -d * 0.2], [-w * 0.1, low - 0.03, -d * 0.36]], 0.009);
      k.box("main", [0, 0.018, 0], [0.016, low - 0.036, d - 0.05], 0.001, { grain: "y" });
      k.box("main", [w * 0.25 - 0.005, low * 0.5, 0], [w * 0.5 - 0.026, 0.014, d - 0.05], 0.001);
      for (let i = 0; i < 3; i++) k.cyl(["accent", "leaf", "pipeblue"][i], [w * (0.12 + i * 0.12), low * 0.5 + 0.014, 0], 0.032, 0.11, { sides: 28 });
      k.box("accent2", [w * 0.24, 0.02, 0], [w * 0.3, 0.16, d * 0.5], 0.006);
    });
    for (const s of [-1, 1]) k.moves({ kind: "turn", axis: "y", angle: s * 105 }, [(s * w) / 2, 0.004, d / 2 + 0.001], () => { k.box("main", [(-s * w) / 4, 0, 0.009], [w / 2 - 0.004, low - 0.008, 0.018], 0.002,
      { grain: "y" }); k.box("metal", [-s * (w / 2 - 0.035), low * 0.6, 0.022], [0.01, 0.12, 0.012], 0.003); });
  }
  k.at([0, low, 0], () => tank(k, { w, d, h: h - low }, p));
  if (p.form !== "bowl") k.light([0, h - 0.08, 0], { power: 250, kelvin: 6500 });
}
