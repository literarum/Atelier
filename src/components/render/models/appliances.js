/** Бытовая и кухонная техника. Лицевая сторона смотрит на +z, начало координат — середина пола под предметом. */

const DISPLAY = "screen";

export function ovenFace(k, w, h) {
  const panel = Math.min(0.1, h * 0.2);
  k.box("black", [0, h / 2 - panel, 0], [w, panel, 0.02], 0.002);
  k.box(DISPLAY, [0, h / 2 - panel * 0.72, 0.0095], [w * 0.2, panel * 0.44, 0.002], 0.0004);
  for (const s of [-1, 1]) k.cyl("metal", [s * w * 0.3, h / 2 - panel / 2, 0.01], Math.min(0.02, panel * 0.26), 0.018, { turn: [90, 0, 0], bevel: 0.002 });
  k.moves({ kind: "turn", axis: "x", angle: 80 }, [0, -h / 2, 0], () => {
    const dh = h - panel - 0.004;
    k.box("black", [0, 0, 0], [w, dh, 0.022], 0.002);
    k.box("dark", [0, dh * 0.16, 0.0105], [w * 0.8, dh * 0.6, 0.002], 0.0005);
    k.pipe("metal", [[-w * 0.38, dh * 0.89, 0.01], [-w * 0.38, dh * 0.89, 0.048], [w * 0.38, dh * 0.89, 0.048], [w * 0.38, dh * 0.89, 0.01]], 0.0075, 0.012);
  });
}
export function microwaveFace(k, w, h) {
  k.box("black", [0, -h / 2, 0], [w, h, 0.02], 0.002);
  k.box("dark", [-w * 0.1, -h * 0.36, 0.0095], [w * 0.68, h * 0.72, 0.002], 0.0005);
  k.box(DISPLAY, [w * 0.37, h * 0.2, 0.0095], [w * 0.16, h * 0.14, 0.002], 0.0004);
  for (let i = 0; i < 3; i++) k.cyl("metal", [w * 0.37, h * 0.04 - i * h * 0.14, 0.01], 0.012, 0.006, { turn: [90, 0, 0] });
  k.box("metal", [w * 0.265, -h * 0.34, 0.028], [0.012, h * 0.68, 0.012], 0.004);
}

const knobRow = (k, w, y, z, n) => {
  for (let i = 0; i < n; i++) k.cyl("metal", [-w * 0.34 + (w * 0.68 * i) / Math.max(1, n - 1), y, z], 0.019, 0.024, { turn: [90, 0, 0], bevel: 0.003 });
};

/** Конфорки: индукция — кольца под стеклом, газ — горелки с решёткой. */
export function burners(k, w, d, y, kind, n = 4) {
  const places =
    n === 2
      ? [
          [0, -0.23, 0.075],
          [0, 0.22, 0.09],
        ]
      : [
          [-0.23, -0.21, 0.075],
          [0.23, -0.21, 0.095],
          [-0.23, 0.21, 0.095],
          [0.23, 0.21, 0.075],
        ];
  if (n === 5) places.push([0, 0, 0.115]);
  k.box(kind === "gas" ? "metal" : "blackglass", [0, y, 0], [w, 0.006, d], 0.002);
  for (const [px, pz, r] of places) {
    const [x, z] = [px * w, pz * d];
    if (kind !== "gas") {
      const ring = (radius) =>
        k.curve(
          "print",
          Array.from({ length: 24 }, (_, i) => [x + Math.cos((i / 24) * Math.PI * 2) * radius, y + 0.0062, z + Math.sin((i / 24) * Math.PI * 2) * radius]),
          0.0009,
          { closed: true, steps: 2, sides: 5, flat: 0.3 },
        );
      ring(r);
      ring(r * 0.3);
      continue;
    }
    k.lathe("dark", [x, y + 0.006, z], [[0, 0], [r * 0.52, 0], [r * 0.52, 0.008], [r * 0.42, 0.012], [r * 0.42, 0.017], [0, 0.018]], { sides: 32 });
    for (let i = 0; i < 4; i++)
      k.at(
        [x, y + 0.004, z],
        () =>
          k.pipe("iron", [[r * 1.15, 0, 0], [r * 1.15, 0.032, 0], [r * 0.24, 0.032, 0]], 0.0048, 0.008, { sides: 8 }),
        { ry: 45 + i * 90 },
      );
  }
}

