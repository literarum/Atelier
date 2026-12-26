/** Отопление, вентиляция и уборка. */
import { ellipse } from "../geometry.js";
import { run } from "./carcass.js";

export function radiator(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "panel") {
    k.box("main", [0, 0.03, d * 0.2], [w, h - 0.03, 0.02], 0.004);
    k.box("main", [0, 0.03, -d * 0.24], [w, h - 0.03, 0.018], 0.003);
    const n = Math.round(w / 0.034);
    if (!p.flat) for (let i = 1; i < n; i++) k.box("main", [-w / 2 + (w * i) / n, 0.065, d * 0.2 + 0.0115], [0.014, h - 0.1, 0.007], 0.0034, { steps: 3 });
    for (let i = 0; i < Math.round(w / 0.026); i++) k.box("main", [-w / 2 + 0.013 + i * 0.026, h - 0.004, 0], [0.004, 0.006, d * 0.7], 0.001);
    for (const s of [-1, 1]) k.box("main", [s * (w / 2 - 0.002), 0.03, 0], [0.004, h - 0.026, d * 0.72], 0.001);
  } else if (p.kind === "tubes" || p.kind === "vertical") {
    const pitch = p.kind === "vertical" ? 0.052 : 0.046;
    const n = Math.max(3, Math.round(w / pitch));
    for (let i = 0; i < n; i++) for (const z of p.kind === "vertical" ? [0] : [-0.3, 0, 0.3]) k.cyl("main", [-w / 2 + (w * (i + 0.5)) / n, 0.035, z * d], 0.0125, h - 0.07, { sides: 22 });
    for (const y of [0.03, h - 0.03]) k.box("main", [0, y - 0.016, 0], [w, 0.032, d * 0.86], 0.014, { steps: 5 });
  } else if (p.kind === "floor") {
    k.box("dark", [0, 0, 0], [w, h * 0.5, d], 0.002);
    const n = Math.round(w / 0.018);
    for (let i = 0; i < n; i++) k.box("metal", [-w / 2 + (w * (i + 0.5)) / n, h * 0.5, 0], [0.005, h * 0.5, d - 0.016], 0.001);
    for (const z of [-1, 1]) k.box("metal", [0, 0, z * (d / 2 - 0.004)], [w, h, 0.008], 0.001);
  } else {
    const n = Math.max(3, Math.round(w / 0.08));
    for (let i = 0; i < n; i++)
      k.at([-w / 2 + (w * (i + 0.5)) / n, 0.03, 0], () => {
        k.box("main", [0, 0, d * 0.4], [w / n - 0.004, h - 0.04, 0.012], 0.005, { steps: 4 });
        k.box("main", [0, 0.02, 0], [0.026, h - 0.08, d * 0.8], 0.008, { steps: 3 });
        k.box("main", [0, h - 0.075, 0.0], [w / n - 0.006, 0.045, d * 0.86], 0.018, { steps: 5 });
        for (const s of [-1, 1]) k.box("main", [s * (w / n) * 0.3, 0.04, d * 0.1], [0.0035, h - 0.13, d * 0.6], 0.0015);
      });
    for (const y of [0.07, h - 0.06])
      k.tube("main", [[-w / 2 - 0.012, y, 0], [w / 2 + 0.012, y, 0]], 0.018, { sides: 24 });
  }
  if (p.kind !== "floor" && !p.bare) {
    k.pipe("pipe", [[w / 2, h - 0.06, 0], [w / 2 + 0.05, h - 0.06, 0], [w / 2 + 0.05, h - 0.06, -d * 0.7]], 0.0105, 0.02);
    k.pipe("pipe", [[w / 2, 0.07, 0], [w / 2 + 0.05, 0.07, 0], [w / 2 + 0.05, 0.07, -d * 0.7]], 0.0105, 0.02);
    k.lathe("plate", [w / 2 + 0.03, h - 0.06, 0.012], [[0, 0], [0.013, 0], [0.018, 0.008], [0.019, 0.05], [0.014, 0.058], [0, 0.059]], { turn: [90, 0, 0], sides: 36 });
  }
}

