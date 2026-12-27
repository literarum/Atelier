/** Хозяйственные вещи, музыка, камины. */

import { bin, hollow, run } from "./carcass.js";
import { fill } from "./stuff.js";

const TAU = Math.PI * 2;

/** Складная опора: верх опускается, перекрещенные ножки ложатся. Возвращается в рабочее положение при закрытии. */
function folding(k, tall, top, legs) {
  k.moves({ kind: "slide", shift: [0, -tall * 0.9, 0], group: "fold" }, [0, 0, 0], top);
  k.moves({ kind: "size", to: [1.08, 0.1, 1], group: "fold" }, [0, 0, 0], legs);
}
export function household(k, o, p) {
  const { w, d, h } = o;
  switch (p.kind) {
    case "ironing":
      // Доска складывается: ножницы опор сходятся, столешница опускается на них.
      folding(k, h - 0.033, () => {
        const outline = Array.from({ length: 72 }, (_, i) => {
          const a = (i / 72) * TAU;
          const x = Math.cos(a) * w * 0.5;
          return [x, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.76 * d * 0.5 * (x > 0 ? 1 - 0.6 * (x / (w / 2)) ** 2 : 1)];
        });
        k.slab("main", [0, h - 0.035, 0], outline, 0.035, { r: 0.014, steps: 5 });
      }, () => {
        for (const s of [-1, 1]) for (const z of [-1, 1]) k.tube("metal", [[-s * w * 0.32, 0.01, z * d * 0.38], [s * w * 0.26, h - 0.04, z * d * 0.2]], 0.0105);
        for (const s of [-1, 1]) k.tube("metal", [[s * w * 0.32, 0.01, -d * 0.4], [s * w * 0.32, 0.01, d * 0.4]], 0.0105);
      });
      break;
    case "dryer":
      folding(k, h * 0.92, () => {
        for (let i = 0; i < 11; i++)
          k.tube("metal", [[-w / 2, h * 0.92, -d * 0.44 + (i * d * 0.88) / 10], [w / 2, h * 0.92, -d * 0.44 + (i * d * 0.88) / 10]], 0.0024, { sides: 6 });
        k.pipe("metal", [[-w / 2, h * 0.92, -d / 2], [w / 2, h * 0.92, -d / 2], [w / 2, h * 0.92, d / 2], [-w / 2, h * 0.92, d / 2], [-w / 2, h * 0.92, -d / 2]], 0.0075, 0.03);
      }, () => {
        for (const z of [-1, 1])
          k.pipe("metal", [[-w * 0.22, h * 0.92, z * d * 0.48], [-w * 0.44, 0.01, z * d * 0.36], [w * 0.1, 0.01, z * d * 0.36], [w * 0.36, h * 0.92, z * d * 0.48]], 0.0085, 0.05);
      });
      break;
    case "ceilingdryer":
      // Рейки опускаются на шнурах по одной, чтобы развесить бельё.
      for (let i = 0; i < 6; i++) {
        const z = -d * 0.44 + (i * d * 0.88) / 5;
        k.moves({ kind: "slide", shift: [0, -0.75, 0], group: `rail${i}` }, [0, 0, z], () => k.tube("metal", [[-w / 2, 0, 0], [w / 2, 0, 0]], 0.0065));
        k.moves({ kind: "size", to: [1, (h + 0.75) / h, 1], group: `rail${i}` }, [0, h, z], () => {
          for (const s of [-1, 1]) k.tube("cord", [[s * w * 0.42, -h, 0], [s * w * 0.42, 0, 0]], 0.0011, { sides: 5 });
        });
      }
      for (const s of [-1, 1]) k.box("plate", [s * w * 0.42, h - 0.02, 0], [0.05, 0.02, d], 0.004);
      break;
    case "bin":
      k.lathe("main", [0, 0.01, 0], [[0, 0], [w * 0.46, 0], [w * 0.48, 0.006], [w * 0.49, h * 0.86], [w * 0.5, h * 0.87]], { sides: 64, sz: d / w });
      k.moves({ kind: "turn", axis: "x", angle: -82, group: "lid" }, [0, h * 0.885, -d * 0.48], () => k.lathe("main", [0, 0, d * 0.48], [[w * 0.5, 0], [w * 0.5, h * 0.03], [w * 0.36, h * 0.1], [0, h * 0.115]], {
        sides: 64, sz: d / w }));
      k.inside(() => k.lathe("dark", [0, 0.024, 0], [[0, 0], [w * 0.4, 0.004], [w * 0.44, h * 0.6], [w * 0.47, h * 0.86], [w * 0.492, h * 0.862]], { sides: 56, sz: d / w }));
      k.lathe("dark", [0, 0, 0], [[0, 0], [w * 0.49, 0], [w * 0.49, 0.02], [0, 0.02]], { sides: 64, sz: d / w });
      k.moves({ kind: "turn", axis: "x", angle: 12, group: "lid" }, [0, 0.018, d * 0.5], () => k.box("metal", [0, -0.006, 0.018], [0.09, 0.011, 0.05], 0.004));
      break;
    case "box":
      bin(k, "main", [0, 0, 0], [w, h * 0.84, d], 0.012);
      k.inside(() => fill(k, "clothes", { x: 0, y: 0.014, z: 0, w: w - 0.04, h: h * 0.8, d: d - 0.04 }));
      k.moves({ kind: "slide", shift: [0, 0.2, d * 0.5] }, [0, h * 0.83, 0], () => k.box("main", [0, 0, 0], [w + 0.006, h * 0.17, d + 0.006], 0.01, { steps: 4 }));
      for (const s of [-1, 1]) k.box("accent", [s * w * 0.503, h * 0.48, 0], [0.004, 0.022, 0.09], 0.0015);
      break;
    case "ladder":
      for (const s of [-1, 1]) {
        k.tube("metal", [[s * w * 0.46, 0, d / 2], [s * w * 0.36, h, 0]], 0.0145);
        k.tube("metal", [[s * w * 0.46, 0, -d / 2], [s * w * 0.36, h, -0.02]], 0.0125);
      }
      for (let i = 1; i <= Math.round(h / 0.24); i++) {
        const t = (i * 0.24) / h;
        if (t < 1.01) k.box("main", [0, t * h - 0.022, (d / 2) * (1 - t)], [w * (0.88 - 0.18 * t), 0.022, 0.085], 0.004);
      }
      break;
    case "safe":
      hollow(k, "main", [0, 0, -0.006], [w, h, d - 0.012], 0.025, { lining: "print" });
      k.inside(() => {
        k.box("print", [0, h * 0.5, 0], [w - 0.052, 0.006, d - 0.06], 0.001);
        for (let i = 0; i < 6; i++) k.box("leaf", [-w * 0.2, 0.027 + i * 0.013, 0], [0.16, 0.012, 0.07], 0.001);
        k.box("paper", [w * 0.18, h * 0.5 + 0.006, 0], [0.12, 0.03, 0.2], 0.002);
      });
      for (const y of [0.16, 0.76]) k.cyl("metal", [-w / 2 + 0.013, h * y, d / 2 - 0.009], 0.007, h * 0.1, { sides: 18 });
      k.moves({ kind: "turn", axis: "y", angle: -95 }, [-w / 2 + 0.01, 0.012, d / 2 - 0.006], () => {
        k.box("main", [w / 2 - 0.01, 0, 0], [w - 0.02, h - 0.024, 0.02], 0.004);
        k.box("dark", [w * 0.62, h * 0.5, 0.01], [0.09, 0.11, 0.005], 0.002);
        k.cyl("metal", [w * 0.62, h * 0.32, 0.01], 0.022, 0.026, { turn: [90, 0, 0] });
      });
      break;
    case "scale":
      k.box("blackglass", [0, 0.012, 0], [w, h - 0.012, d], 0.004);
      k.legs(w, d, () => k.cyl("dark", [0, 0, 0], 0.02, 0.013), 0.04);
      k.box("screen", [0, h - 0.0005, -d * 0.32], [0.1, 0.001, 0.045], 0.0003);
      break;
    case "sewing":
      k.box("main", [0, 0, 0], [w, 0.06, d], 0.014, { steps: 5 });
      k.box("main", [w * 0.36, 0.05, 0], [w * 0.24, h - 0.06, d * 0.72], 0.022, { steps: 6 });
      k.box("main", [-w * 0.05, h * 0.62, 0], [w * 0.78, h * 0.34, d * 0.62], 0.026, { steps: 6 });
      k.moves(run({ kind: "slide", shift: [0, 0.03, 0] }), [-w * 0.34, 0.063, 0], () => k.cyl("metal", [0, 0, 0], 0.0025, h * 0.56));
      k.cyl("metal", [-w * 0.34, h * 0.4, 0], 0.0055, h * 0.24);
      k.box("steel", [-w * 0.34, 0.0595, 0], [0.05, 0.002, 0.07], 0.0005);
      k.moves(run({ kind: "spin", axis: "x", speed: 9 }), [w * 0.48, h * 0.7, 0], () => { k.cyl("metal", [0, 0, 0], 0.045, 0.02, { turn: [0, 0, -90] }); k.box("dark", [0.02, 0.022, 0], [0.002, 0.014, 0.006], 0); });
      // Отсек со шпульками под откидной крышкой.
      k.moves({ kind: "turn", axis: "x", angle: 95 }, [w * 0.05, 0.02, d / 2 - 0.001], () => k.box("main", [0, 0, 0.002], [w * 0.3, 0.036, 0.003], 0.001));
      k.inside(() => { k.box("dark", [w * 0.05, 0.021, d / 2 - 0.0004], [w * 0.28, 0.034, 0.001], 0); for (let i = 0; i < 4; i++) k.cyl(["pipered", "pipeblue", "leaf", "glow"][i], [w * (0.05 + (i - 1.5) * 0.06),
        0.037, d / 2], 0.009, 0.004, { turn: [90, 0, 0], sides: 20 }); });
      for (const x of [0.02, 0.16]) { k.cyl("metal", [w * x, h * 0.95, 0], 0.002, 0.06); k.cyl(x > 0.1 ? "pipered" : "pipeblue", [w * x, h * 0.955, 0], 0.012, 0.045); }
      break;
    case "piano":
      k.box("main", [0, 0, -d * 0.18], [w, h, d * 0.6], 0.006);
      k.box("main", [0, h * 0.5, d * 0.24], [w, 0.045, d * 0.5], 0.006);
      for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.025), 0, d * 0.4], [0.05, h * 0.62, 0.07], 0.008);
      k.box("dark", [0, h * 0.54, d * 0.26], [w - 0.09, 0.012, d * 0.34], 0.001);
      {
        const n = 52;
        const kw = (w - 0.1) / n;
        for (let i = 0; i < n; i++) k.box("ivory", [-w / 2 + 0.05 + kw * (i + 0.5), h * 0.548, d * 0.3], [kw - 0.0008, 0.018, d * 0.3], 0.001, { steps: 1 });
        // Крышка клавиатуры опускается поверх клавиш.
        k.moves({ kind: "slide", shift: [0, -h * 0.012, d * 0.3] }, [0, h * 0.578, d * 0.02], () => k.box("main", [0, 0, 0], [w - 0.09, 0.014, d * 0.33], 0.004));
        for (let i = 0; i < n - 1; i++) if (![2, 6].includes((i + 5) % 7)) k.box("black", [-w / 2 + 0.05 + kw * (i + 1), h * 0.56, d * 0.25], [kw * 0.55, 0.018, d * 0.19], 0.0016, { steps: 2 });
      }
      k.at([0, h * 0.62, d * 0.12], () => k.box("main", [0, 0, 0], [w * 0.6, h * 0.24, 0.012], 0.004), { rx: -12 });
      break;
    case "guitar":
      k.at(
        [0, 0.02, 0],
        () => {
          const body = Array.from({ length: 96 }, (_, i) => {
            const a = (i / 96) * TAU;
            const y = -Math.cos(a) * 0.24;
            const q = 0.185 * Math.abs(Math.sin(a)) ** 0.7 * (y < 0 ? 1 : 0.78) * (1 - 0.24 * Math.exp(-((y - 0.03) ** 2) / 0.004));
            return [Math.sign(Math.sin(a)) * q, -y];
          });
          k.slab("main", [0, 0.25, 0.05], body, 0.1, { r: 0.006, turn: [90, 0, 0].map((v, i) => (i ? v : -90)) });
          k.cyl("dark", [0, 0.32, 0.051], 0.049, 0.001, { turn: [90, 0, 0], sides: 56 });
          k.box("legs", [0, 0.44, 0.052], [0.052, h - 0.58, 0.022], 0.005);
          k.box("legs", [0, h - 0.17, 0.045], [0.068, 0.15, 0.016], 0.004);
          for (let i = 0; i < 6; i++)
            k.tube("metal", [[-0.02 + i * 0.008, 0.18, 0.058], [-0.018 + i * 0.0072, h - 0.1, 0.068]], 0.0006, { sides: 4 });
          k.box("legs", [0, 0.17, 0.052], [0.14, 0.022, 0.009], 0.003);
        },
        { rx: -8 },
      );
      for (const s of [-1, 1])
        k.pipe("metal", [[s * 0.02, 0.42, -0.1], [s * 0.1, 0.1, -0.04], [s * 0.12, 0.012, 0.14]], 0.008, 0.05);
      break;
    case "fireplace":
      // Портал с нишей: внутри огнеупорная стенка, решётка, поленья и языки пламени в три ряда.
      k.box("main", [0, h - 0.04, 0.03], [w + 0.1, 0.05, d + 0.08], 0.006);
      for (const s of [-1, 1]) k.box("main", [s * w * 0.405, 0, 0], [w * 0.19, h - 0.035, d], 0.004);
      k.box("main", [0, 0, 0], [w * 0.63, 0.12, d], 0.003);
      k.box("main", [0, 0.12 + h * 0.52, 0], [w * 0.63, h * 0.48 - 0.155, d], 0.003);
      k.box("firebrick", [0, 0.12, -d / 2 + 0.02], [w * 0.62, h * 0.52, 0.03], 0.001);
      for (const s of [-1, 1]) k.box("dark", [s * w * 0.307, 0.12, 0], [0.008, h * 0.52, d - 0.01], 0.001);
      for (const s of [-1, 1]) k.box("main", [s * w * 0.37, 0, d / 2 + 0.012], [w * 0.13, h - 0.05, 0.028], 0.005);
      k.box("main", [0, h * 0.72, d / 2 + 0.012], [w * 0.62, h * 0.16, 0.022], 0.005);
      for (const z of [-0.05, 0.05]) k.tube("iron", [[-w * 0.24, 0.124, z], [-w * 0.24, 0.16, z], [w * 0.24, 0.16, z], [w * 0.24, 0.124, z]], 0.006);
      for (let i = 0; i < 5; i++) k.at([(i % 2 ? 0.03 : -0.03) * w, 0.19 + Math.floor(i / 3) * 0.044, (i < 3 ? i - 1 : i - 3.5) * 0.05], () => k.cyl("bark", [-w * 0.19, 0, 0], 0.025, w * 0.38, { turn: [0, 0,
        -90], sides: 18 }), { ry: i * 7 - 14 });
      for (let i = 0; i < 3; i++)
        k.sheet(i === 1 ? "flame" : i ? "uiamber" : "glowred", [0, 0.2, (i - 1) * 0.036], (u, v) => {
          const x = (v - 0.5) * w * (0.44 - i * 0.05);
          const rise = h * (0.34 - i * 0.08) * Math.sin(Math.PI * v) ** 0.6 * (0.55 + 0.45 * Math.abs(Math.sin(v * 15 + i * 1.3)) ** 0.8);
          return [x + Math.sin(u * 4 + v * 9 + i) * 0.012 * u, rise * u, Math.sin(v * 14 + u * 3) * 0.01];
        }, 8, 72, [1, 1]);
      k.light([0, 0.3, d / 2 + 0.2], { power: 500, kelvin: 1900 });
      break;
    case "stoveburn":
      // Топка: корпус без передней части, внутри огнеупор и поленья; дверца со стеклом открывается.
      k.lathe("iron", [0, 0.06, 0], [[0, 0], [w * 0.46, 0], [w * 0.46, h * 0.07], [0, h * 0.07]], { sides: 72 });
      k.lathe("iron", [0, 0.06 + h * 0.33, 0], [[0, 0], [w * 0.46, 0], [w * 0.46, h * 0.09], [0, h * 0.09]], { sides: 72 });
      for (const [r, slot] of [[0.46, "iron"], [0.43, "firebrick"]])
        k.sheet(slot, [0, 0.06 + h * 0.07, 0], (u, v) => { const a = 0.62 + u * 5.04; return [Math.sin(a) * w * r, v * h * 0.26, Math.cos(a) * w * r]; }, 56, 2, [2, 0.3]);
      for (let i = 0; i < 3; i++) k.cyl("bark", [-w * 0.2, 0.085 + h * 0.07 + (i === 1 ? 0.024 : 0), (i - 1) * 0.045], 0.026, w * 0.4, { turn: [0, 0, -90], sides: 18 });
      k.legs(w * 0.7, d * 0.7, () => k.cyl("iron", [0, 0, 0], 0.014, 0.07), 0.02);
      k.cyl("iron", [0, h * 0.44, 0], 0.075, h * 0.56, { sides: 48 });
      k.moves({ kind: "turn", axis: "y", angle: -110 }, [-w * 0.29, 0.06 + h * 0.068, w * 0.375], () => {
        for (const x of [0.012, w * 0.58 - 0.012]) k.box("iron", [x, 0, 0], [0.026, h * 0.264, 0.018], 0.003);
        for (const y of [0, h * 0.264 - 0.026]) k.box("iron", [w * 0.29, y, 0], [w * 0.58, 0.026, 0.018], 0.003);
        k.box("smoke", [w * 0.29, 0.02, 0], [w * 0.54, h * 0.23, 0.004], 0);
        k.cyl("metal", [w * 0.55, h * 0.13, 0.009], 0.007, 0.05, { turn: [90, 0, 0] });
      });
      for (let i = 0; i < 3; i++) k.lathe("flame", [(i - 1) * w * 0.13, 0.1 + h * 0.07, 0], [[0, 0], [0.035, 0.03], [0.024, 0.08], [0, 0.12 + 0.03 * (i % 2)]], { sz: 0.5 });
      k.light([0, h * 0.25, w * 0.7], { power: 400, kelvin: 1900 });
      break;
    default:
      k.box("main", [0, 0, 0], [w, h, d], 0.006);
  }
}