export function stove(k, o, p) {
  const { w, d, h } = o;
  const top = h - 0.01;
  k.box("main", [0, 0.08, -0.012], [w, top - 0.08, d - 0.024], 0.004);
  k.box("dark", [0, 0, -0.03], [w * 0.96, 0.08, d * 0.88], 0.002);
  burners(k, w, d, top, p.gas ? "gas" : "induction");
  k.at([0, (top + 0.2) / 2 + 0.04, d / 2 - 0.012], () => ovenFace(k, w - 0.004, top - 0.2));
  k.box("main", [0, 0.085, d / 2 - 0.01], [w - 0.004, 0.105, 0.018], 0.002);
  if (p.gas) k.moves({ kind: "turn", axis: "x", angle: -92 }, [0, top + 0.008, -d / 2 + 0.01], () => k.box("glass", [0, 0, 0], [w, 0.005, d - 0.03], 0.001));
}

export function hob(k, o, p) {
  burners(k, o.w, o.d, 0, p.gas ? "gas" : "induction", p.n ?? 4);
  if (p.gas) knobRow(k, o.w, 0.012, o.d * 0.42, 0);
}

export function fridge(k, o, p) {
  const { w, d, h } = o;
  const door = 0.055;
  k.box("main", [0, 0.03, -door / 2 - 0.002], [w, h - 0.03, d - door - 0.004], 0.006, { steps: 3 });
  k.legs(w, d - 0.1, () => k.cyl("dark", [0, 0, 0], 0.02, 0.032));
  const doors = {
    combi: [[0, 0.36, 1, 0.64, "left"], [0, 0, 1, 0.355, "left"]],
    top: [[0, 0.72, 1, 0.28, "left"], [0, 0, 1, 0.715, "left"]],
    side: [[-0.25, 0, 0.5, 1, "left"], [0.25, 0, 0.5, 1, "right"]],
    french: [[-0.25, 0.36, 0.5, 0.64, "left"], [0.25, 0.36, 0.5, 0.64, "right"], [0, 0.18, 1, 0.175, "drawer"], [0, 0, 1, 0.175, "drawer"]],
    single: [[0, 0, 1, 1, "left"]],
  }[p.kind ?? "combi"];
  const full = h - 0.05;
  for (const [cx, from, share, tall, side] of doors) {
    const [dw, dh] = [w * share - 0.004, full * tall - 0.004];
    const sign = side === "right" ? 1 : -1;
    const motion = side === "drawer" ? { kind: "slide", shift: [0, 0, 0.4] } : { kind: "turn", axis: "y", angle: sign * 105 };
    const pivot = side === "drawer" ? 0 : (sign * dw) / 2;
    k.moves(motion, [cx * w + pivot, 0.045 + full * from, d / 2 - door / 2], () => {
      k.box("main", [-pivot, 0, 0], [dw, dh, door], p.retro ? 0.025 : 0.007, { steps: p.retro ? 6 : 3 });
      k.box("dark", [-pivot, 0.01, -door / 2 - 0.004], [dw - 0.03, dh - 0.02, 0.008], 0.002);
      const x = -pivot - sign * (dw / 2 - 0.045);
      if (side === "drawer")
        k.pipe(
          "metal",
          [[-dw * 0.38, dh * 0.8, door / 2], [-dw * 0.38, dh * 0.8, door / 2 + 0.04], [dw * 0.38, dh * 0.8, door / 2 + 0.04], [dw * 0.38, dh * 0.8, door / 2]],
          0.008,
          0.015,
        );
      else if (p.retro)
        k.pipe("metal", [[x, dh * 0.42, door / 2], [x, dh * 0.42, door / 2 + 0.035], [x, dh * 0.62, door / 2 + 0.035], [x, dh * 0.62, door / 2]], 0.009, 0.02);
      else
        k.pipe("metal", [[x, dh * 0.12, door / 2], [x, dh * 0.12, door / 2 + 0.042], [x, dh * 0.88, door / 2 + 0.042], [x, dh * 0.88, door / 2]], 0.0085, 0.018);
      if (p.display && from > 0.3 && sign < 0) k.box(DISPLAY, [-pivot, dh * 0.62, door / 2], [dw * 0.3, 0.09, 0.003], 0.001);
    });
  }
}

