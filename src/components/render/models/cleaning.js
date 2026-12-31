/** Уборка, стирка и бытовая химия: бутылки, вёдра, мусор, утюги, сушилки. */
import { ellipse, roundedRect } from "../geometry.js";

const TAU = Math.PI * 2;
/** Этикетка: светлый прямоугольник, цветная полоса и строки «текста». */
function label(k, [x, y, z], w, h, slot = "accent") {
  k.box("paper", [x, y, z], [w, h, 0.0008], 0.0002);
  k.box(slot, [x, y + h * 0.56, z + 0.0004], [w, h * 0.28, 0.0008], 0);
  for (let i = 0; i < 3; i++) k.box("ink", [x - w * 0.08 * i, y + h * (0.4 - i * 0.12), z + 0.0004], [w * (0.7 - 0.16 * i), h * 0.045, 0.0007], 0);
}
/** Бутылки бытовой химии: спрей, канистра с ручкой, гель под ободок, флакон, порошок, капсулы, губки. */
const GOODS = {
  spray(k, h, slot) {
    k.slab(slot, [0, 0, 0], roundedRect(0.086, 0.052, 0.02), h * 0.55, { r: 0.008, steps: 4 });
    k.lathe(slot, [0, h * 0.55, 0], [[0.034, 0], [0.024, h * 0.09], [0.0135, h * 0.16], [0.0135, h * 0.2]], { sides: 36, sz: 0.8 });
    k.cyl("plate", [0, h * 0.74, 0], 0.0165, h * 0.06, { sides: 28 });
    k.box("plate", [0.008, h * 0.8, 0], [0.066, h * 0.12, 0.026], 0.007, { steps: 4 });
    k.box("accent", [0.044, h * 0.835, 0], [0.012, 0.014, 0.014], 0.002);
    k.pipe("accent", [[0.026, h * 0.82, 0], [0.034, h * 0.74, 0], [0.024, h * 0.68, 0]], 0.0045, 0.01, { flat: 1.5 });
    label(k, [0, h * 0.14, 0.0262], 0.058, h * 0.32);
  },
  jug(k, h, slot) {
    k.slab(slot, [0, 0, 0], roundedRect(0.17, 0.085, 0.026), h * 0.62, { r: 0.012, steps: 4 });
    k.pipe(slot, [[-0.05, h * 0.6, 0], [-0.052, h * 0.84, 0], [0.02, h * 0.86, 0], [0.034, h * 0.6, 0]], 0.0165, 0.03, { sides: 24 });
    k.cyl(slot, [0.046, h * 0.6, 0], 0.024, h * 0.22, { sides: 32 });
    k.lathe("accent", [0.046, h * 0.8, 0], [[0, 0], [0.031, 0], [0.032, 0.003], [0.029, h * 0.17], [0, h * 0.175]], { sides: 40 });
    label(k, [0, h * 0.12, 0.0427], 0.12, h * 0.4);
  },
  duck(k, h, slot) {
    k.slab(slot, [0, 0, 0], roundedRect(0.082, 0.056, 0.022), h * 0.62, { r: 0.01, steps: 4 });
    k.pipe(slot, [[0, h * 0.58, 0], [0, h * 0.78, 0], [0.034, h * 0.92, 0]], 0.0155, 0.022, { sides: 26 });
    k.at([0.032, h * 0.9, 0], () => k.lathe("accent", [0, 0, 0], [[0, 0], [0.0165, 0], [0.0155, 0.028], [0.007, 0.034], [0, 0.034]], { sides: 28 }), { rz: -66 });
    label(k, [0, h * 0.12, 0.0282], 0.054, h * 0.36);
  },
  bottle(k, h, slot) {
    k.lathe(slot, [0, 0, 0], [[0, 0], [0.036, 0], [0.039, 0.004], [0.039, h * 0.62], [0.03, h * 0.75], [0.014, h * 0.82], [0.014, h * 0.86]], { sides: 44 });
    k.lathe("plate", [0, h * 0.85, 0], [[0, 0], [0.0175, 0], [0.0175, h * 0.09], [0.007, h * 0.11], [0.007, h * 0.15], [0, h * 0.15]], { sides: 28 });
    k.lathe("paper", [0, h * 0.16, 0], [[0.0393, 0], [0.0396, 0.0005], [0.0396, h * 0.36], [0.0393, h * 0.362]], { sides: 44 });
    k.lathe("accent", [0, h * 0.36, 0], [[0.0397, 0], [0.0399, 0.0005], [0.0399, h * 0.09], [0.0397, h * 0.091]], { sides: 44 });
  },
  powder(k, h, slot) {
    k.box(slot, [0, 0, 0], [0.17, h, 0.07], 0.002);
    k.box("accent", [0, h * 0.34, 0.0352], [0.17, h * 0.4, 0.0008], 0);
    k.box("paper", [0, h * 0.42, 0.0357], [0.11, h * 0.2, 0.0008], 0);
    k.box("dark", [0.05, h * 0.86, 0.0354], [0.05, 0.002, 0.0006], 0);
  },
  pods(k, h, slot) {
    k.lathe("clearware", [0, 0, 0], [[0, 0], [0.056, 0], [0.06, 0.004], [0.06, h * 0.8], [0.056, h * 0.82]], { sides: 44 });
    k.lathe(slot, [0, h * 0.8, 0], [[0, 0], [0.063, 0], [0.063, h * 0.18], [0, h * 0.2]], { sides: 44 });
    for (let i = 0; i < 22; i++) k.cushion(i % 2 ? "pipeblue" : "accent", [Math.cos(i * 2.4) * 0.034, 0.003 + i * Math.min(0.0044, (h * 0.68) / 22), Math.sin(i * 2.4) * 0.034], [0.036, 0.018, 0.036], { r: 0.007,
      puff: [0.002, 0.004, 0.002], cells: 5 });
  },
  sponges(k, h) {
    for (let i = 0; i < 4; i++) { k.box(i % 2 ? "uiamber" : "accent", [0, i * h * 0.24, 0], [0.095, h * 0.17, 0.065], 0.005); k.box("leaf", [0, i * h * 0.24 + h * 0.17, 0], [0.095, h * 0.06, 0.065], 0.003); }
  },
};
const ORDER = ["spray", "jug", "bottle", "duck", "powder", "pods", "sponges"];

