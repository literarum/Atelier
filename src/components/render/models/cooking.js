/** Плиты, духовки, вытяжки, микроволновки. Лицевая сторона смотрит на +z, начало координат — середина пола под предметом. */
import { grate, hinge, hollow, knob, run } from "./carcass.js";

const DISPLAY = "screen";

/** Духовой шкаф: панель, камера с решёткой и противнем, дверца. Начало — середина фасада, d — глубина камеры. */
export function ovenFace(k, w, h, d = 0.42, p = {}) {
  const panel = Math.min(0.1, h * 0.2);
  k.box("black", [0, h / 2 - panel, 0], [w, panel, 0.02], 0.002);
  k.box(DISPLAY, [0, h / 2 - panel * 0.72, 0.0095], [w * 0.2, panel * 0.44, 0.002], 0.0004);
  if ((p.control ?? "knobs") === "knobs") for (const s of [-1, 1]) {
    knob(k, "metal", [s * w * 0.3, h / 2 - panel / 2, 0.01], Math.min(0.02, panel * 0.26), { angle: 120 });
    for (let i = 0; i < 9; i++) k.at([s * w * 0.3, h / 2 - panel / 2, 0.0102], () => k.box("print", [0, Math.min(0.026, panel * 0.34), 0], [0.0012, 0.0036, 0.0004], 0), { rz: i * 32 - 128 });
  } else for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.cyl("print", [s * w * (0.18 + i * 0.075), h / 2 - panel / 2, 0.01], 0.0052, 0.0006, { turn: [90, 0, 0], sides: 18 });
  if (p.food) k.moves({ kind: "slide", shift: [0, 0, 0.26] }, [0, -h / 2 + (h - panel - 0.004) * (p.food === "pie" ? 0.26 : 0.265) + (p.food === "pie" ? 0.0 : 0.01), -d / 2], () => { if (p.food === "pie") {
    k.cyl("cardboard", [0, 0, 0], 0.12, 0.03, { sides: 48,
    bevel: 0.01 }); k.cyl("pipered", [0, 0.029, 0], 0.1, 0.003, { sides: 40 }); } else { k.cushion("cardboard", [0, 0, 0], [0.26, 0.11, 0.18], { r: 0.05, puff: [0.02, 0.02, 0.02] }); for (const s of [-1,
      1]) k.ball("cardboard", [s * 0.12, 0.05, 0.06], [0.05, 0.028, 0.03], { sides: 20 }); } });
  k.box("dark", [0, h / 2 - panel - 0.004, -0.03], [w - 0.02, 0.012, 0.05], 0.001);
  const dh = h - panel - 0.004;
  const [cw, ch] = [w * 0.82, dh * 0.8];
  const y = -h / 2 + dh * 0.1;
  hollow(k, "dark", [0, -h / 2, -d / 2 - 0.012], [w - 0.01, dh, d], (w - 0.01 - cw) / 2, { lining: "iron", floor: dh * 0.1, top: dh * 0.1, back: 0.03 });
  for (const s of [-1, 1]) for (let i = 1; i < 5; i++) k.tube("metal", [[s * (cw / 2 - 0.006), y + (ch * i) / 5, -0.03], [s * (cw / 2 - 0.006), y + (ch * i) / 5, -d + 0.06]], 0.0028, { sides: 6 });
  k.moves({ kind: "slide", shift: [0, 0, 0.26] }, [0, y + (ch * 2) / 5 + 0.004, -d / 2 - 0.01], () => grate(k, "metal", [0, 0, 0], [cw - 0.02, d - 0.09], 0.03));
  k.moves({ kind: "slide", shift: [0, 0, 0.26] }, [0, y + ch / 5, -d / 2 - 0.01], () => {
    k.box("iron", [0, 0, 0], [cw - 0.02, 0.003, d - 0.09], 0.001);
    for (const s of [-1, 1]) k.box("iron", [s * (cw / 2 - 0.012), 0, 0], [0.004, 0.026, d - 0.09], 0.001);
    for (const s of [-1, 1]) k.box("iron", [0, 0, (s * (d - 0.094)) / 2], [cw - 0.03, 0.026, 0.004], 0.001);
  });
  k.cyl("metal", [0, y + ch / 2, -d + 0.022], Math.min(0.1, ch * 0.3), 0.004, { turn: [90, 0, 0], sides: 40 });
  k.moves(run({ kind: "spin", axis: "z", speed: 9 }), [0, y + ch / 2, -d + 0.03], () => {
    for (let i = 0; i < 6; i++) k.at([0, 0, 0], () => k.box("dark", [0, 0.02, 0], [0.016, Math.min(0.07, ch * 0.2), 0.003], 0.001), { rz: i * 60 });
  });
  k.moves(run({ kind: "show" }), [0, 0, 0], () => {
    for (const at of [y + ch - 0.005, y + 0.005]) k.pipe("glowred", [[-cw * 0.4, at, -0.06], [-cw * 0.4, at, -d + 0.08], [cw * 0.4, at, -d + 0.08], [cw * 0.4, at, -0.06]], 0.004, 0.03);
    k.cyl("glow", [cw * 0.4, y + ch * 0.86, -d + 0.019], 0.016, 0.008, { turn: [90, 0, 0] });
  });
  hinge(k, "ovendoor", [0, -h / 2, 0], [0, 0, 0.07], () => { for (const s of [-1, 1]) k.box("steel", [s * (w / 2 - 0.045), 0.007, -0.09], [0.008, 0.012, 0.1], 0.001); });
  k.moves({ kind: "turn", axis: "x", angle: 86, group: "ovendoor" }, [0, -h / 2, 0], () => {
    for (const s of [-1, 1]) k.box("steel", [s * (w / 2 - 0.045), dh * 0.05, -0.014], [0.012, dh * 0.1, 0.008], 0.001);
    const [bar, foot] = [w * 0.1, dh * 0.15];
    for (const s of [-1, 1]) k.box("black", [s * (w / 2 - bar / 2), 0, 0], [bar, dh, 0.022], 0.002);
    k.box("black", [0, 0, 0], [w - 2 * bar, foot, 0.022], 0.002);
    k.box("black", [0, dh * 0.8, 0], [w - 2 * bar, dh * 0.2, 0.022], 0.002);
    for (const z of [-0.007, 0.008]) k.box("glass", [0, foot, z], [w - 2 * bar, dh * 0.65, 0.003], 0.0004);
    k.box("smoke", [0, foot, 0.001], [w - 2 * bar, dh * 0.65, 0.002], 0.0004);
    const grip = p.grip ?? "round";
    if (grip === "round") k.pipe("metal", [[-w * 0.38, dh * 0.89, 0.01], [-w * 0.38, dh * 0.89, 0.048], [w * 0.38, dh * 0.89, 0.048], [w * 0.38, dh * 0.89, 0.01]], 0.0075, 0.012);
    if (grip === "flat") { k.box("metal", [0, dh * 0.88, 0.044], [w * 0.8, 0.02, 0.009], 0.003); for (const s of [-1, 1]) k.box("metal", [s * w * 0.36, dh * 0.885, 0.026], [0.014, 0.012, 0.034], 0.003); }
    if (grip === "edge") { k.box("metal", [0, dh * 0.985, 0.018], [w * 0.98, 0.012, 0.022], 0.003); }
  });
}
/** Микроволновка: камера с поворотным столом и дверца. */
export function microwaveFace(k, w, h, d = 0.3, p = {}) {
  const [cw, ch] = [w * 0.7, h * 0.84];
  const x = -w / 2 + cw / 2 + 0.008;
  k.box("black", [w / 2 - (w - cw) / 2 + 0.006, -h / 2, 0], [w - cw - 0.012, h, 0.02], 0.002);
  hollow(k, "ceramic", [x, -ch / 2, -d / 2 - 0.01], [cw, ch, d], 0.012);
  for (const s of [-1, 1]) k.box("black", [x, s > 0 ? ch / 2 : -h / 2, -0.004], [cw + 0.016, (h - ch) / 2, 0.012], 0.001);
  k.moves(run({ kind: "spin", axis: "y", speed: 0.7 }), [x, -ch / 2 + 0.0165, -d / 2 - 0.01], () => {
    k.cyl("glass", [0, 0, 0], Math.min(cw, d) * 0.42, 0.006, { sides: 56, bevel: 0.002 });
    for (let i = 0; i < 3; i++) k.at([0, -0.004, 0], () => k.box("plate", [0, 0, 0.05], [0.012, 0.004, 0.09], 0.001), { ry: i * 120 });
    k.lathe("ceramic", [0.03, 0.006, 0.02], [[0, 0], [0.03, 0], [0.05, 0.04], [0.052, 0.06], [0.048, 0.06], [0.028, 0.008], [0, 0.006]], { sides: 32 });
  });
  k.moves(run({ kind: "show" }), [x + cw * 0.36, ch * 0.2, -d + 0.0045], () => k.box("glow", [0, 0, 0], [0.05, 0.03, 0.004], 0.001));
  k.box(DISPLAY, [w * 0.37, h * 0.2, 0.0095], [w * 0.16, h * 0.14, 0.002], 0.0004);
  if (p.control === "keys") for (let i = 0; i < 12; i++) k.box("print", [w * 0.37 + ((i % 3) - 1) * w * 0.05, h * 0.09 - Math.floor(i / 3) * h * 0.09, 0.0098], [w * 0.038, h * 0.06, 0.0012], 0.0005);
  else for (let i = 0; i < 2; i++) knob(k, "metal", [w * 0.37, h * 0.04 - i * h * 0.2, 0.01], Math.min(0.018, h * 0.07), { deep: 0.012 });
  k.box("metal", [w * 0.37, -h * 0.44, 0.0098], [w * 0.15, h * 0.09, 0.003], 0.001);
  for (const s of [-1, 1]) k.box("steel", [-w / 2 + 0.011, s * h * 0.36 - 0.012, 0], [0.02, 0.024, 0.016], 0.001);
  k.moves({ kind: "turn", axis: "y", angle: -105 }, [-w / 2, 0, 0.006], () => {
    const own = cw + 0.012;
    const bar = 0.035;
    for (const at of [bar / 2, own - bar / 2]) k.box("black", [at, -h / 2, 0.006], [bar, h, 0.018], 0.002);
    for (const at of [-h / 2, h / 2 - bar]) k.box("black", [own / 2, at, 0.006], [own - 2 * bar, bar, 0.018], 0.001);
    k.box("smoke", [own / 2, -h / 2 + bar, 0.006], [own - 2 * bar, h - 2 * bar, 0.006], 0.001);
    k.box("metal", [own - 0.018, -h * 0.34, 0.034], [0.012, h * 0.68, 0.012], 0.004);
    for (const s of [-1, 1]) k.box("metal", [own - 0.018, s * h * 0.28 - 0.006, 0.022], [0.01, 0.012, 0.016], 0.001);
  });
}

