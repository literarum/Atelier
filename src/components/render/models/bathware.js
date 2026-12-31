/** Принадлежности ванной и туалета: держатели, крючки, полки, мыльницы, экраны, поручни. Стена — со стороны −z. */
import { ellipse, roundedRect } from "../geometry.js";

const TAU = Math.PI * 2;
const Z = { turn: [90, 0, 0] };
const X = { turn: [0, 0, -90] };
/** Накладка крепления: круглая, квадратная или тонкая шайба. */
function rose(k, [x, y, z], p, r = 0.024) {
  if (p.rose === "square") return k.box("metal", [x, y - r, z + 0.005], [r * 2, r * 2, 0.01], 0.002);
  if (p.rose === "slim") return k.cyl("metal", [x, y, z], r * 0.62, 0.005, { ...Z, sides: 36, bevel: 0.001 });
  return k.lathe("metal", [x, y, z], [[0, 0], [r, 0], [r, 0.004], [r * 0.9, 0.009], [r * 0.45, 0.012], [0, 0.012]], { ...Z, sides: 44 });
}
/** Рулон бумаги с перфорацией и свисающим краем. */
function roll(k, [x, y, z], wide = 0.098, r = 0.054) {
  k.lathe("paper", [x - wide / 2, y, z], [[0.021, 0], [r, 0.0006], [r, wide - 0.0006], [0.021, wide], [0.021, 0]], { ...X, sides: 60 });
  k.lathe("cardboard", [x - wide / 2 + 0.0008, y, z], [[0.0202, 0], [0.0215, 0], [0.0215, wide - 0.0016], [0.0202, wide - 0.0016]], { ...X, sides: 36 });
  k.sheet("paper", [x, y, z + r], (u, v) => [(v - 0.5) * wide, -u * 0.1, 0.0009 + 0.004 * Math.sin(u * 2.2)], 10, 2, [0.1, wide]);
  k.tube("cardboard", [[x - wide / 2, y - 0.05, z + r + 0.0042], [x + wide / 2, y - 0.05, z + r + 0.0042]], 0.0003, { sides: 4 });
}
/** Крючок: простой, двойной, шар, кольцо или квадрат. */
export function hook(k, [x, y, z], p, slot = "metal") {
  const s = p.size ?? 1;
  if (p.hook === "knob") { k.cyl(slot, [x, y, z], 0.0075 * s, 0.028 * s, { ...Z, sides: 20 }); return k.ball(slot, [x, y, z + 0.037 * s], [0.017 * s, 0.017 * s, 0.013 * s], { sides: 28, rows: 18 }); }
  if (p.hook === "peg") return k.cyl(slot, [x, y, z], 0.0105 * s, 0.06 * s, { turn: [78, 0, 0], sides: 28, bevel: 0.002 });
  if (p.hook === "square") { k.box(slot, [x, y - 0.016 * s, z + 0.004], [0.03 * s, 0.032 * s, 0.008], 0.002); k.box(slot, [x, y - 0.012 * s, z + 0.026 * s], [0.012 * s, 0.009 * s, 0.05 * s],
    0.0015); return k.box(slot, [x, y - 0.012 * s, z + 0.047 * s], [0.012 * s, 0.024 * s, 0.008 * s], 0.0015); }
  rose(k, [x, y, z], p, 0.016 * s);
  k.pipe(slot, [[x, y, z + 0.004], [x, y - 0.004 * s, z + 0.03 * s], [x, y - 0.03 * s, z + 0.034 * s], [x, y - 0.034 * s, z + 0.052 * s], [x, y - 0.014 * s, z + 0.056 * s]], 0.0044 * s, 0.012 * s, { sides: 16 });
  k.ball(slot, [x, y - 0.013 * s, z + 0.056 * s], [0.0062 * s, 0.0062 * s, 0.0062 * s], { sides: 18, rows: 12 });
  if (p.hook === "double") { k.pipe(slot, [[x, y + 0.004, z + 0.006], [x, y + 0.02 * s, z + 0.05 * s], [x, y + 0.038 * s, z + 0.062 * s]], 0.0044 * s, 0.014 * s, { sides: 16 }); k.ball(slot, [x, y + 0.04 * s,
    z + 0.063 * s], [0.0062 * s, 0.0062 * s, 0.0062 * s], { sides: 18, rows: 12 }); }
  return k;
}
/** Кусок мыла с тиснением. */
const soapBar = (k, [x, y, z], a) => k.at([x, y, z], () => { k.slab("wax", [0, 0, 0], roundedRect(0.082, 0.052, 0.02), 0.024, { r: 0.008, steps: 5 }); k.slab("wax", [0, 0.0238, 0], roundedRect(0.05, 0.026,
  0.009), 0.0012, { r: 0.0005 }); }, { ry: a });

