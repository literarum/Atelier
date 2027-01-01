/** Вещи, без которых дом неполон: тапки, рюкзак, халат, санки, коньки, мангал, календарь, почтовый ящик, поддон, писсуар. */
import { ellipse, roundedRect } from "../geometry.js";
import { run } from "./carcass.js";

const Z = { turn: [90, 0, 0] };
const X = { turn: [0, 0, -90] };

/** Подошва: носок шире пятки. s зеркалит левую и правую. */
const sole = (long, wide, s) => ellipse(1, 1, 56).map(([x, z]) => {
  const t = (z + 1) / 2;
  const half = wide * (0.5 - 0.13 * t - 0.12 * Math.exp(-((t - 0.52) ** 2) / 0.03));
  return [x * half * 1.12 + s * wide * 0.05 * Math.cos(t * Math.PI), z * long * 0.5];
});
const KINDS = {
  slippers(k, { w, d, h }, p) {
    const wide = w / 2 - 0.012;
    for (const s of [-1, 1]) k.at([s * w * 0.25, 0, 0], () => {
      k.slab("print", [0, 0, 0], sole(d, wide, s), 0.012, { r: 0.004, steps: 3 });
      k.slab("accent", [0, 0.011, 0], sole(d * 0.985, wide * 0.97, s), 0.009, { r: 0.004, steps: 3 });
      // Верх перекинут от края до края подошвы и выше у подъёма.
      const from = p.form === "flip" ? 0.3 : 0;
      const vamp = (lift) => (u, v) => {
        const a = v * Math.PI;
        const z = -d * 0.5 + d * (0.03 + from * 0.24 + u * (p.form === "flip" ? 0.18 : 0.46));
        const tip = Math.min(1, 0.3 + 1.5 * Math.sqrt(u + from * 0.7));
        return [Math.cos(a) * (wide * 0.5 * Math.min(1, tip) + lift) + s * wide * 0.04, 0.012 + Math.sin(a) ** 0.8 * ((h - 0.014) * (0.42 + 0.58 * u) * tip + lift), z];
      };
      k.sheet("main", [0, 0, 0], vamp(0), 18, 28, [d * 0.5, wide * 1.6]);
      k.sheet("accent", [0, 0, 0], vamp(-0.004), 18, 28, [d * 0.5, wide * 1.6]);
      k.tube("accent", Array.from({ length: 25 }, (_, i) => vamp(-0.001)(1, i / 24)), p.fur ? 0.011 : 0.0045, { sides: 14 });
      if (p.fur) k.slab("accent", [0, 0.019, d * 0.16], ellipse(wide * 0.36, d * 0.3, 40), 0.008, { r: 0.004, steps: 3 });
    }, { ry: 180 });
  },
  backpack(k, { w, d, h }, p) {
    const deep = d * 0.66;
    k.cushion("main", [0, 0, -d * 0.08], [w, h * 0.94, deep], { r: deep * 0.42, puff: [0.012, 0.006, 0.02], wrinkle: 0.006 });
    k.cushion("main", [0, h * 0.07, d * 0.28], [w * 0.8, h * 0.42, d * 0.3], { r: d * 0.12, puff: [0.008, 0.004, 0.012], wrinkle: 0.004 });
    const arc = (r, y, z) => Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * Math.PI; return [Math.cos(a) * r, y + Math.sin(a) * r * 0.5, z]; });
    k.tube("metal", arc(w * 0.38, h * 0.63, d * 0.268), 0.0045, { sides: 10 });
    k.box("metal", [w * 0.38, h * 0.59, d * 0.272], [0.009, 0.035, 0.012], 0.0015);
    k.tube("metal", [[-w * 0.32, h * 0.42, d * 0.458], [w * 0.32, h * 0.42, d * 0.458]], 0.0045, { sides: 10 });
    if (p.patch !== false) k.box("accent", [0, h * 0.2, d * 0.47], [w * 0.26, h * 0.09, 0.012], 0.002);
    k.curve("accent", [[-w * 0.13, h * 0.9, -d * 0.2], [-w * 0.1, h * 0.985, -d * 0.2], [w * 0.1, h * 0.985, -d * 0.2], [w * 0.13, h * 0.9, -d * 0.2]], 0.0075, { sides: 16 });
    for (const s of [-1, 1]) k.at([s * w * 0.24, 0, -d * 0.36], () => k.sheet("accent", [0, 0, 0], (u, v) => [(v - 0.5) * 0.055, h * (0.12 + 0.74 * u), -Math.sin(u * Math.PI) * d * 0.13 + 0.006], 20, 2, [h, 0.055]));
    if (p.bottle) { k.lathe("clearware", [w * 0.5, h * 0.05, 0], [[0, 0], [0.032, 0.002], [0.032, h * 0.36], [0.014, h * 0.44], [0, h * 0.44]], { sides: 36 }); k.cyl("accent", [w * 0.5, h * 0.48, 0], 0.016,
      0.022, { sides: 28 });
      k.lathe("mesh", [w * 0.5, h * 0.04, 0], [[0.034, 0], [0.036, h * 0.22], [0.035, h * 0.22], [0.033, 0]], { sides: 36 }); }
  },
  /** Халат или полотенце-пончо на крючке: полы расходятся складками, рукава свисают. */
  robe(k, { w, d, h }, p) {
    const back = -d / 2;
    k.cyl("metal", [0, h * 0.965, back], 0.02, 0.006, { ...Z, sides: 32 });
    k.pipe("metal", [[0, h * 0.965, back + 0.004], [0, h * 0.955, back + 0.03], [0, h * 0.985, back + 0.034]], 0.005, 0.01, { sides: 16 });
    const deep = d * 0.42;
    const body = (u, v) => {
      const a = v * Math.PI * 2;
      const half = w * (0.1 + 0.2 * Math.min(1, u * 5) ** 0.7 + 0.1 * u);
      const fold = 1 + 0.1 * Math.min(1, u * 2) * Math.cos(a * 9 + 1.2);
      return [Math.cos(a) * half * fold, h * (0.955 - 0.955 * u), back + 0.012 + deep * 0.5 + Math.sin(a) * deep * 0.5 * (0.6 + 0.4 * u) * fold];
    };
    k.sheet("main", [0, 0, 0], body, 40, 144, [h, w * 2]);
    for (const s of [-1, 1]) {
      k.sheet("main", [0, 0, 0], (u, v) => {
        const a = v * Math.PI * 2;
        const r = 0.052 + 0.018 * u + 0.004 * Math.cos(a * 5);
        return [s * (w * 0.21 + (w * 0.29 - 0.072) * Math.min(1, u * 1.7) ** 0.7) + Math.cos(a) * r, h * (0.88 - 0.5 * u), back + 0.012 + deep * 0.5 + Math.sin(a) * r * 0.7];
      }, 26, 40, [h * 0.5, 0.36]);
      // Воротник-шаль идёт от шеи к поясу.
      k.curve("accent", [[s * w * 0.09, h * 0.945, back + deep * 0.6], [s * w * 0.12, h * 0.86, back + deep * 0.86], [s * w * 0.045, h * 0.7, back + deep * 0.98], [s * 0.006, h * 0.56, back + deep * 1.02]],
        0.016, { sides: 16 });
    }
    if (p.belt !== false) {
      k.tube("accent", Array.from({ length: 73 }, (_, i) => { const [x, y, z] = body(0.44, i / 72); return [x * 1.02, y, z + Math.sign(Math.sin((i / 72) * Math.PI * 2)) * 0.004]; }), 0.011, { sides: 14 });
      for (const s of [-1, 1]) k.curve("accent", [[s * 0.01, h * 0.535, back + deep + 0.012], [s * 0.026, h * 0.42, back + deep + 0.022], [s * 0.034, h * 0.28, back + deep + 0.014]], 0.008, { sides: 12 });
      k.ball("accent", [0, h * 0.535, back + deep + 0.014], [0.018, 0.015, 0.013], { sides: 24 });
    }
  },
  sled(k, { w, d, h }, p) {
    const side = w / 2 - 0.014;
    for (const s of [-1, 1]) {
      k.curve("metal", [[s * side, 0.01, d * 0.48], [s * side, 0.01, d * 0.1], [s * side, 0.01, -d * 0.3], [s * side, h * 0.34, -d * 0.475], [s * side, h * 0.8, -d * 0.42]], 0.0095, { sides: 18 });
      for (const z of [-0.18, 0.12, 0.4]) k.tube("metal", [[s * side, 0.01, d * z], [s * side * 0.94, h * 0.62, d * z]], 0.0075, { sides: 14 });
      k.tube("metal", [[s * side * 0.94, h * 0.62, -d * 0.4], [s * side * 0.94, h * 0.62, d * 0.46]], 0.008, { sides: 14 });
    }
    k.tube("metal", [[-side, h * 0.8, -d * 0.42], [side, h * 0.8, -d * 0.42]], 0.0095, { sides: 16 });
    k.tube("metal", [[-side * 0.94, h * 0.62, -d * 0.395], [side * 0.94, h * 0.62, -d * 0.395]], 0.008, { sides: 14 });
    const n = 6;
    for (let i = 0; i < n; i++) k.box(i % 2 && p.stripe ? "accent" : "main", [-w * 0.36 + (w * 0.72 * i) / (n - 1), h * 0.62 + 0.006, d * 0.03], [w * 0.11, 0.014, d * 0.84], 0.004, { grain: "z", steps: 3 });
    if (p.back !== false) {
      for (const s of [-1, 1]) k.curve("metal", [[s * side * 0.94, h * 0.62, d * 0.44], [s * side * 0.92, h * 0.9, d * 0.475], [s * side * 0.8, h * 0.985, d * 0.485], [0, h * 0.985, d * 0.485]], 0.0075, { sides: 14 });
      for (const y of [0.76, 0.86]) k.box("main", [0, h * y, d * 0.468], [w * 0.88, h * 0.055, 0.012], 0.003, { grain: "x" });
    }
    if (p.rope !== false) k.curve("rope", [[-side, h * 0.78, -d * 0.42], [-side * 0.72, 0.05, -d * 0.485], [-side * 0.4, 0.014, -d * 0.49], [0, 0.012, -d * 0.495], [side * 0.4, 0.014, -d * 0.49], [side * 0.72,
      0.05, -d * 0.485], [side, h * 0.78, -d * 0.42]], 0.0045, { sides: 12 });
  },
  skates(k, { w, d, h }, p) {
    const wide = w / 2 - 0.02;
    for (const s of [-1, 1]) k.at([s * w * 0.25, 0, 0], () => {
      k.box("steel", [0, 0, 0], [0.004, h * 0.13, d * 0.94], 0.001);
      if (p.form === "hockey") for (const z of [-0.26, 0.24]) k.box("print", [0, h * 0.06, d * z], [0.018, h * 0.17, d * 0.24], 0.006, { steps: 3 });
      else for (const z of [-0.24, 0.3]) { k.box("steel", [0, h * 0.11, d * z], [0.012, h * 0.1, 0.02], 0.002); k.box("steel", [0, h * 0.2, d * z], [wide * 0.5, 0.004, d * 0.24], 0.001); }
      k.slab(p.form === "hockey" ? "print" : "legs", [0, h * 0.21, 0], sole(d * 0.92, wide, s), 0.014, { r: 0.004, steps: 3 });
      // Ботинок: сечения от носка к голенищу.
      k.sheet("main", [0, h * 0.215, 0], (u, v) => {
        const a = v * Math.PI * 2;
        const foot = Math.min(1, u / 0.45);
        const shaft = Math.max(0, (u - 0.45) / 0.55);
        const y = h * (0.22 * foot + 0.55 * shaft);
        const long = d * 0.45 * (1 - 0.5 * foot * foot - 0.02 * shaft);
        const zc = d * 0.21 * foot * foot;
        return [Math.cos(a) * wide * (0.42 - 0.1 * foot + 0.03 * shaft), y, zc + Math.sin(a) * long];
      }, 30, 48, [h, d]);
      k.ball("main", [0, h * 0.225, -d * 0.255], [wide * 0.4, h * 0.13, d * 0.18], { sides: 44, from: 0.5 });
      k.tube("accent", ellipse(wide * 0.355, d * 0.215, 48).map(([x, z]) => [x, h * 0.985, z + d * 0.21]), 0.006, { closed: true, sides: 12 });
      // Язычок и шнуровка повторяют линию подъёма.
      const front = (u) => { const foot = Math.min(1, u / 0.45); const shaft = Math.max(0, (u - 0.45) / 0.55); return [h * (0.215 + 0.22 * foot + 0.55 * shaft),
        d * 0.21 * foot * foot - d * 0.45 * (1 - 0.5 * foot * foot - 0.02 * shaft)]; };
      k.sheet("accent", [0, 0, 0], (u, v) => { const [y, z] = front(0.24 + u * 0.79); return [(v - 0.5) * wide * 0.36, y, z - 0.0035 + (2 * v - 1) ** 2 * 0.008]; }, 24, 8, [h, wide]);
      for (let i = 0; i < 9; i++) { const [y, z] = front(0.3 + i * 0.079); for (const q of [-1, 1]) k.tube("print", [[-q * wide * 0.2, y - 0.004, z + 0.008], [0, y, z - 0.0055], [q * wide * 0.2, y + 0.008,
        z + 0.008]], 0.0019, { sides: 8 }); }
    }, { ry: 180 });
  },
  /** Мангал: короб на ножках, угли, шампуры. */
  brazier(k, { w, d, h }, p) {
    const box = 0.17;
    const y = h - box - (p.skewers === 0 ? 0 : 0.014);
    k.legs(w, d, (sx, sz) => k.tube("metal", [[0, 0, 0], [-sx * 0.03, y + 0.03, -sz * 0.02]], 0.011, { sides: 18 }), 0.02);
    const reach = w / 2 - 0.029;
    if (p.shelf) for (let i = 0; i < 7; i++) k.tube("metal", [[-reach, h * 0.24, -d * 0.36 + d * 0.12 * i], [reach, h * 0.24, -d * 0.36 + d * 0.12 * i]], 0.004, { sides: 10 });
    if (p.shelf) for (const s of [-1, 1]) k.tube("metal", [[s * reach, h * 0.24, -d * 0.45], [s * reach, h * 0.24, d * 0.45]], 0.006, { sides: 12 });
    k.box("main", [0, y, 0], [w * 0.92, 0.004, d * 0.86], 0.001);
    for (const s of [-1, 1]) {
      k.box("main", [0, y, s * d * 0.43], [w * 0.92, box, 0.004], 0.001); k.box("main", [s * w * 0.46, y, 0], [0.004, box, d * 0.86], 0.001);
      for (let i = 0; i < 6; i++) k.cyl("black", [-w * 0.36 + (w * 0.72 * i) / 5, y + 0.05, s * d * 0.43 + (s > 0 ? 0.0021 : -0.0025)], 0.009, 0.0004, { ...Z, sides: 20 });
      k.pipe("metal", [[s * w * 0.46, y + box * 0.8, -d * 0.16], [s * (w * 0.5 - 0.006), y + box * 0.8, -d * 0.16], [s * (w * 0.5 - 0.006), y + box * 0.8, d * 0.16], [s * w * 0.46, y + box * 0.8, d * 0.16]],
        0.006, 0.014, { sides: 14 });
    }
    // Зола под углями: куски лежат на ней, а не висят над дном.
    k.box("grill", [0, y + 0.003, 0], [w * 0.88, 0.028, d * 0.8], 0.008, { steps: 2 });
    for (let i = 0; i < 64; i++) { const a = i * 2.399; const [x, z] = [((i * 0.618) % 1) - 0.5, ((i * 0.382 * 1.7) % 1) - 0.5]; k.at([x * w * 0.8, y + 0.002 + (i % 3) * 0.012, z * d * 0.7], () => k.box("grill",
      [0, 0, 0], [0.045, 0.03, 0.036], 0.009, { steps: 2 }), { ry: a * 57 }); }
    k.moves(run({ kind: "show" }), [0, y + 0.036, 0], () => { for (let i = 0; i < 22; i++) k.ball("flame", [(((i * 0.618) % 1) - 0.5) * w * 0.76, 0, (((i * 0.732) % 1) - 0.5) * d * 0.62], [0.018, 0.007, 0.015],
      { sides: 12, rows: 8 }); });
    const n = p.skewers ?? 5;
    for (let i = 0; i < n; i++) k.at([-w * 0.34 + (w * 0.68 * (i + 0.5)) / n, y + box - 0.0003, 0], () => {
      k.box("steel", [0, 0, 0.02], [0.007, 0.0016, d * 0.96], 0.0004); k.tube("steel", ellipse(0.013, 0.013, 24).map(([a, b]) => [a, 0.0008, b + d * 0.5 + 0.012]), 0.0018, { closed: true, sides: 8 });
      if (p.meat !== false) for (let j = 0; j < 6; j++) k.ball(j % 3 === 2 ? "pipered" : "firebrick", [0, 0.001, -d * 0.3 + j * d * 0.115], [0.02, 0.018, d * 0.052], { sides: 18, rows: 12 });
    });
  },
  /** Календарь: настенный перекидной или домик на стол. */
  calendar(k, { w, d, h }, p) {
    const page = (wide, tall) => {
      k.box("paper", [0, 0, 0], [wide, tall, 0.003], 0.0005);
      const top = tall * (p.picture === false ? 0.94 : 0.5);
      if (p.picture !== false) { k.box("uisky", [0, tall * 0.52, 0.0016], [wide * 0.9, tall * 0.43, 0.0006], 0); k.plate("leaf", [0, tall * 0.52, 0.002], [[-wide * 0.45, 0], [wide * 0.45, 0], [wide * 0.45,
        tall * 0.13], [wide * 0.2, tall * 0.24], [0, tall * 0.12], [-wide * 0.22, tall * 0.29], [-wide * 0.45, tall * 0.1]], 0.0004); }
      k.box("ink", [0, top - tall * 0.05, 0.0016], [wide * 0.4, tall * 0.022, 0.0004], 0);
      for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if (r * 7 + c > 1 && r * 7 + c < 33) k.box(c > 4 ? "accent" : "ink", [(c - 3) * wide * 0.125, top - tall * 0.115 - r * top * 0.15, 0.0016],
        [wide * 0.045, tall * 0.018, 0.0004], 0);
      if (p.mark !== false) k.tube("accent", roundedRect(wide * 0.11, top * 0.12, 0.004).map(([x, y]) => [x + wide * 0.125, top - tall * 0.106 - top * 0.3 + y, 0.0022]), 0.0009, { closed: true, sides: 6 });
    };
    const rings = (y, z, wide) => { for (let i = 0; i < 12; i++) k.tube("metal", ellipse(0.006, 0.006, 20).map(([a, b]) => [-wide * 0.42 + (wide * 0.84 * i) / 11, y + a, z + b]), 0.001, { closed: true, sides: 6 }); };
    if (p.form === "desk") {
      const lean = Math.atan2(d / 2 - 0.004, h - 0.008);
      for (const s of [-1, 1]) k.at([0, 0, s * (d / 2 - 0.004)], () => (s > 0 ? page(w, (h - 0.008) / Math.cos(lean)) : k.box("main", [0, 0, 0], [w, (h - 0.008) / Math.cos(lean), 0.002], 0.0005)), {
        rx: (-s * lean * 180) / Math.PI });
      k.box("main", [0, 0, 0], [w, 0.002, d - 0.004], 0.0005);
      return rings(h - 0.006, 0, w);
    }
    k.at([0, 0, -d / 2 + 0.004], () => { k.box("main", [0, 0, -0.0025], [w, h - 0.012, 0.002], 0.0005); page(w, h - 0.014); rings(h - 0.013, 0.001, w); k.pipe("metal", [[-0.03, h - 0.012, 0], [0, h - 0.002,
      -0.002], [0.03, h - 0.012, 0]], 0.0012, 0.004, { sides: 8 }); });
    return undefined;
  },
  mailbox(k, { w, d, h }, p) {
    const n = p.n ?? 1;
    const tall = h / n;
    for (let i = 0; i < n; i++) k.at([0, i * tall, 0], () => {
      k.box("main", [0, 0, -0.003], [w, tall - (i < n - 1 ? 0.002 : 0), d - 0.006], 0.003);
      k.box("black", [0, tall * 0.78, d / 2 - 0.0058], [w * 0.74, 0.02, 0.0008], 0.0002);
      k.moves({ kind: "turn", axis: "x", angle: -55 }, [0, tall * 0.86, d / 2 - 0.005], () => k.box("main", [0, -tall * 0.11, 0.002], [w * 0.82, tall * 0.11, 0.004], 0.0015));
      k.moves({ kind: "turn", axis: "y", angle: -105 }, [-w / 2 + 0.008, 0, d / 2 - 0.006], () => { k.box("main", [w / 2 - 0.008, tall * 0.04, 0.0015], [w - 0.024, tall * 0.66, 0.003], 0.001); k.cyl("metal",
        [w - 0.05, tall * 0.4, 0.003], 0.009, 0.005, { ...Z, sides: 28 }); k.box("black", [w - 0.05, tall * 0.4 - 0.004, 0.0081], [0.0016, 0.008, 0.0004], 0);
        if (p.number !== false) for (let j = 0; j < 3; j++) k.cyl("black", [w / 2 - 0.008 + (j - 1) * 0.03, tall * 0.16, 0.0029], 0.006, 0.0004, { ...Z, sides: 18 }); });
      if (p.paper) k.box("paper", [0, tall * 0.785, d / 2 + 0.018], [w * 0.62, 0.012, 0.06], 0.004, { steps: 3 });
    });
  },
  /** Душевой поддон: бортик, уклон к сливу, сифон. */
  tray(k, { w, d, h }, p) {
    const shape = p.form === "quarter" ? [[-w / 2, -d / 2], [w / 2, -d / 2], ...Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * (Math.PI / 2); const r = Math.min(w,
      d) * 0.62; return [w / 2 - r + Math.cos(a) * r, d / 2 - r + Math.sin(a) * r]; }), [-w / 2, d / 2]] : roundedRect(w, d, 0.02);
    const inner = shape.map(([x, z]) => [x * (1 - 0.09 / w), z * (1 - 0.09 / d)]);
    k.slab("main", [0, 0, 0], shape, h * 0.55, { r: 0.002 });
    const deep = Math.max(0.004, h * 0.45);
    const loop = (t) => { const i = t * shape.length; const a = Math.floor(i) % shape.length; const f = i - Math.floor(i); const mix = (list) => [0,
      1].map((q) => list[a][q] + (list[(a + 1) % list.length][q] - list[a][q]) * f); return [mix(shape), mix(inner)]; };
    k.sheet("main", [0, h * 0.55, 0], (u, v) => { const [a, b] = loop(1 - v); const steps = [[a, 0], [a, deep], [b, deep], [b, 0.0006]]; const i = Math.min(2,
      Math.floor(u * 3)); const f = u * 3 - i; return [steps[i][0][0] + (steps[i + 1][0][0] - steps[i][0][0]) * f, steps[i][1] + (steps[i + 1][1] - steps[i][1]) * f,
        steps[i][0][1] + (steps[i + 1][0][1] - steps[i][0][1]) * f]; }, 12, shape.length * 2, [0.2, (w + d) * 2]);
    if (p.grip) for (let i = 0; i < Math.floor((d - 0.24) / 0.05); i++) k.box("print", [0, h * 0.55, -d / 2 + 0.12 + i * 0.05], [w * 0.5, 0.0012, 0.012], 0.0005);
    if (p.drain === "line") { k.box("metal", [0, h * 0.55, -d / 2 + 0.085], [w * 0.7, 0.003, 0.05], 0.001); for (let i = 0; i < 22; i++) k.box("black", [-w * 0.32 + (w * 0.64 * i) / 21, h * 0.55 + 0.003,
      -d / 2 + 0.085], [0.012, 0.0003, 0.028], 0); } else { k.cyl("metal", [0, h * 0.55, p.form === "quarter" ? 0 : -d * 0.3], 0.055, 0.005, { sides: 56, bevel: 0.002 }); k.cyl("black", [0, h * 0.55 + 0.005,
        p.form === "quarter" ? 0 : -d * 0.3], 0.012, 0.0003, { sides: 24 }); }
  },
  urinal(k, { w, d, h }, p) {
    const back = -d / 2;
    const cut = (y, a, b) => ({ y, a: a * w * 0.5, b: b * d });
    const rings = [cut(0, 0.34, 0.3), cut(0.08, 0.62, 0.62), cut(0.2, 0.9, 0.94), cut(0.32, 1, 1), cut(0.36, 0.98, 0.99), cut(0.5, 0.92, 0.72), cut(0.75, 0.9, 0.58), cut(0.95, 0.84, 0.54), cut(1, 0.74, 0.46)];
    const at = (list, u) => { const i = Math.min(list.length - 2,
      Math.floor(u * (list.length - 1))); const f = u * (list.length - 1) - i; const e = f * f * (3 - 2 * f); return ["y", "a", "b"].map((q) => list[i][q] + (list[i + 1][q] - list[i][q]) * (q === "y" ? f : e)); };
    // Чаша вдавлена в тело: внутри овала стенка уходит назад.
    k.sheet("main", [0, 0, 0], (u, v) => {
      const [y, a, b] = at(rings, u);
      const t = v * Math.PI;
      const x = Math.cos(t) * a;
      const inner = 1 - (x / (w * 0.35)) ** 2 - ((y - 0.62) / 0.29) ** 2;
      return [x, y * h, back + Math.max(0.012, Math.sin(t) ** 0.8 * b - (inner > 0 ? d * 0.46 * Math.min(1, inner * 1.7) ** 1.25 : 0))];
    }, 110, 110, [h, w * 2]);
    k.slab("main", [0, h - 0.004, back], Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * Math.PI; return [Math.cos(t) * w * 0.37, Math.sin(t) ** 0.8 * d * 0.46]; }), 0.004, { r: 0.0015 });
    k.slab("main", [0, 0, back], Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * Math.PI; return [Math.cos(t) * w * 0.17, Math.sin(t) ** 0.8 * d * 0.3]; }), 0.004, { r: 0.0015 });
    k.lathe("metal", [0, h * 0.42, back + d * 0.36], [[0, 0.004], [0.02, 0.004], [0.024, 0]], { sides: 40, turn: [40, 0, 0] });
    if (p.valve !== false) { k.cyl("metal", [0, h - 0.002, back + d * 0.2], 0.012, 0.09, { sides: 28 }); k.lathe("metal", [0, h + 0.07, back + d * 0.2], [[0, 0], [0.024, 0], [0.026, 0.03], [0.018, 0.045], [0,
      0.047]], { sides: 40, smooth: 3 }); k.moves({ kind: "slide", shift: [0, -0.008, 0] }, [0, h + 0.115, back + d * 0.2], () => k.cyl("steel", [0, 0, 0], 0.014, 0.012, { sides: 32 })); k.pipe("metal", [[0,
        h + 0.09, back + d * 0.2], [0, h + 0.09, back + 0.002]], 0.009, 0.01, { sides: 18 }); }
    if (p.lid) for (const s of [-1, 1]) k.box("metal", [s * w * 0.1, h * 0.93 - 0.01, back + d * 0.51 + 0.016], [0.018, 0.045, d * 0.18 + 0.032], 0.003);
    if (p.lid) k.moves({ kind: "turn", axis: "x", angle: -100 }, [0, h * 0.93, back + d * 0.6], () => k.slab("panel", [0, -h * 0.34, 0.03], ellipse(w * 0.4, h * 0.36, 56), 0.012, { r: 0.004, ...Z }));
  },
  /** Лента в алюминиевом профиле: матовый рассеиватель, заглушки, провод. */
  ledstrip(k, { w, d, h }, p) {
    const bare = p.form === "bare";
    if (bare) {
      k.box("print", [0, 0, 0], [w, 0.0014, Math.min(d, 0.012)], 0.0003);
      const n = Math.min(240, Math.round(w * 60));
      for (let i = 0; i < n; i++) k.box("glow", [-w / 2 + (w * (i + 0.5)) / n, 0.0013, 0], [0.0045, 0.0014, 0.0045], 0.0004);
    } else {
      const corner = p.form === "corner";
      k.at([0, 0, 0], () => {
        k.box("metal", [0, 0, 0], [w, h * 0.3, d], 0.0008);
        for (const s of [-1, 1]) k.box("metal", [0, 0, s * (d / 2 - 0.0008)], [w, h * 0.9, 0.0016], 0.0004);
        k.box("glow", [0, h * 0.3, 0], [w - 0.004, h * 0.68, d - 0.0036], Math.min(0.003, h * 0.3), { steps: 3 });
        for (const s of [-1, 1]) k.box("metal", [s * (w / 2 - 0.001), 0, 0], [0.002, h, d], 0.0005);
      }, { rx: corner ? 45 : 0 });
    }
    if (p.cord !== false) k.curve("cord", [[w / 2 - 0.004, h * 0.25, 0], [w / 2 + 0.02, h * 0.2, 0], [w / 2 + 0.05, 0.003, -d * 0.3]], 0.0018, { sides: 8 });
    k.light([0, h + 0.01, 0], { power: (p.power ?? 900) * w, kelvin: p.kelvin ?? 3000 });
  },
  /** Рулоны и пачка туалетной бумаги. */
  rolls(k, { w, d, h }, p) {
    const n = p.n ?? 4;
    const cols = Math.min(n, 2);
    const r = Math.min(w / cols, d) / 2;
    const rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) k.at([(i % cols) * r * 2 - (cols - 1) * r, (Math.floor(i / cols) * h) / rows, 0], () => {
      const tall = h / rows;
      k.lathe("paper", [0, 0, 0], [[r * 0.4, 0], [r * 0.985, 0.0006], [r * 0.985, tall - 0.0006], [r * 0.4, tall], [r * 0.4, 0]], { sides: 64 });
      k.lathe("cardboard", [0, 0.0008, 0], [[r * 0.36, 0], [r * 0.41, 0], [r * 0.41, tall - 0.0016], [r * 0.36, tall - 0.0016]], { sides: 40 });
      if (p.quilt !== false) for (let j = 1; j < 5; j++) k.tube("print", ellipse(r * 0.985, r * 0.985, 48).map(([x, z]) => [x, (tall * j) / 5, z]), 0.0003, { closed: true, sides: 4 });
    });
    if (p.pack) for (const s of [-1, 1]) k.box("accent", [0, h * 0.4, s * (d / 2 + 0.0005)], [w * 0.98, h * 0.2, 0.001], 0.0003);
  },
  /** Занавеска для ванны и душа на штанге с кольцами. Сборка сдвигает её к краю. */
  showercurtain(k, { w, d, h }, p) {
    const n = Math.max(6, Math.round(w / 0.15));
    const y = h - 0.03;
    k.tube("metal", [[-w / 2, y, 0], [w / 2, y, 0]], 0.0125, { sides: 24 });
    for (const s of [-1, 1]) k.cyl("metal", [s < 0 ? -w / 2 : w / 2 - 0.012, y, 0], 0.03, 0.012, { ...X, sides: 40, bevel: 0.002 });
    const span = w * (p.drawn ? 0.3 : 0.94);
    const left = -w / 2 + 0.03;
    const deep = Math.min(d * 0.46, p.drawn ? 0.06 : 0.032);
    const wave = (t) => Math.sin(t * n * Math.PI * 2);
    const cloth = (u, v) => [left + v * span + 0.006 * Math.sin(v * n * Math.PI * 4), y - 0.05 - u * (h - 0.1), wave(v) * deep * (0.72 + 0.28 * u) * (1 + 0.12 * Math.sin(v * 37 + u * 3))];
    k.sheet(p.clear ? "tulle" : "main", [0, 0, 0], cloth, 16, n * 22, [h, w * 1.3]);
    if (p.border) k.sheet("accent", [0, 0, 0.0012], (u, v) => cloth(0.9 + u * 0.1, v), 3, n * 22, [h * 0.1, w * 1.3]);
    k.tube(p.clear ? "tulle" : "main", Array.from({ length: n * 14 + 1 }, (_, i) => cloth(0, i / (n * 14))), 0.0022, { sides: 6 });
    for (let i = 0; i < n; i++) { const [x, top, z] = cloth(0, (i + 0.5) / n); k.at([x, y - 0.012, z * 0.5], () => k.tube("metal", ellipse(0.03, 0.017, 28).map(([a, b]) => [0, a - 0.012, b]), 0.0016, {
      closed: true, sides: 8 })); k.ball("metal", [x, top, z], [0.005, 0.005, 0.005], { sides: 14 }); }
  },
  /** Видеокамера: корпус, объектив, откидной экран. */
  camcorder(k, { w, d, h }, p) {
    k.box("main", [0, h * 0.06, 0], [w * 0.62, h * 0.78, d * 0.72], w * 0.16, { steps: 6 });
    k.cyl("main", [0, h * 0.5, d * 0.3], w * 0.27, d * 0.16, { ...Z, sides: 56 });
    k.cyl("metal", [0, h * 0.5, d * 0.45], w * 0.275, 0.004, { ...Z, sides: 56 });
    k.lathe("blackglass", [0, h * 0.5, d * 0.455], [[0, 0.004], [w * 0.17, 0.002], [w * 0.22, 0]], { ...Z, sides: 48 });
    k.box("dark", [0, h * 0.62, -d * 0.4], [w * 0.3, h * 0.2, d * 0.14], 0.006, { steps: 3 });
    k.cyl("glowred", [w * 0.12, h * 0.36, -d * 0.362], 0.007, 0.003, { ...Z, sides: 24 });
    k.box("dark", [0, h * 0.835, d * 0.12], [w * 0.2, h * 0.05, d * 0.2], 0.004);
    k.moves({ kind: "turn", axis: "y", angle: -95 }, [-w * 0.312, h * 0.16, d * 0.24], () => { k.box("main", [-0.004, 0, -d * 0.24], [0.009, h * 0.56, d * 0.46], 0.003); k.box("screen", [0.0008, h * 0.04,
      -d * 0.24], [0.0008, h * 0.48, d * 0.4], 0); });
    if (p.strap !== false) k.sheet("accent", [0, 0, 0], (u, v) => [w * 0.3 + Math.sin(u * Math.PI) * w * 0.17, h * (0.34 + 0.16 * v), (u - 0.5) * d * 0.56], 20, 2, [d * 0.6, 0.03]);
    if (p.mic) { k.cyl("metal", [0, h * 0.94, -d * 0.02], 0.009, d * 0.24, { ...Z, sides: 28 }); k.box("dark", [0, h * 0.86, d * 0.1], [0.012, h * 0.1, 0.02], 0.002); }
    k.box("rubber", [0, 0, 0], [w * 0.4, h * 0.07, d * 0.4], 0.003);
  },
};
export function everyday(k, o, p) {
  (KINDS[p.kind] ?? KINDS.slippers)(k, o, p);
}
