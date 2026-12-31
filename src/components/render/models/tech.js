/** Экраны, компьютеры, звук. */
import { ellipse, roundedRect } from "../geometry.js";
import { hollow, run } from "./carcass.js";

/** Включённый экран: заставка с крупной картинкой и рядом плиток. at — середина низа экрана, лицом к +z. */
const picture = (k, at, w, h) => k.moves(run({ kind: "show" }), at, () => pictured(k, w, h));
/** Сама картинка: у ноутбука она едет вместе с крышкой. */
function pictured(k, w, h) {
  {
    // Заставка: небо и холмы с подписью, под ними ряд плиток.
    k.box("ui", [0, 0, 0], [w, h, 0.0006], 0);
    k.box("uisky", [0, h * 0.4, 0.0006], [w * 0.92, h * 0.53, 0.0004], 0);
    const hill = (slot, base, rise, turns, z) => k.sheet(slot, [0, 0, z], (u, v) => [(v - 0.5) * w * 0.92, h * (0.4 + (base + rise * Math.sin(v * turns + base * 20)) * u), 0], 1, 32, [w, h]);
    k.cyl("uiamber", [w * 0.24, h * 0.76, 0.0012], h * 0.05, 0.0002, { turn: [90, 0, 0], sides: 40 });
    hill("glowblue", 0.26, 0.05, 7, 0.0016);
    hill("uiteal", 0.15, 0.04, 9, 0.002);
    k.box("uitext", [-w * 0.27, h * 0.8, 0.001], [w * 0.28, h * 0.045, 0.0003], 0);
    k.box("uitext", [-w * 0.33, h * 0.74, 0.001], [w * 0.16, h * 0.025, 0.0003], 0);
    for (let i = 0; i < 5; i++) k.box(["glowred", "uiteal", "glowblue", "uiamber", "uisky"][i], [(i - 2) * w * 0.188, h * 0.12, 0.0006], [w * 0.168, h * 0.2, 0.0004], 0);
  }
}

export function tv(k, o, p) {
  const { w, d, h } = o;
  const foot = p.stand ? 0.06 : 0;
  k.box("black", [0, foot, 0], [w, h - foot, Math.min(d, 0.028)], 0.003);
  k.box("tv", [0, foot + 0.008, Math.min(d, 0.028) / 2 - 0.0002], [w - 0.012, h - foot - 0.016, 0.0014], 0.0004);
  picture(k, [0, foot + 0.008, Math.min(d, 0.028) / 2 + 0.0014], w - 0.012, h - foot - 0.016);
  if (p.frame)
    for (const s of [-1, 1]) {
      k.box("frame", [s * (w / 2 + 0.004), foot - 0.008, 0], [0.012, h - foot + 0.016, 0.034], 0.002, { grain: "y" });
      k.box("frame", [0, s > 0 ? h : foot - 0.012, 0], [w + 0.02, 0.012, 0.034], 0.002, { grain: "x" });
    }
  if (p.stand)
    for (const s of [-1, 1])
      for (const z of [-1, 1])
        k.tube("metal", [[s * w * 0.36, foot + 0.02, 0], [s * w * 0.4, 0.006, z * d * 0.5]], 0.006);
  else k.box("dark", [0, h * 0.3, -Math.min(d, 0.028) / 2 - 0.012], [w * 0.5, h * 0.4, 0.024], 0.003);
}

/** Изогнутый экран: два окна рядом и панель внизу. */
function wideScreen(k, w, h) {
  const part = (slot, x0, x1, y0, y1, lift) =>
    k.sheet(slot, [0, 0, 0], (u, v) => {
      const x = x0 + (x1 - x0) * v;
      return [x * w, (y0 + (y1 - y0) * u) * h, 0.0216 + lift - 0.05 * (1 - (2 * x) ** 2)];
    }, 2, 24, [1, 1]);
  part("ui", -0.5, 0.5, -0.5, 0.5, 0);
  part("glowblue", -0.47, -0.02, -0.38, 0.44, 0.001);
  part("uisky", 0.01, 0.47, -0.38, 0.44, 0.001);
  for (let i = 0; i < 7; i++) part("uitext", -0.45, -0.45 + 0.1 + ((i * 5) % 7) * 0.035, 0.36 - i * 0.1, 0.39 - i * 0.1, 0.002);
  for (let i = 0; i < 6; i++) part(["uiteal", "uiamber", "glowred"][i % 3], 0.04 + i * 0.07, 0.085 + i * 0.07, -0.32, -0.16 + ((i * 3) % 5) * 0.11, 0.002);
}

