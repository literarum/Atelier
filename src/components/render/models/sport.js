/** Тренажёры, питомцы, балкон. */
import { curve, ellipse, roundedRect } from "../geometry.js";
import { bin, grate, hollow, run } from "./carcass.js";

export function treadmill(k, o) {
  const { w, d, h } = o;
  k.box("dark", [0, 0.05, 0.02], [w * 0.92, 0.09, d - 0.06], 0.02, { steps: 5 });
  k.box("black", [0, 0.135, 0.06], [w * 0.62, 0.008, d * 0.86], 0.003);
  // Полотно бежит: метки на ленте смещаются к хвосту, дека приподнимается на подъёме.
  k.moves(run({ kind: "slide", shift: [0, 0, d * 0.12] }), [0, 0.1432, 0], () => { for (let i = 0; i < 7; i++) k.box("dark", [0, 0, -d * 0.34 + i * d * 0.115], [w * 0.56, 0.0006, 0.012], 0); });
  for (const s of [-1, 1]) {
    k.box("metal", [s * w * 0.4, 0.12, 0.06], [w * 0.13, 0.03, d * 0.88], 0.008, { steps: 3 });
    k.at([s * w * 0.42, 0.1, -d / 2 + 0.24], () => k.box("main", [0, 0, 0], [0.06, h - 0.16, 0.09], 0.02, { steps: 5 }), { rx: -8 });
    k.pipe("dark", [[s * w * 0.42, h - 0.18, -d / 2 + 0.12], [s * w * 0.42, h - 0.24, -d / 2 + 0.52]], 0.018);
  }
  k.at(
    [0, h - 0.2, -d / 2 + 0.14],
    () => {
      k.box("main", [0, 0, 0], [w * 0.92, 0.2, 0.06], 0.02, { steps: 5 });
      k.box("tv", [0, 0.04, 0.03], [w * 0.5, 0.12, 0.003], 0.001);
      k.moves(run({ kind: "show" }), [0, 0.046, 0.0318], () => { k.box("screen", [0, 0, 0], [w * 0.47, 0.108, 0.0006], 0); k.box("glow", [0, 0.05, 0.0006], [w * 0.2, 0.034, 0.0004], 0); });
    },
    { rx: -28 },
  );
}

export function bike(k, o) {
  const { w, d, h } = o;
  for (const z of [-0.42, 0.42])
    k.tube("dark", [[-w * 0.45, 0.03, z * d], [w * 0.45, 0.03, z * d]], 0.028);
  k.pipe("main", [[0, 0.04, 0.42 * d], [0, 0.3, 0.1 * d], [0, 0.34, -0.12 * d], [0, 0.05, -0.42 * d]], 0.034, 0.12);
  k.moves(run({ kind: "spin", axis: "x", speed: 10 }), [0, 0.36, -d * 0.22], () => {
    k.cyl("metal", [-0.03, 0, 0], d * 0.2, 0.06, { turn: [0, 0, -90], sides: 88, bevel: 0.012 });
    for (let i = 0; i < 6; i++) k.at([0, 0, 0], () => k.box("dark", [0, d * 0.1, 0], [0.0615, d * 0.05, 0.03], 0.002), { rx: i * 60 });
  });
  k.tube("main", [[0, 0.32, 0.08 * d], [0, h * 0.72 + 0.03, 0.24 * d]], 0.024);
  k.cushion("dark", [0, h * 0.72, 0.26 * d], [0.16, 0.07, 0.26], { r: 0.034, puff: [0.004, 0.01, 0.006] });
  k.tube("main", [[0, 0.34, -0.1 * d], [0, h * 0.88, -0.24 * d]], 0.026);
  k.box("dark", [0, h * 0.86, -0.255 * d], [0.05, 0.09, 0.05], 0.008);
  k.cyl("metal", [-0.09, 0.32, 0.02 * d], 0.014, 0.18, { turn: [0, 0, -90], sides: 24 });
  k.pipe("dark", [[-w * 0.4, h * 0.94, -0.06 * d], [-w * 0.36, h * 0.88, -0.24 * d], [w * 0.36, h * 0.88, -0.24 * d], [w * 0.4, h * 0.94, -0.06 * d]], 0.0155, 0.06);
  k.at([0, h * 0.9, -0.28 * d], () => k.box("tv", [0, 0, 0], [0.26, 0.17, 0.02], 0.006), { rx: -24 });
  for (const s of [-1, 1]) {
    k.at(
      [s * 0.08, 0.32, 0.02 * d],
      () => {
        k.box("metal", [0, 0, 0], [0.014, 0.17, 0.026], 0.006);
        k.box("dark", [s * 0.05, 0.16, 0], [0.085, 0.022, 0.1], 0.007);
      },
      { rx: s > 0 ? 25 : 205 },
    );
  }
}

