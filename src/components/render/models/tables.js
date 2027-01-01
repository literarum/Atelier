/** Столы всех видов: столешница и основание выбираются независимо. */
import { crossed } from "./folding.js";
import { ellipse, roundedRect } from "../geometry.js";
import { buildWorktop } from "./worktop.js";

const LEG = { straight: 0.05, taper: 0.03 };

function top(k, shape, w, d, y, t, slot, edge = 0.004) {
  if (shape === "round" || shape === "oval") return k.slab(slot, [0, y, 0], ellipse(w / 2, d / 2, 96), t, { r: edge, steps: 4 });
  if (shape === "boat") return k.slab(slot, [0, y, 0], ellipse(w / 2, d / 2, 96, 4), t, { r: edge, steps: 4 });
  if (shape === "live")
    return k.slab(
      slot,
      [0, y, 0],
      roundedRect(w - 0.03, d - 0.05, 0.03, 4).flatMap((p, i, all) => {
        const q = all[(i + 1) % all.length];
        const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05));
        return Array.from({ length: n }, (_, j) => {
          const [x, z] = [p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n];
          return [x, z + Math.sign(z) * (0.018 * Math.sin(x * 5.3 + Math.sign(z)) + 0.007 * Math.sin(x * 17))];
        });
      }),
      t,
      { r: 0.012, steps: 5 },
    );
  return k.slab(slot, [0, y, 0], roundedRect(w, d, shape === "soft" ? 0.12 : 0.008, shape === "soft" ? 14 : 4), t, { r: edge, steps: 4 });
}

