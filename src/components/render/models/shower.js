/** Душевые, полотенцесушители, водонагреватели и мелочи санузла. */
import { ellipse, roundedRect } from "../geometry.js";
import { faucet } from "./bath.js";
import { run } from "./carcass.js";

export function showerset(k, o, p) {
  // Отдельная стойка висит на стене: её начало на высоте lift, а размеры внутри считаются от пола.
  if (p.lift) return k.at([0, -p.lift, 0], () => showerset(k, { ...o, h: o.h + p.lift }, { ...p, lift: 0 }));
  const { h } = o;
  const z = -o.d / 2 + 0.03;
  k.cyl("metal", [0, 0.98, z], 0.011, h - 1.02);
  for (const y of [1.02, h - 0.12]) k.cyl("metal", [0, y, -o.d / 2], 0.019, 0.032, { turn: [90, 0, 0] });
  k.at([0, 0.94, -o.d * 0.3], () => faucet(k, { w: 0.24, d: o.d * 0.4, h: 0.08 }, { kind: "wall", fall: 0.45 }));
  if (p.rain !== false) {
    k.pipe("metal", [[0, h - 0.04, z], [0, h - 0.01, z], [0, h - 0.01, o.d / 2 - 0.13]], 0.011, 0.05);
    k.cyl("metal", [0, h - 0.05, o.d / 2 - 0.13], 0.013, 0.05);
    const r = Math.min(0.125, o.d * 0.34);
    if (p.square) k.box("metal", [0, h - 0.06, o.d / 2 - 0.13], [r * 2, 0.012, r * 2], 0.004);
    else k.cyl("metal", [0, h - 0.06, o.d / 2 - 0.13], r, 0.012, { bevel: 0.004, sides: 64 });
    for (let i = 0; i < 37; i++) {
      const a = i * 2.39996;
      const q = Math.sqrt(i / 37) * r * 0.86;
      k.cyl("dark", [Math.cos(a) * q, h - 0.0625, o.d / 2 - 0.13 + Math.sin(a) * q], 0.0024, 0.003, { sides: 8 });
    }
    k.moves(run({ kind: "grow" }), [0, h - 0.064, o.d / 2 - 0.13], () => {
      for (let i = 0; i < 37; i++) {
        const [a, q] = [i * 2.39996, Math.sqrt(i / 37) * r * 0.86];
        k.cyl("water", [Math.cos(a) * q, -h + 0.1, Math.sin(a) * q], 0.0014, h - 0.1, { sides: 6 });
      }
    });
  }
  k.box("metal", [0.015, 1.52, z + 0.03], [0.05, 0.03, 0.06], 0.008, { steps: 3 });
  k.at(
    [0.03, 1.5, z + 0.05],
    () => {
      k.cyl("metal", [0, 0, 0], 0.0115, 0.17);
      k.cyl("metal", [0, 0.165, 0.006], 0.046, 0.022, { turn: [72, 0, 0], bevel: 0.006 });
    },
    { rx: 16 },
  );
  k.curve("metal", [[0.03, 1.5, z + 0.05], [0.11, 1.05, z + 0.08], [0.07, 0.72, z + 0.07], [0.0, 0.8, z + 0.05], [0, 0.96, z + 0.03]], 0.0068, { sides: 12 });
}