export function monitor(k, o, p) {
  const { w, d, h } = o;
  const screen = w / (p.wide ? 2.3 : 1.72);
  const y = h - screen;
  k.sheet("black", [0, y + screen / 2, 0], (u, v) => [(v - 0.5) * w, (u - 0.5) * screen, 0.02 - (p.wide ? 0.05 : 0) * (1 - (2 * v - 1) ** 2)], 2, 24, [1, 1]);
  k.sheet("tv", [0, y + screen / 2, 0], (u, v) => [(v - 0.5) * (w - 0.014), (u - 0.5) * (screen - 0.014), 0.0216 - (p.wide ? 0.05 : 0) * (1 - (2 * v - 1) ** 2)], 2, 24, [1, 1]);
  if (!p.wide) picture(k, [0, y + 0.007, 0.022], w - 0.014, screen - 0.014);
  else k.moves(run({ kind: "show" }), [0, y + screen / 2, 0.0006], () => wideScreen(k, w - 0.016, screen - 0.016));
  k.box("dark", [0, p.wide ? y + screen * 0.16 : y, p.wide ? -0.049 : 0.0035], [w * (p.wide ? 0.62 : 0.98), screen * (p.wide ? 0.68 : 1), p.wide ? 0.036 : 0.031], 0.008);
  if (p.foot === "arm") {
    k.box("metal", [0, 0, -d / 2 + 0.02], [0.09, 0.07, 0.07], 0.004);
    k.cyl("metal", [0, 0.066, -d / 2 + 0.02], 0.018, y + screen * 0.5 - 0.09, { sides: 32 });
    k.tube("metal", [[0, y + screen * 0.5 - 0.03, -d / 2 + 0.02], [0.05, y + screen * 0.5, -0.1], [0, y + screen * 0.5, -0.045]], 0.014, { sides: 22 });
  } else k.box("metal", [0, 0.01, -0.05], [0.06, y + screen * 0.5, 0.018], 0.004);
  if (!p.wide) k.box("metal", [0, y + screen * 0.34, -0.027], [0.09, 0.09, 0.034], 0.004);
  if (p.foot === "legs") for (const s of [-1, 1]) k.at([0, 0.004, -0.05], () => k.box("metal", [0, 0, d * 0.42], [0.032, 0.01, d * 0.92], 0.003), { ry: s * 34 });
  else if (p.foot === "round") k.cyl("metal", [0, 0, -0.03], Math.min(w * 0.2, d * 0.5), 0.01, { sides: 72, bevel: 0.002 });
  else if (p.foot !== "arm") k.slab("metal", [0, 0, 0], roundedRect(w * 0.4, d, 0.03), 0.008, { r: 0.002 });
}

export function laptop(k, o, p) {
  const { w, d, h } = o;
  // Порты по бокам, решётки динамиков, резиновые ножки.
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) k.box("black", [s * (w / 2 - 0.0002), 0.004, -d * 0.34 + i * 0.026], [0.0008, 0.0036, i ? 0.009 : 0.014],
    0.0002); for (let i = 0; i < 14; i++) for (const q of [0, 1]) k.cyl("black", [s * (w * 0.462 + q * 0.005), 0.0119, -d * 0.28 + i * 0.008], 0.0011, 0.0002, { sides: 7 }); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("rubber", [x * w * 0.42, -0.001, z * d * 0.42], 0.007, 0.002, { sides: 18 });
  if (p.light) k.moves(run({ kind: "show" }), [0, 0.0114, -d * 0.1], () => k.box("uisky", [0, 0, 0], [w * 0.86, 0.0004, d * 0.46], 0));
  if (p.mouse) k.at([w * 0.5 + 0.07, 0, d * 0.1], () => { k.box("accent", [0, 0, 0], [0.2, 0.002, 0.18], 0.001); k.ball("dark", [0, 0.002, 0], [0.03, 0.03, 0.054], { sides: 32, from: 0.5 }); k.box("rubber", [0,
    0.026, -0.024], [0.005, 0.008, 0.016], 0.002); });
  if (p.cord) { k.curve("cord", [[-w / 2, 0.006, -d * 0.34], [-w * 0.62, 0.004, -d * 0.3], [-w * 0.7, 0.004, -d * 0.7], [-w * 0.9, 0.004, -d * 0.8]], 0.002, { sides: 8 }); k.box("dark", [-w * 0.96, 0,
    -d * 0.82], [0.06, 0.028, 0.06], 0.006, { steps: 4 }); }
  k.box("metal", [0, 0, 0], [w, 0.012, d], 0.005, { steps: 4 });
  k.box("dark", [0, 0.0115, -d * 0.1], [w * 0.86, 0.001, d * 0.46], 0.0004);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) k.box("black", [-w * 0.395 + c * w * 0.066, 0.0118, -d * 0.29 + r * d * 0.094], [w * 0.056, 0.0016, d * 0.078], 0.0006, { steps: 1 });
  k.box("metal", [0, 0.0116, d * 0.31], [w * 0.36, 0.0009, d * 0.26], 0.0004);
  // Крышка раскрыта на 106°; открывание в приложении её закрывает и поднимает.
  k.at([0, 0.012, -d / 2 + 0.004], () => {
    k.moves({ kind: "turn", axis: "x", angle: 105, group: "lid" }, [0, 0, 0], () => {
      k.box("metal", [0, 0, 0], [w, h - 0.012, 0.006], 0.003, { steps: 3 });
      k.box("tv", [0, 0.008, 0.0034], [w - 0.012, h - 0.028, 0.0008], 0.0003); k.at([0, 0.012, 0.0043], () => pictured(k, w - 0.02, h - 0.036));
      k.cyl("glass", [0, h - 0.0215, 0.0042], 0.0012, 0.0003, { turn: [90, 0, 0], sides: 12 }); k.cyl("print", [0, h * 0.46, -0.0034], 0.016, 0.0006, { turn: [90, 0, 0], sides: 32 });
    });
  }, { rx: -16 });
}

