/** Ковры и шторы. */
import { ellipse, roundedRect } from "../geometry.js";

const TAU = Math.PI * 2;

export function rug(k, o, p) {
  const { w, d, h } = o;
  const t = Math.max(0.008, h);
  const shape =
    {
      round: () => ellipse(w / 2, d / 2, 128),
      oval: () => ellipse(w / 2, d / 2, 128),
      runner: () => roundedRect(w, d, 0.01, 3),
      blob: () =>
        Array.from({ length: 128 }, (_, i) => {
          const a = (i / 128) * TAU;
          const r = 0.88 + 0.08 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5 + 2);
          return [(Math.cos(a) * r * w) / 2, (Math.sin(a) * r * d) / 2];
        }),
    }[p.shape] ?? (() => roundedRect(w, d, 0.012, 4));
  k.slab("main", [0, 0, 0], shape(), t, { r: t * 0.45, steps: 4 });
  if (p.fringe)
    for (const s of [-1, 1])
      for (let i = 0; i < Math.round(d / 0.022); i++) {
        const z = -d / 2 + 0.01 + i * 0.022;
        k.curve(
          "fringe",
          [[s * (w / 2 - 0.006), t * 0.5, z], [s * (w / 2 + 0.02), 0.004, z + 0.002], [s * (w / 2 + 0.05), 0.003, z + 0.004 * Math.sin(i * 3.1)]],
          0.0021,
          { steps: 3, sides: 5 },
        );
      }
  if (p.border)
    k.sheet(
      "accent",
      [0, 0, 0],
      (u, v) => {
        const q = roundedRect(w - 0.2 - 0.12 * u, d - 0.2 - 0.12 * u, 0.02, 4);
        const i = v * q.length;
        const [a, b] = [q[Math.floor(i) % q.length], q[(Math.floor(i) + 1) % q.length]];
        const f = i - Math.floor(i);
        return [a[0] + (b[0] - a[0]) * f, t + 0.0006, a[1] + (b[1] - a[1]) * f];
      },
      1,
      20,
      [0.06, 2 * (w + d)],
    );
}

