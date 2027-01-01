/** Дополнения к моделям: детали, которые пользователь включает поверх основного исполнения. Имя функции — ключ настройки. */
import { ellipse } from "../geometry.js";
import { run } from "./carcass.js";
import { HOBBY } from "./extras-hobby.js";
import { SMALL } from "./extras-small.js";
import { SOFT } from "./extras-soft.js";

const Z = { turn: [90, 0, 0] };
const X = { turn: [0, 0, -90] };
const ring = (k, slot, at, a, b, r, more = {}) => k.tube(slot, ellipse(a, b, 56).map(([x, y]) => [at[0] + x, at[1] + y, at[2]]), r, { closed: true, sides: 10, ...more });
/** Полотенце, перекинутое через перекладину вдоль x. */
const towel = (k, [x, y, z], wide, long) => k.sheet("accent", [x, y, z], (u, v) => { const a = u * 2 - 1; return [(v - 0.5) * wide, 0.007 - Math.abs(a) * long * (a > 0 ? 1 : 0.7), Math.sign(a) * Math.min(0.012,
  Math.abs(a) * 0.14) + 0.003 * Math.sin(v * 14) * Math.abs(a)]; }, 24, 20, [long * 2, wide]);

const BATH = {
  toilet: {
    /** Гигиенический душ: держатель, лейка, шланг. */
    hygienic(k, { w, d }) {
      const [x, z] = [w / 2 + 0.16, -d / 2];
      k.lathe("metal", [x, 0.72, z], [[0, 0], [0.027, 0], [0.027, 0.006], [0.016, 0.012], [0.016, 0.04], [0, 0.04]], { ...Z, sides: 40 });
      k.cyl("metal", [x, 0.7, z + 0.034], 0.011, 0.12, { sides: 28, bevel: 0.002 });
      k.lathe("metal", [x, 0.81, z + 0.034], [[0, 0], [0.012, 0], [0.021, 0.02], [0.021, 0.032], [0, 0.034]], { sides: 36, turn: [28, 0, 0] });
      k.curve("steel", [[x, 0.7, z + 0.034], [x + 0.01, 0.46, z + 0.06], [x - 0.07, 0.34, z + 0.07], [x - 0.12, 0.5, z + 0.05], [x - 0.12, 0.6, z + 0.03]], 0.0065, { sides: 14 });
      k.lathe("metal", [x - 0.12, 0.6, z], [[0, 0], [0.024, 0], [0.024, 0.005], [0.013, 0.01], [0.013, 0.036], [0, 0.036]], { ...Z, sides: 36 });
    },
    paper(k, { w, d }) {
      const [x, z] = [-w / 2 - 0.14, -d / 2];
      k.lathe("metal", [x - 0.07, 0.74, z], [[0, 0], [0.022, 0], [0.022, 0.006], [0, 0.007]], { ...Z, sides: 36 });
      k.pipe("metal", [[x - 0.07, 0.74, z + 0.004], [x - 0.07, 0.74, z + 0.075], [x + 0.07, 0.74, z + 0.075]], 0.006, 0.014, { sides: 16 });
      k.lathe("paper", [x - 0.052, 0.722, z + 0.075], [[0.02, 0], [0.052, 0.0006], [0.052, 0.097], [0.02, 0.098], [0.02, 0]], { ...X, sides: 60 });
      k.sheet("paper", [x - 0.003, 0.722, z + 0.127], (u, v) => [(v - 0.5) * 0.097, -u * 0.09, 0.0004 + 0.003 * Math.sin(u * 2)], 8, 2, [0.1, 0.1]);
    },
    brush(k, { w, d }) {
      k.at([w / 2 + 0.12, 0, -d / 2 + 0.09], () => { k.lathe("metal", [0, 0, 0], [[0, 0], [0.045, 0], [0.046, 0.004], [0.046, 0.11], [0.043, 0.11], [0.043, 0.006], [0, 0.005]], { sides: 48 }); k.cyl("dark", [0,
        0.09, 0], 0.041, 0.006, { sides: 36 }); k.cyl("metal", [0, 0.095, 0], 0.006, 0.28, { sides: 20 }); k.ball("metal", [0, 0.38, 0], [0.011, 0.011, 0.011], { sides: 24 }); });
    },
    /** Чехол надет на крышку; когда её поднимают, его снимают. */
    cover(k, { w, d }) { k.moves({ kind: "away" }, [0, 0, 0], () => k.slab("accent", [0, 0.426, d * 0.1], ellipse(w * 0.5, d * 0.32, 72), 0.022, { r: 0.01, steps: 5 })); },
  },
  basin: {
    towel(k, { w, d, h }) {
      k.pipe("metal", [[-w * 0.36, h - 0.055, d / 2 - 0.012], [-w * 0.36, h - 0.055, d / 2 + 0.045], [w * 0.36, h - 0.055, d / 2 + 0.045], [w * 0.36, h - 0.055, d / 2 - 0.012]], 0.0065, 0.014, { sides: 18 });
      towel(k, [w * 0.12, h - 0.05, d / 2 + 0.045], w * 0.4, 0.3);
    },
    soap(k, { w, d, h }) {
      k.at([w * 0.38, h - 0.001, -d * 0.36], () => { k.lathe("accent", [0, 0, 0], [[0, 0], [0.032, 0], [0.034, 0.006], [0.034, 0.1], [0.02, 0.115], [0.012, 0.12], [0, 0.12]], { sides: 48 }); k.cyl("metal", [0,
        0.119, 0], 0.0125, 0.012, { sides: 28 }); k.cyl("metal", [0, 0.13, 0], 0.0045, 0.022, { sides: 16 }); k.pipe("metal", [[0, 0.15, 0], [0, 0.156, 0.02], [0, 0.148, 0.045]], 0.005, 0.01, { sides: 16 }); });
    },
    cups(k, { w, d, h }) {
      k.at([-w * 0.38, h - 0.001, -d * 0.36], () => { k.lathe("clearware", [0, 0, 0], [[0, 0], [0.03, 0], [0.034, 0.09], [0.0325, 0.09], [0.0285, 0.004], [0, 0.004]], { sides: 48 }); for (const [s,
        slot] of [[-1, "accent"], [1, "metal"]]) k.at([s * 0.01, 0.004, 0], () => { k.box(slot, [0, 0, 0], [0.008, 0.16, 0.006], 0.0028, { steps: 3 }); k.box("ivory", [0, 0.145, 0.007], [0.01, 0.026, 0.011],
          0.002); }, { rz: -s * 12 }); });
    },
  },
  bathtub: {
    rests(k, { w, d, h }) { for (const s of [-1, 1]) k.pipe("metal", [[w * 0.02 - 0.12, h - 0.006, s * (d / 2 - 0.028)], [w * 0.02 - 0.12, h + 0.045, s * (d / 2 - 0.028)], [w * 0.02 + 0.12, h + 0.045,
      s * (d / 2 - 0.028)], [w * 0.02 + 0.12, h - 0.006, s * (d / 2 - 0.028)]], 0.0095, 0.02, { sides: 20 }); },
    tray(k, { w, d, h }) {
      for (let i = 0; i < 6; i++) k.box("legs", [-w * 0.05 + i * 0.034, h, 0], [0.027, 0.014, d + 0.02], 0.003, { grain: "z" });
      for (const s of [-1, 1]) k.box("legs", [-w * 0.05 + 0.085, h - 0.001, s * (d / 2 - 0.02)], [0.2, 0.004, 0.02], 0.001);
      k.lathe("wax", [-w * 0.05 + 0.03, h + 0.013, d * 0.2], [[0, 0], [0.032, 0], [0.032, 0.05], [0.026, 0.05], [0, 0.046]], { sides: 36 });
      k.box("accent", [-w * 0.05 + 0.09, h + 0.013, -d * 0.16], [0.13, 0.022, 0.19], 0.003); k.box("paper", [-w * 0.05 + 0.094, h + 0.017, -d * 0.16], [0.126, 0.014, 0.184], 0.001);
    },
    pillow(k, { w, h }) { k.press([1, 0, 0], () => k.cushion("accent", [w / 2 - 0.2, h - 0.055, 0], [0.07, 0.17, 0.3], { r: 0.032, puff: [0.012, 0.006, 0.006], turn: [0, 0, -24] }), 0.25); },
    jets(k, { w, d, h }, p) { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.at([(i - 1.5) * w * 0.13, h * 0.5, s * d * (p.kind ? 0.37 * (1 - (Math.abs(i - 1.5) * 0.325) ** 2.6) ** 0.385 : 0.36)],
      () => { k.cyl("metal", [0, 0, -0.035], 0.021, 0.039,
      { ...Z, sides: 36,
      bevel: 0.003 }); k.cyl("dark", [0, 0, 0.0036], 0.009, 0.001, { ...Z, sides: 24 }); }, { ry: s > 0 ? 180 : 0 }); },
  },
  drainlinear: {
    frame(k, { w, d, h }) { for (const s of [-1, 1]) { k.box("metal", [0, 0, s * (d / 2 + 0.008)], [w + 0.032, h + 0.0012, 0.016], 0.0005); k.box("metal", [s * (w / 2 + 0.008), 0, 0], [0.016, h + 0.0012, d],
      0.0005); } },
    key(k, { w, d, h }) { k.moves({ kind: "slide", shift: [0, 0.09, 0.05] }, [w * 0.3, h, 0], () => { k.box("steel", [0, 0.0015, 0], [0.03, 0.002, d * 0.5], 0.0006); ring(k, "steel", [0, 0.018, 0], 0.016, 0.016,
      0.0017); }); },
    trap(k, { w, d }) { k.cyl("plate", [0, -0.001, 0], Math.min(w, d) * 0.34, 0.002, { sides: 40 }); k.inside(() => k.cyl("mesh", [0, 0.013, 0], Math.min(0.03, d * 0.34), 0.0008, { sides: 36 })); },
  },
};
const COOL = {
  stove: {
    rail(k, { w, d, h }) { k.pipe("metal", [[-w * 0.44, h - 0.05, d / 2 - 0.004], [-w * 0.44, h - 0.05, d / 2 + 0.05], [w * 0.44, h - 0.05, d / 2 + 0.05], [w * 0.44, h - 0.05, d / 2 - 0.004]], 0.008, 0.014, {
      sides: 20 }); },
    towel(k, { w, d, h }, p) {
      // Полотенце висит на рейлинге, а без него — на ручке духовки.
      const face = h - 0.25; // высота лицевой стороны духовки с панелью
      const door = face - Math.min(0.1, face * 0.2) - 0.004;
      const grip = { round: [0.23 + door * 0.89 + 0.003, 0.036], flat: [0.23 + door * 0.88 + 0.015, 0.0325] }[p.grip ?? "round"];
      const [y, z] = p.rail || !grip ? [h - 0.045, 0.05] : grip;
      if (!p.rail && !grip) k.pipe("metal", [[w * 0.16 - w * 0.2, y - 0.005, d / 2 - 0.004], [w * 0.16 - w * 0.2, y - 0.005, d / 2 + 0.05], [w * 0.36, y - 0.005, d / 2 + 0.05], [w * 0.36, y - 0.005,
        d / 2 - 0.004]], 0.006, 0.012, { sides: 18 });
      // Когда открывают дверцу, полотенце снимают.
      k.moves({ kind: "away", group: "ovendoor" }, [0, 0, 0], () => towel(k, [w * 0.16, y, d / 2 + z], w * 0.36, 0.34));
    },
    pans(k, { w, d, h }, p) {
      const y = p.gas ? h + 0.0315 : h - 0.002;
      // Сковорода и кастрюля стоят на конфорках: у двухконфорочной плиты они по центру.
      const at = (p.n ?? 4) < 3 ? 0 : w * 0.23;
      k.at([-at, y, -d * 0.21], () => { k.lathe("metal", [0, 0, 0], [[0, 0], [0.09, 0], [0.094, 0.006], [0.094, 0.12], [0.097, 0.123], [0.091, 0.122], [0.09, 0.008], [0, 0.006]], {
        sides: 64 }); for (const s of [-1, 1]) k.pipe("metal", [[s * 0.092, 0.095, -0.03], [s * 0.125, 0.095, -0.03], [s * 0.125, 0.095, 0.03], [s * 0.092, 0.095, 0.03]], 0.0045, 0.012); k.lathe("metal", [0,
          0.122, 0], [[0, 0.018], [0.05, 0.014], [0.094, 0.001], [0.096, 0], [0, 0]], { sides: 64, smooth: 2 }); k.ball("dark", [0, 0.148, 0], [0.013, 0.01, 0.013], { sides: 28 }); });
      k.at([at, y, d * 0.21], () => { k.lathe("iron", [0, 0, 0], [[0, 0], [0.085, 0], [0.115, 0.036], [0.112, 0.037], [0.083, 0.004], [0, 0.004]], { sides: 64 }); k.box("legs", [0, 0.026, 0.19], [0.024,
        0.014, 0.17], 0.006, { grain: "z", steps: 3 }); });
    },
  },
  hood: {
    rail(k, { w, d }) { k.pipe("metal", [[-w * 0.46, 0.018, d / 2 - 0.004], [-w * 0.46, 0.018, d / 2 + 0.03], [w * 0.46, 0.018, d / 2 + 0.03], [w * 0.46, 0.018, d / 2 - 0.004]], 0.006, 0.014, {
      sides: 18 }); for (const x of [-0.2, -0.08, 0.05]) { k.curve("metal", [[x, 0.024, d / 2 + 0.03], [x, 0.012, d / 2 + 0.037], [x, -0.02, d / 2 + 0.032], [x, -0.03, d / 2 + 0.045]], 0.0022, {
        sides: 10 }); k.box("metal", [x, -0.24, d / 2 + 0.042], [0.018, 0.215, 0.004], 0.0015); k.slab("metal", [x, -0.27, d / 2 + 0.04], ellipse(0.034, 0.045, 36), 0.004, { ...Z, r: 0.0015 }); } },
    shelf(k, { w, d, h }) { k.box("glass", [0, h * 0.55, -d * 0.12], [w * 0.96, 0.006, d * 0.7], 0.001); for (const s of [-1, 1]) { k.lathe("accent", [s * w * 0.32, h * 0.55 + 0.006, -d * 0.08], [[0, 0], [0.034,
      0], [0.036, 0.09], [0.03, 0.1], [0, 0.102]], { sides: 40 }); k.lathe("legs", [s * w * 0.32, h * 0.55 + 0.106, -d * 0.08], [[0, 0], [0.034, 0], [0.034, 0.012], [0, 0.014]], { sides: 40 }); } },
  },
  washer: {
    soap(k, { w, d, h }) { k.at([-w * 0.28, h, -d * 0.16], () => { k.box("accent", [0, 0, 0], [0.15, 0.24, 0.085], 0.022, { steps: 5 }); k.cyl("plate", [0.035, 0.238, 0], 0.028, 0.04, { sides: 36,
      bevel: 0.004 }); k.box("plate", [0, 0.07, 0.0425], [0.1, 0.09, 0.0012], 0.0004); }); },
    towels(k, { w, d, h }) { for (let i = 0; i < 4; i++) k.cushion("accent", [w * 0.18, h + i * 0.046, -d * 0.08], [0.27, 0.048, 0.3], { r: 0.021, puff: [0.004, 0.004, 0.004], wrinkle: 0.003 }); },
    hoses(k, { w, d, h }) { for (const [x, slot] of [[-0.12, "pipegrey"], [0.02, "pipeblue"]]) k.curve(slot, [[x, h * 0.86, -d / 2 + 0.002], [x, h * 0.85, -d / 2 - 0.03], [x - 0.03, h * 0.5, -d / 2 - 0.035],
      [x - 0.02, h * 0.2, -d / 2 - 0.03], [x, h * 0.2, -d / 2 + 0.002]], 0.011, { sides: 16 }); k.curve("cord", [[w * 0.3, h * 0.8, -d / 2 + 0.002], [w * 0.32, h * 0.6, -d / 2 - 0.03], [w * 0.4, h * 0.3,
        -d / 2 - 0.03], [w * 0.44, 0.005, -d / 2 - 0.03]], 0.0042, { sides: 10 }); },
    pads(k, { w, d }) { for (const x of [-1, 1]) for (const z of [-1, 1]) k.lathe("rubber", [x * (w / 2 - 0.06), 0, z * (d / 2 - 0.06)], [[0, 0], [0.034, 0], [0.034, 0.006], [0.024, 0.014], [0, 0.014]], {
      sides: 36 }); },
  },
  conditioner: {
    pipes(k, { w, h, d }) { k.box("plate", [w / 2 + 0.028, h * 0.2, -d / 2 + 0.03], [0.07, 0.06, 0.06], 0.003); k.box("plate", [w / 2 + 0.35, h * 0.2, -d / 2 + 0.03], [0.6, 0.06, 0.056],
      0.004); for (const x of [0.2, 0.5]) k.box("plate", [w / 2 + x, h * 0.2 - 0.002, -d / 2 + 0.031], [0.03, 0.064, 0.06], 0.003); },
    ribbons(k, { w, d }) { for (let i = 0; i < 5; i++) k.moves(run({ kind: "turn", axis: "x", angle: -24 }), [-w * 0.3 + i * w * 0.15, 0.03, d / 2 - 0.02], () => k.sheet(i % 2 ? "accent" : "pipeblue", [0, 0, 0],
      (u, v) => [(v - 0.5) * 0.008, -0.16 * u, 0.012 * Math.sin(u * 5)], 14, 1, [0.2, 0.01])); },
    remote(k, { w, d, h }) { k.at([-w / 2 - 0.14, h * 0.1, -d / 2], () => { k.box("plate", [0, 0, 0.012], [0.056, 0.07, 0.024], 0.004); k.box("ceramic", [0, 0.02, 0.014], [0.046, 0.13, 0.016], 0.006, {
      steps: 3 }); k.box("screen", [0, 0.1, 0.0222], [0.034, 0.036, 0.0006], 0); }); },
    brackets(k, { w, d, z }) {
      if (!(z > SKID)) return [-1, 1].forEach((s) => { k.box("metal", [s * w * 0.32, 0.085, 0], [0.04, 0.0155, d + 0.06], 0.002); for (const q of [-1, 1]) { k.box("metal", [s * w * 0.32, 0.004, q * (d / 2 - 0.02)],
        [0.034, 0.083, 0.034], 0.002); k.box("rubber", [s * w * 0.32, 0, q * (d / 2 - 0.02)], [0.06, 0.006, 0.06], 0.002); } });
      for (const s of [-1, 1]) { k.box("metal", [s * w * 0.32, -0.03, -0.02], [0.035, 0.03, d + 0.1], 0.002); k.box("metal", [s * w * 0.32, -0.32, -d / 2 - 0.066], [0.035, 0.32, 0.008],
      0.001); k.tube("metal", [[s * w * 0.32, -0.29, -d / 2 - 0.06], [s * w * 0.32, -0.02, d * 0.3]], 0.011, { sides: 14 }); } return k; },
    roof(k, { w, h, d }) { k.at([0, h + 0.05, 0.02], () => k.box("metal", [0, 0, 0], [w + 0.12, 0.003, d + 0.18], 0.001), { rx: 9 }); for (const s of [-1, 1]) k.box("metal", [s * w * 0.46, h - 0.004, -d * 0.3],
      [0.03, 0.092, 0.006], 0.001); for (const s of [-1, 1]) k.box("metal", [s * w * 0.46, h - 0.004, d * 0.34], [0.03, 0.044, 0.006], 0.001); },
    grid(k, { w, h, d }) { for (let i = 0; i <= 9; i++) k.tube("metal", [[-w / 2 - 0.02 + ((w + 0.04) * i) / 9, 0.02, d / 2 + 0.06], [-w / 2 - 0.02 + ((w + 0.04) * i) / 9, h, d / 2 + 0.06]], 0.005, {
      sides: 10 }); for (const y of [0.02, h]) { k.tube("metal", [[-w / 2 - 0.02, y, d / 2 + 0.06], [w / 2 + 0.02, y, d / 2 + 0.06]], 0.007, { sides: 12 }); for (const s of [-1, 1]) k.tube("metal",
        [[s * (w / 2 + 0.02), y, d / 2 + 0.06], [s * (w / 2 - 0.02), y === h ? h - 0.03 : 0.06, d / 2 - 0.02]], 0.006, { sides: 12 }); } },
  },
};
const SCREENS = {
  monitor: {
    lamp(k, { w, h }, p) { k.at([0, 0, p.wide ? -0.036 : 0], () => { k.box("metal", [0, h - 0.002, 0.03], [w * 0.64, 0.014, 0.024], 0.006, { steps: 3 }); k.box("glow", [0, h - 0.0042, 0.034], [w * 0.6, 0.003,
      0.012], 0.0008); k.box("metal", [0, h - 0.06,
      -0.008], [0.05, 0.07, 0.022], 0.006); k.light([0, h - 0.02, 0.1], { power: 320, kelvin: 4000, down: true }); }); },
    camera(k, { h }, p) { k.at([0, 0, p.wide ? -0.044 : 0], () => { k.box("dark", [0, h - 0.002, 0.006], [0.09, 0.028, 0.03], 0.012, { steps: 4 }); k.cyl("blackglass", [0, h + 0.012, 0.021], 0.009, 0.003, {
      ...Z, sides: 28 }); k.cyl("glowblue", [0.026,
      h + 0.012, 0.0212], 0.0016, 0.001, { ...Z, sides: 12 }); }); },
    keys(k, { w, d }) { k.at([-0.04, 0, d / 2 + 0.12], () => { k.box("dark", [0, 0, 0], [0.42, 0.014, 0.13], 0.005, { steps: 3 }); for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) k.box("print",
      [-0.194 + c * 0.0277, 0.0138, -0.046 + r * 0.0232], [0.0235, 0.004, 0.0192], 0.0012); }); k.at([w * 0.5 - 0.02, 0, d / 2 + 0.12], () => { k.ball("dark", [0, 0, 0], [0.031, 0.036, 0.056], { sides: 40,
        from: 0.5 }); k.box("rubber", [0, 0.031, -0.026], [0.005, 0.007, 0.016], 0.002); }); },
    notes(k, { w, h }, p) { const y = h - w / (p.wide ? 2.3 : 1.72); for (const [s, slot] of [[-1, "uiamber"], [1, "accent"]]) k.at([s * w * 0.44, y - 0.035, p.wide ? 0.0125 : 0.0235],
      () => k.sheet(slot === "accent" ? "accent" : "wax", [0, 0, 0],
      (u, v) => [(v - 0.5) * 0.07, 0.05 - u * 0.07, 0.007 * u * u], 6, 1, [0.07, 0.07]), { ry: p.wide ? -s * 15 : 0 }); },
  },
  pc: {
    headset(k, { w, h, d }) { k.at([0, h, d * 0.1], () => { k.tube("dark", Array.from({ length: 29 }, (_, i) => { const a = (i / 28) * Math.PI; return [Math.cos(a) * (w * 0.5 - 0.006), 0.03 + Math.sin(a) * 0.09,
      0]; }), 0.009, { sides: 16 }); for (const s of [-1, 1]) { k.cyl("accent", [s * (w * 0.5 - 0.03), 0.042, 0], 0.041, 0.034, { ...X, sides: 40, bevel: 0.01 }); k.lathe("dark", [s * (w * 0.5 - 0.03), 0.042,
        0], [[0.012, 0], [0.042, 0], [0.043, 0.012], [0.026, 0.014]], { turn: [0, 0, s > 0 ? 90 : -90], sides: 40 }); } }); },
    cables(k, { h, d }) { for (const [x, y, slot] of [[-0.05, 0.7, "cord"], [-0.02, 0.62, "pipeblue"], [0.02, 0.55, "cord"], [0.05, 0.14, "cord"]]) k.curve(slot, [[x, h * y, -d / 2 + 0.002], [x, h * y,
      -d / 2 - 0.04], [x * 1.4, h * y * 0.4, -d / 2 - 0.06], [x * 1.8, 0.005, -d / 2 - 0.08]], 0.0035, { sides: 10 }); },
    wheels(k, { w, d }) { k.box("metal", [0, -0.001, 0], [w + 0.04, 0.014, d * 0.94], 0.004); for (const s of [-1, 1]) for (const z of [-1, 1]) k.box("metal", [s * (w / 2 + 0.012), 0.01, z * d * 0.3], [0.006,
      0.05, 0.05], 0.002); },
    strip(k, { w, d, h }) { k.box("glowblue", [0, 0.03, d / 2 + 0.0002], [w * 0.7, 0.004, 0.002], 0.0004); k.box("glowblue", [0, h - 0.034, d / 2 + 0.0002], [w * 0.7, 0.004, 0.002], 0.0004); },
  },
  console_: {
    wall(k, { w, h, d }) { k.box("metal", [0, -0.012, -d / 2 + 0.01], [w * 0.6, h * 0.5 + 0.012, 0.004], 0.001); k.box("metal", [0, -0.004, 0], [w * 0.5, 0.004, d], 0.001); },
    cords(k, { w, d, h }) { for (let i = 0; i < 4; i++) k.curve(i ? "cord" : "pipeblue", [[(i - 1.5) * w * 0.13, h * 0.09, -d / 2 + 0.003], [(i - 1.5) * w * 0.13, h * 0.08, -d / 2 - 0.03], [(i - 1.5) * w * 0.05,
      0.004, -d / 2 - 0.08], [0.02 * i, 0.004, -d / 2 - 0.14]], 0.0027, { sides: 10 }); },
  },
  vanity: {
    bulbs(k, { w, h, d }, p) { const y = Math.min(0.77, h); const tall = h >= 1 && p.mirror !== false; const r = tall ? Math.min(w * 0.3, (h - y) / 2) : 0.2; if (!tall) k.at([0, y + r + 0.02, -d / 2 + 0.05],
      () => { k.cyl("mirror", [0,
      0, 0.004], r - 0.008, 0.004, { ...Z, sides: 96 }); ring(k, "metal", [0, 0, 0], r, r, 0.009); k.box("metal", [0, -r - 0.02, 0], [0.12, 0.02, 0.06], 0.003); }); k.at([0, y + r + (tall ? 0.01 : 0.02),
        -d / 2 + 0.05], () => { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.314; k.ball("glow", [Math.cos(a) * r, Math.sin(a) * r, 0.022], [0.018, 0.018, 0.018], {
          sides: 24 }); } }); k.light([0, y + r, 0.1], { power: 900, kelvin: 3500 }); },
    beauty(k, { w, h, d }) { const y = Math.min(0.77, h); [["accent", 0.026, 0.07], ["glass", 0.022, 0.1], ["metal", 0.012, 0.075], ["wax", 0.03, 0.045]].forEach(([slot, r, tall], i) => {
      k.lathe(slot === "glass" ? "clearware" : slot, [w * (0.24 + i * 0.06), y, -d * (0.2 - (i % 2) * 0.14)], [[0, 0], [r, 0], [r, tall * 0.7], [r * 0.6, tall * 0.78], [r * 0.6, tall], [0, tall]], {
        sides: 36 }); }); k.lathe("accent", [-w * 0.32, y, -d * 0.12], [[0, 0], [0.034, 0], [0.036, 0.09], [0.033, 0.09], [0.031, 0.006], [0, 0.005]], { sides: 40 }); for (let i = 0; i < 5; i++) k.at([-w * 0.32,
          y + 0.006, -d * 0.12], () => { k.tube("legs", [[0, 0, 0], [0, 0.13, 0]], 0.003, { sides: 10 }); k.ball("bark", [0, 0.142, 0], [0.007, 0.016, 0.007], { sides: 16 }); }, { rx: (i % 3) * 7 - 7,
            rz: (i - 2) * 7 }); },
    pouf(k, { d }) { k.at([0, 0, d / 2 + 0.24], () => { k.cushion("accent", [0, 0.32, 0], [0.42, 0.13, 0.34], { r: 0.045, puff: [0.004, 0.012, 0.004] }); k.box("legs", [0, 0.3, 0], [0.39, 0.024, 0.31],
      0.003); k.legs(0.38, 0.3, (x, z) => k.tube("legs", [[x * 0.012, 0, z * 0.012], [0, 0.302, 0]], 0.013, { sides: 20 }), 0.03); }); },
  },
};
const PIPING = {
  grille: {
    screws(k, { w, h, d }, p) {
      if (p.face === "disc") { const r = Math.min(w, h) * 0.46; return [45, 135, 225, 315].forEach((a) => k.cyl("steel", [Math.cos((a * Math.PI) / 180) * r, h / 2 + Math.sin((a * Math.PI) / 180) * r, -d / 2 + 0.006],
        0.0034, 0.0024, { ...Z, sides: 18 })); }
      for (const x of [-1, 1]) for (const y of [0.008, h - 0.008]) k.cyl("steel", [x * (w / 2 - 0.008), y, d / 2 - 0.0004], 0.0034, 0.0014, { ...Z, sides: 18 }); return k; },
    slider(k, { d }) { k.moves({ kind: "slide", shift: [0.018, 0, 0] }, [-0.01, 0.0035, d / 2 - 0.0004], () => k.box("metal", [0, 0, 0.003], [0.02, 0.009, 0.007], 0.002)); },
  },
  fan: {
    cord(k, { w, h, d }) { k.tube("plate", [[w * 0.3, h * 0.04, -d / 2 + 0.013], [w * 0.3, -0.22, -d / 2 + 0.013]], 0.0011, { sides: 8 }); k.lathe("plate", [w * 0.3, -0.25, -d / 2 + 0.013], [[0, 0], [0.006, 0],
      [0.004, 0.032], [0, 0.034]], { sides: 24 }); },
    damper(k, { w, h, d }) { const r = Math.min(w, h) * 0.34; k.lathe("plate", [0, h / 2, -d / 2], [[r - 0.003, -0.07], [r, -0.07], [r, 0.004], [r - 0.003, 0.004]], { ...Z, sides: 56 }); k.sheet("mesh", [0,
      h / 2, -d / 2 - 0.064], (u, v) => [Math.cos(v * 6.283) * r * u, Math.sin(v * 6.283) * r * u, 0.002 * Math.sin(u * 3)], 4, 40, [r, 1]); },
    humidity(k, { w, h, d }) { k.box("screen", [-w * 0.3, h * 0.04, -d / 2 + 0.0156], [w * 0.2, h * 0.07, 0.0012], 0.0003); },
  },
  duct: {
    wrap(k, { w, h, d }, p) { const g = 0.016; if (p.face === "rect") k.box("insulation", [0, -g, 0], [w * 0.52, h + g * 2, d + g * 2], 0.008, { steps: 3 }); else k.tube("insulation", [[-w * 0.26, h / 2, 0],
      [w * 0.26, h / 2, 0]], Math.min(d, h) / 2 + g, { sides: 48 }); },
    outlet(k, { w, d }) { k.box("main", [w * 0.3, -0.05, 0], [0.16, 0.07, Math.min(0.13, d)], 0.002); k.box("plate", [w * 0.3, -0.056, 0], [0.19, 0.007, Math.min(0.16, d + 0.03)],
      0.002); for (let i = 0; i < 7; i++) k.box("dark", [w * 0.3 - 0.063 + i * 0.021, -0.0566, 0], [0.008, 0.001, Math.min(0.12, d)], 0); },
  },
  siphon: {
    overflow(k, { h }) { k.pipe("plate", [[0, h * 0.8, 0.02], [0, h * 0.8, 0.05], [0, h + 0.06, 0.05]], 0.011, 0.02, { sides: 22 }); k.lathe("metal", [0, h + 0.06, 0.036], [[0, 0], [0.02, 0], [0.022, 0.026], [0,
      0.028]], { ...Z, sides: 36 }); },
    washing(k, { w, h }) { k.pipe("pipegrey", [[-0.014, h * 0.7, 0], [-w * 0.24, h * 0.76, 0], [-w * 0.42, h * 0.66, 0]], 0.0115, 0.02, { sides: 20 }); for (let i = 0; i < 6; i++) k.lathe("pipegrey",
      [-w * 0.26 - i * 0.006, h * 0.755 - i * 0.0036, 0], [[0.0115, 0], [0.0135, 0.0014], [0.0115, 0.0028]], { ...X, sides: 24 }); },
    hatch(k, { h }, p) { if (p.face === "pipe") return; k.lathe("metal", [0, h * 0.045, 0], [[0, 0], [0.012, 0], [0.03, 0.004], [0.034, h * 0.05], [0, h * 0.05]], { sides: 40 }); },
  },
  watermeter: {
    pulse(k, { w, h, d }) { k.box("print", [w * 0.18, h * 0.44 + 0.018, -d / 2 + 0.062], [0.03, 0.024, 0.02], 0.004); k.curve("cord", [[w * 0.18, h * 0.44 + 0.04, -d / 2 + 0.062], [w * 0.2, h * 0.44 + 0.07,
      -d / 2 + 0.055], [w * 0.42, h * 0.44 + 0.085, -d / 2 + 0.02]], 0.0018, { sides: 8 }); },
    seal(k, { w, h, d }) { const y = h * 0.44; k.curve("copper", [[-w * 0.44, y + 0.015, -d / 2 + 0.046], [-w * 0.46, y + 0.036, -d / 2 + 0.054], [-w * 0.34, y + 0.032, -d / 2 + 0.055], [-w * 0.42, y + 0.014,
      -d / 2 + 0.05]], 0.0007, { sides: 6 }); k.cyl("pipered", [-w * 0.42, y + 0.032, -d / 2 + 0.051], 0.0065, 0.005, { ...Z, sides: 24 }); },
    taps(k, { w, h, d }) { const y = h * 0.44; k.at([-w / 2 - 0.028, y, -d / 2 + 0.04], () => { k.cyl("metal", [-0.028, 0, 0], 0.0165, 0.056, { ...X, sides: 32, bevel: 0.003 }); k.cyl("metal", [0, 0.012, 0],
      0.006, 0.016, { sides: 20 }); k.box("pipered", [-0.012, 0.026, 0], [0.05, 0.005, 0.012], 0.002); }); k.at([w / 2 + 0.028, y, -d / 2 + 0.04], () => { k.cyl("metal", [-0.028, 0, 0], 0.0155, 0.056, { ...X,
        sides: 6 }); k.cyl("metal", [0.004, -0.032, 0], 0.013, 0.03, { sides: 24, bevel: 0.002 }); }); },
  },
};
/** Ниже этой отметки наружный блок стоит на полу: вместо кронштейнов под ним рама на лапах, м. */
const SKID = 0.32;
const ALL = {};
for (const group of [BATH, COOL, SCREENS, { pipework: PIPING }, HOBBY, SMALL, SOFT]) for (const [name, own] of Object.entries(group)) ALL[name] = { ...ALL[name], ...own };
/** Насколько подставка поднимает предмет, м. */
const STAND = 0.022;
const PEDESTALS = {
  round: (k, w, d) => k.cyl("legs", [0, 0, 0], Math.max(w, d) * 0.56, STAND, { sides: 72, bevel: 0.003 }),
  square: (k, w, d) => k.box("legs", [0, 0, 0], [w * 1.1, STAND, d * 1.12], 0.002),
  tiers: (k, w, d) => { k.box("legs", [0, 0, 0], [w * 1.2, STAND * 0.55, d * 1.22], 0.002); k.box("legs", [0, STAND * 0.54, 0], [w * 1.06, STAND * 0.46, d * 1.08], 0.002); },
};
/** Насколько поднять основу, чтобы колёса и подставка стояли на полу, а не уходили в него, м. Верх предмета остаётся на своей отметке. */
const RISE = {
  bathware: (p) => (p.kind === "hamper" && p.wheels ? 0.044 : 0),
  conditioner: (p, { z }) => (p.brackets && !(z > SKID) ? 0.1 : 0),
  crib: (p) => (p.wheels ? 0.026 : 0),
  changing: (p) => (p.wheels ? 0.03 : 0),
  coatrack: (p) => (p.kind === "rail" && p.wheels ? 0.026 : 0),
  terrace: (p) => (p.what === "chest" && p.wheels ? 0.028 : 0),
  digital: (p, { h }) => (p.kind === "headphones" && p.stand ? (h * 0.34) / 1.34 : 0),
};
/** Эти предметы стоят или лежат: ни одна их деталь не должна уходить в пол или столешницу. */
const STANDING = new Set(["fitness", "gym", "pet", "workshop", "digital", "cleaning", "decor", "everyday", "ornament"]);
/** Насколько может не дотягивать до опоры предмет, который стоит: зазор больше — он висит нарочно. */
const HOVER = { armchair: 0.03, coatrack: 0.03, treadmill: 0.06, outdoor: 0.02, gizmo: 0.02, gadget: 0.02, homeware: 0.02, plush: 0.03, tableware: 0.02, "bathware:soapdish": 0.02, "smallware:teaset": 0.02 };
const FLOOR_ONLY = new Set(["boiler", "conditioner"]);
/** Строит модель вместе с включёнными дополнениями. base — основа. */
export function withExtras(k, name, o, p, base) {
  const stand = PEDESTALS[p.stand];
  if (stand) stand(k, o.w, o.d);
  const under = (stand ? STAND - 0.0004 : 0) + (RISE[name]?.(p, o) ?? 0);
  if (under) k.at([0, under, 0], () => base({ ...o, h: Math.max(0.02, o.h - under) }));
  else base(o);
  if (name === "ornament" && p.kind === "wallart") k.lean(-o.d / 2).settle(0.12);
  else if (STANDING.has(name)) k.settle(0.12, name === "decor" ? 0.04 : 0.03);
  else if (FLOOR_ONLY.has(name) && !o.z) k.settle(0.4);
  else if (HOVER[name] ?? HOVER[`${name}:${p.kind ?? p.what}`]) k.settle(0, HOVER[name] ?? HOVER[`${name}:${p.kind ?? p.what}`]);
  const own = ALL[name];
  if (!own) return;
  const kind = p.kind ?? p.what;
  const byKind = name === "pipework" ? own[kind] : own[`:${kind}`];
  for (const [key, build] of Object.entries({ ...(name !== "pipework" && own), ...byKind })) if (typeof build === "function" && p[key]) build(k, o, p);
}
