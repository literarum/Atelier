/** Ковры. */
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