const LEGS_OFS = {
  straight(k, { w, d, h, slot, inset }) {
    return k.legs(w, d, () => k.box(slot, [0, 0, 0], [LEG.straight, h, LEG.straight], 0.003, { grain: "y" }), inset);
  },
  taper(k, { w, d, h, slot, inset }) {
    return k.legs(
      w,
      d,
      (x, z) =>
        k.at(
          [0, 0, 0],
          () =>
            // Наклонная ножка длиннее высоты: так её торец доходит до столешницы.
            k.lathe(slot, [0, 0, 0], [[0, 0], [0.013, 0], [0.015, 0.004], [0.028, h * 0.95], [0.029, h * 1.011], [0, h * 1.011]], { sides: 32 }),
          { rx: -z * 6, rz: x * 6 },
        ),
      inset + 0.03,
    );
  },
  turned(k, { w, d, h, slot, inset }) {
    return k.legs(
      w,
      d,
      () =>
        k.lathe(
          slot,
          [0, 0, 0],
          [
            [0, 0],
            [0.02, 0],
            [0.026, 0.02],
            [0.02, 0.04],
            [0.026, 0.06],
            [0.034, h * 0.25],
            [0.027, h * 0.42],
            [0.022, h * 0.52],
            [0.034, h * 0.58],
            [0.036, h * 0.62],
            [0.026, h * 0.66],
            [0.034, h * 0.7],
            [0.036, h * 0.72],
            [0.036, h],
            [0, h],
          ],
          { sides: 40 },
        ),
      inset + 0.01,
    );
  },
  hairpin(k, { w, d, h, slot, inset }) {
    return k.legs(
      w,
      d,
      (x, z) =>
        k.pipe(slot, [[x * -0.05, h, 0], [0, 0.0015, 0], [0, h, z * -0.05]], 0.0055, 0.005, { sides: 12 }),
      inset + 0.02,
    );
  },
  sled(k, { w, d, h, slot }) {
    for (const s of [-1, 1])
      k.pipe(
        slot,
        [
          [s * (w / 2 - 0.1), h, -d / 2 + 0.05],
          [s * (w / 2 - 0.1), 0.012, -d / 2 + 0.05],
          [s * (w / 2 - 0.1), 0.012, d / 2 - 0.05],
          [s * (w / 2 - 0.1), h, d / 2 - 0.05],
          [s * (w / 2 - 0.1), h, -d / 2 + 0.05],
        ],
        0.012,
        0.014,
      );
    return k;
  },
  loft(k, { w, d, h, slot }) {
    for (const s of [-1, 1]) {
      for (const z of [-1, 1]) k.box(slot, [s * (w / 2 - 0.1), 0, z * (d / 2 - 0.06)], [0.05, h, 0.03], 0.002);
      for (const y of [0, h - 0.03]) k.box(slot, [s * (w / 2 - 0.1), y, 0], [0.05, 0.03, d - 0.12], 0.002);
    }
    return k;
  },
  xframe(k, { w, d, h, slot }) {
    // Длина наклонной стойки с учётом её толщины: нижний угол встаёт ровно на пол.
    const lean = Math.atan2(d * 0.7, h);
    const long = (h - 0.03 * Math.sin(lean)) / Math.cos(lean);
    for (const s of [-1, 1])
      for (const q of [-1, 1])
        k.at([s * (w / 2 - 0.22), h / 2, 0], () => k.box(slot, [0, -long / 2, 0], [0.06, long, 0.03], 0.003, { grain: "y" }), {
          rx: (q * lean * 180) / Math.PI,
        });
    return k.box(slot, [0, h * 0.48, 0], [w - 0.44, 0.045, 0.03], 0.003);
  },
  trestle(k, { w, d, h, slot }) {
    for (const s of [-1, 1]) {
      k.box(slot, [s * (w / 2 - 0.28), 0, 0], [0.07, 0.05, d * 0.76], 0.01, { steps: 3 });
      k.box(slot, [s * (w / 2 - 0.28), 0.05, 0], [0.05, h - 0.09, 0.13], 0.004, { grain: "y" });
      k.box(slot, [s * (w / 2 - 0.28), h - 0.045, 0], [0.07, 0.045, d * 0.66], 0.006);
    }
    return k.box(slot, [0, h * 0.35, 0], [w - 0.56, 0.09, 0.03], 0.004);
  },
  pedestal(k, { w, d, h, slot }) {
    return k.lathe(
      slot,
      [0, 0, 0],
      [[0, 0], [w * 0.29, 0], [w * 0.295, 0.005], [w * 0.28, 0.014], [w * 0.12, 0.035], [0.05, 0.09], [0.036, h * 0.45], [0.045, h * 0.85], [w * 0.14, h - 0.006], [w * 0.14, h]],
      { sides: 72, sz: Math.min(1, (d / w) * 1.2) },
    );
  },
  drum(k, { w, d, h, slot }) {
    return k.slab(slot, [0, 0, 0], ellipse(w * 0.3, d * 0.3, 96), h, { r: 0.006 });
  },
  cone(k, { w, d, h, slot }) {
    return k.lathe(slot, [0, 0, 0], [[0, 0], [w * 0.31, 0], [w * 0.31, 0.004], [w * 0.13, h - 0.01], [w * 0.13, h]], { sides: 80, sz: Math.min(1, d / w) });
  },
  twin(k, { w, d, h, slot }) {
    for (const s of [-1, 1]) k.slab(slot, [s * w * 0.27, 0, 0], ellipse(Math.min(0.2, w * 0.1), d * 0.27, 72), h, { r: 0.004 });
    return k;
  },
  slabs(k, { w, d, h, slot }) {
    for (const s of [-1, 1]) k.box(slot, [s * (w / 2 - 0.03), 0, 0], [0.045, h, d], 0.003, { grain: "y" });
    return k;
  },
  flute(k, { w, d, h, slot }) {
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      k.cyl(slot, [Math.cos(a) * w * 0.27, 0, Math.sin(a) * d * 0.27], (w * 0.27 * Math.PI) / 40, h, { sides: 12, bevel: 0.001 });
    }
    return k;
  },
  cross(k, { w, d, h, slot }) {
    k.box(slot, [0, 0, 0], [w * 0.55, h, 0.04], 0.003, { grain: "y" });
    return k.box(slot, [0, 0, 0], [0.04, h, d * 0.55], 0.003, { grain: "y" });
  },
  tripod(k, { w, h, slot }) {
    for (let i = 0; i < 3; i++)
      k.at(
        [0, 0, 0],
        () =>
          k.curve(slot, [[0, h * 0.42, 0], [w * 0.16, h * 0.3, 0], [w * 0.34, 0.024, 0], [w * 0.38, 0.018, 0]], (t) => 0.015 - 0.004 * t),
        { ry: i * 120 + 30 },
      );
    return k.lathe(slot, [0, h * 0.3, 0], [[0, 0], [0.018, 0.004], [0.026, 0.05], [0.017, 0.12], [0.022, h * 0.5], [0.05, h * 0.7]], { sides: 32 });
  },
  standing(k, { w, d, h, slot }) {
    for (const s of [-1, 1]) {
      k.box(slot, [s * (w / 2 - 0.25), 0, 0], [0.08, 0.03, d * 0.86], 0.006, { steps: 3 });
      k.box(slot, [s * (w / 2 - 0.25), 0.03, 0], [0.09, h * 0.6, 0.06], 0.006);
      k.box("metal", [s * (w / 2 - 0.25), h * 0.55, 0], [0.076, h * 0.45, 0.046], 0.004);
    }
    return k.box(slot, [0, h - 0.045, 0], [w - 0.5, 0.045, 0.06], 0.004);
  },
  castors(k, { w, d, h, slot, inset }) {
    return k.legs(w, d, () => {
      k.cyl(slot, [0, 0.062, 0], 0.014, h - 0.062, { sides: 28 });
      k.box("metal", [0, 0.045, 0], [0.026, 0.02, 0.034], 0.004);
      k.cyl("dark", [-0.011, 0.03, 0], 0.03, 0.022, { turn: [0, 0, -90], sides: 40, bevel: 0.003 });
    }, inset);
  },
  default(k) {
    return k;
  },
};

