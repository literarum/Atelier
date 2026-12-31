/** Балкон и лоджия: сушка, хранение, мебель у перил, растения, спорт и всё, что помогает жить на трёх метрах. */
import { bin, bottle } from "./carcass.js";
import { curve, ellipse } from "../geometry.js";

/** Кустик в ящике: листья и цветы по кругу. */
const tuft = (k, [x, y, z], r, h, flower, n = 9) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const q = r * Math.sqrt((i + 0.5) / n);
    const [px, pz, py] = [x + Math.cos(a) * q, z + Math.sin(a) * q, y + h * (0.6 + 0.4 * Math.abs(Math.sin(i * 1.7)))];
    k.tube("stem", [[x + Math.cos(a) * q * 0.4, y, z + Math.sin(a) * q * 0.4], [px, py, pz]], 0.0015, { sides: 5 });
    k.at([px, py, pz], () => k.ball(flower && i % 3 === 0 ? flower : "leaf", [0, 0, 0], flower && i % 3 === 0 ? 0.013 : [r * 0.3, 0.012, r * 0.16], { sides: 10, rows: 7 }), { ry: -a * 57.3, rz: 24 });
  }
};
const railHook = (k, w, y, d) => [-1, 1].forEach((s) => k.pipe("metal", [[s * w * 0.36, y - 0.16, -d / 2 + 0.01], [s * w * 0.36, y, -d / 2 + 0.01], [s * w * 0.36, y, -d / 2 - 0.07], [s * w * 0.36, y - 0.07,
  -d / 2 - 0.07]], 0.005, 0.01));