const RINGS = [[-0.23, -0.21, 0.075], [0.23, -0.21, 0.095], [-0.23, 0.21, 0.095], [0.23, 0.21, 0.075]];
const PAIR = [[0, -0.23, 0.075], [0, 0.22, 0.09]];
/** Конфорки: индукция — кольца под стеклом, газ — горелки с решёткой. */
export function burners(k, w, d, y, kind, n = 4) {
  const places = n === 2 ? PAIR : [...RINGS.slice(0, Math.min(n, 4)), ...(n === 5 ? [[0, 0, 0.115]] : [])];
  k.box(kind === "gas" ? "metal" : "blackglass", [0, y, 0], [w, 0.006, d], 0.002);
  if (kind !== "gas") for (let i = -3; i <= 3; i++) k.box("print", [i * 0.035, y + 0.0061, d * 0.44], [0.012, 0.0004, 0.004], 0);
  for (const [px, pz, r] of places) {
    const [x, z] = [px * w, pz * d];
    const circle = (slot, radius, thick, up) => k.curve(slot, Array.from({ length: 24 }, (_, i) => [x + Math.cos((i / 24) * Math.PI * 2) * radius, y + up, z + Math.sin((i / 24) * Math.PI * 2) * radius]), thick,
      { closed: true, steps: 2, sides: 5, flat: 0.3 });
    if (kind !== "gas") {
      circle("print", r, 0.0009, 0.0062);
      circle("print", r * 0.3, 0.0009, 0.0062);
      k.moves(run({ kind: "show" }), [0, 0, 0], () => [0.9, 0.7, 0.5].forEach((q) => circle("glowred", r * q, 0.0022, 0.0062)));
      continue;
    }
    k.lathe("dark", [x, y + 0.006, z], [[0, 0], [r * 0.52, 0], [r * 0.52, 0.008], [r * 0.42, 0.012], [r * 0.42, 0.017], [0, 0.018]], { sides: 32 });
    k.moves(run({ kind: "show" }), [x, y + 0.012, z], () => {
      for (let i = 0; i < 20; i++) k.at([0, 0, 0], () => k.lathe("glowblue", [r * 0.5, 0, 0], [[0, 0], [0.004, 0.004], [0.002, 0.014], [0, 0.02]], { sides: 8 }), { ry: i * 18 });
    });
    for (let i = 0; i < 4; i++) k.at([x, y + 0.004, z], () => k.pipe("iron", [[r * 1.15, 0, 0], [r * 1.15, 0.032, 0], [r * 0.24, 0.032, 0]], 0.0048, 0.008, { sides: 8 }), { ry: 45 + i * 90 });
  }
}