export function legsOf(k, kind, w, d, h, slot = "legs") {
  const inset = 0.05;
  return (LEGS_OFS[kind] ?? LEGS_OFS.default)(k, { w, d, h, slot, inset });
}

export function table(k, o, p) {
  const { w, d, h } = o;
  const t = o.worktop?.t ?? p.t ?? 0.028;
  const kind = p.legs ?? "straight";
  // Стол с подъёмом: столешница едет вверх, телескопические опоры вытягиваются следом.
  if (kind === "standing" && !o.worktop) {
    const rise = Math.min(0.45, Math.max(0.1, h - t - 0.2)); // дальше трубы вышли бы друг из друга
    k.moves({ kind: "slide", shift: [0, rise, 0], group: "lift" }, [0, 0, 0], () => {
      top(k, p.shape, w, d, h - t, t, "main", p.edge);
      for (const s of [-1, 1]) { k.box("legs", [s * w * 0.36, h - t - 0.03, 0], [0.06, 0.03, d * 0.72], 0.004); k.box("legs", [s * w * 0.36, 0.03, 0], [0.0605, h - t - 0.05, 0.0705], 0.003); }
      k.box("legs", [0, h - t - 0.045, 0], [w * 0.7, 0.04, 0.05], 0.003);
      // Пульт — у самого края: у круглой столешницы край справа ближе к середине.
      const front = (d / 2) * (["round", "oval"].includes(p.shape) ? 0.64 : p.shape === "boat" ? 0.9 : 1);
      k.box("dark", [w * 0.36, h - t - 0.022, front - 0.02], [0.11, 0.0225, 0.03], 0.003);
      k.box("screen", [w * 0.36, h - t - 0.017, front - 0.0045], [0.03, 0.01, 0.001], 0);
    });
    for (const s of [-1, 1]) { k.box("legs", [s * w * 0.36, 0.02, 0], [0.066, h - t - 0.12, 0.076], 0.003); k.box("legs", [s * w * 0.36, 0, 0], [0.075, 0.025, d * 0.88], 0.006); }
    return;
  }
  if (kind === "folding" && !o.worktop) return crossed(k, o, { t, round: ["round", "oval"].includes(p.shape) });
  if (o.worktop) buildWorktop(k, o.worktop, { y: h - o.worktop.t, drop: h - o.worktop.t, slot: "main" });
  else top(k, p.shape, w, d, h - t, t, "main", p.edge);
  if (["straight", "turned"].includes(kind)) {
    for (const s of [-1, 1]) {
      k.box("legs", [0, h - t - 0.075, s * (d / 2 - 0.052)], [w - 0.15, 0.075, 0.018], 0.002, { grain: "x" });
      k.box("legs", [s * (w / 2 - 0.052), h - t - 0.075, 0], [0.018, 0.075, d - 0.15], 0.002, { grain: "z" });
    }
  }
  // У круглого стола ножки стоят под столешницей, а не в углах описанного прямоугольника.
  const round = kind === "castors" && p.shape === "boat" ? 0.84 : ["round", "oval"].includes(p.shape) && ["straight", "taper", "turned", "hairpin", "castors"].includes(kind) ? 0.78 : 1;
  legsOf(k, kind, w * round, d * round, h - t, kind === "slabs" ? "main" : "legs");
  if (p.shelf) top(k, ["soft", "boat", "live"].includes(p.shape) || ["sled", "loft", "castors"].includes(kind) ? "" : p.shape, w - 0.1, d - 0.1, h * (p.shelf === true ? 0.22 : p.shelf), 0.016, p.shelfSlot ?? "main");
  if (p.drawers) {
    const n = p.drawers;
    for (let i = 0; i < n; i++) {
      const dw = (w - 0.16) / n;
      // Направляющие висят под столешницей и держат ящик за бока.
      for (const s of [-1, 1]) k.box("dark", [-w / 2 + 0.08 + dw * (i + 0.5) + s * (dw / 2 - 0.011), h - t - 0.05, -d * 0.02 - 0.05], [0.009, 0.051, d * 0.72], 0.001);
      k.moves({ kind: "slide", shift: [0, 0, Math.min(0.3, d * 0.55)] }, [-w / 2 + 0.08 + dw * (i + 0.5), h - t - 0.078, d / 2 - 0.06], () => {
        k.box("main", [0, 0, 0.014], [dw - 0.006, 0.074, 0.018], 0.0015, { grain: "x" });
        k.box("inner", [0, 0.008, -d * 0.36 + 0.003], [dw - 0.03, 0.01, d * 0.72 + 0.006], 0.001);
        for (const s of [-1, 1]) k.box("inner", [s * (dw / 2 - 0.02), 0.008, -d * 0.36 + 0.003], [0.01, 0.05, d * 0.72 + 0.006], 0.001);
        k.box("inner", [0, 0.008, -d * 0.72 + 0.005], [dw - 0.05, 0.05, 0.01], 0.001);
        k.lathe("metal", [0, 0.037, 0.023], [[0, 0], [0.006, 0], [0.005, 0.012], [0.012, 0.018], [0.012, 0.024], [0, 0.026]], { turn: [90, 0, 0], sides: 28 });
      });
    }
  }
}