export function conditioner(k, o, p) {
  const { w, d, h } = o;
  if (p.kind === "floor") {
    k.box("main", [0, 0.03, 0], [w, h - 0.03, d], 0.03, { steps: 7 });
    k.legs(w, d, () => k.ball("dark", [0, 0.018, 0], 0.018, { sides: 20, rows: 12 }));
    for (let i = 0; i < 9; i++) k.box("dark", [0, h * 0.78 + i * 0.013, d / 2 - 0.001], [w * 0.76, 0.006, 0.004], 0.0015);
    return k.box("screen", [0, h * 0.68, d / 2 - 0.001], [0.12, 0.04, 0.003], 0.001);
  }
  if (p.kind === "cassette") {
    k.box("main", [0, 0, 0], [w, 0.03, d], 0.006);
    for (const s of [-1, 1]) {
      k.box("dark", [0, -0.001, s * d * 0.38], [w * 0.62, 0.004, 0.045], 0.0015);
      k.box("dark", [s * w * 0.38, -0.001, 0], [0.045, 0.004, d * 0.62], 0.0015);
    }
    for (let i = -7; i <= 7; i++) k.box("plate", [i * w * 0.036, -0.002, 0], [0.006, 0.005, d * 0.56], 0.001);
    return k.box("main", [0, 0.03, 0], [w * 0.86, h - 0.03, d * 0.86], 0.004);
  }
  if (p.kind === "outdoor") {
    k.box("main", [0, 0.04, 0], [w, h - 0.04, d], 0.008);
    for (const s of [-1, 1]) k.box("dark", [s * w * 0.32, 0, 0], [0.05, 0.04, d + 0.03], 0.003);
    k.cyl("dark", [-w * 0.13, h * 0.52, d / 2 - 0.006], h * 0.38, 0.008, { turn: [90, 0, 0], sides: 72 });
    for (let i = 1; i < 9; i++)
      k.tube("main", ellipse(h * 0.042 * i, h * 0.042 * i, 56).map(([x, y]) => [x - w * 0.13, y + h * 0.52, d / 2 + 0.006]), 0.0018, { closed: true, sides: 6 });
    for (let i = 0; i < 10; i++)
      k.at(
        [-w * 0.13, h * 0.52, d / 2 + 0.006],
        () =>
          k.tube("main", [[0, h * 0.04, 0], [0, h * 0.38, 0]], 0.0018, { sides: 6 }),
        { rz: i * 36 },
      );
    return k;
  }
  k.sheet(
    "main",
    [0, 0, 0],
    (u, v) => {
      const a = (u - 0.5) * Math.PI;
      return [(v - 0.5) * w, h * 0.5 + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.42 * h * 0.5, -d / 2 + Math.abs(Math.cos(a)) ** 0.42 * d * (0.94 + 0.06 * u)];
    },
    36,
    2,
    [0.6, w],
  );
  for (const s of [-1, 1])
    k.sheet(
      "main",
      [0, 0, 0],
      (u, v) => {
        const a = (u - 0.5) * Math.PI;
        return [s * (w / 2 + 0.004 * Math.sin(v * Math.PI)), h * 0.5 + (Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.42 * h) / 2, -d / 2 + v * Math.abs(Math.cos(a)) ** 0.42 * d * (0.94 + 0.06 * u)];
      },
      36,
      5,
      [0.6, d],
    );
  k.box("dark", [0, 0.004, d * 0.22], [w * 0.86, 0.028, d * 0.5], 0.008);
  k.moves(run({ kind: "turn", axis: "x", angle: 46 }), [0, 0.03, d * 0.42], () => k.box("main", [0, -0.012, 0], [w * 0.86, 0.006, 0.07], 0.0025, { turn: [10, 0, 0] }));
  // Лицевая панель поднимается, за ней сетчатые фильтры и теплообменник.
  k.moves({ kind: "turn", axis: "x", angle: -62 }, [0, h * 0.93, d * 0.44], () => k.box("main", [0, -h * 0.64, 0.012], [w * 0.96, h * 0.64, 0.006], 0.003));
  k.inside(() => {
    for (const s of [-1, 1]) k.box("mesh", [s * w * 0.235, h * 0.3, d * 0.5 - 0.006], [w * 0.45, h * 0.6, 0.002], 0.0005);
    for (let i = 0; i < 40; i++) k.box("steel", [-w * 0.46 + (w * 0.92 * i) / 39, h * 0.3, d * 0.5 - 0.0095], [0.0015, h * 0.6, 0.004], 0);
  });
  k.box("dark", [0, h * 0.26, d / 2 - 0.008], [w * 0.985, 0.0016, 0.006], 0.0005);
  k.box("screen", [w * 0.36, h * 0.5, d / 2 - 0.0035], [0.055, 0.022, 0.001], 0.0004);
  return k;
}

