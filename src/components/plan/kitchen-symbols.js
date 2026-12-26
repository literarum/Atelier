/** Знаки модулей кухни: столешница с мойкой, варочной панелью и высокими шкафами. */
import { KITCHEN_MODULES } from "../../data/catalog.js";

const circle = (ctx, x, y, r) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
};
const MODULES = {
  sink(ctx, x, w, d, soft) {
    ctx.beginPath();
    ctx.roundRect(x + w * 0.14, -d * 0.26, w * 0.72, d * 0.56, 0.05);
    soft(ctx);
    circle(ctx, x + w / 2, 0, 0.03);
  },
  hob(ctx, x, w, d) {
    for (const kx of [0.3, 0.7]) for (const ky of [-0.2, 0.2]) circle(ctx, x + w * kx, d * ky, Math.min(w, d) * 0.13);
  },
  washer: (ctx, x, w, d) => circle(ctx, x + w / 2, d * 0.1, w * 0.26),
  dishwasher(ctx, x, w, d) {
    ctx.strokeRect(x + 0.05, -d * 0.36, w - 0.1, d * 0.68);
  },
  drawers(ctx, x, w, d) {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.3, d * 0.44);
    ctx.lineTo(x + w * 0.7, d * 0.44);
    ctx.stroke();
  },
};
const tall = (ctx, x, w, d) => {
  ctx.beginPath();
  ctx.moveTo(x, -d / 2);
  ctx.lineTo(x + w, d / 2);
  ctx.moveTo(x + w, -d / 2);
  ctx.lineTo(x, d / 2);
  ctx.stroke();
};

export const KITCHEN_SYMBOLS = {
  run(ctx, o, { px, soft }) {
    let x = -o.w / 2;
    for (const { kind, w } of o.modules) {
      ctx.strokeRect(x, -o.d / 2, w, o.d);
      if (KITCHEN_MODULES[kind].tall) tall(ctx, x, w, o.d);
      else MODULES[kind]?.(ctx, x, w, o.d, soft);
      x += w;
    }
    if (!o.upper) return;
    // Верхние шкафы глубиной 0,35 м показаны пунктиром, как принято для того, что выше секущей плоскости.
    ctx.setLineDash([5 * px, 3 * px]);
    ctx.beginPath();
    ctx.moveTo(-o.w / 2, -o.d / 2 + 0.35);
    ctx.lineTo(o.w / 2, -o.d / 2 + 0.35);
    ctx.stroke();
    ctx.setLineDash([]);
  },
};