export function gym(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "mat") return k.slab("main", [0, 0, 0], roundedRect(w, d, 0.02), h, { r: h * 0.45, steps: 4 });
  if (p.kind === "ball") return k.ball("main", [0, h / 2, 0], h / 2, { sides: 72, rows: 48 });
  if (p.kind === "bars") {
    for (const s of [-1, 1]) k.box("legs", [s * (w / 2 - 0.02), 0, -d * 0.2], [0.04, h, 0.12], 0.006, { grain: "y" });
    const n = Math.round(h / 0.17);
    for (let i = 0; i < n; i++)
      k.tube("legs", [[-w / 2 + 0.03, 0.1 + ((h - 0.2) * i) / (n - 1), d * 0.05], [w / 2 - 0.03, 0.1 + ((h - 0.2) * i) / (n - 1), d * 0.05]], 0.0155, { sides: 20, flat: 1.25 });
    return k;
  }
  if (p.kind === "bench") {
    k.cushion("main", [0, h - 0.09, d * 0.12], [w * 0.5, 0.075, d * 0.5], { r: 0.03, puff: [0.003, 0.006, 0.003] });
    k.at([0, h - 0.06, -d * 0.14], () => k.cushion("main", [0, 0, 0], [w * 0.5, d * 0.36, 0.075], { r: 0.03, puff: [0.003, 0.003, 0.006] }), { rx: -58 });
    for (const z of [-0.4, 0.4]) {
      k.tube("metal", [[-w * 0.4, 0.03, z * d], [w * 0.4, 0.03, z * d]], 0.024);
      k.tube("metal", [[0, 0.03, z * d], [0, h - 0.1, z * d * 0.55]], 0.024);
    }
    return k.tube("metal", [[0, h - 0.13, d * 0.3], [0, h - 0.13, -d * 0.22]], 0.026);
  }
  if (p.kind === "dumbbells") {
    for (const z of [-1, 1]) k.box("metal", [0, h * 0.55, z * 0.105], [w, 0.03, 0.03], 0.003);
    for (const s of [-1, 1])
      k.pipe("metal", [[s * w * 0.44, 0.012, -d * 0.45], [s * w * 0.44, h * 0.58, -d * 0.24], [s * w * 0.44, h * 0.58, d * 0.24], [s * w * 0.44, 0.012, d * 0.45]], 0.014, 0.03);
    const n = Math.round(w / 0.17);
    for (let i = 0; i < n; i++)
      k.at([-w / 2 + (w * (i + 0.5)) / n, h * 0.55 + 0.028 + (0.032 + (0.03 * i) / n) * 0.866, 0], () => {
        const r = 0.032 + (0.03 * i) / n;
        k.tube("metal", [[0, 0, -0.1], [0, 0, 0.1]], 0.0145);
        for (const s of [-1, 1]) k.cyl("dark", [0, 0, s * 0.105 - 0.028], r, 0.056, { turn: [90, 0, 0], sides: 6, bevel: 0.008 });
      });
    return k;
  }
  if (p.kind === "bag") {
    k.cyl("metal", [0, h - 0.02, 0], 0.05, 0.02);
    for (let i = 0; i < 4; i++)
      k.tube("metal", [[0, h - 0.02, 0], [Math.cos(i * 1.571) * w * 0.36, 0.098 + h * 0.72, Math.sin(i * 1.571) * w * 0.36]], 0.004);
    return k.cyl("main", [0, 0.1, 0], w * 0.46, h * 0.72, { bevel: 0.03, sides: 64 });
  }
  k.box("main", [0, 0, 0], [w, h, d], 0.006);
  return k;
}