export function shower(k, o, p) {
  const { w, d, h } = o;
  k.slab(
    "tray",
    [0, 0, 0],
    p.quarter
      ? [
          [-w / 2, -d / 2],
          ...Array.from({ length: 33 }, (_, i) => {
            const a = ((i / 32) * Math.PI) / 2;
            return [-w / 2 + Math.cos(a) ** 0.62 * w, -d / 2 + Math.sin(a) ** 0.62 * d];
          }),
        ]
      : roundedRect(w, d, 0.012),
    0.04,
    { r: 0.008, steps: 4 },
  );
  k.cyl("metal", [0, 0.038, p.linear ? -d / 2 + 0.08 : 0], 0.045, 0.004);
  const g = 0.008;
  const post = (x, z) => k.box("metal", [x, 0.04, z], [0.025, h - 0.04, 0.025], 0.003);
  if (p.quarter) {
    const at = (t) => {
      const a = (t * Math.PI) / 2;
      return [-w / 2 + 0.014 + Math.cos(a) ** 0.62 * (w - 0.044), -d / 2 + 0.014 + Math.sin(a) ** 0.62 * (d - 0.044)];
    };
    for (const y of [0.045, h - 0.03])
      k.tube(
        "metal",
        Array.from({ length: 33 }, (_, i) => {
          const [x, z] = at(i / 32);
          return [x, y + 0.012, z];
        }),
        0.013,
      );
    k.sheet(
      "glass",
      [0, 0, 0],
      (u, v) => {
        const [x, z] = at(v);
        return [x, 0.05 + (h - 0.08) * u, z];
      },
      1,
      36,
      [1, 1],
    );
    for (const t of [0, 0.32, 0.68, 1]) {
      const [x, z] = at(t);
      k.box("metal", [x, 0.05, z], [0.014, h - 0.08, 0.014], 0.003);
    }
    for (const s of [0.46, 0.54]) {
      const [x, z] = at(s);
      k.pipe("metal", [[x, 0.95, z], [x + 0.03, 0.95, z + 0.03], [x + 0.03, 1.15, z + 0.03], [x, 1.15, z]], 0.007, 0.012);
    }
  } else if (p.kind === "walkin") {
    k.box("glass", [w * 0.0, 0.04, d / 2 - 0.02], [w * 0.98, h - 0.04, g], 0.001);
    k.box("metal", [-w / 2 + 0.008, 0.04, d / 2 - 0.02], [0.016, h - 0.04, 0.02], 0.002);
    k.tube("metal", [[w * 0.42, h - 0.02, d / 2 - 0.02], [w * 0.42, h - 0.02, -d / 2]], 0.009);
  } else {
    k.moves({ kind: "slide", shift: [-w * 0.44, 0, 0] }, [w * 0.24, 0, d / 2 - 0.032], () => {
      k.box("glass", [0, 0.055, 0], [w * 0.5, h - 0.1, g], 0.001);
      k.pipe("metal", [[-w * 0.18, 0.95, 0], [-w * 0.18, 0.95, 0.04], [-w * 0.18, 1.2, 0.04], [-w * 0.18, 1.2, 0]], 0.0075, 0.012);
    });
    k.box("glass", [-w * 0.24, 0.05, d / 2 - 0.015], [w * 0.5, h - 0.08, g], 0.001);
    k.box("glass", [w / 2 - 0.015, 0.05, 0], [g, h - 0.08, d - 0.03], 0.001);
    for (const [x, z] of [[-w / 2 + 0.013, d / 2 - 0.013], [w / 2 - 0.013, d / 2 - 0.013], [w / 2 - 0.013, -d / 2 + 0.013]])
      post(x, z);
    for (const y of [0.04, h - 0.03]) {
      k.box("metal", [0, y, d / 2 - 0.02], [w - 0.03, 0.03, 0.036], 0.003);
      k.box("metal", [w / 2 - 0.013, y, 0], [0.025, 0.03, d - 0.05], 0.003);
    }
  }
  k.at([-w * 0.12, 0, -d / 2 + 0.2], () => showerset(k, { w: 0.3, d: 0.4, h: Math.min(h + 0.12, 2.2) }, p));
}

export function towelrail(k, o, p) {
  const { w, h, d } = o;
  if (p.kind === "snake")
    return k.pipe(
      "metal",
      [
        [-w / 2, 0, 0],
        [w / 2 - 0.02, 0, 0],
        [w / 2 - 0.02, h / 3, 0],
        [-w / 2 + 0.02, h / 3, 0],
        [-w / 2 + 0.02, (2 * h) / 3, 0],
        [w / 2 - 0.02, (2 * h) / 3, 0],
        [w / 2 - 0.02, h, 0],
        [-w / 2, h, 0],
      ],
      0.016,
      0.06,
    );
  for (const s of [-1, 1]) {
    k.cyl("metal", [s * (w / 2 - 0.016), 0, 0], 0.016, h, { bevel: 0.004 });
    for (const y of [0.1, h - 0.1]) k.cyl("metal", [s * (w / 2 - 0.016), y, -d / 2], 0.009, d / 2, { turn: [90, 0, 0] });
  }
  const n = Math.max(3, Math.round(h / 0.085));
  for (let i = 0; i < n; i++)
    if (i % 5 !== 4)
      k.tube("metal", [[-w / 2 + 0.016, 0.05 + ((h - 0.1) * i) / (n - 1), 0.006], [w / 2 - 0.016, 0.05 + ((h - 0.1) * i) / (n - 1), 0.006]], 0.0095);
  if (p.towel)
    k.sheet(
      "towel",
      [0, 0, 0],
      (u, v) => {
        const s = (u - 0.5) * 1.0;
        return [(v - 0.5) * w * 0.7, h * 0.66 - Math.abs(s) + 0.02, Math.sign(s) * 0.018 * Math.min(1, Math.abs(s) * 40) + 0.012 + 0.003 * Math.sin(v * 22)];
      },
      40,
      20,
      [1, w * 0.7],
    );
  return k;
}

