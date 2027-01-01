/** Дополнения к вещам дома: крепления, кейсы, коврики, бирки, полотенца, крючки. Ключ «:вид» — только для этого вида модели. */
import { ellipse, roundedRect } from "../geometry.js";
import { cable, label, pad, tag } from "./extras-kit.js";

const Z = { turn: [90, 0, 0] };
const X = { turn: [0, 0, -90] };
const BLOCK = { steps: 1 };
/** Открытый кейс с ложементом рядом с инструментом. */
function carry(k, { w, d }) {
  k.at([0, 0, -d / 2 - 0.15], () => {
    const [a, b] = [Math.max(0.36, w + 0.08), 0.26];
    k.box("print", [0, 0, 0], [a, 0.05, b], 0.012, { steps: 3 });
    k.box("dark", [0, 0.0495, 0], [a - 0.03, 0.002, b - 0.03], 0.001);
    for (let i = 0; i < 6; i++) k.box("steel", [-a * 0.34 + i * 0.022, 0.05, b * 0.3], [0.006, 0.006, 0.05], 0.001);
    k.moves({ kind: "turn", axis: "x", angle: 12 }, [0, 0.045, -b / 2 + 0.006], () => k.at([0, 0, 0], () => { k.box("print", [0, 0, 0], [a, b, 0.045], 0.012, { steps: 3 }); k.box("accent", [0, b * 0.3, 0.0226],
      [a * 0.4, 0.05, 0.0012], 0.0004); }));
    for (const s of [-1, 1]) k.box("metal", [s * a * 0.3, 0.02, b / 2], [0.03, 0.03, 0.006], 0.002);
    k.pipe("print", [[-0.06, 0.028, b / 2 - 0.002], [-0.06, 0.028, b / 2 + 0.03], [0.06, 0.028, b / 2 + 0.03], [0.06, 0.028, b / 2 - 0.002]], 0.007, 0.014, { sides: 16 });
  });
}
/** Рейлинг с полотенцем на экране ванны. */
const towelRail = (k, { w, d, h }) => { k.pipe("metal", [[w * 0.12, h * 0.86,
      d / 2], [w * 0.12, h * 0.86, d / 2 + 0.055], [w * 0.42, h * 0.86, d / 2 + 0.055], [w * 0.42, h * 0.86, d / 2]], 0.0065, 0.014, { sides: 16 }); k.sheet("accent", [w * 0.27, h * 0.86 + 0.008, d / 2 + 0.055],
        (u, v) => { const a = u * 2 - 1; return [(v - 0.5) * w * 0.2, -Math.abs(a) * h * 0.62, Math.sign(a) * Math.min(0.01, Math.abs(a) * 0.12)]; }, 24, 12, [h, w * 0.2]); };
