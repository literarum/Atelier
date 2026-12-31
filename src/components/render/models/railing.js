/** Ограждение открытого балкона: стойки, перила, заполнение. */
import { Kit } from "../kit.js";

/** Ограждение балкона вдоль отрезка длины w. */
export function buildRailing(w, kind = "bars", h = 1.05) {
  const k = new Kit();
  k.box("plinth", [0, -0.05, 0], [w, 0.21, 0.11], 0.004);
  if (kind === "solid") {
    k.box("plinth", [0, 0.15, 0], [w, h - 0.19, 0.1], 0.004);
    k.box("railing", [0, h - 0.04, 0], [w + 0.03, 0.04, 0.16], 0.006, { steps: 3 });
    return k.finish();
  }
  k.box("railing", [0, h - 0.045, 0], [w + 0.04, 0.045, 0.07], 0.012, { steps: 4 });
  const span = h - 0.2;
  const posts = Math.max(1, Math.round(w / 1.1));
  for (let i = 0; i <= posts; i++) k.box("railing", [-w / 2 + (w * i) / posts, 0.16, 0], [0.034, span, 0.034], 0.002);
  if (kind === "glass") k.box("glass", [0, 0.18, 0], [w - 0.03, span - 0.04, 0.012], 0.001);
  else if (kind === "sheet") {
    const n = Math.round(w / 0.07);
    for (let i = 0; i < n; i++) k.box("railing", [-w / 2 + ((i + 0.5) * w) / n, 0.18, i % 2 ? -0.03 : -0.018], [w / n + 0.004, span - 0.04, 0.002], 0.0006);
  } else {
    const n = Math.max(1, Math.round(w / (kind === "forged" ? 0.14 : 0.11)));
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + (w * i) / n;
      k.box("railing", [x, 0.16, 0], [0.014, span, 0.014], 0.002);
      if (kind !== "forged" || i === n) continue;
      const c = x + w / n / 2;
      for (const s of [-1, 1]) k.curve("railing", [[c, 0.2, 0], [c + s * 0.05, 0.36, 0], [c + s * 0.012, 0.5, 0], [c + s * 0.03, 0.56, 0], [c + s * 0.042, 0.53, 0]], 0.0055);
    }
    if (kind === "forged") k.box("railing", [0, 0.62, 0], [w, 0.012, 0.022], 0.002);
  }
  return k.finish();
}