export function boiler(k, o, p) {
  const { w, d, h } = o;
  if (p.flat) k.box("main", [0, 0.02, 0], [w, h - 0.04, d], 0.07, { steps: 8 });
  else
    k.lathe(
      "main",
      [0, 0, 0.0],
      [[0, 0], [w * 0.36, 0.004], [w * 0.47, 0.03], [w * 0.5, 0.07], [w * 0.5, h - 0.07], [w * 0.47, h - 0.03], [w * 0.36, h - 0.004], [0, h]],
      { sides: 72 },
    );
  // Сервисная крышка: под ней ТЭН, анод и термостат.
  k.moves({ kind: "turn", axis: "y", angle: -110 }, [-0.08, 0.03, d / 2 - (p.flat ? 0 : 0.008)], () => k.box("main", [0.08, 0, 0.003], [0.16, 0.1, 0.004], 0.002));
  k.box("main", [-0.08, 0.04, d / 2 - 0.022], [0.012, 0.08, 0.034], 0.002);
  k.inside(() => {
    k.box("dark", [0, 0.035, d / 2 - (p.flat ? 0.012 : 0.02)], [0.14, 0.09, 0.024], 0.001);
    k.cyl("steel", [0, 0.08, d / 2 - (p.flat ? 0 : 0.008)], 0.03, 0.006, { turn: [90, 0, 0] });
    k.box("pipered", [0.045, 0.06, d / 2 - (p.flat ? 0 : 0.008)], [0.02, 0.03, 0.01], 0.002);
  });
  k.box("screen", [0, h * 0.2, d / 2 - 0.004], [0.1, 0.05, 0.01], 0.003);
  for (const s of [-1, 1]) {
    k.cyl(s < 0 ? "pipeblue" : "pipered", [s * 0.05, -0.02, 0], 0.0115, 0.03);
    k.cyl("metal", [s * 0.05, -0.12, 0], 0.0085, 0.11);
  }
}

export function drainlinear(k, o) {
  k.box("metal", [0, 0, 0], [o.w, o.h, o.d], 0.001);
  k.box("dark", [0, o.h - 0.001, 0], [o.w - 0.02, 0.0012, o.d - 0.016], 0.0004);
  // Решётка снимается: под ней лоток и сифон с сеткой для волос.
  k.moves({ kind: "slide", shift: [0, 0.09, 0.05] }, [0, o.h, 0], () => {
    k.box("metal", [0, 0.0004, 0], [o.w - 0.022, 0.0014, o.d - 0.018], 0.0004);
    const n = Math.round(o.w / 0.03);
    for (let i = 0; i < n; i++) k.box("dark", [-o.w / 2 + 0.02 + ((o.w - 0.04) * i) / (n - 1), 0.0017, 0], [0.012, 0.0003, o.d - 0.034], 0);
  });
  k.inside(() => { k.cyl("steel", [0, o.h + 0.0003, 0], Math.min(o.d * 0.36, 0.03), 0.0006, { sides: 40 }); k.cyl("black", [0, o.h + 0.0006, 0], Math.min(o.d * 0.26, 0.022), 0.0006, { sides: 32 }); });
}

/** Аксессуары: держатель бумаги, полочка, ёршик, корзина для белья. */
export function bathextra(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "paper") {
    k.cyl("metal", [-w / 2, h * 0.7, -d / 2], 0.022, 0.008, { turn: [90, 0, 0] });
    k.pipe("metal", [[-w / 2, h * 0.7, -d / 2], [-w / 2, h * 0.7, 0.01], [w / 2, h * 0.7, 0.01]], 0.0068, 0.02);
    k.lathe("paper", [-w * 0.32, h * 0.7 - 0.028, 0.01], [[0.02, 0], [0.052, 0], [0.052, 0.1], [0.02, 0.1], [0.02, 0]], { sides: 48, turn: [0, 0, -90] });
  } else if (p.kind === "shelf") {
    k.box("glass", [0, 0.01, 0], [w, 0.008, d], 0.002);
    for (const s of [-1, 1])
      k.pipe("metal", [[s * w * 0.42, 0.006, -d / 2], [s * w * 0.42, 0.006, d / 2 - 0.01]], 0.006, 0.01);
    k.pipe("metal", [[-w * 0.47, 0.018, -d / 2], [-w * 0.47, 0.05, d / 2 - 0.01], [w * 0.47, 0.05, d / 2 - 0.01], [w * 0.47, 0.018, -d / 2]], 0.0035, 0.02);
  } else if (p.kind === "brush") {
    k.cyl("main", [0, 0, 0], w * 0.42, h * 0.34, { bevel: 0.005 });
    k.cyl("metal", [0, h * 0.3, 0], 0.0065, h * 0.7);
  } else if (p.kind === "hamper") {
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.4, 0], [w * 0.42, 0.01], [w * 0.5, h * 0.9], [w * 0.5, h * 0.93], [w * 0.47, h * 0.93]], { sides: 56, sz: d / w });
    k.moves({ kind: "turn", axis: "x", angle: -80 }, [0, h * 0.93, -d / 2], () => k.slab("lid", [0, 0, d / 2], ellipse(w * 0.505, d * 0.505), h * 0.07, { r: 0.008 }));
    k.inside(() => k.cushion("sheet", [0, h * 0.5, 0], [w * 0.62, h * 0.34, d * 0.62], { r: 0.06, puff: [0.04, 0.05, 0.04], wrinkle: 0.02 }));
  } else if (p.kind === "dispenser") {
    k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.44, 0], [w * 0.47, 0.005], [w * 0.47, h * 0.62], [w * 0.36, h * 0.68], [0.014, h * 0.7], [0.014, h * 0.78], [0, h * 0.78]], { sides: 40 });
    k.pipe("metal", [[0, h * 0.76, 0], [0, h * 0.95, 0], [0, h * 0.95, d * 0.5]], 0.0052, 0.01);
  }
}