export function washer(k, o, p) {
  const { w, d, h } = o;
  k.box("main", [0, 0.012, -0.006], [w, h - 0.012, d - 0.012], 0.01, { steps: 4 });
  k.legs(w, d, () => k.cyl("dark", [0, 0, 0], 0.018, 0.014), 0.06);
  const z = d / 2 - 0.012;
  const r = Math.min(w * 0.31, h * 0.24);
  k.box("dark", [0, h * 0.862, z], [w * 0.98, 0.0015, 0.0128], 0.0003);
  k.cyl("metal", [0, h * 0.925, z + 0.01], 0.026, 0.018, { turn: [90, 0, 0], bevel: 0.004 });
  k.box(DISPLAY, [w * 0.27, h * 0.9, z + 0.0115], [w * 0.24, 0.042, 0.002], 0.0006);
  k.box("dark", [-w * 0.3, h * 0.888, z + 0.0112], [w * 0.26, 0.0012, 0.002], 0.0003);
  k.box("dark", [-w * 0.3, h * 0.965, z + 0.0112], [w * 0.26, 0.0012, 0.002], 0.0003);
  k.box("dark", [-w * 0.36, h * 0.045, z + 0.0112], [0.11, 0.0012, 0.002], 0.0003);
  k.at([0, h * 0.49, z + 0.011], () => {
    k.lathe("steel", [0, 0, 0.001], [[r * 1.12, 0], [r * 1.14, 0.004], [r * 1.05, 0.007]], { sides: 64, turn: [90, 0, 0] });
    k.moves({ kind: "turn", axis: "y", angle: -105 }, [-r * 1.05, 0, 0.004], () => {
      k.lathe(
        p.dark ? "dark" : "steel",
        [r * 1.05, 0, 0],
        [[r * 0.74, 0.012], [r * 0.78, 0.026], [r * 0.9, 0.03], [r * 1.02, 0.02], [r * 1.04, 0.004], [r * 1.0, 0]],
        { sides: 64, turn: [90, 0, 0] },
      );
      k.ball("blackglass", [r * 1.05, 0, 0.004], [r * 0.76, 0.02, r * 0.76], { from: 0.5, to: 1, sides: 56, rows: 10, turn: [90, 0, 0] });
      k.box("dark", [r * 1.94, -0.05, 0.012], [0.012, 0.1, 0.018], 0.004);
    });
  });
}

export function dishwasher(k, o) {
  const { w, d, h } = o;
  k.box("main", [0, 0.09, -0.012], [w, h - 0.09, d - 0.024], 0.004);
  k.box("dark", [0, 0, -0.03], [w * 0.96, 0.09, d * 0.86], 0.002);
  k.moves({ kind: "turn", axis: "x", angle: 88 }, [0, 0.1, d / 2 - 0.02], () => {
    k.box("main", [0, 0, 0.008], [w - 0.004, h - 0.105, 0.022], 0.003);
    k.box("black", [0, h - 0.18, 0.0185], [w - 0.02, 0.055, 0.002], 0.0006);
    k.box(DISPLAY, [0, h - 0.167, 0.0195], [0.09, 0.026, 0.002], 0.0004);
    k.pipe("metal", [[-w * 0.36, h - 0.23, 0.018], [-w * 0.36, h - 0.23, 0.052], [w * 0.36, h - 0.23, 0.052], [w * 0.36, h - 0.23, 0.018]], 0.007, 0.012);
  });
}

