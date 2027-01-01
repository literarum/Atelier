/** Дополнения к кухонным мелочам, приборам и уборке: коврики, шнуры, рамки, подвесы. Ключ «:вид» — только для этого вида модели. */
import { roundedRect } from "../geometry.js";
import { cable, pad, tag } from "./extras-kit.js";

const Z = { turn: [90, 0, 0] };
const mat = (k, o) => pad(k, o);
const cord = (k, o) => cable(k, o);
/** Прямоугольная рамка вокруг плоского предмета на стене. */
const wallFrame = (k, { w, h, d }, slot, t) => {
  for (const s of [-1, 1]) k.box(slot, [s * (w / 2 + t / 2), -t, -d / 2 + 0.008], [t, h + t * 2, 0.016], 0.002);
  for (const y of [-t, h]) k.box(slot, [0, y, -d / 2 + 0.008], [w, t, 0.016], 0.002);
};
/** Настенная табличка над предметом. */
const plate = (k, { h, d }, slot, y) => { k.box(slot, [0, h + y, -d / 2 + 0.002], [0.15, 0.15, 0.003], 0.001); k.box("ceramic", [0, h + y + 0.03, -d / 2 + 0.0038], [0.05, 0.075, 0.0008],
  0.0002); k.box("ceramic", [0, h + y + 0.112, -d / 2 + 0.0038], [0.025, 0.018, 0.0008], 0.0002); };
/** Полотенце или бельё на перекладине вдоль x. */
const hung = (k, slot, [x, y, z], wide, long) => k.sheet(slot, [x, y, z], (u, v) => { const a = u * 2 - 1; return [(v - 0.5) * wide, 0.006 - Math.abs(a) * long, Math.sign(a) * Math.min(0.012,
  Math.abs(a) * 0.12) + 0.004 * Math.sin(v * 13) * Math.abs(a)]; }, 28, 14, [wide, long * 2]);