const THINGS = {
  railbox(k, { w, h, d }, p) {
    bin(k, "main", [0, 0, 0], [w, h * 0.52, d], 0.004);
    k.box("soil", [0, h * 0.42, 0], [w - 0.014, 0.01, d - 0.014], 0);
    const n = Math.max(2, Math.round(w / 0.14));
    if (!["none", "trailing"].includes(p.planting)) for (let i = 0; i < n; i++) tuft(k, [-w / 2 + (w * (i + 0.5)) / n, h * 0.43, 0], d * 0.44, h * 0.5,
      (p.planting ?? (p.herbs ? "herbs" : "flowers")) === "herbs" ? null : ["bloom", "bloom2", "wax"][i % 3], 10);
    if (p.planting === "trailing") for (let i = 0; i < n * 5; i++) { const x = -w / 2 + (w * (i + 0.5)) / (n * 5); const long = h * (0.35 + 0.3 * Math.abs(Math.sin(i * 2.3))); const lash = [[x, h * 0.46, d * 0.3],
      [x + 0.01, h * 0.56, d * 0.52], [x + 0.02 * Math.sin(i), h * 0.5 - long, d * 0.56]]; k.curve("stem", lash, 0.0016, { sides: 5 }); const at = curve(lash,
        6); for (let q = 0; q < 6; q++) k.ball(q % 3 ? "leaf" : "bloom",
        at[7 + q].map((v, m) => v + (m ? 0 : 0.008 * (q % 2 ? 1 : -1))), [0.01, 0.012, 0.005], { sides: 8, rows: 6 }); }
    if (p.rail) railHook(k, w, h * 0.62, d);
  },
  railtable(k, { w, h, d }, p) {
    k.moves({ kind: "turn", axis: "x", angle: 86 }, [0, h - 0.02, -d / 2], () => {
      const n = p.n ?? Math.max(3, Math.round(d / 0.09));
      if (p.items) { k.lathe("ceramic", [-w * 0.2, 0.018, d * 0.5], [[0, 0], [0.028, 0], [0.036, 0.01], [0.036, 0.08], [0.033, 0.08], [0.03, 0.012], [0, 0.01]], { sides: 32 }); k.cyl("bark", [-w * 0.2, 0.09,
        d * 0.5], 0.032, 0.0008, { sides: 28 }); k.box("accent", [w * 0.18, 0.018, d * 0.5], [0.13, 0.018, 0.19], 0.002, { turn: [0, 12, 0] }); }
      for (let i = 0; i < n; i++) k.box("main", [0, 0, (d * (i + 0.5)) / n], [w, 0.018, d / n - 0.006], 0.003, { grain: "x" });
      for (const s of [-1, 1]) k.box("metal", [s * w * 0.36, -0.016, d / 2], [0.025, 0.016, d * 0.94], 0.002);
    });
    for (const s of [-1, 1]) k.tube("metal", [[s * w * 0.36, 0.01, -d / 2 + 0.01], [s * w * 0.36, h - 0.036, d * 0.24]], 0.008);
    railHook(k, w, h, d);
  },
  railbar(k, { w, h, d }, p) {
    if (p.items) for (let i = 0; i < 2; i++) k.lathe("clearware", [(i - 0.5) * w * 0.4, h, 0], [[0, 0], [0.034, 0.001], [0.006, 0.006], [0.0035, 0.085], [0.022, 0.1], [0.039, 0.13], [0.03, 0.2]], { sides: 32 });
    if (p.shelf) k.box("main", [0, h * 0.6, 0], [w * 0.8, 0.02, d * 0.7], 0.003, { grain: "x" });
    k.box("main", [0, h - 0.035, 0], [w, 0.035, d], 0.004, { grain: "x" });
    for (const s of [-1, 1]) k.pipe("metal", [[s * w * 0.38, 0, -d / 2 + 0.015], [s * w * 0.38, h - 0.05, -d / 2 + 0.015], [s * w * 0.38, h - 0.05, d * 0.36]], 0.012, 0.03);
    for (const s of [-1, 1]) k.tube("metal", [[s * w * 0.38, 0.02, -d / 2 + 0.015], [s * w * 0.38, h - 0.05, d * 0.3]], 0.008);
  },
  walltable(k, { w, h, d }, p) {
    if (p.shelf) { k.box("main", [0, h + 0.3, -d / 2 + 0.07], [w, 0.018, 0.14], 0.003, { grain: "x" }); for (const s of [-1, 1]) k.box("metal", [s * w * 0.36, h + 0.2, -d / 2 + 0.01], [0.02, 0.1, 0.004], 0.001); }
    for (const s of [-1, 1]) k.cyl("metal", [s * w * 0.4 - 0.03, h - 0.019, -d / 2 + 0.022], 0.006, 0.06, { turn: [0, 0, -90], sides: 18 });
    k.box("main", [0, h - 0.12, -d / 2 + 0.01], [w, 0.1, 0.02], 0.003, { grain: "x" });
    k.moves({ kind: "turn", axis: "x", angle: 90 }, [0, h - 0.018, -d / 2 + 0.02], () => k.box("main", [0, 0, d / 2 - 0.01], [w, 0.018, d - 0.02], 0.004, { grain: "x" }));
    // Опоры складываются к стене вместе со столешницей.
    for (const s of [-1, 1]) k.moves({ kind: "turn", axis: "x", angle: 78 }, [s * w * 0.34, h - 0.11, -d / 2 + 0.024], () => k.tube("metal", [[0, 0, 0], [0, 0.086, d * 0.7 - 0.024]], 0.007));
  },
  chest(k, { w, h, d }, p) {
    if (p.wheels) for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("rubber", [x * (w / 2 - 0.05) - 0.012, 0, z * (d / 2 - 0.05)], 0.028, 0.024, { turn: [0, 0, -90], sides: 28 });
    if (p.handles !== false) for (const s of [-1, 1]) k.pipe("metal", [[s * w / 2, h * 0.6, -0.06], [s * (w / 2 + 0.03), h * 0.6, -0.06], [s * (w / 2 + 0.03), h * 0.6, 0.06], [s * w / 2, h * 0.6, 0.06]], 0.006, 0.02);
    const lid = 0.035;
    const n = Math.max(3, Math.round((h - lid) / 0.09));
    for (let i = 0; i < n; i++) {
      const y = ((h - lid) * i) / n;
      const t = (h - lid) / n - 0.004;
      for (const z of [-1, 1]) k.box("main", [0, y, z * (d / 2 - 0.009)], [w, t, 0.018], 0.003, { grain: "x" });
      for (const x of [-1, 1]) k.box("main", [x * (w / 2 - 0.009), y, 0], [0.018, t, d - 0.036], 0.003, { grain: "z" });
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("main", [x * (w / 2 - 0.029), 0, z * (d / 2 - 0.029)], [0.022, h - lid, 0.022], 0.002, { grain: "y" });
    k.box("ply", [0, 0.01, 0], [w - 0.03, 0.012, d - 0.03], 0.001);
    k.inside(() => {
      k.cushion("accent", [-w * 0.2, 0.024, 0], [w * 0.4, h * 0.4, d * 0.7], { r: 0.05, puff: [0.01, 0.02, 0.01], wrinkle: 0.003 });
      k.box("lid", [w * 0.24, 0.024, 0], [w * 0.36, h * 0.5, d * 0.66], 0.004);
    });
    k.moves({ kind: "turn", axis: "x", angle: -78 }, [0, h - lid, -d / 2], () => {
      k.box("main", [0, 0, d / 2], [w + 0.01, 0.018, d + 0.01], 0.004, { grain: "x" });
      if (p.cushion !== false) k.cushion("accent2", [0, 0.018, d / 2], [w - 0.02, 0.05, d - 0.02], { r: 0.02, puff: [0.002, 0.008, 0.002] });
    });
  },
  liftdryer(k, { w, h, d }, p) {
    const drop = h - 0.05;
    for (const s of [-1, 1]) k.box("metal", [s * (w / 2 - 0.02), h - 0.04, 0], [0.03, 0.04, d], 0.006);
    const n = p.n ?? Math.max(3, Math.round(d / 0.09));
    // Бельё едет вниз вместе со своим прутом.
    const fall = Math.min(0.9, drop + 0.4);
    if (p.laundry) for (let i = 0; i < 4; i++) k.moves({ kind: "slide", shift: [0, -fall, 0], group: `rod${i % n}` }, [0, 0, 0], () => k.sheet(["sheet", "accent", "accent2", "towel"][i], [w * (-0.33 + i * 0.22),
      h - 0.062, -d / 2 + (d * ((i % n) + 0.5)) / n], (u, v) => {
      const t = (u - 0.5) * 2; const down = Math.max(0, Math.abs(t) - 0.03); return [(v - 0.5) * w * 0.19, -down * (t < 0 ? 0.42 : 0.55), Math.sign(t) * Math.min(0.012,
        Math.abs(t) * 0.3) + 0.007 * Math.sin(v * 13 + i) * Math.min(1, down * 3)]; }, 30, 16, [1, 0.2]));
    for (let i = 0; i < n; i++) for (const s of [-1, 1])
      k.moves({ kind: "size", to: [1, (fall + 0.04) / 0.04, 1], group: `rod${i}` }, [s * (w / 2 - 0.02), h - 0.03, -d / 2 + (d * (i + 0.5)) / n], () => k.tube("cord", [[0, -0.04, 0], [0, 0, 0]], 0.0012, { sides: 5 }));
    for (let i = 0; i < n; i++) k.moves({ kind: "slide", shift: [0, -fall, 0], group: `rod${i}` }, [0, h - 0.07, -d / 2 + (d * (i + 0.5)) / n], () => {
      k.tube("metal", [[-w / 2 + 0.02, 0, 0], [w / 2 - 0.02, 0, 0]], 0.0055);
    });
    for (let i = 0; i < n; i++) k.tube("cord", [[w / 2 - 0.02, h - 0.03, -d / 2 + (d * (i + 0.5)) / n], [w / 2 - 0.01, 0.02, -d / 2 + i * 0.008]], 0.0012, { sides: 5 });
  },
  walldryer(k, { w, h, d }, p) {
    if (p.hooks) for (let i = 0; i < 4; i++) k.pipe("metal", [[(i - 1.5) * w * 0.22, h * 0.32, -d / 2 + 0.02], [(i - 1.5) * w * 0.22, h * 0.26, -d / 2 + 0.05], [(i - 1.5) * w * 0.22, h * 0.32, -d / 2 + 0.06]],
      0.004, 0.012);
    k.box("metal", [0, h * 0.3, -d / 2 + 0.012], [w, 0.05, 0.024], 0.004);
    k.moves({ kind: "turn", axis: "x", angle: -84 }, [0, h * 0.4, -d / 2 + 0.024], () => {
      for (const s of [-1, 1]) k.tube("metal", [[s * (w / 2 - 0.02), 0, 0], [s * (w / 2 - 0.02), 0, d - 0.04]], 0.008);
      const n = p.n ?? 6;
      for (let i = 0; i < n; i++) k.tube("metal", [[-w / 2 + 0.02, 0, (d - 0.04) * ((i + 1) / n)], [w / 2 - 0.02, 0, (d - 0.04) * ((i + 1) / n)]], 0.0045);
    });
  },
  lounger(k, { w, h, d }, p) {
    if (p.wheels) for (const s of [-1, 1]) k.cyl("dark", [s * (w / 2 + 0.004) - 0.012, 0.1, d * 0.42], 0.1, 0.024, { turn: [0, 0, -90], sides: 44 });
    if (p.arms) for (const s of [-1, 1]) { k.box("legs", [s * (w / 2 - 0.02), 0.52, -d * 0.02], [0.06, 0.024, 0.5], 0.008, { steps: 3, grain: "z" }); for (const z of [-0.18, 0.16]) k.box("legs",
      [s * (w / 2 - 0.02), 0.28, z], [0.03, 0.245, 0.04], 0.004); }
    const y = 0.3;
    for (const s of [-1, 1]) k.box("legs", [s * (w / 2 - 0.025), y - 0.06, d * 0.02], [0.05, 0.06, d * 0.96], 0.006, { grain: "z" });
    for (const [x, z] of [[-1, -0.4], [1, -0.4], [-1, 0.42], [1, 0.42]]) k.box("legs", [x * (w / 2 - 0.03), 0, z * d], [0.05, y - 0.02, 0.05], 0.005, { grain: "y" });
    const cut = -d * 0.12;
    for (let i = 0; i < 14; i++) k.box("legs", [0, y, cut + 0.03 + ((d / 2 - cut - 0.05) * i) / 13], [w - 0.09, 0.016, 0.06], 0.003, { grain: "x" });
    k.cushion("main", [0, y + 0.016, (cut + d / 2) / 2], [w - 0.1, 0.07, d / 2 - cut - 0.02], { r: 0.03, puff: [0.004, 0.012, 0.004] });
    // Спинка опирается на раму двумя откидными стойками.
    const lean = 0.0001 + Math.asin(Math.min(0.8, (h - y - 0.09) / (d * 0.36)));
    const [ty, tz] = [y + 0.42 * Math.sin(lean), cut - 0.42 * Math.cos(lean)];
    for (const s of [-1, 1]) k.tube("legs", [[s * (w / 2 - 0.075), ty, tz], [s * (w / 2 - 0.05), y - 0.03, tz - 0.12]], 0.011, { sides: 14 });
    k.at([0, y, cut], () => {
      for (let i = 0; i < 7; i++) k.box("legs", [0, 0, -0.04 - i * 0.09], [w - 0.09, 0.016, 0.07], 0.003, { grain: "x" });
      if (p.pillow !== false) k.cushion("accent", [0, 0.075, -(d / 2 + cut) * 0.8], [w - 0.18, 0.08, 0.24], { r: 0.036, puff: [0.004, 0.016, 0.006] });
      k.cushion("main", [0, 0.016, -(d / 2 + cut) * 0.49], [w - 0.1, 0.07, (d / 2 + cut) * 0.96], { r: 0.03, puff: [0.004, 0.012, 0.004] });
    }, { rx: 0.001 + (Math.asin(Math.min(0.8, (h - y - 0.09) / (d * 0.36))) * 180) / Math.PI });
  },
  parasol(k, { w, h }, p) {
    const ribs = p.n ?? 8;
    if (p.crank !== false) { k.box("metal", [0.024, h * 0.5, 0], [0.036, 0.07, 0.036], 0.008); k.pipe("metal", [[0.04, h * 0.53, 0], [0.09, h * 0.53, 0], [0.09, h * 0.47, 0]], 0.004, 0.01); }
    if (p.lights) k.light([0, h - 0.4, 0], { power: 220, kelvin: 2700 });
    k.lathe("dark", [0, 0, 0], [[0, 0], [0.22, 0], [0.22, 0.05], [0.04, 0.09], [0.028, 0.3]], { sides: 48 });
    k.cyl("legs", [0, 0, 0], 0.019, h - 0.01);
    k.cyl("metal", [0, 0.27, 0], 0.03, 0.045, { bevel: 0.004 });
    // Купол складывается вдоль стойки.
    k.moves({ kind: "size", to: [0.13, 2.4, 0.13] }, [0, h - 0.05, 0], () => {
      k.lathe("main", [0, 0, 0], [[w / 2, -0.44], [w * 0.36, -0.29], [w * 0.2, -0.13], [0.02, 0]], { sides: ribs, smooth: false });
      if (p.valance) k.lathe("accent", [0, -0.44, 0], [[w / 2 + 0.002, -0.14], [w / 2, 0]], { sides: ribs, smooth: false });
      for (let i = 0; i < ribs; i++) k.at([0, 0, 0], () => k.tube("legs", [[0.02, -0.02, 0], [w * 0.49, -0.44, 0]], 0.006), { ry: (i * 360) / ribs });
      // Лампочки закреплены на спицах снизу.
      if (p.lights) for (let i = 0; i < ribs; i++) k.at([0, 0, 0], () => [0.3, 0.55, 0.8].forEach((t) => k.ball("glow", [0.02 + (w * 0.49 - 0.02) * t, -0.034 - 0.42 * t, 0], 0.009, { sides: 10, rows: 7 })), {
        ry: (i * 360) / ribs });
    });
  },
  greenhouse(k, { w, h, d }, p) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("metal", [x * (w / 2 - 0.01), 0, z * (d / 2 - 0.01)], [0.02, h, 0.02], 0.002);
    const n = p.n ?? Math.max(2, Math.round(h / 0.42));
    for (let i = 0; i < n; i++) {
      const y = 0.06 + ((h - 0.12) * i) / n;
      k.box("metal", [0, y, 0], [w - 0.02, 0.012, d - 0.02], 0.001);
      if (p.planting !== false) for (let j = 0; j < 3; j++) {
        k.lathe("plate", [(j - 1) * w * 0.29, y + 0.012, 0], [[0, 0], [0.045, 0], [0.06, 0.09], [0.052, 0.09], [0.04, 0.01]], { sides: 26 });
        k.cyl("soil", [(j - 1) * w * 0.29, y + 0.075, 0], 0.052, 0.018, { sides: 26 });
        tuft(k, [(j - 1) * w * 0.29, y + 0.09, 0], 0.07, 0.13, (i + j) % 2 ? "bloom" : null, 7);
      }
      k.box("glow", [0, y + (h - 0.12) / n - 0.012, 0], [w * 0.8, 0.012, 0.02], 0.001);
    }
    k.box("metal", [0, h - 0.06, 0], [w - 0.02, 0.012, d - 0.02], 0.001);
    k.box("glass", [0, 0.06, -d / 2 + 0.004], [w - 0.04, h - 0.08, 0.004], 0.0005);
    for (const s of [-1, 1]) k.moves({ kind: "turn", axis: "y", angle: s * 105 }, [s * (w / 2 - 0.004), 0.04, d / 2], () => {
      k.box("glass", [(-s * w) / 4, 0.02, 0], [w / 2 - 0.03, h - 0.1, 0.004], 0.0005);
      for (const y of [0, h - 0.08]) k.box("metal", [(-s * w) / 4, y, 0], [w / 2 - 0.006, 0.018, 0.012], 0.002);
      k.cyl("metal", [-s * (w / 2 - 0.03), h * 0.45, 0.004], 0.006, 0.016, { turn: [90, 0, 0] });
    });
    k.light([0, h * 0.6, 0], { power: 300, kelvin: 4000 });
  },
  tower(k, { w, h }, p) {
    const n = p.n ?? 5;
    for (let i = 0; i < n; i++) {
      const y = (h * 0.84 * i) / n;
      k.lathe("main", [0, y, 0], [[0, 0], [w * 0.28, 0], [w * 0.4, (h * 0.84) / n], [w * 0.37, (h * 0.84) / n], [w * 0.25, 0.01]], { sides: 6 });
      k.cyl("soil", [0, y + (h * 0.625) / n, 0], w * 0.35, (h * 0.14) / n, { sides: 6 });
      for (let j = 0; j < 6; j++) tuft(k, [Math.cos(j * 1.047 + i) * w * 0.29, y + (h * 0.75) / n, Math.sin(j * 1.047 + i) * w * 0.29], 0.05, 0.1,
        p.planting === "flowers" ? ["bloom", "bloom2", "wax"][j % 3] : p.planting === "herbs" ? null : j % 2 ? "pipered" : null, 6);
    }
  },
  thermobox(k, { w, h, d }, p) {
    if (p.lock) { k.box("steel", [0, h - 0.13, d / 2 + 0.003], [0.03, 0.07, 0.004], 0.001); k.box("uiamber", [0, h - 0.16, d / 2 + 0.014], [0.036, 0.034, 0.014], 0.003); k.tube("steel", ellipse(0.011, 0.016,
      20).map(([a, b]) => [a, h - 0.124 + b, d / 2 + 0.014]), 0.0026, { closed: true, sides: 8 }); }
    if (p.seat) k.cushion("accent", [0, h, 0], [w - 0.02, 0.05, d - 0.02], { r: 0.02, puff: [0.002, 0.008, 0.002] });
    bin(k, "main", [0, 0, 0], [w, h - 0.06, d], 0.05);
    for (const [s, z] of [[-1, 0], [1, 0]]) k.box("paper", [s * (w / 2 - 0.05), 0.05, z], [0.04, h - 0.115, d - 0.1], 0.002);
    k.inside(() => {
      for (let i = 0; i < 34; i++) k.ball(i % 5 ? "lid" : "pipered", [(((i * 37) % 100) / 100 - 0.5) * (w - 0.2), h * 0.5 + (i % 3) * 0.014, (((i * 61) % 100) / 100 - 0.5) * (d - 0.2)], [0.04, 0.032, 0.034], {
        sides: 14, rows: 9 });
      k.box("lid", [0, 0.05, 0], [w - 0.12, h * 0.44, d - 0.12], 0.01);
    });
    for (const s of [-1, 1]) k.cyl("metal", [s * w * 0.3 - 0.03, h - 0.06, -d / 2], 0.008, 0.06, { turn: [0, 0, -90] });
    k.moves({ kind: "turn", axis: "x", angle: -82 }, [0, h - 0.06, -d / 2], () => {
      k.box("main", [0, 0, d / 2], [w, 0.06, d], 0.01, { steps: 3 });
      k.box("dark", [0, 0.015, d + 0.004], [w * 0.2, 0.03, 0.01], 0.003);
    });
    k.box("screen", [w * 0.36, h * 0.72, d / 2 + 0.0006], [0.05, 0.02, 0.001], 0);
  },
  bikehook(k, { w, h, d }, p) {
    for (const s of [-1, 1]) k.cyl("steel", [s * w * 0.3, h * 0.2, -d / 2 + 0.008], 0.006, 0.002, { turn: [90, 0, 0], sides: 6 });
    if (p.rest) { k.box("metal", [0, -0.62, -d / 2 + 0.004], [w, 0.1, 0.008], 0.002); k.box("rubber", [0, -0.6, -d / 2 + 0.02], [w * 0.6, 0.06, 0.026], 0.006); }
    if (p.pair) k.pipe("metal", [[w * 0.36, h * 0.5, -d / 2], [w * 0.36, h * 0.5, d * 0.42], [w * 0.36, h * 0.75, d * 0.48]], 0.009, 0.03);
    k.box("metal", [0, 0, -d / 2 + 0.004], [w, h, 0.008], 0.002);
    k.pipe("metal", [[0, h * 0.7, -d / 2], [0, h * 0.7, d * 0.42], [0, h * 0.95, d * 0.48]], 0.009, 0.03);
    k.cyl("dark", [0, h * 0.7, -d * 0.1], 0.014, d * 0.5, { turn: [90, 0, 0] });
  },
  skis(k, { w, h, d }, p) {
    k.box("metal", [0, h * 0.62, -d / 2 + 0.012], [w, 0.05, 0.024], 0.004);
    const n = p.n ?? 4;
    if (p.poles !== false) for (const s of [-1, 1]) { k.pipe("metal", [[s * w * 0.47, h * 0.635, -d / 2 + 0.02], [s * w * 0.47, h * 0.635, 0.02]], 0.0045, 0.01); k.tube("metal", [[s * w * 0.47, h * 0.12, 0.02],
      [s * w * 0.47, h * 0.74, 0.02]], 0.006); k.cyl("rubber", [s * w * 0.47, h * 0.7, 0.02], 0.013, h * 0.08, {
      sides: 20 }); k.lathe("dark", [s * w * 0.47, h * 0.15, 0.02], [[0, 0.01], [0.04, 0], [0.036, 0.004], [0, 0.014]], { sides: 24 }); }
    for (let i = 0; i < n; i++) k.at([-w * 0.4 + (w * 0.8 * (i + 0.5)) / n, 0, 0], () => {
      k.curve(["accent", "accent", "main", "main"][i % 4], [[0, 0, 0], [0, h * 0.5, -0.01], [0, h * 0.92, 0], [0, h, d * 0.3]], 0.034, { flat: 0.22 });
      k.box("dark", [0, h * 0.4, 0.024], [0.055, 0.2, 0.035], 0.008);
      for (const s of [-1, 1]) k.pipe("metal", [[s * 0.042, h * 0.63, -d / 2 + 0.02], [s * 0.042, h * 0.63, 0.03], [s * 0.034, h * 0.63 + 0.02, 0.034]], 0.004, 0.01);
      k.tube("metal", [[-0.042, h * 0.63, -0.012], [0.042, h * 0.63, -0.012]], 0.004);
    });
  },
  astroturf(k, { w, d }, p) {
    const tall = p.pile ?? 0.02;
    if (p.flowers) for (let i = 0; i < Math.round(w * d * 24); i++) k.at([(((i * 0.7548777) % 1) - 0.5) * (w - 0.06), 0.008 + tall, (((i * 0.5698403) % 1) - 0.5) * (d - 0.06)], () => { k.tube("leaf", [[0, 0, 0],
      [0, -tall, 0]], 0.0008, { sides: 4 }); k.ball("uiamber", [0, 0,
      0], 0.0035, { sides: 8, rows: 6 }); for (let q = 0; q < 6; q++) k.ball("ceramic", [Math.cos(q * 1.05) * 0.007, 0, Math.sin(q * 1.05) * 0.007], [0.004, 0.0014, 0.004], { sides: 8, rows: 5 }); });
    k.box("main", [0, 0, 0], [w, 0.012, d], 0.002);
    const n = Math.min(900, Math.round(w * d * 420));
    for (let i = 0; i < n; i++) k.at([(((i * 0.618034) % 1) - 0.5) * (w - 0.01), 0.01, (((i * 0.7548777) % 1) - 0.5) * (d - 0.01)], () => k.box("leaf", [0, 0, 0], [0.004, tall, 0.0012], 0), { ry: i * 77,
      rx: Math.sin(i) * 20 });
  },
  decking(k, { w, d }, p) {
    const [nx, nz] = [Math.max(1, Math.round(w / 0.3)), Math.max(1, Math.round(d / 0.3))];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.at([-w / 2 + (w * (i + 0.5)) / nx, 0, -d / 2 + (d * (j + 0.5)) / nz], () => {
      const [a, b] = [w / nx, d / nz];
      k.box("dark", [0, 0, 0], [a - 0.004, 0.01, b - 0.004], 0.001);
      const turned = p.lay === "lines" ? false : (i + j) % 2;
      const q = p.n ?? 4;
      for (let s = 0; s < q; s++) k.box("main", turned ? [0, 0.01, -b / 2 + (b * (s + 0.5)) / q] : [-a / 2 + (a * (s + 0.5)) / q, 0.01, 0], turned ? [a - 0.006, 0.014, b / q - 0.006] : [a / q - 0.006,
        0.014, b - 0.006], 0.002, { grain: turned ? "x" : "z" });
    });
  },
  privacy(k, { w, h, d }, p) {
    for (const s of [-1, 1]) k.box("legs", [s * (w / 2 - 0.02), 0, 0], [0.04, h, d], 0.004, { grain: "y" });
    const n = p.n ?? Math.round(h / 0.03);
    // Плети поднимаются от пола, листья сидят по обе стороны от них.
    const vines = Math.max(2, Math.round(w / 0.13));
    const vine = (j, y) => -w * 0.45 + (w * 0.9 * j) / (vines - 1) + 0.03 * Math.sin(y * 7 + j * 2.1);
    if (p.ivy) for (let j = 0; j < vines; j++) k.tube("stem", Array.from({ length: 30 }, (_, i) => [vine(j, (h * 0.95 * i) / 29), (h * 0.95 * i) / 29, d / 2 + 0.006]), 0.0022, { sides: 6 });
    if (p.ivy) for (let i = 0; i < Math.round(w * h * 90); i++) k.at([vine(i % vines, 0.03 + ((i * 0.7548777) % 1) * h * 0.9) + (i % 2 ? 0.014 : -0.014), 0.03 + ((i * 0.7548777) % 1) * h * 0.9, d / 2 + 0.006],
      () => k.ball(i % 5 ? "leaf" : "stem", [0, 0, 0],
      [0.024, 0.03, 0.004], { sides: 9, rows: 6 }), { rz: (i * 57) % 90 - 45, rx: -18 });
    // Ламели поворачиваются все вместе: от прикрытых до раскрытых.
    for (let i = 0; i < n; i++) k.at([0, (h * (i + 0.5)) / n, 0], () => k.moves({ kind: "turn", axis: "x", angle: 58, group: "slats" }, [0, 0, 0], () => k.box("main", [0, -0.012, 0], [w - 0.08, Math.min(0.026,
      (h / n) * 0.9), 0.006],
      0.002, { grain: "x" })), { rx: 26 });
  },
  awning(k, { w, h, d }, p) {
    k.box("metal", [0, h - 0.12, -d / 2 + 0.06], [w, 0.12, 0.12], 0.02, { steps: 4 });
    // Маркиза сворачивается к стене в короб.
    k.moves({ kind: "size", to: [1, 0.16, 0.12] }, [0, h - 0.06, -d / 2 + 0.06], () => k.at([0, 0.06 - h, d / 2 - 0.06], () => {
      k.at([0, h - 0.05, -d / 2 + 0.1], () => k.box("main", [0, 0, d / 2 - 0.08], [w - 0.04, 0.004, d - 0.12], 0.001), { rx: (Math.atan2(h - 0.2, d) * 180) / Math.PI });
      k.box("metal", [0, 0.1, d / 2 - 0.02], [w, 0.05, 0.03], 0.006);
      if (p.valance !== "none") { if (p.valance === "wave") for (let i = 0; i < Math.round(w / 0.16); i++) k.cyl("main", [-w / 2 + 0.08 + i * ((w - 0.02) / Math.round(w / 0.16)), 0.05, d / 2 - 0.012], 0.076,
        0.004, { turn: [90, 0, 0], sides: 32 }); else k.box("main", [0, 0, d / 2 - 0.01], [w - 0.02, 0.1, 0.004], 0.001); }
      if (p.stripes) for (let i = 0; i < Math.round(w / 0.3); i++) k.at([-w / 2 + 0.15 + i * 0.3, h - 0.0475, -d / 2 + 0.1], () => k.box("accent", [0, 0, d / 2 - 0.08], [0.13, 0.0046, d - 0.12], 0), {
        rx: (Math.atan2(h - 0.2, d) * 180) / Math.PI });
      for (const s of [-1, 1]) k.tube("metal", [[s * w * 0.42, h - 0.1, -d / 2 + 0.1], [s * w * 0.2, h * 0.5 + 0.03, 0], [s * w * 0.42, 0.12, d / 2 - 0.03]], 0.014);
    }));
  },
  birdfeeder(k, { w, h, d }, p) {
    if (p.rim !== false) { for (const s of [-1, 1]) { k.box("main", [s * w / 2, 0, 0], [0.008, 0.028, d], 0.002); k.box("main", [0, 0, (s * d) / 2], [w, 0.028, 0.008], 0.002); } }
    k.curve("rope", [[0, h * 0.9, 0], [0, h * 1.1, 0], [0.01, h * 1.3, 0]], 0.0025);
    if (p.bird) k.at([w * 0.2, 0.0385, d * 0.3], () => { k.ball("uiamber", [0, 0, 0], [0.026, 0.026, 0.036], { sides: 26 }); k.ball("ink", [0, 0.026, 0.026], 0.018, { sides: 22 }); k.ball("ceramic", [0, 0.022,
      0.034], [0.017, 0.01, 0.011], { sides: 18 }); k.lathe("dark", [0, 0.026, 0.043], [[0.004, 0], [0, 0.01]], { sides: 10, turn: [90, 0, 0] }); k.box("pipeblue", [0, -0.004, -0.05], [0.014, 0.005, 0.05],
        0.002); for (const s of [-1, 1]) k.ball("pipeblue", [s * 0.024, 0.004, -0.006], [0.006, 0.016, 0.028], { sides: 16 }); });
    k.box("main", [0, 0, 0], [w, 0.014, d], 0.003);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("legs", [x * w * 0.36, 0.01, z * d * 0.36], [0.014, h * 0.82 - d * 0.075 - 0.006, 0.014], 0.002);
    for (const s of [-1, 1]) k.at([0, h * 0.82, s * d * 0.24], () => k.box("main", [0, 0, 0], [w * 1.04, 0.01, d * 0.62], 0.002), { rx: s * 32 });
    for (let i = 0; i < 30; i++) k.ball("lid", [Math.cos(i * 2.4) * w * 0.06 * Math.sqrt(i), 0.016, Math.sin(i * 2.4) * d * 0.06 * Math.sqrt(i)], 0.005, { sides: 8, rows: 6 });
  },
  watering(k, { w, h, d }, p) {
    if (p.rose !== false) for (let i = 0; i < 14; i++) k.at([w * 0.44, h * 0.84, 0], () => k.cyl("dark", [Math.cos(i * 2.4) * 0.006 * Math.sqrt(i), 0.0335, Math.sin(i * 2.4) * 0.006 * Math.sqrt(i)], 0.0012,
      0.0016, { sides: 7 }), { rz: -40 });
    if (p.band) k.lathe("accent", [-w * 0.12, h * 0.26, 0], [[d * 0.483, 0], [d * 0.478, h * 0.06]], { sides: 48 });
    k.lathe("main", [-w * 0.12, 0, 0], [[0, 0], [d * 0.46, 0], [d * 0.5, h * 0.05], [d * 0.44, h * 0.62], [d * 0.36, h * 0.66], [d * 0.34, h * 0.6]], { sides: 48 });
    k.curve("main", [[w * 0.04, h * 0.14, 0], [w * 0.26, h * 0.4, 0], [w * 0.44, h * 0.86, 0]], (t) => 0.014 - 0.005 * t);
    k.lathe("main", [w * 0.44, h * 0.84, 0], [[0.01, 0], [0.03, 0.03], [0, 0.034]], { sides: 28, turn: [0, 0, -40] });
    k.curve("main", [[-w * 0.12 + d * 0.36, h * 0.65, 0], [-w * 0.12, h, 0], [-w * 0.12 - d * 0.62, h * 0.76, 0], [-w * 0.12 - d * 0.47, h * 0.3, 0]], 0.007);
  },
  ashbar(k, { w, h, d }, p) {
    if (p.bottles) for (let i = 0; i < 4; i++) bottle(k, ["leaf", "pipered", "clearware", "uiamber"][i], [(i - 1.5) * w * 0.17, h * 0.3 + 0.018, 0], Math.min(0.28, h * 0.29), 0.034);
    if (p.lights) { k.box("glow", [0, h - 0.036, d * 0.36], [w - 0.12, 0.006, 0.01], 0.002); k.light([0, h - 0.06, d * 0.3], { power: 180, kelvin: 2700, down: true }); }
    for (const x of [-1, 1]) k.box("legs", [x * (w / 2 - 0.02), 0, 0], [0.04, h - 0.03, d * 0.9], 0.004, { grain: "y" });
    k.box("main", [0, h - 0.03, 0], [w, 0.03, d], 0.005, { grain: "x" });
    for (const y of [h * 0.3, h * 0.62]) k.box("main", [0, y, 0], [w - 0.08, 0.018, d * 0.86], 0.002, { grain: "x" });
    if (p.glasses !== false) for (let i = 0; i < 5; i++) k.lathe("clearware", [-w * 0.32 + i * w * 0.16, h * 0.62 + 0.018, 0], [[0, 0], [0.026, 0], [0.032, 0.1], [0.029, 0.1], [0.024, 0.006]], { sides: 24 });
    k.cyl("metal", [w / 2 - 0.04, 0.16, d * 0.42], 0.01, w - 0.08, { turn: [0, 0, 90] });
  },
};
export const terrace = (k, o, p) => THINGS[p.what](k, o, p);