export function hood(k, o, p) {
  const { w, d, h } = o;
  const z = -d / 2;
  if (p.kind === "slant") {
    // Наклонная панель: низ у стены, верх выступает вперёд, чтобы не задевать головой.
    const tall = Math.min(h * 0.62, 0.5);
    k.at(
      [0, 0.01, z + 0.05],
      () => {
        k.box("blackglass", [0, 0, 0.01], [w, tall, 0.02], 0.003);
        k.box(DISPLAY, [0, tall * 0.72, 0.0205], [0.12, 0.03, 0.002], 0.0005);
        k.box("dark", [0, tall * 0.1, 0.0196], [w * 0.8, 0.012, 0.002], 0.0005);
      },
      { rx: 30 },
    );
    k.box("main", [0, tall * 0.52, z + d * 0.24], [w * 0.9, tall * 0.34, d * 0.34], 0.004);
    k.box("main", [0, tall * 0.8, z + 0.12], [0.25, h - tall * 0.8, 0.22], 0.003);
  } else if (p.kind === "built") {
    k.box("main", [0, 0, 0], [w, h, d], 0.003);
    k.box("dark", [0, -0.002, 0], [w * 0.86, 0.004, d * 0.8], 0.001);
  } else if (p.kind === "island") {
    k.cyl("main", [0, 0, 0], w * 0.5, 0.09, { bevel: 0.006, sides: 64 });
    k.cyl("dark", [0, -0.002, 0], w * 0.4, 0.004, { sides: 48 });
    k.cyl("main", [0, 0.08, 0], w * 0.22, h - 0.08, { sides: 48 });
  } else {
    const [a, b] = [[w / 2, d / 2], [0.13, 0.12]];
    k.box("main", [0, 0, 0], [w, 0.055, d], 0.003);
    // Купол вытяжки: четыре наклонные грани от карниза к коробу.
    const rise = p.kind === "tee" ? 0.02 : 0.24;
    if (p.kind !== "tee") {
      for (const s of [-1, 1]) {
        k.sheet("main", [0, 0.053, 0], (u, v) => [s * (a[0] + (b[0] - a[0]) * u - 0.002 * (1 - u)), rise * u ** 1.4, (v - 0.5) * s * -2 * (a[1] + (b[1] - a[1]) * u) + (z + 0.13) * u], 16, 4, [rise, d]);
        k.sheet("main", [0, 0.053, 0], (u, v) => [(v - 0.5) * s * 2 * (a[0] + (b[0] - a[0]) * u), rise * u ** 1.4, s * (a[1] + (b[1] - a[1]) * u) + (z + 0.13) * u], 16, 4, [rise, w]);
      }
    }
    k.box("main", [0, rise + 0.04, z + 0.13], [0.26, h - rise - 0.04, 0.24], 0.003);
    k.box("dark", [0, -0.002, 0], [w * 0.86, 0.004, d * 0.76], 0.001);
    for (let i = -2; i <= 2; i++) k.cyl("metal", [i * 0.035, 0.028, d / 2], 0.007, 0.005, { turn: [90, 0, 0], sides: 20 });
  }
  for (const s of [-1, 1]) k.cyl("glow", [s * w * 0.3, p.kind === "slant" ? 0.018 : -0.004, 0], 0.024, 0.003, { sides: 24 });
}

export function microwave(k, o) {
  k.box("main", [0, 0.012, -0.01], [o.w, o.h - 0.012, o.d - 0.02], 0.006, { steps: 3 });
  k.legs(o.w, o.d, () => k.cyl("dark", [0, 0, 0], 0.012, 0.014));
  k.at([0, o.h / 2 + 0.006, o.d / 2 - 0.01], () => microwaveFace(k, o.w, o.h - 0.014));
}
export function oven(k, o) {
  k.box("dark", [0, 0, -0.012], [o.w - 0.03, o.h, o.d - 0.024], 0.002);
  k.at([0, o.h / 2, o.d / 2 - 0.012], () => ovenFace(k, o.w, o.h));
}