export const HOBBY = {
  ornament: {
    dome(k, { w, d, h }) { const r = Math.hypot(w, d) / 2 + 0.018; k.lathe("glass", [0, 0, 0], [[r, 0], [r, h * 0.62], [r * 0.92, h * 0.86], [r * 0.6, h + 0.02], [0, h + 0.045]], { sides: 72,
      smooth: 3 }); k.ball("glass", [0, h + 0.056, 0], [0.012, 0.012, 0.012], { sides: 24 }); k.lathe("legs", [0, -0.0002, 0], [[0, 0], [r + 0.012, 0], [r + 0.012, 0.004], [r - 0.003, 0.0045], [0, 0.0045]], {
        sides: 72 }); },
    plaque(k, { w, d }) { k.box("metal", [0, 0, d * 0.56 + 0.012], [Math.max(0.04, w * 0.4), 0.018, 0.012], 0.002); k.box("print", [0, 0.007, d * 0.56 + 0.0182], [Math.max(0.025, w * 0.26), 0.003, 0.0004], 0); },
  },
  fitness: {
    ":rower": { mat: (k, o) => pad(k, o) },
    ":gear": { mat: (k, o) => k.at([0, -(o.z ?? 0), 0], () => pad(k, o)), towel(k, { w, d, z = 0 }) { for (let i = 0; i < 2; i++) k.cushion("accent", [w / 2 + 0.13, i * 0.034 - z + 0.003, Math.max(-d * 0.1,
      0.14 - d / 2)], [0.2, 0.036, 0.26], { r: 0.016, puff: [0.003, 0.003, 0.003],
      wrinkle: 0.003 }); } },
    ":boards": {
      rack: (k, { w, h, d }, p) => {
        // Ракетки висят на крючках за обод.
        if (p.form === "racket") { k.box("legs", [0, h - 0.055, -d / 2 - 0.012], [w * 0.8, 0.05, 0.02], 0.004, { grain: "x" }); for (const s of [-1, 1]) k.cyl("legs", [s * w * 0.24, h - 0.0265, -d / 2 - 0.004], 0.009,
          d / 2 + 0.024, { ...Z, sides: 24, bevel: 0.003 }); return; }
        for (const y of h > 0.5 ? [0.28, 0.72] : [0.35]) { k.box("legs", [0, h * y, -d / 2 - 0.012], [w * 0.9, 0.05, 0.02], 0.004, { grain: "x" }); for (const s of [-1,
        1]) k.cyl("legs", [s * w * 0.42, h * y + 0.025, -d / 2 - 0.004], 0.011, d + 0.05, { ...Z, sides: 24, bevel: 0.003 }); } },
      cord(k, { w, d }) { k.curve("accent", [[w * 0.3, 0.03, d * 0.2], [w * 0.5, 0.012, d * 0.7], [w * 0.2, 0.006, d + 0.1], [-w * 0.3, 0.006, d * 0.8 + 0.05]], 0.0035, { sides: 10 }); },
    },
    ":balls": { net(k, { w, h }, p) { if (p.form === "rack") return; const r = Math.min(w, h) / 2 + 0.003; for (let i = 0; i < 10; i++) for (const s of [-1, 1]) k.tube("rope", Array.from({ length: 19 }, (_, j) => {
      const t = (j / 18) * Math.PI * 0.94 + 0.06; const a = (i / 10) * Math.PI * 2 + s * j * 0.07; return [Math.sin(t) * Math.cos(a) * r, h / 2 - Math.cos(t) * r, Math.sin(t) * Math.sin(a) * r]; }), 0.0016, {
        sides: 6 }); k.curve("rope", [[0, h / 2 + r * 0.98, 0], [0.004, h + 0.06, 0.004], [0, h + 0.14, 0]], 0.0028, { sides: 8 }); }, pump(k, { w }) { k.at([w / 2 + 0.07, 0, 0], () => { k.cyl("accent", [0, 0,
          0], 0.018, 0.17, { sides: 32, bevel: 0.003 }); k.cyl("steel", [0, 0.168, 0], 0.005, 0.05, { sides: 16 }); k.cyl("dark", [-0.045, 0.216, 0], 0.011, 0.09, { ...X, sides: 24, bevel: 0.004 }); }); } },
    ":kettlebell": { mat: (k, o) => pad(k, o) },
  },
  workshop: {
    ":power": { box: carry, cord: (k, o) => cable(k, o), battery(k, { w }) { k.at([w / 2 + 0.09, 0, 0], () => { k.box("print", [0, 0, 0], [0.12, 0.03, 0.1], 0.006, { steps: 3 }); k.box("accent", [0, 0.029, 0],
      [0.075, 0.05, 0.085], 0.01, { steps: 3 }); for (let i = 0; i < 3; i++) k.cyl("leaf", [-0.02 + i * 0.012, 0.045, 0.0426], 0.0022, 0.001, { ...Z, sides: 12 }); }); } },
    ":hand": { rack(k, { w, h }) { for (const s of [-1, 1]) { k.cyl("steel", [s * w * 0.3, h * 0.5, -0.05], 0.003, 0.06, { ...Z, sides: 14 }); } k.box("legs", [0, 0, -0.056], [w + 0.08, h + 0.04, 0.012],
      0.002, { grain: "x" }); }, spare(k, { w, d }) { k.at([0, 0, d / 2 + 0.06], () => { k.box("print", [0, 0, 0], [Math.max(0.16, w * 0.7), 0.022, 0.07],
        0.004); for (let i = 0; i < 9; i++) k.cyl(i % 3 ? "steel" : "accent", [-Math.max(0.16, w * 0.7) * 0.42 + i * Math.max(0.16, w * 0.7) * 0.105, 0.021, 0], 0.0045, 0.012 + (i % 4) * 0.004, { sides: 12 }); }); } },
    ":machine": { cord: (k, o) => cable(k, o, 1.4), cart(k, { w, d }) { k.box("metal", [0, -0.001, 0], [w + 0.05, 0.006, d + 0.05], 0.002); for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box("metal",
      [x * (w / 2 + 0.018), 0.004, z * (d / 2 + 0.018)], [0.014, 0.05, 0.014], 0.003); } } },
    ":chest": { mat(k, { w, d, h }) { k.box("rubber", [0, h, 0], [w * 0.94, 0.004, d * 0.9], 0.001); }, lamp(k, { w, h, d }) { k.at([w * 0.38, h, -d * 0.3], () => { k.cyl("metal", [0, 0, 0], 0.05, 0.014, {
      sides: 40, bevel: 0.003 }); k.curve("metal", [[0, 0.012, 0], [0, 0.2, 0], [-0.03, 0.32, 0.04], [-0.1, 0.33, 0.08]], 0.0055, { sides: 14 }); k.lathe("accent", [-0.11, 0.29, 0.086], [[0.05, 0], [0.052,
        0.002], [0.026, 0.05], [0, 0.056]], { sides: 40 }); k.ball("glow", [-0.11, 0.322, 0.086], [0.022, 0.022, 0.022], { sides: 24 }); }); k.light([w * 0.38 - 0.11, h + 0.26, -d * 0.2], { power: 350,
          kelvin: 3500, down: true }); } },
  },
  pet: {
    ":bed": { toy(k, { w, d, z = 0 }) { k.at([w / 2 + 0.1, -z, d * 0.2], () => { k.tube("legs", [[-0.05, 0.018, 0], [0.05, 0.018, 0]], 0.0105, { sides: 20 }); for (const x of [-1, 1]) for (const z of [-1,
      1]) k.ball("legs", [x * 0.055, 0.018, z * 0.012], [0.015, 0.015, 0.015], { sides: 20 }); }, { ry: 28 }); }, mat: (k, o) => k.at([0, -(o.z ?? 0), 0], () => pad(k, o, "accent", 0.18)) },
    ":carrier": { pad(k, { w, d }) { k.cushion("accent", [0, 0.01, 0], [w * 0.84, 0.035, d * 0.8], { r: 0.015, puff: [0.003, 0.006, 0.003] }); }, tag(k, { w, d, h }) { tag(k, [w * 0.2, h * 0.5, d / 2 + 0.003],
      0.08); }, bowl(k, { w, d }) { k.at([w / 2 + 0.1, 0, d * 0.2], () => { k.lathe("steel", [0, 0, 0], [[0, 0.004], [0.07, 0.004], [0.075, 0], [0.066, 0.045], [0.062, 0.045], [0.054, 0.01], [0, 0.009]], {
        sides: 56 }); k.lathe("water", [0, 0, 0], [[0, 0.012], [0.054, 0.012], [0.0605, 0.036], [0, 0.036]], { sides: 48 }); }); } },
    ":litter": { mat: (k, { w, d }) => k.slab("accent", [0, -0.0004, d * 0.5], roundedRect(w + 0.2, d * 0.9, 0.05), 0.006, { r: 0.002 }), scoop(k, { w, d }) { k.at([w / 2 + 0.07, 0, d * 0.1], () => {
      k.box("metal", [0, 0, 0], [0.1, 0.004, 0.1], 0.001); for (const s of [-1, 1]) k.box("metal", [s * 0.049, 0, 0], [0.003, 0.03, 0.1], 0.001); k.box("metal", [0, 0, 0.05], [0.1, 0.03, 0.003],
        0.001); for (let i = 0; i < 6; i++) k.box("dark", [-0.034 + i * 0.0136, 0.0041, 0], [0.005, 0.0003, 0.07], 0); k.box("metal", [0, 0.018, 0.115], [0.024, 0.012, 0.13], 0.005, { steps: 3 }); }); } },
    ":toys": { mat: (k, o) => pad(k, o) },
    ":feeder": { mat: (k, o) => pad(k, o), cord: (k, o) => cable(k, o, 0.5) },
  },
  digital: {
    ":beauty": { mat: (k, { w, d }) => k.slab("accent", [0, -0.0004, 0], roundedRect(w + 0.05, d + 0.08, 0.02), 0.004, { r: 0.0015 }), pouch(k, { w }) { k.at([w / 2 + 0.1, 0, 0], () => { k.cushion("accent", [0,
      0, 0], [0.15, 0.13, 0.07], { r: 0.026, puff: [0.004, 0.003, 0.008], wrinkle: 0.004 }); k.tube("metal", [[-0.06, 0.134, 0], [0.06, 0.134, 0]], 0.0028, { sides: 10 }); }); } },
    ":remote": { tray(k, { w, d }) { k.box("legs", [0, -0.0004, 0], [w + 0.09, 0.006, d + 0.05], 0.003); for (const s of [-1, 1]) { k.box("legs", [s * (w / 2 + 0.041), 0, 0], [0.008, 0.02, d + 0.05],
      0.002); k.box("legs", [0, 0, s * (d / 2 + 0.021)], [w + 0.09, 0.02, 0.008], 0.002); } }, batteries(k, { w }) { for (let i = 0; i < 2; i++) { k.cyl("accent", [w / 2 + 0.02 + i * 0.016, 0.0056, -0.02],
        0.0055, 0.034, { ...Z, sides: 22 }); k.cyl("metal", [w / 2 + 0.02 + i * 0.016, 0.0056, 0.014], 0.0052, 0.008, { ...Z, sides: 22 }); } } },
    ":gamepad": { cord: (k, { d }) => k.curve("cord", [[0, 0.03, -d / 2 + 0.012], [0, 0.02, -d / 2 - 0.02], [0.06, 0.004, -d / 2 - 0.08], [-0.04, 0.004, -d / 2 - 0.13]], 0.0022, { sides: 10 }), dock(k, { w,
      d }) { k.box("print", [0, 0, -d * 0.12], [w * 0.62, 0.012, d * 0.7], 0.005, { steps: 3 }); k.box("glowblue", [0, 0.004, d * 0.232], [w * 0.3, 0.002, 0.001], 0); } },
    ":headphones": { box(k, { w }) { k.at([w / 2 + 0.13, 0, 0], () => { k.box("print", [0, 0, 0], [0.2, 0.07, 0.17], 0.03, { steps: 6 }); k.tube("metal", roundedRect(0.201, 0.171, 0.03).map(([x, z]) => [x,
      0.035, z]), 0.0016, { closed: true, sides: 8 }); }); } },
    ":wires": { tag(k, { d, h }, p) { tag(k, [0, p.form === "bundle" ? 0.001 : h * 0.36, d * 0.47], p.form === "bundle" ? 0.03 : 0.05); } },
  },
  decor: {
    ":books": { ends(k, { w, d, h }) { for (const s of [-1, 1]) { k.box("metal", [s * (w / 2 + 0.004), 0, 0], [0.004, h * 0.7, d * 0.7], 0.001); k.box("metal", [s * (w / 2 - 0.03), -0.0006, 0], [0.07, 0.0022,
      d * 0.7], 0.0004); } }, top(k, { w, d, h }) { k.press([0, -1, 0], () => { k.box("accent", [w * 0.1, h * 0.78, 0], [Math.min(0.24, w * 0.6), 0.024, d * 0.8], 0.002); k.box("paper", [w * 0.1 + 0.003,
        h * 0.78 + 0.004, 0],
        [Math.min(0.24, w * 0.6) - 0.002, 0.016, d * 0.79], 0.0006); }); } },
    ":stack": { cup(k, { w, d, h }) { k.press([0, -1, 0], () => k.at([w * 0.14, h - 0.001, d * 0.06], () => { k.lathe("ivory", [0, 0, 0], [[0, 0], [0.028, 0], [0.036, 0.07], [0.034, 0.07], [0.0265, 0.005], [0, 0.005]], {
      sides: 52 }); k.lathe("bark", [0, 0, 0], [[0, 0.006], [0.027, 0.006], [0.0325, 0.056], [0, 0.056]], { sides: 40 }); k.tube("ivory", Array.from({ length: 15 }, (_, i) => {
        const a = (0.5 - i / 14) * Math.PI; return [0.031 + Math.cos(a) * 0.022, 0.036 + Math.sin(a) * 0.02, 0]; }), 0.0036, { sides: 14 }); })); }, glasses(k, { w, h, d }, p) { k.press([0, -1, 0],
          () => k.at(p.cup ? [-w * 0.1, 0.01, d / 2 + 0.16] : [-w * 0.16, h, d * 0.1], () => {
          for (const s of [-1, 1]) { k.tube("metal", ellipse(0.023, 0.018, 36).map(([x, y]) => [s * 0.031 + x, 0.019 + y, 0]), 0.0013, { closed: true, sides: 8 }); k.tube("metal", [[s * 0.054, 0.024, 0],
            [s * 0.056, 0.022, -0.09], [s * 0.054, 0.004, -0.12]], 0.0012, { sides: 8 }); } k.tube("metal", [[-0.008, 0.024, 0], [0, 0.027, 0.002], [0.008, 0.024, 0]], 0.0012, { sides: 8 }); }, { ry: 16 })); },
              mark(k, { h, d }) { k.sheet("accent", [0, 0, 0], (u, v) => [0.02 + (v - 0.5) * 0.012, Math.max(h * 0.7 - 0.05 * u, 0.002), d / 2 - 0.03 + 0.03 * Math.min(1,
                u * 4) - 0.01 + 0.014 * Math.sin(u * 1.6)], 10, 1, [0.06,
                0.012]); } },
    ":plaid": { basket(k, { w, d }) { const [a, b] = [w * 0.72, d * 0.74]; k.sheet("cane", [0, 0, 0], (u, v) => { const t = v * 6.2832; return [Math.cos(t) * a * (0.9 + 0.12 * u), u * 0.16,
      Math.sin(t) * b * (0.9 + 0.12 * u)]; }, 10, 72, [0.16, (w + d) * 1.7]); k.tube("cane", ellipse(a * 1.02, b * 1.02, 72).map(([x, z]) => [x, 0.16, z]), 0.008, { closed: true, sides: 14 }); }, tag(k, { w, d,
        h }) { k.press([0, -1, 0], () => label(k, [w * 0.3, h * 0.6, d * 0.3], 0.05)); } },
    ":tray": { handles(k, { w, d }) { for (const s of [-1, 1]) k.pipe("metal", [[s * (w / 2 - 0.004), 0.02, -d * 0.18], [s * (w / 2 + 0.03), 0.045, -d * 0.18], [s * (w / 2 + 0.03), 0.045, d * 0.18],
      [s * (w / 2 - 0.004), 0.02, d * 0.18]], 0.006, 0.02, { sides: 16 }); }, napkin(k, { w, d }) { k.box("accent", [-w * 0.28, 0.0115, d * 0.2], [w * 0.22, 0.006, d * 0.34], 0.002); } },
  },
  household: {
    ":bin": { bag(k, { w, d, h }) { k.sheet("print", [0, 0, 0], (u, v) => { const a = v * 6.2832; const e = 0.507 + 0.004 * Math.sin(a * 17); return [Math.cos(a) * w * e,
      h * (0.88 - u * 0.11) + 0.004 * Math.sin(a * 9) * u, Math.sin(a) * d * e]; }, 6, 120, [0.08, 1]); }, tag(k, { d, h }) { tag(k, [0, h * 0.5, d / 2 - 0.004], 0.07); } },
    ":safe": { bolts(k, { w, d }) { for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box("metal", [x * (w / 2 + 0.016), 0, z * d * 0.3], [0.036, 0.004, 0.05], 0.001); k.cyl("steel", [x * (w / 2 + 0.018),
      0.003, z * d * 0.3], 0.008, 0.006, { sides: 6 }); } }, shelf(k, { w, d, h }) { k.box("legs", [0, h, 0], [w + 0.03, 0.018, d + 0.03], 0.003); } },
    ":box": { tag(k, { d, h }) { tag(k, [0, h * 0.32, d / 2 + 0.003], 0.08); }, belt(k, { w, d, h }) { for (const s of [-1, 1]) { k.box("accent", [s * w * 0.27, -0.0006, d / 2 + 0.003], [0.024, h + 0.004,
      0.003], 0.0008); k.box("accent", [s * w * 0.27, -0.0006, -d / 2 - 0.003], [0.024, h + 0.004, 0.003], 0.0008); k.box("metal", [s * w * 0.27, h * 0.5, d / 2 + 0.005], [0.034, 0.028, 0.004], 0.0012); } },
        wheels(k, { w, d }) { for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("dark", [x * w * 0.4, -0.001, z * (d / 2 + 0.008)], [0.05, 0.026, 0.02], 0.006, { steps: 3 }); } },
    ":sewing": { table(k, { w, d }) { k.box("plate", [-w * 0.42, 0.045, 0], [w * 0.5, 0.012, d * 1.5], 0.004); for (const z of [-1, 1]) k.cyl("plate", [-w * 0.62, 0, z * d * 0.62], 0.009, 0.046, {
      sides: 20 }); }, spools(k, { w, d }) { ["pipered", "pipeblue", "leaf", "uiamber"].forEach((slot, i) => { k.at([w / 2 + 0.03 + (i % 2) * 0.036, 0, -d * 0.2 + Math.floor(i / 2) * 0.036], () => { k.cyl("wax",
        [0, 0, 0], 0.014, 0.003, { sides: 28 }); k.cyl(slot === "uiamber" ? "accent" : slot, [0, 0.003, 0], 0.0115, 0.034, { sides: 28 }); k.cyl("wax", [0, 0.037, 0], 0.014, 0.003, { sides: 28 }); }); }); } },
  },
  cleaning: { ":iron": { pad: (k, { w, d }) => k.slab("steel", [0, -0.0004, 0], roundedRect(w + 0.05, d + 0.07, 0.03), 0.006, { r: 0.002 }), water(k, { w }) { k.at([w / 2 + 0.09, 0, 0], () => {
    k.lathe("clearware", [0, 0, 0], [[0, 0], [0.034, 0], [0.036, 0.1], [0.033, 0.1], [0.032, 0.005], [0, 0.005]], { sides: 48 }); k.lathe("water", [0, 0, 0], [[0, 0.006], [0.0315, 0.006], [0.0325, 0.07], [0,
      0.07]], { sides: 40 }); k.tube("clearware", Array.from({ length: 13 }, (_, i) => { const a = (0.5 - i / 12) * Math.PI; return [0.034 + Math.cos(a) * 0.026, 0.055 + Math.sin(a) * 0.032, 0]; }), 0.004, {
        sides: 12 }); }); }, linen(k, { w }) { for (let i = 0; i < 4; i++) k.cushion("accent", [-w / 2 - 0.16, i * 0.026, 0], [0.22, 0.028, 0.28], { r: 0.012, puff: [0.002, 0.002, 0.002], wrinkle: 0.002 }); } } },
  bathware: {
    ":screen": { trim(k, { w, d, h }) { for (const y of [0.012, h - 0.018]) k.box("metal", [0, y, d / 2], [w * 0.998, 0.007, 0.006], 0.0015); }, rail(k, { w, d, h }, p) {
      // У раздвижной шторки рейлинг стоит на правой створке и ездит вместе с ней.
      const build = () => towelRail(k, { w, d: p.form === "slide" ? d * 0.4 + 0.004 : d, h });
      if (p.form === "slide") k.moves({ kind: "slide", shift: [-w * 0.46, 0, 0], group: "b" }, [0, 0, 0], build); else build(); } },
    ":soapdish": { two(k, { w, d, h }) { k.press([0, -1, 0], () => k.cushion("wax", [w * 0.2, h * 0.86, 0], [w * 0.34, 0.022, d * 0.42], { r: 0.0095, puff: [0.002, 0.003, 0.002] }), 0.03); }, brush(k, { w }) {
      k.at([w / 2 + 0.05, 0, 0], () => {
      k.box("legs", [0, 0.016, 0], [0.036, 0.016, 0.09], 0.007, { steps: 4 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) k.cyl("wax", [-0.012 + i * 0.006, 0, -0.037 + j * 0.0067], 0.0017, 0.0175,
        { sides: 7 }); }); } },
    ":mat": { stripes(k, { w, d, h }, p) { if (p.form !== "round") for (const q of [-0.2, 0, 0.2]) k.box("accent", [0, h - 0.0006, q * d], [w * 0.86, 0.002, d * 0.05], 0.0006); else for (const q of [0.5,
      0.72]) k.tube("accent", ellipse(w * 0.5 * q, d * 0.5 * q, 72).map(([x, z]) => [x, h * 0.98, z]), 0.004, { closed: true, sides: 10 }); }, fringe(k, { w, d, h }, p) {
        if (p.form === "round") return; for (const s of [-1, 1]) for (let i = 0; i < Math.round(d / 0.012); i++) k.tube("fringe", [[s * (w / 2 - 0.004), h * 0.4, -d / 2 + 0.012 + i * 0.012], [s * (w / 2 + 0.02),
          0.004, -d / 2 + 0.01 + i * 0.012 + (i % 3) * 0.002], [s * (w / 2 + 0.036), 0.0025, -d / 2 + 0.012 + i * 0.012]], 0.0016, { sides: 5 }); } },
  },
  homeware: {
    ":tripod": { bag(k) { k.at([0, 0.34, 0], () => { k.tube("rope", [[0, 0.3, 0], [0, 0.08, 0]], 0.0024, { sides: 8 }); k.cushion("print", [0, -0.05, 0], [0.1, 0.13, 0.07], { r: 0.03, puff: [0.004, 0.004,
      0.006] }); }); }, remote(k, { h }) { k.box("dark", [0.02, h * 0.62, 0.012], [0.022, 0.045, 0.012], 0.004, { steps: 3 }); k.cyl("glowred", [0.02, h * 0.62 + 0.03, 0.0178], 0.004, 0.001, { ...Z, sides: 14 }); } },
    ":purifier": { cord: (k, o) => cable(k, o, 0.9), wheels(k, { w, d }) { for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("dark", [x * w * 0.3, -0.001, z * d * 0.3], [0.03, 0.012, 0.03], 0.004); },
      ring(k, { w, d, h }, p) { if (p.form === "cube") k.box("glowblue", [0, h * 0.1, d / 2], [w * 0.5, 0.004, 0.002], 0.0006); else k.tube("glowblue", ellipse(w * 0.5, d * 0.5, 72).map(([x, z]) => [x, h * 0.12,
        z]), 0.0016, { closed: true, sides: 8 }); } },
  },
  structure: {
    ":beam": {
      hooks(k, { w }) { const n = Math.max(2, Math.round(w / 1)); for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; k.cyl("metal", [x, -0.006, 0], 0.02, 0.008, {
        sides: 28 }); k.curve("metal", [[x, -0.004, 0], [x, -0.04, 0], [x + 0.022, -0.062, 0], [x + 0.004, -0.086, 0], [x - 0.02, -0.068, 0]], 0.0046, { sides: 14 }); } },
      lamps(k, { w }) { const n = Math.max(2, Math.round(w / 0.9)); for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n; k.lathe("metal", [x, -0.07, 0], [[0.032, 0], [0.034, 0.002], [0.034,
        0.072], [0, 0.072]], { sides: 40 }); k.cyl("glow", [x, -0.066, 0], 0.029, 0.004, { sides: 36 }); } for (const x of [-w / 4, w / 4]) k.light([x, -0.1, 0], { power: 500, kelvin: 3000, down: true }); },
      seams(k, { w, h, d }, p) { if (["ibeam", "channel", "truss"].includes(p.profile)) return; for (let x = -w / 2 + 0.6; x < w / 2 - 0.1; x += 0.6) for (const s of [-1, 1]) { k.box("print", [x, h * 0.03,
        s * (d / 2)], [0.004, h * 0.94, 0.001], 0); k.cyl("print", [x - 0.3, h * 0.5, s > 0 ? d / 2 - 0.0002 : -d / 2 - 0.0006], 0.012, 0.0008, { ...Z, sides: 24 }); } },
    },
    ":column": {
      foot(k, { w, d }, p) { for (const [y, tall, out] of [[0, 0.09, 0.05], [0.09, 0.03, 0.025]]) if (p.profile === "round" || p.profile === "classic") k.cyl("main", [0, y, 0], Math.min(w, d) / 2 + out, tall, {
        sides: 72, bevel: 0.004 }); else k.box("main", [0, y, 0], [w + out * 2, tall, d + out * 2], 0.003, BLOCK); },
      head(k, { w, d, h }, p) { for (const [y, tall, out] of [[h - 0.08, 0.08, 0.06], [h - 0.12, 0.04, 0.03]]) if (p.profile === "round" || p.profile === "classic") k.cyl("main", [0, y, 0], Math.min(w,
        d) / 2 + out, tall, { sides: 72, bevel: 0.004 }); else k.box("main", [0, y, 0], [w + out * 2, tall, d + out * 2], 0.003, BLOCK); },
      shelf(k, { w, d }) { k.box("top", [0, 1.05, 0], [w + 0.5, 0.036, d + 0.5], 0.004); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.box("metal", [x * (w / 2 + 0.09), 1.03, z * (d / 2 + 0.09)],
        [x ? 0.2 : 0.03, 0.021, z ? 0.2 : 0.03], 0.002); },
      guard(k, { w, d }, p) { if (p.profile === "round" || p.profile === "classic") return; for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box("metal", [x * (w / 2 + 0.001), 0, z * (d / 2 - 0.0125)],
        [0.002, 1.5, 0.027], 0.0005); k.box("metal", [x * (w / 2 - 0.0125), 0, z * (d / 2 + 0.001)], [0.027, 1.5, 0.002], 0.0005); } },
    },
    ":shaft": {
      vent(k, { w, h, d }) { const y = h > 1 ? h - 0.36 : h * 0.18; const tall = Math.min(0.2, h * 0.64); k.box("plate", [0, y, d / 2], [Math.min(0.2, w * 0.7), tall, 0.012],
        0.003); for (let i = 0; i < 9; i++) k.box("dark", [0, y + tall * (0.12 + i * 0.09), d / 2 + 0.0062], [Math.min(0.16, w * 0.58), tall * 0.035, 0.0006], 0); },
      skirt(k, { w, d, h }) { if (h < 1) return; k.box("top", [0, 0, d / 2 + 0.006], [w + 0.024, 0.08, 0.012], 0.002); for (const s of [-1, 1]) k.box("top", [s * (w / 2 + 0.006), 0, 0], [0.012, 0.08, d], 0.002); },
      corner(k, { w, d, h }) { for (const s of [-1, 1]) { k.box("metal", [s * (w / 2 - 0.009), 0, d / 2 + 0.0008], [0.02, h, 0.0016], 0.0004); k.box("metal", [s * (w / 2 + 0.0008), 0, d / 2 - 0.009], [0.0016, h,
        0.02], 0.0004); } },
    },
    ":curve": { skirt(k, { w, d }, { depth = 0.4 }) { const at = (t, off) => { const a = (t - 0.5) * Math.PI * 0.9; return [Math.sin(a) * (w / 2 / Math.sin(Math.PI * 0.45) + off),
      Math.cos(a) * (depth + off) - depth / 2]; }; for (const s of [-1, 1]) k.sheet("top", [0, 0, 0], (u, v) => { const q = s > 0 ? v : 1 - v; const [out, y] = u < 0.6 ? [0.012,
        (u / 0.6) * 0.08] : [0.012 * (1 - (u - 0.6) / 0.4), 0.08]; const [x, z] = at(q, s * (d / 2 + out)); return [x, y, z]; }, 10, 48, [0.1, w * 1.3]); } },
  },
};