const KINDS = {
  paper(k, { w, d, h }, p) {
    const y = h * 0.62;
    const back = -d / 2;
    if (p.form === "stand") {
      k.lathe("metal", [0, 0, 0], [[0, 0], [w * 0.5, 0], [w * 0.5, 0.008], [0.012, 0.016], [0, 0.016]], { sides: 56 });
      k.pipe("metal", [[0, 0.01, 0], [0, h - 0.01, 0], [w * 0.46, h - 0.01, 0]], 0.0068, 0.02, { sides: 20 });
      for (let i = 0; i < 3; i++) k.lathe("paper", [0, 0.018 + i * 0.1, 0], [[0.021, 0], [0.054, 0.0006], [0.054, 0.0974], [0.021, 0.098], [0.021, 0]], { sides: 52 });
      return roll(k, [w * 0.24, h - 0.024, 0]);
    }
    roll(k, [0, y - 0.014, 0.012], Math.min(0.1, w * 0.7));
    if (p.form === "recessed") { for (const s of [-1, 1]) { k.box("metal", [s * w / 2, y - 0.075, back + 0.006], [0.012, 0.15, 0.012], 0.002); k.box("metal", [0, y + (s > 0 ? 0.063 : -0.075), back + 0.006], [w,
      0.012, 0.012], 0.002); } k.box("dark", [0, y - 0.075, back], [w, 0.15, 0.004], 0); for (const s of [-1, 1]) k.box("metal", [s * w * 0.48, y - 0.03, (back + 0.026) / 2], [0.004, 0.032, 0.026 - back],
        0.001); k.tube("metal", [[-w / 2, y - 0.014, 0.012], [w / 2, y - 0.014, 0.012]], 0.008); return k; }
    if (p.form === "double") { roll(k, [0, y - 0.14, 0.012], Math.min(0.1, w * 0.7)); k.pipe("metal", [[w * 0.42, y, back], [w * 0.42, y, 0.012], [w * 0.42, y - 0.14, 0.012], [-w * 0.42, y - 0.14, 0.012]],
      0.006, 0.014); rose(k, [w * 0.42, y, back], p); return k.tube("metal", [[w * 0.42, y, 0.012], [-w * 0.42, y, 0.012]], 0.006); }
    rose(k, [-w * 0.44, y, back], p);
    k.pipe("metal", [[-w * 0.44, y, back], [-w * 0.44, y, 0.012], [w * 0.44, y, 0.012], [w * 0.44, y + 0.012, 0.012]], 0.0065, 0.014, { sides: 20 });
    if (p.form === "lid") k.moves({ kind: "turn", axis: "x", angle: -88 }, [0, y + 0.006, 0.004], () => { k.tube("metal", [[-w * 0.44, -0.006, 0.008], [w * 0.44, -0.006, 0.008]], 0.0072, {
      sides: 20 }); for (const s of [-1, 1]) k.tube("metal", [[s * w * 0.4, -0.006, 0.008], [s * w * 0.4, 0.05, 0.0065]], 0.003, { sides: 12 }); return k.sheet("metal", [0, 0, 0], (u, v) => {
        const a = u * 1.7; return [(v - 0.5) * w * 0.84,
      Math.cos(a) * 0.062 - 0.012, 0.006 + Math.sin(a) * 0.064]; }, 16, 1, [0.1, w]); });
    if (p.form === "shelf") { k.box("metal", [0, y + 0.055, 0.01], [w * 1.2, 0.006, d * 0.95], 0.002); for (const s of [-1, 1]) k.tube("metal", [[s * w * 0.44, y, 0.0], [s * w * 0.44, y + 0.055, 0.0]],
      0.005); k.box("blackglass", [w * 0.1, y + 0.061, 0.012], [0.146, 0.008, 0.07], 0.004); }
    return k;
  },
  shelf(k, { w, d }, p) {
    const tiers = p.tiers ?? 1;
    const top = p.form === "wood" ? 0.021 : p.form === "wire" ? 0.0138 : 0.0176;
    for (let i = 0; i < tiers; i++) k.at([0, i * 0.26, 0], () => {
      if (p.form === "wire") for (let j = 0; j < 9; j++) k.tube("metal", [[-w / 2, 0.012, -d / 2 + (d * j) / 8], [w / 2, 0.012, -d / 2 + (d * j) / 8]], 0.0022, { sides: 10 });
      else if (p.form === "wood") k.box("main", [0, 0, 0], [w, 0.022, d], 0.003);
      else if (p.form === "corner") k.slab("glass", [0, 0.01, 0], [[-w / 2, -d / 2], [w / 2, -d / 2], ...Array.from({ length: 19 }, (_, j) => {
        const a = (j / 18) * (Math.PI / 2); return [-w / 2 + Math.cos(a) * w, -d / 2 + Math.sin(a) * d]; })], 0.008, { r: 0.002 });
      else k.box("glass", [0, 0.01, 0], [w, 0.008, d], 0.002);
      for (const s of [-1, 1]) if (p.form !== "wood") { rose(k, [s * w * 0.42, 0.012, -d / 2], p, 0.014); k.tube("metal", [[s * w * 0.42, 0.004, -d / 2], [s * w * 0.42, 0.004,
        p.form === "corner" ? -d * 0.1 : d / 2 - 0.01]], 0.005); }
      if (p.form === "wire") { k.pipe("metal", [[-w / 2, 0.012, -d / 2], [-w / 2, 0.012, d / 2], [w / 2, 0.012, d / 2], [w / 2, 0.012, -d / 2]], 0.0032, 0.012); k.tube("metal", [[-w / 2, 0.012, -d / 2 + 0.002],
        [w / 2, 0.012, -d / 2 + 0.002]], 0.0032); }
      if (p.rail !== false && p.form !== "corner") k.pipe("metal", [[-w * 0.47, 0.02, -d / 2], [-w * 0.47, 0.05, d / 2 - 0.008], [w * 0.47, 0.05, d / 2 - 0.008], [w * 0.47, 0.02, -d / 2]], 0.0034, 0.02);
      if (p.stuff !== false) {
        for (const [t, c, tall] of [[-0.32, "pipeblue", 0.16], [-0.12, "ceramic", 0.19], [0.1, "leaf", 0.13]]) { k.lathe(c, [t * w, top, -d * 0.05], [[0, 0], [0.026, 0], [0.028, 0.003], [0.028, tall * 0.78],
          [0.012, tall * 0.88], [0.012, tall], [0, tall]], { sides: 32 }); k.cyl("plate", [t * w, top + tall, -d * 0.05], 0.013, 0.016, { sides: 24 }); k.box("paper", [t * w, 0.05, -d * 0.05 + 0.0275], [0.03,
            tall * 0.4, 0.0012], 0.0003); }
        soapBar(k, [w * 0.33, top, 0], 12);
      }
    });
  },
  brush(k, { w, d, h }, p) {
    const pot = p.form === "wall" ? h * 0.12 : 0;
    if (p.form === "square") k.box("main", [0, 0, 0], [w * 0.86, h * 0.34, d * 0.86], 0.006);
    else k.lathe("main", [0, pot, 0], [[0, 0], [w * 0.38, 0], [w * 0.42, 0.006], [w * 0.42, h * 0.33], [w * 0.4, h * 0.34], [w * 0.2, h * 0.34], [w * 0.2, h * 0.3]], { sides: 56 });
    if (p.form === "wall") { rose(k, [0, pot + h * 0.24, -d / 2], p); k.tube("metal", [[0, pot + h * 0.24, -d / 2], [0, pot + h * 0.24, -w * 0.3]], 0.006); }
    k.moves({ kind: "slide", shift: [0, h * 0.55, 0] }, [0, pot, 0], () => {
      k.cyl("metal", [0, h * 0.338, 0], w * 0.21, 0.006, { sides: 36, bevel: 0.0015 });
      k.cyl("metal", [0, h * 0.34, 0], 0.0055, h * 0.62 - pot, { sides: 20 });
      k.lathe("metal", [0, h * 0.94 - pot, 0], [[0.0055, 0], [0.0095, 0.004], [0.0095, h * 0.05], [0, h * 0.056]], { sides: 24 });
      k.inside(() => { for (let i = 0; i < 90; i++) { const a = i * 2.4; const y = 0.03 + (i / 90) * h * 0.24; k.tube("plate", [[0, y, 0], [Math.cos(a) * w * 0.3, y + 0.004, Math.sin(a) * w * 0.3]], 0.0012, {
        sides: 4 }); } });
    });
  },
  hamper(k, { w, d, h }, p) {
    const turns = Math.round(h / 0.026);
    if (p.form === "frame") {
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.tube("metal", [[x * w * 0.47, 0, z * d * 0.46], [x * w * 0.47, h, z * d * 0.46]], 0.009);
      for (const z of [-1, 1]) k.tube("metal", [[-w * 0.47, h, z * d * 0.46], [w * 0.47, h, z * d * 0.46]], 0.009); for (const z of [-1, 1]) k.tube("metal", [[-w * 0.47, 0.06, z * d * 0.46], [w * 0.47, 0.06,
        z * d * 0.46]], 0.007); for (const x of [-1, 1]) k.tube("metal", [[x * w * 0.47, 0.06, -d * 0.46], [x * w * 0.47, 0.06, d * 0.46]], 0.007); k.box("metal", [0, 0.058, 0], [w * 0.94, 0.008, d * 0.92], 0.002);
      const n = p.bags ?? 2;
      for (let i = 0; i < n; i++) k.at([-w * 0.45 + (w * 0.9 * (i + 0.5)) / n, 0, 0], () => k.cushion(["main", "accent", "accent2"][i % 3], [0, 0.07, 0], [(w * 0.88) / n, h * 0.88, d * 0.93], { r: 0.02,
        puff: [0.008, 0.004, 0.012], wrinkle: 0.006 }));
      return k;
    }
    if (p.form === "box") { k.box("main", [0, 0, 0], [w, h * 0.93, d], 0.006); for (let i = 1; i * 0.05 < h * 0.93 - 0.02; i++) for (const s of [-1, 1]) k.box("dark", [s * w * 0.3, i * 0.05, d / 2 + 0.0002],
      [w * 0.2, 0.012,
      0.001], 0.0004); }
    else {
      k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.4, 0], [w * 0.42, 0.01], [w * 0.5, h * 0.9], [w * 0.5, h * 0.93], [w * 0.47, h * 0.93]], { sides: 56, sz: d / w });
      if (p.form !== "plain") for (let i = 1; i < turns; i++) { const r = w * (0.42 + (0.08 * i) / turns) + 0.0015; k.tube("main", ellipse(r, (r * d) / w, 64).map(([x, z],
        j) => [x * (1 + 0.006 * Math.sin(j * 1.57 + i * 3.14)), 0.01 + (i * h * 0.9) / turns, z * (1 + 0.006 * Math.sin(j * 1.57 + i * 3.14))]), 0.0052, { closed: true, sides: 7 }); }
    }
    for (const s of [-1, 1]) k.pipe("legs", [[s * w * 0.46, h * 0.72, -0.05], [s * w * 0.56, h * 0.78, -0.05], [s * w * 0.56, h * 0.78, 0.05], [s * w * 0.46, h * 0.72, 0.05]], 0.0055, 0.02);
    k.moves({ kind: "turn", axis: "x", angle: -80 }, [0, h * 0.93, -d / 2], () => (p.form === "box" ? k.box("legs", [0, 0, d / 2], [w + 0.006, 0.02, d + 0.006], 0.005) : k.slab("lid", [0, 0, d / 2],
      ellipse(w * 0.505, d * 0.505), h * 0.07, { r: 0.008 })));
    k.inside(() => k.cushion("sheet", [0, h * 0.03, 0], [w * 0.68, h * 0.8, d * 0.68], { r: 0.06, puff: [0.04, 0.05, 0.04], wrinkle: 0.02 }));
    return k;
  },
  dispenser(k, { w, d, h }, p) {
    const n = p.n ?? 1;
    for (let i = 0; i < n; i++) k.at([(-n / 2 + i + 0.5) * w * 1.12, 0, p.form === "wall" ? -d * 0.1 : 0], () => {
      if (p.form === "square") k.box("main", [0, 0, 0], [w * 0.86, h * 0.68, d * 0.86], 0.008);
      else k.lathe(p.form === "clear" ? "clearware" : "main", [0, 0, 0], [[0, 0], [w * 0.44, 0], [w * 0.47, 0.005], [w * 0.47, h * 0.62], [w * 0.36, h * 0.68], [0.014, h * 0.7], [0.014, h * 0.71]], { sides: 48 });
      if (p.form === "clear") k.cyl("uiamber", [0, 0.004, 0], w * 0.43, h * 0.46, { sides: 40 });
      k.cyl("metal", [0, h * 0.69, 0], 0.0155, 0.018, { sides: 32, bevel: 0.002 });
      k.moves({ kind: "slide", shift: [0, -0.012, 0] }, [0, 0, 0], () => { k.cyl("metal", [0, h * 0.78, 0], 0.0045, h * 0.14, { sides: 16 }); k.pipe("metal", [[0, h * 0.95, -0.008], [0, h * 0.95, d * 0.46], [0,
        h * 0.91, d * 0.52]], 0.0056, 0.008, { sides: 18 }); });
      if (p.form === "wall") { k.lathe("metal", [0, h * 0.4, 0], [[w * 0.475, 0], [w * 0.5, 0.002], [w * 0.5, 0.012], [w * 0.475, 0.014]], { sides: 44 }); k.tube("metal", [[0, h * 0.44, -w * 0.48], [0, h * 0.44,
        -d * 0.6]], 0.006); }
    });
  },
  soapdish(k, { w, d, h }, p) {
    const slot = p.form === "wood" ? "legs" : "main";
    if (p.form === "wire") { for (let i = 0; i < 9; i++) k.pipe("metal", [[-w / 2 + (w * i) / 8, h * 0.7, -d * 0.42], [-w / 2 + (w * i) / 8, h * 0.22, -d * 0.3], [-w / 2 + (w * i) / 8, h * 0.22, d * 0.3],
      [-w / 2 + (w * i) / 8, h * 0.7, d * 0.42]], 0.0018, 0.012, { sides: 8 }); k.tube("metal", roundedRect(w, d * 0.86, 0.02).map(([x, z]) => [x, h * 0.7, z]), 0.003, { closed: true }); }
    else if (p.form === "wood") { for (let i = 0; i < 5; i++) k.box(slot, [0, h * 0.24, -d * 0.4 + (d * 0.8 * i) / 4], [w, h * 0.24, d * 0.13], 0.002); for (const s of [-1, 1]) k.box(slot, [s * w * 0.34, 0, 0],
      [0.014, h * 0.26, d], 0.002); }
    else { k.sheet(slot, [0, 0, 0], (u, v) => { const [a, q] = [v * TAU, 0.1 + 0.9 * u]; return [Math.cos(a) * w * 0.5 * q, h * (0.14 + 0.56 * q ** 5), Math.sin(a) * d * 0.5 * q]; }, 20, 56, [w / 2,
      w * 3]); k.slab(slot, [0, 0, 0], ellipse(w * 0.36, d * 0.36), h * 0.18, { r: 0.004 }); for (let i = -2; i < 3; i++) k.box(slot, [i * w * 0.11, h * 0.16, 0], [0.004, h * 0.1, d * 0.56], 0.0015); }
    soapBar(k, [0, h * (p.form === "wood" ? 0.48 : 0.28), 0], 8);
  },
  hooks(k, { w, h, d }, p) {
    const n = p.n ?? Math.max(1, Math.round(w / 0.09));
    const y = h * 0.62;
    if (p.bar !== false && n > 1) k.box(p.wood ? "main" : "metal", [0, y - 0.022, -d / 2 + 0.006], [w, 0.044, 0.012], 0.003);
    for (let i = 0; i < n; i++) hook(k, [n === 1 ? 0 : -w / 2 + (w * (i + 0.5)) / n, y, -d / 2 + (p.bar !== false && n > 1 ? 0.012 : 0)], p);
  },
  rail(k, { w, h, d }, p) {
    const y = h * 0.6;
    const bars = p.n ?? 1;
    for (const s of [-1, 1]) { rose(k, [s * (w / 2 - 0.024), y, -d / 2], p); k.tube("metal", [[s * (w / 2 - 0.024), y, -d / 2], [s * (w / 2 - 0.024), y, d / 2 - 0.01]], 0.008); }
    for (let i = 0; i < bars; i++) k.tube("metal", [[-w / 2, y - i * 0.012, d / 2 - 0.012 - i * 0.05], [w / 2, y - i * 0.012, d / 2 - 0.012 - i * 0.05]], p.grab ? 0.016 : 0.0075, { sides: 28 });
    if (p.ring) k.tube("metal", ellipse(0.075, 0.075, 60).map(([a, b]) => [a, y - 0.075 + b, d / 2 - 0.008]), 0.005, { closed: true });
    if (p.towel) k.sheet("accent", [0, y, d / 2 - 0.012], (u, v) => { const t = u * 0.86 - 0.36; return [(v - 0.5) * w * 0.62, t < 0 ? t : t < 0.04 ? 0.012 * Math.sin((t / 0.04) * Math.PI) : -(t - 0.04),
      t < 0.02 ? -0.011 : 0.013 + 0.005 * Math.sin(v * 22)]; }, 40, 40, [0.86, w * 0.62]);
  },
  /** Экран под ванну: гладкий, раздвижной, с дверцей, реечный, плиточный с люком. */
  screen(k, { w, h, d }, p) {
    const base = p.form === "tile" ? 0 : 0.03;
    if (p.form === "slide") {
      for (const y of [base, h - 0.018]) k.box("metal", [0, y, 0], [w, 0.018, d], 0.002);
      for (const i of [0, 1]) k.moves({ kind: "slide", shift: [(i ? -1 : 1) * w * 0.46, 0, 0], ...(i && { group: "b" }) }, [0, 0, 0], () => { k.box("main", [(i ? 1 : -1) * w * 0.246, base + 0.016,
        (i ? 1 : -1) * d * 0.2], [w * 0.505, h - base - 0.034, 0.006], 0.002); k.box("metal", [(i ? 0.02 : -0.02) + (i ? 1 : -1) * 0.02, h * 0.42, (i ? 1 : -1) * d * 0.2 + 0.004], [0.014, h * 0.2, 0.005], 0.002); });
    } else if (p.form === "slat") { k.box("main", [0, base, -d * 0.3], [w, h - base, d * 0.3], 0.001); const n = Math.round(w / 0.034); for (let i = 0; i < n; i++) k.box("main", [-w / 2 + (w * (i + 0.5)) / n,
      base, d * 0.12], [0.022, h - base, d * 0.6], 0.003); }
    else {
      k.box("main", [0, base, 0], [w, h - base, d], 0.002);
      if (p.form === "tile") { const n = Math.round(w / 0.2); for (let i = 1; i < n; i++) k.box("print", [-w / 2 + (w * i) / n, 0, d / 2], [0.002, h, 0.0008], 0); for (const y of [h / 3,
        (h * 2) / 3]) k.box("print", [0, y, d / 2], [w, 0.002, 0.0008], 0); }
      if (p.form === "panel") for (const s of [-1, 0, 1]) k.tube("main", roundedRect(w * 0.29, h * 0.62, 0.012).map(([x, y]) => [s * w * 0.32 + x, h * 0.52 + y, d / 2]), 0.004, { closed: true, sides: 10 });
      k.moves({ kind: "turn", axis: "y", angle: -100 }, [w * 0.2, h * 0.2, d / 2], () => { k.box("main", [w * 0.1, 0, 0.0025], [w * 0.2, h * 0.5, 0.005], 0.0015); k.cyl("metal", [w * 0.185, h * 0.25, 0.005],
        0.008, 0.005, { ...Z, sides: 24 }); });
    }
    if (base) for (const s of [-1, 0, 1]) k.cyl("metal", [s * w * 0.42, 0, 0], 0.012, base + 0.002, { sides: 20 });
  },
  /** Коврик: ворс или решётка из реек. */
  mat(k, { w, d, h }, p) {
    if (p.form === "wood") { for (let i = 0; i < Math.round(d / 0.055); i++) k.box("legs", [0, h * 0.35, -d / 2 + 0.027 + i * 0.055], [w, h * 0.65, 0.042], 0.003); for (const s of [-1, 0, 1]) k.box("legs",
      [s * w * 0.4, 0, 0], [0.035, h * 0.36, d * 0.96], 0.002); return; }
    k.slab("main", [0, 0, 0], p.form === "round" ? ellipse(w / 2, d / 2, 80) : roundedRect(w, d, 0.03), h, { r: h * 0.45, steps: 5 });
    if (p.form !== "round") for (const s of [-1, 1]) k.box("main", [0, h * 0.9, s * d * 0.36], [w * 0.94, h * 0.22, 0.02], h * 0.09);
  },
};
export function bathware(k, o, p) {
  (KINDS[p.kind] ?? KINDS.shelf)(k, o, p);
}