/** Набор столиков-матрёшек: второй ниже и выглядывает из-под первого. */
export function nesting(k, o, p) {
  const s = 0.68;
  k.at([-o.w * 0.16, 0, 0], () => table(k, { w: o.w * s, d: o.d * 0.96, h: o.h }, p));
  k.at([o.w * 0.24, 0, o.d * 0.14], () => table(k, { w: o.w * 0.52, d: o.d * 0.72, h: o.h * 0.76 }, { ...p, shelf: 0 }));
}

export function cornerdesk(k, o, p) {
  if (p.riser) { k.box("main", [-o.w * 0.1, o.h + 0.12, -o.d / 2 + 0.12], [o.w * 0.6, 0.018, 0.22], 0.002, { grain: "x" }); for (const x of [-0.38, 0.18]) k.box("main", [x * o.w, o.h, -o.d / 2 + 0.12], [0.018,
    0.12, 0.2], 0.002); }
  if (p.tray) { k.box("metal", [o.w * 0.1, o.h - 0.13, -o.d / 2 + 0.08], [o.w * 0.5, 0.004, 0.11], 0.001); for (const z of [0.026, 0.134]) k.box("metal", [o.w * 0.1, o.h - 0.13, -o.d / 2 + z], [o.w * 0.5, 0.06,
    0.003], 0.001); for (const s of [-1, 1]) k.box("metal", [o.w * (0.1 + s * 0.2), o.h - 0.13, -o.d / 2 + 0.026], [0.03, 0.128, 0.003], 0.0008); k.curve("cord", [[-o.w * 0.12, o.h - 0.1225, -o.d / 2 + 0.08],
      [o.w * 0.1, o.h - 0.1215, -o.d / 2 + 0.1], [o.w * 0.32, o.h - 0.1225, -o.d / 2 + 0.07]], 0.005); }
  if (p.port) k.cyl("dark", [-o.w / 2 + 0.12, o.h - 0.001, -o.d / 2 + 0.12], 0.03, 0.003, { sides: 40 });
  const t = 0.025;
  const deep = Math.min(0.6, o.d * 0.45);
  k.box("main", [0, o.h - t, -o.d / 2 + deep / 2], [o.w, t, deep], 0.002, { grain: "x" });
  k.box("main", [-o.w / 2 + deep / 2, o.h - t, deep / 2], [deep, t, o.d - deep], 0.002, { grain: "z" });
  const corners = [
    [-o.w / 2 + 0.04, -o.d / 2 + 0.04],
    [o.w / 2 - 0.04, -o.d / 2 + 0.04],
    [o.w / 2 - 0.04, -o.d / 2 + deep - 0.04],
    [-o.w / 2 + 0.04, o.d / 2 - 0.04],
    [-o.w / 2 + deep - 0.04, o.d / 2 - 0.04],
  ];
  for (const [x, z] of corners) if (p.legs === "round") { k.cyl("legs", [x, 0.02, z], 0.024, o.h - t - 0.02, { sides: 32 }); k.cyl("dark", [x, 0, z], 0.018, 0.022, { sides: 24 }); } else k.box("legs", [x, 0, z],
    [0.04, o.h - t, 0.04], 0.002);
  if (p.legs === "frame") for (const [a, b] of [[0, 3], [1, 2]]) k.box("legs", [(corners[a][0] + corners[b][0]) / 2, 0.02, (corners[a][1] + corners[b][1]) / 2], [0.03, 0.03,
    Math.abs(corners[a][1] - corners[b][1])], 0.002);
  if (p.shelf !== false) k.box("main", [0, o.h * 0.14, -o.d / 2 + deep / 2], [o.w - 0.12, 0.018, deep - 0.1], 0.001);
}

/** Уголок для макияжа: стол с ящиком и зеркалом. */
export function vanity(k, o, p) {
  const height = Math.min(0.77, o.h);
  table(k, { w: o.w, d: o.d, h: height }, { legs: "taper", drawers: 2, ...p });
  if (p.mirror === false || o.h < 1) return;
  const r = Math.min(o.w * 0.3, (o.h - height) / 2);
  k.at([0, height + r + 0.01, -o.d / 2 + 0.05], () => {
    k.cyl("mirror", [0, 0, 0.004], r - 0.008, 0.004, { turn: [90, 0, 0], sides: 96, bevel: 0.0005 });
    k.tube("metal", ellipse(r, r, 72).map(([x, y]) => [x, y, 0]), 0.009, { closed: true });
  });
}
