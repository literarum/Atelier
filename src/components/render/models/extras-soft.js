/** Дополнения к предметам, у которых был только выбор вида: мягкая мебель, колонки, люки, аксессуары ванной, мастерская, лепнина. */
import { ellipse, roundedRect } from "../geometry.js";
import { cable, pad, tag } from "./extras-kit.js";
import { steps } from "./folding.js";
import { throwPillow } from "./pillows.js";

const Z = { turn: [90, 0, 0] };
const mat = (k, o) => pad(k, o);
const cord = (k, o) => cable(k, o);
/** Кант по периметру плоского прямоугольного предмета. */
const loop = (k, slot, y, w, d, r, thick) => k.tube(slot, roundedRect(w, d, r, 12).map(([x, z]) => [x, y, z]), thick, { closed: true, sides: 12 });
/** Пуф для ног перед креслом. */
const ottoman = (k, { w, d }) => k.at([0, 0, d / 2 + 0.36], () => {
  k.cushion("main", [0, 0.24, 0], [w * 0.68, 0.15, 0.42], { r: 0.05, puff: [0.006, 0.014, 0.006], piping: true });
  k.box("legs", [0, 0.215, 0], [w * 0.6, 0.03, 0.34], 0.005);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("legs", [x * w * 0.26, 0, z * 0.13], 0.012, 0.22, { top: 0.018, sides: 28 });
});
/** Лист белья на перекладине вдоль x. */
const drape = (k, slot, [x, y, z], wide, long) => k.sheet(slot, [x, y, z], (u, v) => { const a = u * 2 - 1; return [(v - 0.5) * wide, 0.007 - Math.abs(a) * long * (a > 0 ? 1 : 0.8),
  Math.sign(a) * Math.min(0.011, Math.abs(a) * 0.12) + 0.004 * Math.sin(v * 13) * Math.abs(a)]; }, 24, 16, [long * 2, wide]);

/** Деталь на сиденье складного табурета поднимается вместе с ним. */
const onSeat = (k, { h, d }, build) => {
  const [high, reach] = [h - 0.022, d * 0.36];
  k.moves(steps([{ shift: [0, Math.hypot(2 * reach, high) - high, reach + 0.012], axis: "x", angle: 90, at: [0, high, -reach] }]), [0, 0, 0], build);
};