export function kettle(k, o) {
  const r = o.w * 0.36;
  const { h } = o;
  k.cyl("dark", [0, 0, 0], r * 1.02, 0.02, { bevel: 0.004 });
  k.lathe("main", [0, 0.022, 0], [[0, 0], [r, 0], [r * 1.02, 0.01], [r * 0.95, h * 0.4], [r * 0.72, h * 0.74], [r * 0.7, h * 0.76]], { sides: 48 });
  k.lathe("dark", [0, 0.022 + h * 0.76, 0], [[r * 0.7, 0], [r * 0.66, 0.012], [0.012, 0.022], [0.012, 0.035], [0, 0.036]], { sides: 40 });
  k.curve("dark", [[-r * 0.66, h * 0.76, 0], [-r * 1.25, h * 0.74, 0], [-r * 1.4, h * 0.45, 0], [-r * 0.97, h * 0.2, 0]], 0.011, { flat: 0.7 });
  k.curve("main", [[r * 0.72, h * 0.52, 0], [r * 1.05, h * 0.66, 0], [r * 1.2, h * 0.74, 0]], (t) => 0.021 - 0.011 * t);
}
export function coffeemaker(k, o) {
  const { w, d, h } = o;
  k.box("main", [0, 0, -d * 0.2], [w, h, d * 0.6], 0.012, { steps: 4 });
  k.box("main", [0, h * 0.62, d * 0.12], [w, h * 0.38, d * 0.66], 0.012, { steps: 4 });
  k.box("dark", [0, 0, d * 0.22], [w, 0.045, d * 0.5], 0.006);
  for (let i = -5; i <= 5; i++) k.box("metal", [i * w * 0.075, 0.045, d * 0.24], [0.004, 0.003, d * 0.4], 0.0008);
  k.cyl("metal", [0, h * 0.52, d * 0.24], 0.032, h * 0.11);
  for (const s of [-1, 1]) k.cyl("metal", [s * 0.012, h * 0.47, d * 0.24], 0.006, h * 0.06, { sides: 16 });
  k.box(DISPLAY, [0, h * 0.76, d * 0.45], [w * 0.5, h * 0.12, 0.003], 0.001);
  k.lathe("ceramic", [0, 0.05, d * 0.24], [[0, 0], [0.022, 0], [0.034, 0.03], [0.036, 0.058], [0.033, 0.058], [0.02, 0.008], [0, 0.006]], { sides: 32 });
}
export function toaster(k, o) {
  k.box("main", [0, 0.008, 0], [o.w, o.h - 0.008, o.d], 0.035, { steps: 6 });
  k.box("dark", [0, 0, 0], [o.w * 0.94, 0.012, o.d * 0.86], 0.003);
  for (const s of [-1, 1]) k.box("dark", [0, o.h - 0.004, s * o.d * 0.17], [o.w * 0.66, 0.005, 0.03], 0.002);
  k.box("metal", [o.w / 2 + 0.008, o.h * 0.6, 0], [0.02, 0.014, 0.034], 0.004);
}
export function mixer(k, o) {
  const { w, d, h } = o;
  k.slab(
    "main",
    [0, 0, 0],
    [...Array(48)].map((_, i) => {
      const a = (i / 48) * Math.PI * 2;
      return [Math.cos(a) * w * 0.4, Math.sin(a) * d * 0.46];
    }),
    0.035,
    { r: 0.01 },
  );
  k.box("main", [0, 0.03, -d * 0.3], [w * 0.4, h * 0.6, d * 0.24], 0.03, { steps: 5 });
  k.ball("main", [0, h * 0.76, 0], [w * 0.24, h * 0.17, d * 0.46], { sides: 40 });
  k.lathe(
    "steel",
    [0, 0.036, d * 0.14],
    [[0, 0], [w * 0.2, 0], [w * 0.2, 0.012], [w * 0.36, h * 0.16], [w * 0.4, h * 0.36], [w * 0.385, h * 0.36], [w * 0.34, h * 0.16], [0, 0.02]],
    { sides: 48 },
  );
  k.cyl("steel", [0, h * 0.42, d * 0.14], 0.012, h * 0.2);
  k.cyl("metal", [w * 0.24, h * 0.76, -d * 0.1], 0.018, 0.02, { turn: [0, 0, -90] });
}
export function multicooker(k, o) {
  const r = o.w * 0.48;
  k.lathe("main", [0, 0, 0], [[0, 0], [r * 0.86, 0], [r * 0.96, 0.02], [r, o.h * 0.3], [r * 0.97, o.h * 0.68], [r * 0.95, o.h * 0.7]], { sides: 56 });
  k.lathe("dark", [0, o.h * 0.7, 0], [[r * 0.95, 0], [r * 0.93, 0.02], [r * 0.5, o.h * 0.24], [0, o.h * 0.27]], { sides: 56 });
  k.box(DISPLAY, [0, o.h * 0.26, r * 0.95], [r * 0.7, o.h * 0.26, 0.014], 0.004);
  k.box("metal", [0, o.h * 0.93, 0], [0.09, 0.016, 0.024], 0.007);
}
export function airfryer(k, o) {
  k.box("main", [0, 0.01, 0], [o.w, o.h - 0.01, o.d], 0.06, { steps: 7 });
  k.box("dark", [0, 0, 0], [o.w * 0.8, 0.012, o.d * 0.8], 0.003);
  k.box("black", [0, o.h * 0.08, o.d / 2 - 0.006], [o.w * 0.78, o.h * 0.46, 0.016], 0.007);
  k.box("dark", [0, o.h * 0.2, o.d / 2 + 0.035], [0.04, 0.11, 0.07], 0.012, { steps: 4 });
  k.box(DISPLAY, [0, o.h * 0.68, o.d / 2 - 0.004], [o.w * 0.44, o.h * 0.16, 0.008], 0.003);
}