export function pc(k, o, p) {
  const { w, d, h } = o;
  k.at([0, 0, 0], () => hollow(k, "main", [0, 0.012, 0], [d, h - 0.012, w - 0.006], 0.004, { lining: "dark" }), { ry: 90 });
  k.legs(w, d, () => k.cyl("dark", [0, 0, 0], 0.014, 0.014), 0.03);
  k.box("dark", [0, 0.03, d / 2 - 0.002], [w * 0.82, h - 0.06, 0.006], 0.002);
  // Плата, видеокарта, память, блок питания, кулер — видны через боковое стекло.
  const x = -w / 2 + 0.012;
  k.box("leaf", [x, h * 0.32, -d * 0.12], [0.004, h * 0.6, d * 0.62], 0.001);
  k.box("dark", [0, 0.02, -d * 0.02], [w - 0.03, h * 0.2, d * 0.9], 0.003);
  k.box("black", [x + w * 0.25, h * 0.4, -d * 0.08], [w * 0.5, 0.045, d * 0.56], 0.006);
  for (let i = 0; i < 4; i++) k.box("steel", [x + 0.02, h * 0.62, d * 0.08 + i * 0.012], [0.036, h * 0.28, 0.005], 0.001);
  k.box("steel", [x + w * 0.25, h * 0.64, -d * 0.16], [w * 0.5, h * 0.2, 0.09], 0.003);
  for (let i = 0; i < 3; i++) {
    const y = h * (0.2 + i * 0.3);
    for (const r of [0.056, 0.02]) k.tube(p.rgb && r > 0.03 ? "glowblue" : "black", ellipse(r, r, 44).map(([a, b]) => [a, y + b, d / 2 + 0.003]), 0.0032, { closed: true, sides: 8 });
    k.moves(run({ kind: "spin", axis: "z", speed: 16 }), [0, y, d / 2 + 0.002], () => {
      for (let j = 0; j < 7; j++) k.at([0, 0, 0], () => k.box("dark", [0, 0.018, 0], [0.016, 0.034, 0.002], 0.001, { turn: [0, 30, 0] }), { rz: (j * 360) / 7 });
    });
  }
  k.moves({ kind: "turn", axis: "y", angle: 100 }, [w / 2 - 0.001, 0.016, -d / 2 + 0.01], () => k.box("smoke", [0, 0, d / 2 - 0.01], [0.004, h - 0.02, d * 0.96], 0.001));
}