export function pet(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "bed") {
    k.tube("main", ellipse(w * 0.41, d * 0.41, 64).map(([x, z]) => [x, h * 0.5, z]), Math.min(w, d) * 0.11, { closed: true, sides: 28 });
    return k.cushion("accent", [0, 0.021, 0], [w * 0.72, h * 0.55, d * 0.72], { r: 0.05, puff: [0.02, 0.02, 0.02], wrinkle: 0.005 });
  }
  if (p.kind === "tree") {
    k.box("main", [0, 0, 0], [w, 0.04, d], 0.008);
    for (const [x, z, y, s] of [[-0.25, -0.2, 0.55, 0.62], [0.25, 0.1, 0.8, 0.5], [-0.1, 0.0, 1, 0.6]]) {
      k.cyl("rope", [x * w, 0.04, z * d], 0.045, h * y - 0.08, { sides: 40 });
      k.box("main", [x * w, h * y - 0.05, z * d], [w * s, 0.045, d * s * 1.2], 0.02, { steps: 5 });
    }
    k.box("main", [w * 0.12, h * 0.24, 0], [w * 0.56, h * 0.2, d * 0.66], 0.02, { steps: 5 });
    return k.cyl("dark", [w * 0.12, h * 0.34, d * 0.331], h * 0.075, 0.002, { turn: [90, 0, 0], sides: 56 });
  }
  if (p.kind === "litter") {
    // Верх с дверцей снимается, в поддоне наполнитель и совок.
    bin(k, "main", [0, 0, 0], [w, h * 0.36, d], 0.008);
    k.inside(() => {
      k.box("soil", [0, 0.01, 0], [w - 0.02, h * 0.2, d - 0.02], 0.002);
      k.box("accent", [w * 0.2, h * 0.2 + 0.012, 0], [0.09, 0.01, 0.12], 0.003);
      k.tube("accent", [[w * 0.2, h * 0.2 + 0.02, 0.05], [w * 0.2, h * 0.34, 0.16]], 0.008);
    });
    return k.moves({ kind: "slide", shift: [0, h * 0.75, 0], group: "hood" }, [0, 0, 0], () => { k.box("main", [0, h * 0.36 - 0.048, 0], [w, h * 0.64 + 0.048, d], 0.05, { steps: 8 });
      k.slab("dark", [0, h * 0.66, d / 2 + 0.001], roundedRect(w * 0.56, h * 0.52, 0.06).map(([x, y]) => [x, y * 0.9]), 0.002, { turn: [90, 0, 0] }); });
  }
  if (p.kind === "bowls") {
    k.box("legs", [0, h * 0.5, 0], [w, 0.02, d], 0.006, { steps: 3 });
    k.legs(w, d, () => k.box("legs", [0, 0, 0], [0.02, h * 0.5, 0.02], 0.003), 0.03);
    return [-1, 1].forEach((s) =>
      k.lathe("steel", [s * w * 0.24, h * 0.5, 0], [[0, 0.004], [w * 0.13, 0.004], [w * 0.18, h * 0.46], [w * 0.2, h * 0.5], [w * 0.2, h * 0.47]], { sides: 56 }),
    );
  }
  // Высокий аквариум стоит на тумбе: за дверцами фильтр, корм и инвентарь.
  if (h > 0.9) {
    const low = h * 0.55;
    hollow(k, "main", [0, 0, 0], [w, low, d], 0.018);
    k.inside(() => {
      k.cyl("dark", [-w * 0.24, 0.02, 0], Math.min(0.09, d * 0.28), low * 0.5, { bevel: 0.01 });
      k.curve("smoke", [[-w * 0.2, low * 0.5, 0], [-w * 0.16, low * 0.75, -d * 0.2], [-w * 0.1, low - 0.03, -d * 0.36]], 0.009);
      k.box("main", [0, 0.018, 0], [0.016, low - 0.036, d - 0.05], 0.001, { grain: "y" });
      k.box("main", [w * 0.25 - 0.005, low * 0.5, 0], [w * 0.5 - 0.026, 0.014, d - 0.05], 0.001);
      for (let i = 0; i < 3; i++) k.cyl(["accent", "leaf", "pipeblue"][i], [w * (0.12 + i * 0.12), low * 0.5 + 0.014, 0], 0.032, 0.11, { sides: 28 });
      k.box("accent2", [w * 0.24, 0.02, 0], [w * 0.3, 0.16, d * 0.5], 0.006);
    });
    for (const s of [-1, 1]) k.moves({ kind: "turn", axis: "y", angle: s * 105 }, [(s * w) / 2, 0.004, d / 2 + 0.001], () => {
      k.box("main", [(-s * w) / 4, 0, 0.009], [w / 2 - 0.004, low - 0.008, 0.018], 0.002, { grain: "y" });
      k.box("metal", [-s * (w / 2 - 0.035), low * 0.6, 0.022], [0.01, 0.12, 0.012], 0.003);
    });
    k.at([0, low, 0], () => aquarium(k, { w, d, h: h - low }));
    return k.light([0, h - 0.08, 0], { power: 250, kelvin: 6500 });
  }
  aquarium(k, o);
  return k.light([0, h - 0.08, 0], { power: 250, kelvin: 6500 });
}
function aquarium(k, { w, d, h }) {
  // Крышка со светильником откидывается для кормления.
  k.box("dark", [0, 0, 0], [w, 0.03, d], 0.004);
  for (const s of [-1, 1]) k.box("dark", [s * w * 0.36, h - 0.056, -d / 2 + 0.007], [0.04, 0.02, 0.014], 0.002);
  k.moves({ kind: "turn", axis: "x", angle: -70, group: "hood" }, [0, h - 0.05, -d / 2], () => { k.box("dark", [0, 0.003, d / 2], [w, 0.047, d], 0.004); k.box("glow", [0, 0, d / 2], [w * 0.86, 0.004, 0.03], 0.001); });
  for (const s of [-1, 1]) {
    k.box("glass", [0, 0.03, s * (d / 2 - 0.004)], [w - 0.004, h - 0.08, 0.008], 0.001);
    k.box("glass", [s * (w / 2 - 0.004), 0.03, 0], [0.008, h - 0.08, d - 0.018], 0.001);
  }
  k.sheet("soil", [0, 0, 0], (u, v) => [(v - 0.5) * (w - 0.02), 0.06 + 0.018 * Math.sin(v * 9) * Math.cos(u * 5), (u - 0.5) * (d - 0.02)], 16, 32, [d, w]);
  k.box("water", [0, 0.034, 0], [w - 0.02, h * 0.82, d - 0.02], 0.001);
  for (let i = 0; i < 34; i++) {
    const x = ((i * 0.618) % 1) - 0.5;
    const z = ((i * 0.38) % 1) - 0.5;
    k.curve(
      "leaf",
      [[x * w * 0.9, 0.034, z * d * 0.7], [x * w * 0.9 + 0.012, 0.06 + h * 0.24, z * d * 0.7], [x * w * 0.9 - 0.012, 0.06 + h * (0.35 + (0.25 * ((i * 7) % 5)) / 5), z * d * 0.7]],
      0.004,
      { flat: 0.3, sides: 8 },
    );
  }
}