/** Шторы: полотно собрано в складки. kind — portiere, tulle, both, roman, roller, blinds. */
export function curtain(k, o, p) {
  const { w, d, h } = o;
  const kind = p.kind ?? "both";
  const rod = h - 0.04;
  const hang = p.rail === "ceiling" ? h - 0.021 : rod - 0.02;
  const drape = (slot, from, to, z, amp, pitch, low = 0.012) => {
    const n = Math.max(3, Math.round((to - from) / pitch));
    k.sheet(
      slot,
      [0, 0, 0],
      (u, v) => {
        const a = v * n * TAU;
        const y = hang - (hang - low) * u;
        const loose = 0.72 + 0.5 * u;
        return [from + (to - from) * v + Math.sin(a * 2) * pitch * 0.1, y, z + Math.sin(a + 0.35 * Math.sin(u * 4 + v * 9)) * amp * loose + 0.004 * Math.sin(u * 7 + v * 31)];
      },
      10,
      n * 14,
      [rod - low, (to - from) * 1.9],
    );
  };
  if (["portiere", "tulle", "both"].includes(kind)) {
    if (p.rail !== "ceiling") {
      k.tube("metal", [[-w / 2, rod, 0], [w / 2, rod, 0]], 0.0125, { sides: 24 });
      for (const s of [-1, 1]) {
        k.ball("metal", [s * (w / 2 + 0.012), rod, 0], 0.022);
        k.tube("metal", [[s * (w / 2 - 0.12), rod, 0], [s * (w / 2 - 0.12), rod, -d / 2 - 0.02]], 0.007, { sides: 12 });
      }
    } else k.box("metal", [0, h - 0.022, 0], [w, 0.022, d * 0.7], 0.002);
    if (kind === "both") drape("tulle", -w / 2 + 0.03, w / 2 - 0.03, -d * 0.24, d * 0.16, 0.085);
    // Отдельный тюль раздвигается к краям двумя полотнами.
    if (kind === "tulle") for (const s of [-1, 1]) k.moves({ kind: "size", to: [0.24, 1, 1], group: "drape" }, [s * (w / 2 - 0.03), 0, 0], () => (s < 0 ? drape("tulle", 0, w / 2 - 0.03, 0, d * 0.16,
      0.085) : drape("tulle", 0.03 - w / 2, 0, 0, d * 0.16, 0.085)));
    if (kind !== "tulle") {
      const part = p.closed ? w / 2 - 0.004 : w * (p.part ?? 0.2);
      for (const s of [-1, 1]) {
        const [a, b] = s < 0 ? [-w / 2 + 0.01, -w / 2 + part] : [w / 2 - part, w / 2 - 0.01];
        // Полотно едет по карнизу от своего края: собранное закрывает окно, закрытое собирается.
        const wide = p.closed ? w * 0.2 : w / 2 - 0.004;
        const edge = s < 0 ? a : b;
        k.moves({ kind: "size", to: [(wide - 0.01) / (b - a), 1, 1], group: "drape" }, [edge, 0, 0], () => {
          drape("main", a - edge, b - edge, kind === "both" ? d * 0.2 : 0, d * 0.26, 0.095);
          const rings = Math.max(3, Math.round((b - a) / 0.095));
          if (p.rail !== "ceiling")
            for (let i = 0; i < rings; i++)
              k.at([a - edge + ((b - a) * (i + 0.5)) / rings, rod, 0], () =>
                k.tube("metal", ellipse(0.02, 0.02, 20).map(([y, z]) => [0, y - 0.004, z]), 0.0022, { closed: true, sides: 6 }),
              );
        });
      }
    }
  } else if (kind === "roman") {
    const n = Math.max(4, Math.round(h / 0.24));
    k.moves({ kind: "size", to: [1, 0.24, 1] }, [0, h - 0.03, 0], () => k.sheet("main", [0, 0, 0], (u, v) => [(v - 0.5) * w, -(h - 0.06) * u,
      0.03 * Math.abs(Math.sin(u * n * Math.PI)) ** 0.7 * (0.3 + u) + 0.002 * Math.sin(v * 20)], n * 14, 20, [h, w]));
    k.box("main", [0, h - 0.05, -0.01], [w, 0.05, 0.03], 0.003);
  } else if (kind === "roller") {
    k.cyl("main", [-w / 2 + 0.012, h - 0.035, 0], 0.024, w - 0.024, { turn: [0, 0, -90], sides: 40 });
    const drop = p.closed ? 0.02 : h * (1 - (p.drop ?? 0.45));
    const other = drop > h * 0.3 ? 0.02 : h * 0.86;
    const long = h - 0.04 - drop;
    k.moves({ kind: "size", to: [1, (h - 0.04 - other) / long, 1], group: "roll" }, [0, h - 0.04, 0.022], () => k.box("main", [0, -long, 0], [w - 0.03, long, 0.0012], 0.0003));
    k.moves({ kind: "slide", shift: [0, other - drop, 0], group: "roll" }, [0, drop - 0.012, 0.022], () => k.box("metal", [0, 0, 0], [w - 0.03, 0.022, 0.01], 0.003));
    for (const s of [-1, 1]) k.box("metal", [s * (w / 2 - 0.005), h - 0.066, 0], [0.01, 0.066, 0.055], 0.003);
    k.tube("cord", [[w / 2 - 0.004, h - 0.05, 0.03], [w / 2 - 0.004, h * 0.4, 0.03]], 0.0016, { sides: 6 });
  } else {
    const vertical = kind === "vertical";
    k.box("metal", [0, h - 0.035, 0], [w, 0.035, 0.05], 0.003);
    const step = vertical ? 0.08 : 0.042;
    const n = Math.floor((vertical ? w : h - 0.06) / step);
    const from = vertical ? [-w / 2, 0, 0] : [0, h - 0.04, 0];
    k.moves({ kind: "size", to: vertical ? [0.16, 1, 1] : [1, 0.12, 1], group: "slats" }, from, () => { for (let i = 0; i < n; i++) {
      if (vertical) k.at([step * (i + 0.5), 0.02, 0], () => k.box("main", [0, 0, 0], [0.088, h - 0.05, 0.0014], 0.0004, { grain: "y" }), { ry: 38 });
      else k.at([0, -0.015 - step * (i + 0.5), 0], () => k.box("main", [0, 0, 0], [w - 0.012, 0.0022, 0.048], 0.0008, { grain: "x" }), { rx: 28 });
    } });
    if (!vertical) {
      k.moves({ kind: "slide", shift: [0, (h - 0.055) * 0.86, 0], group: "slats" }, [0, 0, 0], () => k.box("main", [0, 0, 0], [w - 0.012, 0.014, 0.046], 0.003));
      for (const s of [-0.36, 0.36])
        k.tube("cord", [[s * w, 0.01, 0.022], [s * w, h - 0.03, 0.022]], 0.0008, { sides: 5 });
    }
  }
}