export function speaker(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "bar") {
    k.box("main", [0, 0, 0], [w, h, d], h * 0.4, { steps: 7 });
    return k.box("grill", [0, h * 0.1, d / 2 - 0.004], [w * 0.98, h * 0.8, 0.006], 0.002);
  }
  if (p.kind === "smart") {
    k.lathe("grill", [0, 0, 0], [[0, 0], [w * 0.44, 0], [w * 0.5, 0.012], [w * 0.5, h * 0.8], [w * 0.44, h * 0.96]], { sides: 64 });
    return k.cyl("main", [0, h * 0.95, 0], w * 0.44, h * 0.05, { sides: 64 });
  }
  k.box("main", [0, p.floor ? 0.02 : 0, 0], [w, h - (p.floor ? 0.02 : 0), d], 0.004, { grain: "y" });
  if (p.floor) k.legs(w * 1.1, d, () => k.cyl("metal", [0, 0, 0], 0.012, 0.022), 0.01);
  const cones = p.floor
    ? [
        [0.86, 0.3],
        [0.68, 0.4],
        [0.44, 0.42],
      ]
    : [
        [0.76, 0.24],
        [0.36, 0.4],
      ];
  for (const [y, r] of cones)
    k.at([0, h * y, d / 2 + 0.0125], () => {
      k.cyl("black", [0, 0, -0.0123], w * r * 0.9, 0.001, { turn: [90, 0, 0], sides: 56 });
      k.lathe(
        "dark",
        [0, 0, 0],
        [[w * r, -0.0125], [w * r, 0.005], [w * r * 0.88, 0.006], [w * r * 0.76, 0.002], [w * r * 0.28, -0.012], [w * r * 0.26, -0.006], [0, 0.002]],
        { sides: 56, turn: [90, 0, 0] },
      );
    });
  return k;
}

export function console_(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "vinyl") {
    if (p.speakers) for (const s of [-1, 1]) k.at([s * (w / 2 + 0.16), 0, 0], () => { k.box("main", [0, 0, 0], [0.17, 0.27, 0.2], 0.004, { grain: "y" }); for (const [y, r] of [[0.2, 0.022], [0.1,
      0.058]]) k.lathe("dark", [0, y, 0.101], [[r, 0], [r, 0.004], [r * 0.86, 0.005], [r * 0.3, -0.006], [0, 0.001]], { sides: 44, turn: [90, 0, 0] }); });
    if (p.records) for (let i = 0; i < 9; i++) k.box(["accent", "ink", "pipeblue", "paper", "leather"][i % 5], [-w * 0.5 - 0.05 - i * 0.0052 - (p.speakers ? 0.24 : 0), 0, 0], [0.0045, 0.315, 0.315], 0.0008);
    for (let i = 0; i < 3; i++) k.cyl("metal", [w * (0.28 + i * 0.07), h - 0.036, d * 0.4], 0.0085, 0.006, { sides: 24 }); k.box("metal", [w * 0.44, h - 0.036, d * 0.1], [0.012, 0.004, 0.09],
      0.001); k.box("dark", [w * 0.44, h - 0.034, d * 0.1], [0.016, 0.008, 0.01], 0.002);
    k.box("main", [0, 0.014, 0], [w, h - 0.05, d], 0.004);
    k.legs(w, d, () => k.cyl("dark", [0, 0, 0], 0.02, 0.015), 0.04);
    const y = h - 0.036;
    k.cyl("metal", [-w * 0.1, y, 0], d * 0.42, 0.014, { sides: 88 });
    k.moves({ kind: "turn", axis: "x", angle: -70 }, [0, y + 0.012, -d / 2], () => {
      k.box("smoke", [0, 0.05, d / 2], [w, 0.004, d], 0.001);
      for (const s of [-1, 1]) k.box("smoke", [s * (w / 2 - 0.002), 0, d / 2], [0.004, 0.05, d], 0.001);
      k.box("smoke", [0, 0, d - 0.002], [w, 0.05, 0.004], 0.001);
    });
    k.lathe("black", [-w * 0.1, y + 0.014, 0], [[0, 0], ...Array.from({ length: 18 }, (_, i) => [d * (0.14 + i * 0.0148), i % 2 ? 0.0024 : 0.0019]), [d * 0.41, 0]], { sides: 88 });
    k.cyl("accent", [-w * 0.1, y + 0.0145, 0], d * 0.13, 0.0022, { sides: 56 });
    k.pipe("metal", [[w * 0.4, y + 0.02, -d * 0.34], [w * 0.4, y + 0.024, d * 0.06], [w * 0.16, y + 0.02, d * 0.22]], 0.0042, 0.04);
    k.cyl("metal", [w * 0.4, y, -d * 0.34], 0.024, 0.028);
    return;
  }
  k.box("main", [0, 0, 0], [w, p.kind === "router" ? h * 0.2 : h, d], p.kind === "router" ? 0.012 : 0.02, { steps: 5 });
  k.box("dark", [0, p.kind === "router" ? h * 0.1 : h * 0.46, d / 2 - 0.003], [w * 0.94, 0.004, 0.005], 0.001);
  if (p.kind === "router") { for (let i = 0; i < 6; i++) k.cyl("glowblue", [(i - 2.5) * w * 0.07, h * 0.2 - 0.0004, d * 0.34], 0.0018, 0.0008, {
    sides: 10 }); for (let i = 0; i < 5; i++) k.box(i ? "black" : "pipeblue", [(i - 2) * w * 0.13, h * 0.05, -d / 2 - 0.0002], [0.014, 0.012, 0.001], 0.0002); for (let i = 0; i < 9; i++) k.box("dark", [0,
      h * 0.2 - 0.0002, -d * 0.3 + i * d * 0.05], [w * 0.7, 0.0008, d * 0.018], 0); }
  const n = p.n ?? 4;
  if (p.kind === "router") for (const x of Array.from({ length: n }, (_, i) => (n > 1 ? -0.4 + (0.8 * i) / (n - 1) : 0))) k.at([x * w, h * 0.1, -d / 2 + 0.006], () => k.box("main", [0, 0, 0], [0.013, 0.15,
    0.01], 0.004), { rx: -10, rz: -x * 16 });
}