/** Балкон и сад. */
export function outdoor(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "hammock") {
    for (const s of [-1, 1]) {
      k.curve("legs", [[s * w * 0.48, h, 0], [s * w * 0.4, h * 0.4, 0], [s * w * 0.12, 0.06, 0], [0, 0.06, 0]], 0.028);
      k.box("legs", [s * w * 0.12, 0, 0], [0.07, 0.05, d], 0.01, { steps: 3 });
    }
    return k.sheet(
      "main",
      [0, 0, 0],
      (u, v) => {
        const x = (u - 0.5) * 2;
        const s = (v - 0.5) * 2;
        return [x * w * 0.47, h * (0.42 + 0.5 * x ** 2) + 0.1 * s ** 2 * (1 - x * x), s * d * 0.44 * (1 - x ** 6) ** 0.7];
      },
      48,
      20,
      [w, d],
    );
  }
  if (p.kind === "swing") {
    for (let i = 0; i < 18; i++)
      k.at(
        [0, h * 0.5, 0],
        () =>
          k.curve("main", [[0, -h * 0.34, 0], [w * 0.4, -h * 0.24, 0], [w * 0.46, h * 0.05, 0], [w * 0.3, h * 0.3, 0], [0, h * 0.38, 0]], 0.0058, { sides: 9 }),
        { ry: 90 + (i - 8.5) * 13.5 + 90 },
      );
    // Кольца лежат на прутьях: радиус и высота берутся с той же кривой.
    const ribs = curve([[0, -h * 0.34, 0], [w * 0.4, -h * 0.24, 0], [w * 0.46, h * 0.05, 0], [w * 0.3, h * 0.3, 0], [0, h * 0.38, 0]], 10);
    for (let j = 0; j < 8; j++) {
      const t = j / 7;
      const r = ribs[Math.round(2 + t * 34)];
      k.tube(
        "main",
        Array.from({ length: 32 }, (_, i) => {
          const a = Math.PI + (i / 31 - 0.5) * Math.PI * 1.32 + Math.PI / 2 + Math.PI;
          return [Math.cos(a) * r[0], h * 0.5 + r[1], Math.sin(a) * r[0]];
        }),
        0.0052,
        { sides: 8 },
      );
    }
    k.slab("main", [0, h * 0.175, 0], ellipse(w * 0.27, w * 0.27, 40), h * 0.045, { r: 0.01 });
    k.cushion("accent", [0, h * 0.2, 0], [w * 0.66, 0.14, d * 0.6], { r: 0.06, puff: [0.02, 0.03, 0.02] });
    return k.tube("metal", [[0, h * 0.88, 0], [0, h, 0]], 0.006);
  }
  if (p.kind === "grill") {
    k.lathe("black", [0, h * 0.6, 0], [[0, 0], [w * 0.3, 0.03], [w * 0.47, 0.14], [w * 0.5, 0.2]], { sides: 64 });
    // Крышка снимается за ручку; под ней решётка и нагреватель.
    k.inside(() => {
      grate(k, "steel", [0, h * 0.6 + 0.185, 0], [w * 0.62, w * 0.62], 0.022);
      for (const at of [[1, 0], [0, 1]]) k.tube("steel", [-0.492, 0.492].map((s) => [at[0] * w * s, h * 0.6 + 0.184, at[1] * w * s]), 0.004, { sides: 8 });
      for (const r of [0.14, 0.22, 0.3]) k.tube("glowred", ellipse(w * r, w * r, 48).map(([x, z]) => [x, h * 0.6 + 0.14, z]), 0.005, { closed: true, sides: 8 });
      for (const at of [[1, 0], [0, 1]]) k.tube("steel", [at.map((v) => -v * w * 0.47), at.map((v) => v * w * 0.47)].map(([x, z]) => [x, h * 0.6 + 0.136, z]), 0.004, { sides: 8 });
      for (const [x, z] of [[-0.12, 0.05], [0.1, -0.08], [0.06, 0.14]]) k.cushion("bark", [x * w * 1.6, h * 0.6 + 0.19, z * w * 1.4], [0.1, 0.025, 0.07], { r: 0.0121, puff: [0.004, 0.004, 0.004], cells: 8 });
    });
    k.box("steel", [0, h * 0.6 + 0.18, -w * 0.5], [0.09, 0.04, 0.016], 0.003);
    k.moves({ kind: "turn", axis: "x", angle: -82, group: "lid" }, [0, h * 0.6 + 0.21, -w * 0.48], () => k.at([0, -h * 0.6 - 0.21, w * 0.48], () => {
    k.lathe("black", [0, h * 0.6 + 0.2, 0], [[w * 0.5, 0], [w * 0.46, 0.08], [w * 0.28, 0.17], [0, 0.2]], { sides: 64 });
      k.pipe("legs", [[-0.05, h * 0.6 + 0.386, 0], [-0.05, h * 0.6 + 0.45, 0], [0.05, h * 0.6 + 0.45, 0], [0.05, h * 0.6 + 0.386, 0]], 0.009, 0.02);
    }));
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5;
      k.tube("metal", [[Math.cos(a) * w * 0.27, h * 0.63, Math.sin(a) * w * 0.27], [Math.cos(a) * w * 0.46, 0.02, Math.sin(a) * w * 0.46]], 0.0105);
    }
    return k;
  }
  if (p.kind === "box") {
    k.box("main", [0, 0, 0], [w, h * 0.7, d], 0.008);
    k.box("soil", [0, h * 0.68, 0], [w - 0.03, 0.02, d - 0.03], 0.003);
    for (let i = 0; i < Math.round(w * 40); i++) {
      const x = ((i * 0.618034) % 1) - 0.5;
      const z = ((i * 0.381966 * 1.7) % 1) - 0.5;
      const y = h * (0.86 + (0.14 * ((i * 3) % 5)) / 5);
      k.tube("stem", [[x * w * 0.94, h * 0.68, z * d * 0.7], [x * w * 0.96, y, z * d * 0.86]], 0.0015, { sides: 5 });
      for (let j = 0; j < 5; j++) k.ball(i % 4 ? "leaf" : "bloom", [x * w * 0.96 + Math.cos(j * 1.26) * 0.016, y, z * d * 0.86 + Math.sin(j * 1.26) * 0.016], [0.0135, 0.006, 0.0135], { sides: 10, rows: 6 });
    }
    return k;
  }
  return k;
}