export function stove(k, o, p) {
  const { w, d, h } = o;
  const top = h - 0.01;
  const deep = d - 0.024;
  k.box("dark", [0, 0, -0.03], [w * 0.96, 0.08, d * 0.88], 0.002);
  hollow(k, "main", [0, 0.08, -0.012], [w, top - 0.08, deep], 0.012, { lining: "dark" });
  k.box("main", [0, 0.195, -0.012], [w - 0.02, 0.008, deep], 0.001);
  burners(k, w, d, top, p.gas ? "gas" : "induction", p.n ?? 4);
  k.at([0, (top + 0.2) / 2 + 0.01, d / 2 - 0.012], () => ovenFace(k, w - 0.004, top - 0.24, deep - 0.05, p));
  k.box(p.gas ? "main" : "black", [0, top - 0.03, d / 2 - 0.012], [w - 0.002, 0.031, 0.0235], 0.002);
  if (p.gas) for (let i = 0; i < 5; i++) knob(k, "metal", [-w * 0.34 + w * 0.17 * i, top - 0.016, d / 2 - 0.002], 0.012);
  if (!p.gas && p.keys) for (let i = 0; i < 5; i++) knob(k, "metal", [-w * 0.34 + w * 0.17 * i, top - 0.016, d / 2 - 0.002], 0.012);
  if (p.drawer === false) k.box("main", [0, 0.085, d / 2 - 0.0145], [w - 0.004, 0.105, 0.027], 0.002);
  else k.moves({ kind: "slide", shift: [0, 0, d * 0.55] }, [0, 0.085, d / 2 - 0.01], () => {
    k.box("main", [0, 0, 0], [w - 0.004, 0.105, 0.018], 0.002);
    k.box("steel", [0, 0.008, -d * 0.36], [w - 0.06, 0.002, d * 0.68], 0);
    for (const s of [-1, 1]) k.box("steel", [s * (w / 2 - 0.03), 0.008, -d * 0.36], [0.002, 0.06, d * 0.68], 0);
    k.lathe("iron", [-w * 0.16, 0.011, -d * 0.32], [[0, 0], [0.1, 0], [0.12, 0.035], [0.115, 0.035], [0.096, 0.004], [0, 0.004]], { sides: 40 });
  });
  if (p.gas && p.lid !== false) for (const s of [-1, 1]) k.box("metal", [s * w * 0.36, top + 0.004, -d / 2 + 0.011], [0.05, 0.039, 0.018], 0.002);
  if (p.gas && p.lid !== false) k.moves({ kind: "turn", axis: "x", angle: -92 }, [0, top + 0.04, -d / 2 + 0.01], () => k.box("glass", [0, 0, d / 2 - 0.015], [w, 0.005, d - 0.03], 0.001));
}
export function hob(k, o, p) {
  burners(k, o.w, o.d, 0, p.gas ? "gas" : "induction", p.n ?? 4);
  k.box("dark", [0, -0.045, 0], [o.w - 0.05, 0.045, o.d - 0.04], 0.002);
  const n = p.n ?? 4;
  if (p.gas) for (let i = 0; i < n; i++) k.at([-o.w * 0.3 + (o.w * 0.6 * i) / Math.max(1, n - 1), 0.0055, o.d * 0.43], () => knob(k, "metal", [0, 0, 0], 0.017), { rx: -90 });
}
export function oven(k, o, p) {
  k.at([0, o.h / 2, o.d / 2 - 0.012], () => ovenFace(k, o.w, o.h, o.d - 0.03, p));
}
export function microwave(k, o, p) {
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.box("dark", [s * (o.w / 2 - 0.0006), o.h * 0.62 + i * 0.01, -o.d * 0.2], [0.0024, 0.004, o.d * 0.3], 0.0008);
  if (p.top === "towel") k.box("accent", [0, o.h, 0], [o.w * 0.7, 0.004, o.d * 0.8], 0.0015);
  const t = 0.008;
  k.box("main", [0, o.h - t, -0.01], [o.w, t, o.d - 0.02], 0.003);
  k.box("main", [0, 0.012, -0.01], [o.w, t, o.d - 0.02], 0.003);
  for (const s of [-1, 1]) k.box("main", [s * (o.w / 2 - t / 2), 0.012, -0.01], [t, o.h - 0.012, o.d - 0.02], 0.003);
  k.box("main", [0, 0.012, -o.d / 2 + 0.004], [o.w, o.h - 0.012, t], 0.002);
  k.legs(o.w, o.d, () => k.cyl("dark", [0, 0, 0], 0.012, 0.014));
  k.at([0, o.h / 2 + 0.006, o.d / 2 - 0.01], () => microwaveFace(k, o.w, o.h - 0.014, o.d - 0.05, p));
}