export function projector(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "screen") {
    if (p.tripod) { for (let i = 0; i < 3; i++) k.at([0, 0.32, -0.06], () => k.tube("metal", [[0, 0, 0], [0.36, -0.31, 0]], 0.01), { ry: i * 120 + 30 }); k.cyl("metal", [0, 0.05, -0.06], 0.014, h, { sides: 24 }); }
    if (p.border !== false) k.moves({ kind: "size", to: [1, 0.03, 1], group: "roll" }, [0, h - 0.05, 0], () => { for (const s of [-1, 1]) k.box("black", [s * (w / 2 - 0.05), -(h - 0.07), 0.0002], [0.04,
      h - 0.07, 0.0016], 0); for (const y of [-(h - 0.07), -0.16]) k.box("black", [0, y, 0.0002], [w - 0.07, y < -0.2 ? 0.04 : 0.16, 0.0016], 0); });
    k.cyl("main", [-w / 2, h - 0.05, 0], 0.036, w, { turn: [0, 0, -90], sides: 40 });
    const long = h - 0.07;
    k.moves({ kind: "size", to: [1, 0.03, 1], group: "roll" }, [0, h - 0.05, 0], () => k.box("paper", [0, -long, 0], [w - 0.06, long, 0.0012], 0.0004));
    return k.moves({ kind: "slide", shift: [0, long * 0.97, 0], group: "roll" }, [0, 0, 0], () => k.box("dark", [0, 0, 0], [w - 0.05, 0.022, 0.016], 0.004));
  }
  k.box("main", [0, 0.01, 0], [w, h - 0.01, d], 0.024, { steps: 6 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("rubber", [x * w * 0.38, 0, z * d * 0.36], 0.011, 0.012, { sides: 20 });
  for (let i = 0; i < 5; i++) k.cyl("print", [(i - 2) * w * 0.06 + w * 0.2, h - 0.0008, d * 0.1], 0.006, 0.0014, { sides: 18 }); for (let i = 0; i < 4; i++) k.box("black", [(i - 1.5) * w * 0.17, h * 0.3,
    -d / 2 - 0.0002], [0.016, 0.008, 0.001], 0.0002);
  if (p.ceiling) { k.cyl("metal", [0, h, 0], 0.016, 0.24, { sides: 28 }); k.cyl("metal", [0, h + 0.236, 0], 0.07, 0.012, { sides: 44 }); for (const s of [-1, 1]) k.tube("metal", [[0, h + 0.03, 0], [s * w * 0.3,
    h, s * d * 0.3]], 0.005); }
  if (p.tripod) { for (let i = 0; i < 3; i++) k.at([0, 0, 0], () => k.tube("dark", [[0.01, 0.006, 0], [0.09, -0.13, 0]], 0.006), { ry: i * 120 + 30 }); }
  k.lathe("dark", [-w * 0.22, h * 0.52, d / 2 - 0.004], [[0, 0], [h * 0.34, 0], [h * 0.35, 0.014], [h * 0.26, 0.012]], { sides: 48, turn: [90, 0, 0] });
  k.ball("blackglass", [-w * 0.22, h * 0.52, d / 2 + 0.002], [h * 0.26, h * 0.26, 0.012]);
  k.moves(run({ kind: "show" }), [-w * 0.22, h * 0.52, d / 2 + 0.013], () => k.ball("glow", [0, 0, 0], [h * 0.16, h * 0.16, 0.004]));
  for (let i = 0; i < 9; i++) k.box("dark", [w * 0.08 + i * 0.013, h * 0.26, d / 2 - 0.0012], [0.0055, h * 0.48, 0.004], 0.001);
  return k;
}