export const SOFT = {
  bed: {
    ":mattress": {
      piping(k, { w, d, h }) { for (const y of [0.012, h - 0.012]) loop(k, "accent", y, w + 0.002, d + 0.002, 0.07, 0.006); },
      handles(k, { w, d, h }) { for (const s of [-1, 1]) for (const z of [-0.26, 0.26]) k.tube("metal", [[s * (w / 2 + 0.001), h * 0.52, z * d - 0.1], [s * (w / 2 + 0.018), h * 0.5, z * d], [s * (w / 2 + 0.001),
        h * 0.52, z * d + 0.1]], 0.012, {
        sides: 14, flat: 0.35 }); },
      topper(k, { w, d, h }) { k.cushion("accent2", [0, h - 0.004, 0], [w, 0.05, d], { r: 0.022, puff: [0.002, 0.006, 0.002], piping: true }); },
    },
  },
  armchair: {
    ":lounge": { ottoman }, ":rocker": { ottoman },
    ":bag": { ottoman(k, { w, d }) { k.at([0, 0, d / 2 + w * 0.3], () => k.ball("main", [0, w * 0.16, 0], [w * 0.29, w * 0.16, w * 0.29], { sides: 56 })); },
      strap(k, { w, h, d }) { k.tube("accent", Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * Math.PI; return [Math.cos(a) * w * 0.1, h * 0.97 + Math.sin(a) * 0.05, -d * 0.16]; }), 0.012, {
        sides: 14, flat: 0.4 }); } },
    ":recliner": {
      cup(k, { w, d }) { for (const s of [-1, 1]) k.press([0, -1, 0], () => { k.lathe("metal", [s * (w / 2 - 0.075), 0.628, d * 0.2], [[0.034, 0], [0.047, 0], [0.047, 0.006], [0.036, 0.007], [0.034, 0.002]], {
        sides: 48 }); k.cyl("dark",
        [s * (w / 2 - 0.075), 0.626, d * 0.2], 0.035,
        0.004, { sides: 40 }); }); },
      pocket(k, { w, h, d }) { k.at([w / 2 + 0.006, h * 0.2, d * 0.02], () => { k.box("main", [0, 0, 0], [0.016, 0.2, 0.3], 0.006, { steps: 3 }); k.box("paper", [0.002, 0.05, 0.02], [0.008, 0.23, 0.2], 0.001); }); },
    },
  },
  towelrail: { ":snake": {
    cloth(k, { w, h }) { drape(k, "accent", [0, h + 0.01, 0], w * 0.56, 0.34); },
    valves(k, { w, d }) { for (const s of [-1, 1]) k.at([s * w * 0.42, 0.02, -d * 0.1], () => { k.cyl("metal", [0, -0.055, 0], 0.017, 0.05, { sides: 36, bevel: 0.002 }); k.cyl("metal", [0, -0.034, 0.014],
      0.0135, 0.03, { ...Z, sides: 32, bevel: 0.003 }); }); },
  } },
  speaker: {
    ":bar": {
      sub(k, { w, d }) { k.at([w / 2 + 0.24, 0, 0], () => { k.box("main", [0, 0.012, 0], [0.24, 0.32, Math.max(0.26, d)], 0.012, { steps: 4 }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("rubber",
        [x * 0.09, 0, z * 0.09], 0.014, 0.014, { sides: 24 });
        k.cyl("dark", [0, 0.172, Math.max(0.26, d) / 2], 0.088, 0.002, { ...Z, sides: 64 }); k.lathe("rubber", [0, 0.172, Math.max(0.26, d) / 2 + 0.002], [[0.062, 0], [0.074, 0.007], [0.086, 0.001], [0.086, 0],
          [0.062, 0]], { ...Z, sides: 64 }); }); },
      remote(k, { w, d }) { k.at([w * 0.2, 0, d / 2 + 0.07], () => { k.box("dark", [0, 0, 0], [0.13, 0.012, 0.036], 0.005, { steps: 3 }); for (let i = 0; i < 6; i++) k.cyl("print", [-0.045 + i * 0.018, 0.0118,
        0], 0.0052, 0.0014, { sides: 20 }); }); },
      feet(k, { w, d }) { for (const s of [-1, 1]) k.box("rubber", [s * w * 0.42, -0.0005, 0], [0.05, 0.008, d * 1.05], 0.002); },
    },
    ":smart": { cord, mat, ring(k, { w, h }) { k.tube("glowblue", ellipse(w * 0.36, w * 0.36, 64).map(([x, z]) => [x, h + 0.0004, z]), 0.0016, { closed: true, sides: 10 }); } },
  },
  stool: { ":folding": {
    pad: (k, o) => onSeat(k, o, () => k.cushion("accent", [0, o.h - 0.002, 0], [o.w * 0.88, 0.032, o.d * 0.8], { r: 0.014, puff: [0.003, 0.007, 0.003], piping: true })),
    strap: (k, o) => onSeat(k, o, () => k.curve("rope", [[-0.05, o.h - 0.012, o.d / 2 - 0.004], [-0.04, o.h - 0.03, o.d / 2 + 0.03], [0.04, o.h - 0.03, o.d / 2 + 0.03], [0.05, o.h - 0.012, o.d / 2 - 0.004]],
      0.004, { sides: 12 })),
  } },
  structure: { ":screen": {
    sill(k, { w, d }) { k.box("metal", [0, 0, 0], [w + 0.004, 0.02, d + 0.05], 0.002); },
    crown(k, { w, h, d }) { k.box("metal", [0, h - 0.05, 0], [w + 0.03, 0.05, d + 0.04], 0.003); },
  } },
  pipework: { hatch: {
    trim(k, { w, h, d }) { for (const s of [-1, 1]) { k.box("metal", [s * (w / 2 + 0.008), -0.016, d / 2 - 0.004], [0.018, h + 0.032, 0.008], 0.002); k.box("metal", [0, s > 0 ? h : -0.016, d / 2 - 0.004], [w,
      0.016, 0.008], 0.002); } },
    label(k, { h, d }) { k.box("wax", [0, h + 0.022, -d / 2 + 0.002], [0.08, 0.034, 0.004], 0.001); for (const q of [0.03, 0.041]) k.box("print", [0, h + q, -d / 2 + 0.0042], [0.056, 0.0024, 0.0004], 0); },
  } },
  bathware: {
    ":paper": {
      shelf(k, { w, h, d }) { k.box("legs", [0, h + 0.03, 0.012], [w + 0.06, 0.016, d + 0.03], 0.004, { grain: "x" }); for (const s of [-1, 1]) k.box("metal", [s * w * 0.36, h + 0.004, -d / 2 + 0.004], [0.02,
        0.03, 0.008], 0.001); },
      spare(k, { w, h, d }) { k.at([w / 2 + 0.09, h * 0.2, -d / 2 + 0.062], () => { k.lathe("paper", [0, 0, 0], [[0.021, 0], [0.054, 0.0006], [0.054, 0.0974], [0.021, 0.098], [0.021, 0]], {
        sides: 60 }); k.cyl("metal", [0, -0.01, 0], 0.0055, 0.14, { sides: 24 });
        k.pipe("metal", [[0, -0.008, 0], [0, -0.008, -0.062]], 0.0055, 0.01, { sides: 16 }); }); },
    },
    ":brush": { mat, spray(k, { w }) { k.at([w / 2 + 0.07, 0, 0], () => { k.cyl("accent", [0, 0, 0], 0.032, 0.16, { sides: 48, bevel: 0.006 }); k.cyl("plate", [0, 0.158, 0], 0.026, 0.042, { sides: 40,
      bevel: 0.006 }); k.box("plate", [0, 0.05, 0.0315], [0.036, 0.07, 0.0016],
      0.0006); }); } },
    ":hamper": {
      tag: (k, { h, d }, p) => tag(k, [0, h * 0.68, p.form === "box" ? d / 2 + 0.0005 : p.form === "frame" ? d * 0.465 + 0.009 : d / 2 + 0.006], 0.09),
      wheels(k, { w, d }, p) { const [a, b] = p.form === "frame" ? [0.47, 0.46] : [0.34, 0.3]; for (const x of [-1, 1]) for (const z of [-1, 1]) k.at([x * w * a, 0, z * d * b], () => { k.cyl("rubber", [-0.009,
        0.019, 0], 0.019, 0.018, { turn: [0, 0, -90], sides: 32,
        bevel: 0.003 }); k.box("metal", [0, 0.022, 0], [0.026, 0.026, 0.02],
        0.003); }); },
      clothes(k, { w, h, d }) { drape(k, "accent2", [w * 0.12, h + 0.004, d / 2 - 0.004], w * 0.3, h * 0.26); },
    },
  },
  cleaning: {
    ":goods": {
      gloves(k, { w, d }) { for (const s of [0, 1]) k.at([w / 2 + 0.1 + s * 0.035, 0.002 + s * 0.012, d * 0.1], () => { k.cushion("accent", [0, 0, 0.04], [0.095, 0.014, 0.17], { r: 0.006, puff: [0.002, 0.003,
        0.002], wrinkle: 0.003 });
        for (let i = 0; i < 4; i++) k.ball("accent", [-0.034 + i * 0.0225, 0.007, -0.078 - 0.008 * Math.sin(i * 1.1)], [0.0095, 0.0065, 0.044], { sides: 20 }); k.ball("accent", [0.054, 0.007, -0.01], [0.01,
          0.0065, 0.035], { sides: 20, turn: [0, -30, 0] }); }, { ry: -14 + s * 30 }); },
      sponge(k, { w, d }) { k.at([-w / 2 - 0.08, 0, d * 0.16], () => { k.box("uiamber", [0, 0, 0], [0.095, 0.03, 0.062], 0.005, { steps: 3 }); k.box("leaf", [0, 0.0295, 0], [0.095, 0.009, 0.062], 0.003); }, {
        ry: 18 }); },
    },
    ":airer": { basket(k, { w, z = 0 }) { k.at([w / 2 + 0.3, -z, 0], () => { for (let i = 0; i < 8; i++) k.tube("accent", roundedRect(0.44 + i * 0.012, 0.32 + i * 0.012, 0.09, 10).map(([x, z]) => [x, 0.012 + i * 0.031,
      z]), 0.0085, { closed: true, sides: 10 });
      for (let i = 0; i < 22; i++) { const [low, high] = [roundedRect(0.44, 0.32, 0.09, 10), roundedRect(0.524, 0.404, 0.09, 10)].map((list) => list[Math.floor((i / 22) * list.length)]); k.tube("accent",
        [[low[0], 0.004, low[1]], [high[0], 0.229, high[1]]], 0.0055, { sides: 8 }); }
      k.slab("accent", [0, 0, 0], roundedRect(0.44, 0.32, 0.09, 10), 0.01, { r: 0.003 }); k.cushion("accent2", [0, 0.03, 0], [0.41, 0.24, 0.3], { r: 0.07, puff: [0.01, 0.02, 0.01], wrinkle: 0.022 }); }); },
    pads(k, { w, d }, p) { if (p.form !== "wall") for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("rubber", [x * (w / 2 - 0.02), -0.0005, z * (d / 2 - 0.02)], 0.018, 0.012, { sides: 28, bevel: 0.003 }); } },
  },
  ornament: { ":wallart": {
    lamp(k, { w, h, d }) { k.pipe("metal", [[0, h * 0.97, -d / 2], [0, h + 0.07, -d / 2 + 0.01], [0, h + 0.075, d / 2 + 0.1]], 0.0055, 0.03, { sides: 18 }); k.cyl("metal", [-Math.min(0.2, w * 0.24), h + 0.075,
      d / 2 + 0.1], 0.013, Math.min(0.4, w * 0.48), { turn: [0, 0, -90],
      sides: 32 }); k.box("glow", [0, h + 0.0615, d / 2 + 0.1], [Math.min(0.36, w * 0.44), 0.002, 0.012], 0.0006); k.light([0, h + 0.05, d / 2 + 0.1], { power: 260, kelvin: 3000, down: true }); },
    plaque(k, { d }) { k.box("metal", [0, -0.055, -d / 2 + 0.002], [0.12, 0.034, 0.003], 0.0008); for (const q of [0.012, 0.021]) k.box("ink", [0, -0.055 + q, -d / 2 + 0.0037], [0.084, 0.0022, 0.0003], 0); },
  } },
  workshop: {
    ":ladder": {
      tray(k, { w, h, d }) { k.box("accent", [0, h - 0.002, 0], [w * 0.86, 0.008, Math.max(0.15, d * 0.3)], 0.003); for (const s of [-1, 1]) { k.box("accent", [s * w * 0.42, h, 0], [0.008, 0.04, Math.max(0.15,
        d * 0.3)], 0.003);
        k.box("accent", [0, h, s * Math.max(0.15, d * 0.3) * 0.48], [w * 0.86, 0.04, 0.008], 0.003); } k.box("steel", [-w * 0.1, h + 0.006, 0], [0.18, 0.016, 0.02], 0.004); },
      bucket(k, { w, h, d }, p) { const hook = Math.min(h * 0.52 + 0.29, h - 0.05); k.at([w / 2 + 0.11, hook - 0.29, p.form === "lean" ? 0 : (d * 0.42 * (h - hook)) / h], () => { k.lathe("accent", [0, 0, 0],
        [[0, 0], [0.07, 0], [0.092, 0.17], [0.096, 0.172], [0.096, 0.178], [0.089, 0.178], [0.068, 0.004], [0,
        0.004]], { sides: 56 });
        k.tube("metal", Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI; return [Math.cos(a) * 0.093, 0.168 + Math.sin(a) * 0.11, 0]; }), 0.0024, { sides: 10 }); k.pipe("metal", [[0, 0.274,
          0], [0, 0.29, 0], [-0.2, 0.29, 0]], 0.004, 0.01, { sides: 12 }); }); },
    },
    ":paint": {
      sheet(k, { w, d }) { k.sheet("cardboard", [0, -0.0006, 0], (u, v) => [(v - 0.5) * (w + 0.5), 0.0012 + 0.0024 * Math.abs(Math.sin(u * 13 + v * 7) * Math.sin(v * 17 - u * 5)), (u - 0.5) * (d + 0.45)], 40,
        40, [1, 1]); },
      can(k, { w, d }) { k.at([-w / 2 - 0.13, 0, -d * 0.1], () => { k.cyl("metal", [0, 0, 0], 0.076, 0.15, { sides: 64, bevel: 0.002 }); for (const y of [0.004, 0.146]) k.tube("metal", ellipse(0.0765, 0.0765,
        64).map(([x, z]) => [x, y, z]), 0.0026, { closed: true, sides: 10 });
        k.lathe("accent", [0, 0.03, 0], [[0.0764, 0], [0.077, 0.001], [0.077, 0.085], [0.0764, 0.086]], { sides: 64 }); k.cyl("accent", [0, 0.1495, 0], 0.066, 0.002, { sides: 56 }); }); },
    },
  },
  digital: {
    ":tablet": {
      pen(k, { w, d }) { k.at([w / 2 + 0.018, 0.0045, -d * 0.02], () => { k.lathe("ceramic", [0, 0, -0.083], [[0, 0], [0.0044, 0.0006], [0.0044, 0.15], [0.001, 0.165], [0, 0.166]], { ...Z, sides: 32 }); }); },
      cable(k, { w, h, d }) { k.box("dark", [0, h * 0.2, -d / 2 - 0.007], [0.012, h * 0.6, 0.016], 0.001); k.curve("cord", [[0, h * 0.5, -d / 2 - 0.014], [0.004, h * 0.2, -d / 2 - 0.036], [0.01, 0.006,
        -d / 2 - 0.06], [w * 0.3, 0.0025,
        -d / 2 - 0.1], [-w * 0.2, 0.0025, -d / 2 - 0.16]], 0.0021, { sides: 12 }); },
    },
    ":box": { cord, mat, sticker(k, { w, h, d }, p) {
      const n = p.n ?? 3; const r = Math.min(w / n, d) * 0.46 + 0.0004;
      if (p.form === "mesh") k.sheet("wax", [-w / 2 + w / n / 2, h * 0.2, 0], (u, v) => { const a = (v - 0.5) * 0.9; return [Math.sin(a) * r, 0.02 * (1 - u), Math.cos(a) * r]; }, 1, 16, [0.02, 0.05]);
      else if (p.form === "router") k.box("wax", [-w * 0.3, Math.min(h, 0.035) + 0.0038, d * 0.2], [0.05, 0.0008, 0.02], 0.0003);
      else k.box("wax", [-w * 0.3, h * 0.2, d / 2 + 0.0006], [0.05, 0.02, 0.0008], 0.0003); } },
    ":speaker": { cord, mat, strap(k, { w, h }, p) { const n = p.n ?? 2; const side = p.form === "shelf" ? (n === 1 ? 0 : w / 2 - w / n / 2) + Math.min(w / n - 0.01, 0.24) / 2 : w / 2; k.tube("accent",
      Array.from({ length: 29 }, (_, i) => { const a = (i / 28) * Math.PI; return [side - 0.004 + Math.sin(a) * 0.045,
      h * 0.55 + Math.cos(a) * 0.026, 0]; }), 0.0032, { sides: 10 }); } },
  },
  decor: { ":pillow": { pair(k, { w, d, h }, p) {
    k.at([w * 0.5, { flange: 0.034, fringe: 0.042, tassels: 0.065 }[p.edge] ?? 0.004, -d * 0.35], () => throwPillow(k, "accent", w * 0.86, { h: (p.shape === "round" ? w : h) * 0.86, t: Math.max(0.1, d), shape: p.shape,
      edge: p.edge }), {
      rx: ["bolster", "knot"].includes(p.shape) ? 0 : -14, ry: 8 });
  } } },
  pet: { ":tree": {
    mat,
    bowl(k, { w, d }) { k.at([w / 2 + 0.12, 0, d * 0.2], () => { k.lathe("ceramic", [0, 0, 0], [[0, 0], [0.075, 0], [0.07, 0.042], [0.063, 0.042], [0.056, 0.01], [0, 0.009]], { sides: 64 }); k.cyl("water", [0,
      0.026, 0], 0.0595, 0.002, { sides: 56 }); }); },
    mouse(k, { w, d }) { k.at([-w / 2 - 0.08, 0, d * 0.3], () => { k.ball("accent", [0, 0.017, 0], [0.022, 0.018, 0.036], { sides: 32 }); for (const s of [-1, 1]) { k.ball("bloom", [s * 0.013, 0.033, -0.018],
      [0.0085, 0.009, 0.003], { sides: 20 });
      k.ball("dark", [s * 0.008, 0.022, -0.033], [0.002, 0.002, 0.002], { sides: 12 }); } k.curve("rope", [[0, 0.012, 0.034], [0.012, 0.004, 0.06], [-0.008, 0.003, 0.085], [0.006, 0.003, 0.11]], 0.0022, {
        sides: 8 }); }, { ry: 40 }); },
  } },
  trimwork: {
    ":rosette": {
      pearls(k, { w, h }) { const n = 72; for (let i = 0; i < n; i++) k.ball("main", [Math.cos((i / n) * 6.2832) * w * 0.485, h * 0.35, Math.sin((i / n) * 6.2832) * w * 0.485], [w * 0.0145, h * 0.35,
        w * 0.0145], { sides: 14, rows: 10 }); },
      hook(k) { k.cyl("metal", [0, -0.004, 0], 0.036, 0.012, { sides: 48, bevel: 0.004 }); k.curve("metal", [[0, -0.002, 0], [0, -0.02, 0], [0.014, -0.034, 0], [0, -0.048, 0], [-0.013, -0.036, 0]], 0.003, {
        sides: 12 }); },
    },
    ":molding": {
      gild(k, { w, h, d }) { for (const q of [0.24, 0.76]) k.box("gilt", [0, h * q - 0.0016, d / 2 - d * 0.32], [w * 0.9995, 0.0032, d * 0.36], 0.0006); },
      corners(k, { w, h, d }) { const s = Math.max(h * 1.5, 0.05); for (const q of [-1, 1]) { k.box("main", [q * (w / 2 - s / 2), h / 2 - s / 2, -d * 0.05], [s, s, d * 1.1], 0.003); k.lathe("main",
        [q * (w / 2 - s / 2), h / 2, d * 0.5], [[0, 0], [s * 0.36, 0], [s * 0.33, 0.004],
        [s * 0.24, 0.002], [s * 0.15, 0.006], [0, 0.0075]], { ...Z, sides: 40 }); } },
    },
  },
  homeware: {
    ":mic": {
      shock(k, { h }) { const y = h - 0.12; for (const q of [0, 0.05]) k.tube("metal", ellipse(0.042, 0.042, 48).map(([x, z]) => [x, y + q, z]), 0.0026, { closed: true, sides: 10 });
        for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.2832 + 0.6; k.tube("cord", [[Math.cos(a) * 0.042, y, Math.sin(a) * 0.042], [Math.cos(a + 0.5) * 0.024, y + 0.025, Math.sin(a + 0.5) * 0.024],
          [Math.cos(a) * 0.042, y + 0.05, Math.sin(a) * 0.042]], 0.0012, { sides: 8 }); } },
      cord,
    },
    ":planter": {
      saucer(k, { w, d }) { k.slab("legs", [0, -0.0005, 0], roundedRect(w * 0.98, d * 0.98, Math.min(w, d) * 0.3, 16), 0.016, { r: 0.004 }); },
      tag: (k, { w, h, d }) => k.press([0, -1, 0], () => { const tall = Math.min(0.1, h * 0.26); k.box("lid", [w * 0.2, h * 0.86, d * 0.1], [0.024, tall, 0.003], 0.001); k.box("ink", [w * 0.2, h * 0.86 + tall * 0.75,
        d * 0.1 + 0.0016], [0.014, 0.0018, 0.0003], 0); }, 1),
    },
  },
  tableware: { ":pot": {
    mat: (k, o) => pad(k, o, "accent2", 0.04),
    spoon(k, { w, d }) { k.at([w / 2 + 0.035, 0, d * 0.05], () => { k.ball("metal", [0, 0.0035, -0.055], [0.0125, 0.0032, 0.0185], { sides: 32 }); k.box("metal", [0, 0.002, 0.012], [0.005, 0.0022, 0.1], 0.0009); }); },
  } },
};