export function fan(k, o, p) {
  const { w, h } = o;
  if (p.kind === "ceiling") {
    k.cyl("metal", [0, h - 0.04, 0], 0.07, 0.04);
    k.cyl("metal", [0, 0.1, 0], 0.012, h - 0.12);
    k.lathe("metal", [0, 0.02, 0], [[0, 0], [0.07, 0.004], [0.11, 0.035], [0.1, 0.075], [0.03, 0.1]], { sides: 56 });
    k.ball("glow", [0, 0.026, 0], [0.09, 0.05, 0.09], { to: 0.5, sides: 48 });
    k.moves(run({ kind: "spin", axis: "y", speed: 5 }), [0, 0, 0], () => { for (let i = 0; i < 5; i++)
      k.at(
        [0, 0.058, 0],
        () =>
          k.sheet(
            "legs",
            [0, 0, 0],
            (u, v) => {
              const x = 0.09 + u * (w / 2 - 0.09);
              const q = 0.055 + 0.03 * Math.sin(u * 2.4);
              return [x, (v - 0.5) * 0.026, (v - 0.5) * 2 * q * Math.min(1, (1 - u) * 14 + 0.15) ** 0.5];
            },
            26,
            5,
            [w / 2, 0.15],
          ),
        { ry: i * 72 },
      ); });
    return k.light([0, -0.04, 0], { power: 900, kelvin: 3000 });
  }
  k.lathe("main", [0, 0, 0], [[0, 0], [w * 0.36, 0], [w * 0.36, 0.01], [w * 0.1, 0.028], [0.015, 0.05], [0.013, h - w * 0.5]], { sides: 56 });
  k.at([0, h - w / 2, 0], () => {
    k.cyl("main", [0, 0, -0.1], 0.052, 0.12, { turn: [90, 0, 0], bevel: 0.016 });
    for (const z of [-0.02, 0.07]) {
      for (let i = 0; i < 40; i++)
        k.at(
          [0, 0, z],
          () =>
            k.curve("metal", [[0.04, 0, 0.012], [w * 0.3, 0, 0.012], [w * 0.49, 0, z > 0 ? -0.03 : 0.03]], 0.0009, { steps: 4, sides: 5 }),
          { rz: i * 9 },
        );
      for (const q of [0.12, 0.3, 0.49])
        k.tube("metal", ellipse(w * q, w * q, 60).map(([x, y]) => [x, y, z + (q > 0.4 ? (z > 0 ? -0.03 : 0.03) : 0.012)]), 0.0017, { closed: true, sides: 6 });
    }
    k.moves(run({ kind: "spin", axis: "z", speed: 14 }), [0, 0, 0], () => { for (let i = 0; i < 5; i++)
      k.at([0, 0, 0.03], () => k.sheet("legs", [0, 0, 0], (u, v) => [(v - 0.5) * w * 0.26 * Math.sin(0.5 + u * 2.3), 0.03 + u * w * 0.38, (v - 0.5) * 0.045], 14, 6, [0.2, 0.1]), { rz: i * 72 }); });
    k.cyl("metal", [0, 0, 0.02], 0.034, 0.055, { turn: [90, 0, 0] });
  });
  return k;
}

export function appliancebox(k, o, p) {
  // очиститель, увлажнитель, осушитель, робот, пылесос
  const { w, d, h } = o;
  if (p.kind === "robot") {
    k.lathe("main", [0, 0.012, 0], [[0, 0], [w * 0.46, 0], [w * 0.5, 0.012], [w * 0.5, h - 0.028], [w * 0.48, h - 0.016], [0, h - 0.014]], { sides: 88 });
    k.cyl("dark", [0, h - 0.018, -w * 0.08], w * 0.14, 0.02, { sides: 56 });
    return k.cyl("screen", [0, h - 0.0045, w * 0.24], 0.012, 0.002);
  }
  if (p.kind === "vacuum") {
    k.cyl("main", [0, 0.24, 0], 0.024, h - 0.36, {});
    k.box("main", [0, 0, 0.06], [w, 0.06, 0.16], 0.02, { steps: 5 });
    k.cyl("accent", [0, 0.03, -0.0], 0.026, 0.24);
    k.cyl("main", [0, h - 0.33, -0.06], 0.055, 0.24, { bevel: 0.014 });
    k.curve("dark", [[0, h - 0.34, 0], [0, h - 0.2, 0.09], [0, h - 0.04, 0.06], [0, h - 0.06, -0.05]], 0.016);
    return k;
  }
  if (p.kind === "humidifier") {
    k.lathe(
      "main",
      [0, 0, 0],
      [[0, 0], [w * 0.42, 0], [w * 0.48, 0.02], [w * 0.5, h * 0.4], [w * 0.42, h * 0.84], [w * 0.14, h * 0.98], [0.012, h], [0.01, h * 0.97]],
      { sides: 72 },
    );
    return k.cyl("screen", [0, h * 0.16, w * 0.478], 0.018, 0.003, { turn: [90, 0, 0] });
  }
  k.box("main", [0, 0.012, 0], [w, h - 0.012, d], Math.min(w, d) * 0.24, { steps: 9 });
  for (let i = 0; i < Math.round((h * 0.5) / 0.012); i++) k.box("dark", [0, h * 0.12 + i * 0.012, d / 2 - 0.001], [w * 0.5, 0.0045, 0.004], 0.0015);
  k.cyl("screen", [0, h - 0.001, 0], Math.min(w, d) * 0.2, 0.002, { sides: 48 });
  return k;
}

export function breezer(k, o) {
  k.box("main", [0, 0, 0], [o.w, o.h, o.d], 0.024, { steps: 7 });
  k.box("dark", [0, o.h - 0.002, 0], [o.w * 0.7, 0.004, o.d * 0.3], 0.001);
  k.box("screen", [0, o.h * 0.8, o.d / 2 - 0.001], [0.07, 0.02, 0.002], 0.0006);
}