export const SMALL = {
  conditioner: {
    ":cassette": { trim(k, { w, d }) { for (const s of [-1, 1]) { k.box("metal", [0, 0.004, s * (d / 2 + 0.012)], [w + 0.048, 0.012, 0.024], 0.002); k.box("metal", [s * (w / 2 + 0.012), 0.004, 0], [0.024, 0.012,
      d], 0.002); } } },
    ":floor": {
      hose(k, { h, d }) {
        const path = [[0, h * 0.68, -d / 2 + 0.01], [0, h * 0.7, -d / 2 - 0.12], [0.02, h * 0.95, -d / 2 - 0.2], [0.04, h * 1.35, -d / 2 - 0.22]];
        k.curve("plate", path, 0.062, { sides: 36, steps: 14 });
        for (let i = 0; i < 9; i++) k.lathe("plate", [0.024 + i * 0.002, h * (0.96 + i * 0.043), -d / 2 - 0.205], [[0.06, 0], [0.067, 0.006], [0.06, 0.012]], { sides: 36 });
      },
      mat,
    },
  },
  gizmo: {
    ":panel": { frame: (k, o) => wallFrame(k, o, "metal", 0.012) },
    ":station": { frame: (k, o) => wallFrame(k, o, "metal", 0.005) },
    ":smoke": { siren(k, { w, h }) { k.lathe("glowred", [0, 0, 0], [[w * 0.3, 0.0008], [w * 0.34, -0.0012], [w * 0.38, 0.0008]], { sides: 56 }); k.box("ceramic", [w * 0.7, h - 0.012, 0], [w * 0.36, 0.012, 0.03],
      0.003); } },
    ":nas": { cord, mat },
  },
  gadget: { ":waffle": { cord, mat }, ":steamer": { cord, mat }, ":grinder": { cord, mat }, ":scales": { mat } },
  smallware: {
    ":knifebar": { scissors(k, { w, h, d }) { k.at([w / 2 + 0.05, h * 0.5, -d / 2 + 0.012], () => { for (const s of [-1, 1]) { k.tube("accent", Array.from({ length: 25 }, (_,
      i) => [s * 0.017 + Math.cos((i / 24) * 6.2832) * 0.014, 0.02 + Math.sin((i / 24) * 6.2832) * 0.021, 0]), 0.0035, { closed: true, sides: 12 }); k.plate("steel", [s * 0.002, 0, s * 0.0012], [[-0.007, 0],
        [0.007, 0], [0.004 * s, -0.12]], 0.0016); } }); } },
    ":boards": { rack(k, { w, d }) { for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) k.pipe("metal", [[s * w * 0.36, 0.003, z * d - 0.012], [s * w * 0.36, 0.13, z * d - 0.012], [s * w * 0.36, 0.13,
      z * d + 0.012], [s * w * 0.36, 0.003, z * d + 0.012]], 0.0022, 0.01, { sides: 10 }); for (const s of [-1, 1]) k.tube("metal", [[s * w * 0.36, 0.003, -d * 0.62], [s * w * 0.36, 0.003, d * 0.62]], 0.0026, {
        sides: 10 }); } },
    ":fruit": { mat }, ":grater": { mat }, ":tray": { mat }, ":chess": { mat }, ":lego": { mat }, ":train": { mat }, ":blocksbin": { mat },
    ":towelhook": { shelf(k, { w, h, d }) { k.box("legs", [0, h + 0.03, 0], [w + 0.18, 0.02, Math.max(0.11, d)], 0.004, { grain: "x" }); for (const s of [-1, 1]) k.box("metal", [s * w * 0.4, h - 0.01,
      -d / 2 + 0.004], [0.014, 0.04, 0.008], 0.001); } },
    ":tissue": { mat },
    ":extinguisher": { sign: (k, o) => plate(k, o, "pipered", 0.12) },
    ":toolbox": { tag: (k, { h, d }, p) => tag(k, [0, h * (p.drawer ? 0.46 : 0.2), d / 2 + 0.002]) },
    ":drill": { mat },
    ":birdcage": {
      cover(k, { w, d, h }) { const [a, b] = [w / 2 + 0.012, d / 2 + 0.012]; k.sheet("accent", [0, 0, 0], (u, v) => { const t = v * Math.PI; const q = Math.min(1,
        u * 1.9); const wave = 1 + 0.02 * Math.sin(t * 14) * u; return [-Math.cos(t) * a * q * wave, h + 0.012 - Math.max(0, u - 0.42) * h * 1.2 - q * q * 0.02, -Math.sin(t) * b * q * wave]; }, 40, 72, [w, h]); },
      mat,
    },
  },
  terrace: {
    ":railbox": { drip(k, { w, d }) { k.box("metal", [0, -0.012, 0], [w * 0.96, 0.012, d * 0.86], 0.004); } },
    ":walltable": { cloth(k, { w, d, h }) { const cloth = [0, h - 0.018, -d / 2 + 0.02]; k.moves({ kind: "turn", axis: "x", angle: 90 }, cloth, () => { k.box("accent", [0, 0.0186, d / 2 - 0.02], [w * 0.42,
      0.0022, d * 0.99], 0.0008); });
      // Свес сползает со стола, когда его складывают, поэтому на сложенном его нет.
      k.moves({ kind: "away" }, [0, 0, 0], () => k.sheet("accent", [0, h + 0.002, d / 2 + 0.002], (u, v) => [(v - 0.5) * w * 0.42, -u * 0.17, 0.003 + 0.004 * Math.sin(v * 12) * u], 14, 24, [0.4, 0.2])); } },
  },
  trimwork: { ":threshold": { screws(k, { w, h }) { const n = Math.max(2, Math.round(w / 0.22)); for (let i = 0; i < n; i++) k.cyl("steel", [-w * 0.46 + (w * 0.92 * i) / (n - 1), h - 0.0006, 0], 0.0042, 0.001, {
    sides: 20, bevel: 0.0003 }); } } },
  cleaner: { ":canister": { mat }, ":washer": { cord, mat }, ":broom": { hook(k, { h, d }) { k.box("plate", [0, h * 0.86, -d / 2 - 0.004], [0.06, 0.05, 0.02], 0.006, { steps: 3 }); for (const s of [-1,
    1]) k.box("rubber", [s * 0.017, h * 0.868, -d / 2 + 0.018], [0.008, 0.032, 0.03], 0.003); } } },
  appliancebox: { ":vacuum": { cord, mat } },
  household: {
    ":ceilingdryer": { linen(k, { w, d }, p) { const n = p.n ?? 6; for (const [i, slot] of ["accent", "wax", "accent"].slice(0, n).entries()) { const rail = Math.max(0, n - 2 - i); k.moves({ kind: "slide",
      shift: [0, -0.75, 0], group: `rail${rail}` },
      [0, 0, -d * 0.44 + (rail * d * 0.88) / Math.max(1, n - 1)], () => hung(k, slot, [w * (-0.28 + i * 0.27), 0.0065, 0], w * 0.22, 0.3 + i * 0.05)); } } },
  },
  decor: {
    ":moss": { frame: (k, o) => wallFrame(k, o, "legs", 0.03) },
    ":bracketshelf": { lamp(k, { w, h, d }) { const y = h - 0.05; k.box("metal", [0, y, d * 0.3], [w * 0.8, 0.009, 0.018], 0.001); k.box("glow", [0, y - 0.0015, d * 0.3], [w * 0.78, 0.002, 0.012],
      0.0004); k.light([0, y - 0.02, d * 0.3], { power: 320, kelvin: 3000 }); } },
  },
  tableware: { ":shakers": { mat }, ":thermos": { cups(k, { w, d }) { for (const s of [0, 1]) k.at([w / 2 + 0.06 + s * 0.085, 0, s * d * 0.5], () => { k.lathe("metal", [0, 0, 0], [[0, 0], [0.028, 0], [0.036,
    0.066], [0.0345, 0.066], [0.0265, 0.003], [0, 0.003]], { sides: 48 }); }); } }, ":napkin": { mat } },
  everyday: {
    ":robe": { slippers(k, { d, z = 0.6 }) { for (const s of [-1, 1]) k.at([s * 0.065, -z, -d / 2 + 0.17], () => { k.slab("accent", [0, 0, 0], roundedRect(0.095, 0.27, 0.046, 12), 0.02, { r: 0.006 }); k.sheet("accent",
      [0, 0.018, 0.045], (u, v) => { const a = v * Math.PI; return [-Math.cos(a) * 0.046, Math.sin(a) * (0.036 + 0.012 * (1 - u)), (u - 0.5) * 0.12]; }, 10, 28, [0.12, 0.15]); }); } },
    ":skates": { guards(k, { w, d }) { for (const s of [-1, 1]) k.box("accent", [s * w * 0.27, -0.0005, 0], [0.014, 0.02, d * 0.96], 0.004, { steps: 3 }); } },
  },
  pipework: {
    elbow: { rosette(k, { w, h, d }) { k.lathe("metal", [w / 2 - 0.002, h - Math.min(0.03, d / 2), 0], [[d * 0.3, 0], [d * 0.95, 0], [d * 0.9, -0.007], [d * 0.3, -0.009]], { turn: [0, 0, -90], sides: 56 }); } },
    riser: { valve(k, { w, h, d }) { k.at([w * 0.28, h * 0.2, d * 0.1], () => { k.cyl("metal", [0, -0.03, 0], 0.026, 0.06, { sides: 36, bevel: 0.004 }); k.cyl("metal", [0, 0, 0.018], 0.007, 0.046, { ...Z,
      sides: 24 }); k.box("pipered", [0.026, -0.007, 0.05], [0.085, 0.015, 0.006], 0.003, { steps: 3 }); }); } },
  },
};