/** Съёмные жироуловители: откидываются вниз. */
const filters = (k, w, d, z = 0, out = 0) => {
  const n = Math.max(1, Math.round(w / 0.32));
  for (let i = 0; i < n; i++) {
    const own = (w * 0.86) / n;
    k.moves({ kind: "steps", steps: [{ shift: [0, 0, out], axis: "x", angle: 70 }], group: "filters" }, [-w * 0.43 + own * (i + 0.5), 0.001, z - d * 0.38], () => {
      k.box("metal", [0, -0.004, d * 0.38], [own - 0.006, 0.006, d * 0.76], 0.001);
      for (let j = 0; j < 9; j++) k.box("dark", [0, -0.0046, d * 0.06 + (d * 0.64 * j) / 8], [own - 0.05, 0.001, 0.008], 0);
      k.box("dark", [0, -0.0062, d * 0.7], [0.05, 0.003, 0.012], 0.001);
    });
    k.moves({ kind: "slide", shift: [0, 0, out], group: "filters" }, [0, 0, 0], () => { for (const s of [-1, 1]) k.box("steel", [-w * 0.43 + own * (i + 0.5) + s * own * 0.36, -0.003, z - d * 0.38], [0.02, 0.012,
      0.012], 0.001); });
  }
};
export function hood(k, o, p) {
  const { w, d, h } = o;
  const z = -d / 2;
  const slant = p.kind === "slant";
  if (slant) {
    // Наклонная панель: низ у стены, верх выступает вперёд, чтобы не задевать головой.
    const tall = Math.min(h * 0.62, 0.5);
    k.at([0, 0.01, z + 0.05], () => {
      k.box("dark", [0, tall * 0.06, -0.002], [w * 0.92, tall * 0.8, 0.004], 0.001);
      k.moves({ kind: "turn", axis: "x", angle: 42 }, [0, 0, 0], () => {
        k.box("blackglass", [0, 0, 0.01], [w, tall, 0.02], 0.003);
        k.box(DISPLAY, [0, tall * 0.72, 0.0205], [0.12, 0.03, 0.002], 0.0005);
        k.box("dark", [0, tall * 0.1, 0.0196], [w * 0.8, 0.012, 0.002], 0.0005);
      });
    }, { rx: 30 });
    k.box("main", [0, tall * 0.5, z + 0.025 + tall * 0.145], [w * 0.3, tall * 0.06, 0.05 + tall * 0.29], 0.002);
    k.box("main", [0, tall * 0.52, z + d * 0.24], [w * 0.9, tall * 0.34, d * 0.34], 0.004);
    k.box("main", [0, tall * 0.8, z + 0.12], [0.25, h - tall * 0.8, 0.22], 0.003);
  } else if (p.kind === "built") {
    hollow(k, "main", [0, h / 2, 0], [w, h / 2, d], 0.004, { lining: "main" });
    k.moves({ kind: "slide", shift: [0, 0, 0.12], group: "filters" }, [0, 0.004, 0], () => k.box("main", [0, 0, 0], [w, h * 0.5 - 0.005, d], 0.003));
    filters(k, w, d, 0, 0.12);
  } else if (p.kind === "island") {
    k.cyl("main", [0, 0, 0], w * 0.5, 0.09, { bevel: 0.006, sides: 64 });
    k.moves({ kind: "turn", axis: "x", angle: 60 }, [0, -0.002, -w * 0.38], () => k.cyl("dark", [0, 0, w * 0.38], w * 0.38, 0.004, { sides: 48 }));
    k.cyl("main", [0, 0.08, 0], w * 0.22, h - 0.08, { sides: 48 });
  } else {
    const [a, b] = [[w / 2, d / 2], [0.13, 0.12]];
    k.box("main", [0, 0, 0], [w, 0.055, d], 0.003);
    const rise = p.kind === "tee" ? 0.02 : 0.24;
    // Купол вытяжки: четыре наклонные грани от карниза к коробу.
    if (p.kind !== "tee") for (const s of [-1, 1]) {
      const side = (u) => (z + 0.13) * u;
      k.sheet("main", [0, 0.053, 0], (u, v) => [s * (a[0] + (b[0] - a[0]) * u - 0.002 * (1 - u)), rise * u ** 1.4, (v - 0.5) * s * -2 * (a[1] + (b[1] - a[1]) * u) + side(u)], 16, 4, [rise, d]);
      k.sheet("main", [0, 0.053, 0], (u, v) => [(v - 0.5) * s * 2 * (a[0] + (b[0] - a[0]) * u), rise * u ** 1.4, s * (a[1] + (b[1] - a[1]) * u) + side(u)], 16, 4, [rise, w]);
    }
    k.box("main", [0, rise + 0.034, z + 0.13], [0.26, h - rise - 0.034, 0.24], 0.003);
    filters(k, w, d);
    if (p.keys === "slider") { k.box("dark", [0, 0.022, d / 2], [0.16, 0.012, 0.001], 0.0002); k.box("metal", [-0.03, 0.02, d / 2 + 0.003], [0.02, 0.016, 0.006], 0.0015); }
    else if (p.keys === "touch") { k.box("blackglass", [0, 0.012, d / 2 + 0.0005], [w * 0.5, 0.032, 0.002], 0.0004); for (let i = -2; i <= 2; i++) k.cyl("print", [i * 0.045, 0.028, d / 2 + 0.0014], 0.005,
      0.0004, { turn: [90, 0, 0], sides: 18 }); }
    else for (let i = -2; i <= 2; i++) k.cyl("metal", [i * 0.035, 0.028, d / 2], 0.007, 0.005, { turn: [90, 0, 0], sides: 20 });
  }
  // У наклонной вытяжки светильники стоят в дне короба, у остальных — в нижней плоскости.
  const [under, lampZ] = slant ? [Math.min(h * 0.62, 0.5) * 0.52, z + d * 0.24] : [-0.006, 0];
  k.moves(run({ kind: "show" }), [0, 0, 0], () => k.box("glow", [0, under - 0.0015, slant ? lampZ + 0.05 : d * 0.42], [w * 0.5, 0.0085, 0.008], 0.0005));
  const n = p.lamps ?? 2;
  for (let i = 0; i < n; i++) k.cyl("glow", [n > 1 ? -w * 0.3 + (w * 0.6 * i) / (n - 1) : 0, under - 0.002, lampZ], 0.024, 0.0095, { sides: 24 });
}