const KINDS = {
  goods(k, { w, d, h }, p) {
    const one = GOODS[p.form];
    if (one) return k.at([0, 0, 0], () => one(k, h, "main"));
    const n = p.n ?? 6;
    const list = ORDER.slice(0, Math.min(n, 7));
    for (let i = 0; i < n; i++) k.at([-w / 2 + (w * (i + 0.5)) / n, 0, (i % 2 ? 1 : -1) * d * 0.08], () => GOODS[list[i % list.length]](k, h * [0.96, 0.9, 1, 0.92, 0.86, 0.56, 0.5][i % list.length],
      ["plate", "main", "ivory", "pipeblue"][i % 4]), { ry: (i * 37) % 24 - 12, s: Math.min(1, w / n / 0.13) });
    if (p.caddy) { k.box("accent", [0, 0, 0], [w, 0.004, d], 0.001); for (const s of [-1, 1]) { k.box("accent", [s * w / 2, 0, 0], [0.004, h * 0.4, d], 0.001); k.box("accent", [0, 0, s * d / 2], [w, h * 0.4,
      0.004], 0.001); } k.pipe("metal", [[-w / 2, h * 0.36, 0], [-w / 2, h * 1.12, 0], [w / 2, h * 1.12, 0], [w / 2, h * 0.36, 0]], 0.006, 0.04); }
    return k;
  },
  /** Ведро с отжимом, корыто, таз. */
  pail(k, { w, d, h }, p) {
    const sz = d / w;
    if (p.form === "basin") k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.36, 0], [w * 0.38, 0.004], [w * 0.48, h * 0.94], [w * 0.5, h * 0.95], [w * 0.5, h], [w * 0.47, h], [w * 0.365, 0.01], [0, 0.008]], {
      sides: 64, sz });
    else {
      k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.36, 0], [w * 0.38, 0.004], [w * 0.47, h * 0.94], [w * 0.5, h * 0.95], [w * 0.5, h], [w * 0.46, h], [w * 0.365, 0.01], [0, 0.008]], { sides: 64, sz });
      k.tube("metal", Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI; return [Math.cos(a) * w * 0.5, h * 0.92 + Math.sin(a) * h * 0.14, Math.sin(a) * w * 0.44 * sz]; }), 0.0032, { sides: 10 });
      k.cyl("plate", [-0.05, h * 0.92 + h * 0.13, w * 0.43 * sz], 0.0085, 0.1, { turn: [0, 0, -90], sides: 20 });
      if (p.form === "spin") { for (const s of [-1, 1]) k.box("metal", [w * 0.13, h * 0.926, s * d * 0.345], [0.05, 0.008, d * 0.31], 0.002); k.lathe("metal", [w * 0.13, h * 0.62, 0], [[0, 0], [w * 0.2, 0],
        [w * 0.23, h * 0.3], [w * 0.24, h * 0.31]], { sides: 48 }); for (let i = 0; i < 20; i++) k.at([w * 0.13, 0, 0],
        () => k.box("dark", [0, h * 0.68, w * 0.214], [0.006, h * 0.18, 0.003], 0.001), { ry: i * 18 }); }
      if (p.form === "wring") { k.lathe("accent", [w * 0.12, h * 0.8, 0], [[w * 0.07, 0], [w * 0.16, h * 0.02], [w * 0.24, h * 0.2]], { sides: 44 }); for (const s of [-1, 1]) k.box("accent", [w * 0.12, h * 0.96,
        s * d * 0.4], [0.05, 0.012, d * 0.2], 0.003); k.box("accent", [w * 0.4, h * 0.96, 0], [w * 0.16, 0.012, 0.05], 0.003); }
    }
    if (p.water) k.cyl("water", [0, h * 0.5, 0], w * 0.42, 0.003, { sides: 48 });
  },
  /** Мусор: педаль, сенсор, качающаяся крышка, сетка, раздельный сбор, пакет, контейнер на колёсах. */
  trash(k, { w, d, h }, p) {
    const n = p.n ?? 1;
    const each = w / n;
    const round = p.form !== "square" && p.form !== "sort" && p.form !== "wheels" && p.form !== "sensor";
    for (let i = 0; i < n; i++) k.at([-w / 2 + each * (i + 0.5), 0, 0], () => {
      const slot = "main";
      const tag = ["pipeblue", "uiamber", "leaf", "print"][i % 4];
      const group = `lid${i}`;
      if (p.form === "mesh") {
        for (let j = 0; j < 44; j++) { const a = (j / 44) * TAU; for (const t of [1, -1]) k.tube("metal", Array.from({ length: 7 }, (_, s) => {
          const q = a + (t * s * 0.5) / 6; const r = each * (0.38 + (0.12 * s) / 6); return [Math.cos(q) * r, 0.006 + ((h - 0.012) * s) / 6, (Math.sin(q) * r * d) / each]; }), 0.0008, { sides: 4 }); }
        for (const [y, r] of [[0.004, 0.38], [h - 0.004, 0.5]]) k.tube("metal", ellipse(each * r, d * r, 64).map(([x, z]) => [x, y, z]), 0.004, { closed: true });
        return k.cyl("metal", [0, 0, 0], each * 0.38, 0.003, { sides: 48 });
      }
      if (round) k.lathe(slot, [0, 0.012, 0], [[0, 0], [each * 0.45, 0], [each * 0.47, 0.006], [each * 0.47, h * 0.84], [each * 0.46, h * 0.85]], { sides: 64, sz: d / each });
      else k.slab(slot, [0, 0.012, 0], roundedRect(each * 0.96, d * 0.94, p.form === "wheels" ? 0.05 : 0.024), h * 0.84, { r: 0.004 });
      k.cyl("dark", [0, 0, 0], Math.min(each, d) * 0.44, 0.014, { sides: 48 });
      if (p.form === "sort") { k.box(tag, [0, h * 0.4, d * 0.4705], [each * 0.4, each * 0.4, 0.0012], 0.004); for (let j = 0; j < 3; j++) k.at([0, h * 0.4 + each * 0.2, d * 0.472], () => k.box("paper", [0,
        each * 0.075, 0], [each * 0.13, 0.008, 0.001], 0), { rz: j * 120 }); }
      const top = h * 0.852;
      if (p.form === "swing") { k.lathe("accent", [0, top, 0], [[each * 0.48, 0], [each * 0.46, h * 0.05], [each * 0.3, h * 0.145], [each * 0.3, h * 0.14]], { sides: 56, sz: d / each }); return k.moves({
        kind: "turn", axis: "x", angle: -48, group }, [0, h * 0.98, 0], () => k.slab("accent", [0, 0, 0], ellipse(each * 0.3, d * 0.3), 0.008, { r: 0.003 })); }
      k.moves({ kind: "turn", axis: "x", angle: -80, group }, [0, top + 0.004, -d * 0.45], () => {
        if (round) k.lathe(p.form === "pedal" ? "metal" : "accent", [0, 0, d * 0.45], [[each * 0.48, 0], [each * 0.48, h * 0.03], [each * 0.36, h * 0.09], [0, h * 0.1]], { sides: 60, sz: d / each });
        else k.slab(p.form === "sensor" ? "dark" : p.form === "sort" ? tag : "accent", [0, 0, d * 0.45], roundedRect(each * 0.98, d * 0.97, p.form === "wheels" ? 0.05 : 0.026), h * 0.07, { r: 0.01, steps: 4 });
        if (p.form === "sensor") { k.box("screen", [0, h * 0.0702, d * 0.8], [each * 0.24, 0.001, 0.03], 0); k.cyl("glowblue", [each * 0.2, h * 0.07, d * 0.8], 0.003, 0.0012, { sides: 12 }); }
        if (p.form === "wheels") k.box("accent", [0, h * 0.03, d * 0.94], [each * 0.5, 0.02, 0.04], 0.006);
      });
      if (p.bag !== false) { k.sheet("plate", [0, 0, 0], (u, v) => { const a = v * TAU; const q = (round ? 0.481 : 0.49) + 0.004 * Math.sin(v * 70); const sq = round ? 1 : 1 / Math.max(Math.abs(Math.cos(a)),
        Math.abs(Math.sin(a))); return [Math.cos(a) * each * q * sq, top - 0.05 + u * 0.054 + 0.004 * Math.sin(v * 40), Math.sin(a) * d * (q - 0.01) * sq]; }, 3, 90, [0.05, 1]); k.inside(() => k.cyl("dark", [0,
          top - 0.06, 0], each * 0.468, 0.002, { sides: 48, sz: d / each })); }
      if (!p.form || p.form === "pedal" || p.form === "square") k.moves({ kind: "turn", axis: "x", angle: 12, group }, [0, 0.018, d * 0.46], () => k.box("metal", [0, -0.006, 0.022], [0.07, 0.01, 0.05], 0.004));
      if (p.form === "wheels") for (const s of [-1, 1]) { k.cyl("rubber", [s * each * 0.42 - 0.02, 0.075, -d * 0.46], 0.075, 0.04, { turn: [0, 0, -90], sides: 40 }); k.cyl("plate", [s * each * 0.42 - 0.021,
        0.075, -d * 0.46], 0.04, 0.042, { turn: [0, 0, -90], sides: 28 }); }
    });
  },
  /** Утюг на пятке или парогенератор со станцией. */
  iron(k, { w, d, h }, p) {
    const sole = (l, wide) => Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * TAU; const x = Math.cos(a); return [(x * l) / 2, (Math.sin(a) * wide * (x > 0 ? 1 - 0.8 * x ** 2.4 : 1)) / 2]; });
    const body = () => {
      const l = p.form === "station" ? w * 0.72 : w;
      const wide = Math.min(d, 0.12);
      k.slab("metal", [0, 0, 0], sole(l, wide), 0.006, { r: 0.002 });
      k.slab("dark", [0, 0.006, 0], sole(l * 0.98, wide * 0.97), 0.012, { r: 0.003 });
      k.sheet("main", [0, 0.017, 0], (u, v) => { const q = sole(l * 0.96, wide * 0.94); const m = q[Math.round(v * 48) % 48]; const s = 1 - u ** 2.2 * 0.62; return [m[0] * s - l * 0.06 * u, u ** 0.8 * 0.056,
        m[1] * s]; }, 16, 48, [0.06, 0.6]);
      k.pipe("main", [[-l * 0.3, 0.06, 0], [-l * 0.38, 0.128, 0], [l * 0.12, 0.132, 0], [l * 0.2, 0.062, 0]], 0.0165, 0.04, { sides: 26, flat: 1.2 });
      k.cyl("accent", [-l * 0.02, 0.07, 0], 0.024, 0.012, { sides: 36, bevel: 0.002 });
      for (const x of [0.02, 0.06]) k.cyl("accent", [l * x, 0.144, 0], 0.0075, 0.006, { sides: 18 });
      for (let i = 0; i < 18; i++) k.cyl("dark", [-l * 0.3 + (i % 9) * l * 0.07, -0.0004, (i < 9 ? 1 : -1) * wide * 0.2], 0.0022, 0.0008, { sides: 8 });
      k.curve("cord", [[-l * 0.38, 0.115, 0], [-l * 0.54, 0.1, 0.03], ...(p.form === "flat" || p.form === "station" ? [[-l * 0.6, 0.02, 0.05], [-l * 0.36, 0.006, wide * 0.8], [0, 0.005,
        wide * 0.72]] : [[-l * 0.46, 0.04, wide * 0.6], [-l * 0.465, -0.03, wide * 0.7], [-l * 0.48, -0.1, wide * 0.5]])], 0.0034, { sides: 8 });
    };
    if (p.form === "station") {
      k.slab("main", [0, 0, 0], roundedRect(w, d, 0.05), h * 0.42, { r: 0.02, steps: 5 });
      k.slab("clearware", [-w * 0.34, h * 0.08, 0], roundedRect(w * 0.26, d * 0.9, 0.03), h * 0.36, { r: 0.01 });
      k.box("screen", [w * 0.42, h * 0.2, d * 0.36], [0.03, 0.02, 0.05], 0.002);
      return k.at([w * 0.06, h * 0.45, 0], body, { rz: 6 });
    }
    return k.at([0, p.form === "flat" ? 0 : w * 0.5, 0], body, { rz: p.form === "flat" ? 0 : 90 });
  },
  /** Отпариватель напольный. */
  steamer(k, { w, d, h }, p) {
    k.cyl("metal", [w * 0.3, 0.178, d * 0.22], 0.02, 0.012, { sides: 32 }); k.box("ink", [w * 0.3, 0.19, d * 0.22 - 0.012], [0.0016, 0.0006, 0.012], 0); k.cyl("glowred", [w * 0.18, 0.179, d * 0.3], 0.003, 0.002,
      { sides: 12 });
    k.cyl("dark", [0, 0.33, -d * 0.1], 0.026, 0.02, { sides: 28 });
    if (p.shirt) {
      k.sheet("accent", [0, h * 0.94, d * 0.24], (u, v) => { const a = v * Math.PI * 2; const [s, c] = [Math.sin(a),
        Math.cos(a)]; const half = 0.21 - 0.02 * Math.sin(u * 3); return [c * half + 0.004 * Math.sin(a * 9) * u, -u * 0.68 - Math.max(0, Math.abs(c) - 0.3) * 0.12 * (1 - u),
          s * (0.022 + 0.03 * u) + 0.006 * Math.sin(a * 7) * u]; }, 26, 60, [0.7, 0.9]);
      for (const s of [-1, 1]) k.curve("accent", [[s * 0.19, h * 0.94 - 0.1, d * 0.24], [s * 0.25, h * 0.94 - 0.3, d * 0.25], [s * 0.24, h * 0.94 - 0.56, d * 0.26]], (t) => 0.046 - 0.012 * t, { sides: 22 });
      for (let i = 0; i < 6; i++) k.cyl("paper", [0, h * 0.94 - 0.08 - i * 0.095, d * 0.24 + 0.0246 + i * 0.0034], 0.0055, 0.0016, { turn: [90, 0, 0], sides: 14 });
    }
    if (p.mitt) k.at([-w * 0.44, h * 0.42, d * 0.24], () => { k.pipe("metal", [[0, 0.22, 0], [0, 0.25, 0], [w * 0.44 - 0.03, 0.25, -d * 0.04]], 0.003, 0.01); k.cushion("accent2", [0, 0, 0], [0.15, 0.24, 0.03], {
      r: 0.014, puff: [0.004, 0.004, 0.008] }); k.cushion("accent2", [0.09, 0.09, 0], [0.05, 0.1,
      0.028], { r: 0.013, puff: [0.003, 0.003, 0.005] }); });
    k.slab("main", [0, 0.02, 0], roundedRect(w, d, 0.06), 0.16, { r: 0.03, steps: 5 });
    k.slab("clearware", [0, 0.18, -d * 0.1], roundedRect(w * 0.7, d * 0.5, 0.04), 0.16, { r: 0.01 });
    for (const s of [-1, 1]) k.cyl("rubber", [s * w * 0.42 - 0.012, 0.03, -d * 0.3], 0.03, 0.024, { turn: [0, 0, -90], sides: 28 });
    for (const s of [-1, 1]) k.tube("metal", [[s * 0.03, 0.18, d * 0.2], [s * 0.03, h * 0.962, d * 0.2]], 0.009);
    k.pipe("main", [[-0.17, h * 0.92, d * 0.2], [0, h * 0.97, d * 0.2], [0.17, h * 0.92, d * 0.2]], 0.01, 0.06);
    k.curve("cord", [[w * 0.2, 0.18, 0], [w * 0.7, h * 0.2, d * 0.3], [w * 0.5, h * 0.6, d * 0.4], [0.02, h * 0.82, d * 0.28]], 0.0125, { sides: 14 });
    k.at([0, h * 0.8, d * 0.3], () => { k.pipe("main", [[0, -0.06, 0], [0, 0.06, 0], [0, 0.1, 0.03]], 0.0155, 0.02); k.slab("metal", [0, 0.09, 0.05], roundedRect(0.13, 0.05, 0.02), 0.02, { r: 0.004 }); });
  },
  /** Швабры, щётки и совки: насадка меняется. */
  mop(k, { w, d, h }, p) {
    const headY = p.form === "string" ? 0.16 : p.form === "broom" ? 0.17 : 0.05;
    k.tube("metal", [[0, headY, 0], [0, h - 0.16, 0]], 0.011, { sides: 22 });
    k.cyl("accent", [0, h * 0.5, 0], 0.0145, 0.05, { sides: 22 });
    k.lathe("main", [0, h - 0.17, 0], [[0.011, 0], [0.0145, 0.006], [0.0145, 0.15], [0.009, 0.17], [0, 0.17]], { sides: 26 });
    k.tube("metal", ellipse(0.012, 0.012, 20).map(([a, b]) => [a, h + 0.008 + b, 0]), 0.0016, { closed: true, sides: 6 });
    if (p.form === "string") { k.lathe("main", [0, 0.12, 0], [[0, 0], [0.07, 0], [0.05, 0.03], [0.014, 0.06]], { sides: 36 }); for (let i = 0; i < 64; i++) {
      const a = i * 2.4; const r = w * (0.24 + 0.22 * ((i * 7) % 10) / 10); k.curve("paper", [[Math.cos(a) * 0.04, 0.125, Math.sin(a) * 0.04], [Math.cos(a) * r * 0.7, 0.07, Math.sin(a) * r * 0.7],
        [Math.cos(a) * r, 0.005, Math.sin(a) * r]], 0.0042, { sides: 6, steps: 5 }); } }
    else if (p.form === "broom") { k.box("main", [0, 0.13, 0], [w, 0.05, 0.05], 0.012, { steps: 4 }); for (let i = 0; i < 150; i++) {
      const x = ((i % 50) / 49 - 0.5) * w * 0.95; const z = (Math.floor(i / 50) - 1) * 0.014; k.tube("dark", [[x, 0.135, z], [x * 1.08, 0.002, z * 2.4]], 0.0016, { sides: 4 }); } }
    else if (p.form === "squeegee") { k.box("main", [0, 0.03, 0], [w, 0.024, 0.024], 0.005); k.box("rubber", [0, 0, 0], [w * 1.01, 0.034, 0.006], 0.0015); }
    else { k.box("main", [0, 0.02, 0], [w, 0.018, d], 0.007); k.box("accent", [0, 0, 0], [w * 1.03, 0.022, d * 1.08], 0.009); k.lathe("main", [0, 0.034, 0], [[0, 0], [0.03, 0], [0.014, 0.034], [0, 0.034]], {
      sides: 28 }); }
    if (p.pan) k.at([w * 0.5 + 0.17, 0, 0], () => { k.box("accent", [0, 0, 0], [0.28, 0.004, 0.24], 0.001); for (const s of [-1, 1]) k.box("accent", [s * 0.138, 0, 0], [0.004, 0.07, 0.24],
      0.001); k.box("accent", [0, 0, -0.118], [0.28, 0.1, 0.004], 0.001); k.tube("metal", [[0, 0.08, -0.12], [0, h * 0.66, -0.12]], 0.0095); });
  },
  /** Сушилка-башня, стенная гармошка, «зонтик». */
  airer(k, { w, d, h }, p) {
    if (p.form === "wall") {
      // Раздвижная «гармошка»: ножницы по бокам держат прутья.
      for (const s of [-1, 1]) k.box("plate", [s * (w / 2 - 0.03), h * 0.5 - 0.009, 0], [0.006, 0.018, d - 0.02], 0.002);
      k.box("plate", [0, h * 0.4, -d / 2 + 0.012], [w, 0.05, 0.024], 0.006);
      for (const s of [-1, 1]) k.box("plate", [s * (w / 2 - 0.03), h * 0.4, -d / 2 + 0.03], [0.014, h * 0.1 + 0.012, 0.04], 0.002);
      for (let i = 0; i < 7; i++) k.tube("metal", [[-w / 2 + 0.02, h * 0.5, -d / 2 + 0.05 + (i * (d - 0.07)) / 6], [w / 2 - 0.02, h * 0.5, -d / 2 + 0.05 + (i * (d - 0.07)) / 6]], 0.0055);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (const q of [-1, 1]) k.at([s * (w / 2 - 0.03), h * 0.5, -d / 2 + 0.05 + ((i + 0.5) * (d - 0.07)) / 6], () => k.box("plate", [0, -h * 0.3, 0],
        [0.004, h * 0.6, 0.012], 0.001), { rx: q * 22 });
      return k;
    }
    const tiers = p.tiers ?? 3;
    const post = (x, z) => [x * (w / 2), z * (d * 0.42)];
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const [a, b] = post(x, z); k.tube("metal", [[a, 0.036, b], [a, h, b]], 0.0085); }
    for (let t = 0; t < tiers; t++) { const y = 0.24 + ((h - 0.28) * (t + 1)) / tiers - (h - 0.28) / tiers * 0.2; k.tube("metal", roundedRect(w, d, 0.03).map(([x, z]) => [x, y, z]), 0.006, {
      closed: true }); for (let i = 1; i < 10; i++) k.tube("metal", [[-w / 2 + (w * i) / 10, y, -d / 2], [-w / 2 + (w * i) / 10, y, d / 2]], 0.0026, { sides: 8 }); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { k.cyl("rubber", [x * (w / 2), 0.022, z * d * 0.42 - 0.009], 0.022, 0.018, { turn: [90, 0, 0], sides: 24 }); }
    if (p.linen) for (let i = 0; i < 4; i++) k.sheet(i % 2 ? "accent" : "sheet", [-w * 0.3 + i * w * 0.2, 0.24 + (h - 0.28) * (1 - 0.2 / tiers) + 0.003, 0], (u,
      v) => [0.006 * Math.sin(u * 9 + v * 4) + (u < 0.5 ? -0.004 : 0.004),
      -Math.abs(u - 0.5) * 0.62, (v - 0.5) * d * 0.7], 24, 12, [0.6, d * 0.7]);
    return k;
  },
};
export function cleaning(k, o, p) {
  (KINDS[p.kind] ?? KINDS.goods)(k, o, p);
}
