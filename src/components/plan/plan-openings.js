/** Условные знаки дверей и окон. Начало координат — центр проёма, ось X — вдоль стены. */
import { frame, openingCenter } from "../../services/lines.js";
import { doorFamily, doorLeaf, sashesOf } from "../../services/openings.js";

/** @param look {{palette, px, selected}} */
export function drawOpening(ctx, o, { palette, px, selected, sweeps = true }) {
  ctx.save();
  ctx.translate(...openingCenter(o));
  ctx.rotate(frame(o).radians);
  if (selected) {
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * 0.16;
    ctx.fillStyle = palette.accent;
    ctx.fillRect(-o.width / 2, -0.16, o.width, 0.32);
    ctx.globalAlpha = alpha;
  }
  const status = { new: palette.build, demolish: palette.demolish }[o.status];
  const color = selected ? palette.accent : status ?? (o.kind === "window" ? palette.window : palette.door);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  if (o.status === "demolish") ctx.setLineDash([4 * px, 3 * px]);
  if (o.kind === "window") windowSymbol(ctx, o, palette, px);
  else DOORS[doorFamily(o)](ctx, sweeps ? o : { ...o, quiet: true }, px);
  ctx.restore();
}

function windowSymbol(ctx, o, palette, px) {
  const { width } = o;
  const half = width / 2;
  ctx.fillStyle = palette.glass;
  ctx.fillRect(-half, -0.09, width, 0.18);
  ctx.lineWidth = 1.2 * px;
  ctx.strokeRect(-half, -0.09, width, 0.18);
  ctx.lineWidth = 2 * px;
  ctx.beginPath();
  ctx.moveTo(-half, 0);
  ctx.lineTo(half, 0);
  ctx.stroke();
  // Импосты делят окно на створки.
  const sashes = sashesOf(o).length;
  ctx.beginPath();
  for (let i = 1; i < sashes; i++) {
    ctx.moveTo(-half + (width * i) / sashes, -0.09);
    ctx.lineTo(-half + (width * i) / sashes, 0.09);
  }
  ctx.stroke();
}

function leafAndArc(ctx, o, px, side, leaf) {
  ctx.save();
  ctx.translate((-side * o.width) / 2, 0);
  ctx.scale(side, o.flip ? -1 : 1);
  ctx.lineWidth = 2 * px;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -leaf);
  ctx.stroke();
  if (o.quiet) {
    ctx.restore();
    return;
  }
  ctx.lineWidth = px;
  ctx.setLineDash([0.06, 0.05]);
  ctx.beginPath();
  ctx.arc(0, 0, leaf, -Math.PI / 2, 0);
  ctx.stroke();
  ctx.restore();
}
function jambs(ctx, o, px) {
  ctx.lineWidth = 2 * px;
  ctx.beginPath();
  for (const x of [-o.width / 2, o.width / 2]) {
    ctx.moveTo(x, -0.1);
    ctx.lineTo(x, 0.1);
  }
  ctx.stroke();
}

const DOORS = {
  swing: (ctx, o, px) => leafAndArc(ctx, o, px, o.hinge === "end" ? -1 : 1, Math.min(doorLeaf(o), o.width - 0.04)),
  double: (ctx, o, px) => [1, -1].forEach((side) => leafAndArc(ctx, o, px, side, Math.min(doorLeaf(o), o.width - 0.04) / 2)),
  sliding(ctx, o, px) {
    jambs(ctx, o, px);
    const across = o.flip ? 0.13 : -0.13;
    const side = o.hinge === "end" ? -1 : 1;
    const leaf = doorLeaf(o);
    ctx.lineWidth = 2.5 * px;
    ctx.beginPath();
    ctx.moveTo((-side * o.width) / 2 - side * leaf * 0.75, across);
    ctx.lineTo((-side * o.width) / 2 + side * leaf * 0.25, across);
    ctx.stroke();
    ctx.lineWidth = px;
    ctx.setLineDash([0.06, 0.05]);
    ctx.beginPath();
    ctx.moveTo((-side * o.width) / 2 + side * leaf * 0.25, across);
    ctx.lineTo((side * o.width) / 2, across);
    ctx.stroke();
  },
  arch(ctx, o, px) {
    jambs(ctx, o, px);
    ctx.lineWidth = px;
    ctx.setLineDash([0.06, 0.05]);
    ctx.beginPath();
    for (const y of [-0.07, 0.07]) {
      ctx.moveTo(-o.width / 2, y);
      ctx.lineTo(o.width / 2, y);
    }
    ctx.stroke();
  },
};
