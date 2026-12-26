/** Инженерные слои плана: кабели по линиям, трубы, точки крепления и потолочный свет. */
import { drawText } from "./plan-text.js";
import { CIRCUIT_COLORS, PIPE_COLORS } from "../../data/electric-options.js";
import { innerBox, overOf } from "../../services/ceiling.js";
import { mountRows } from "../../services/mounting.js";
import { pipePlan, wiringPlan } from "../../services/wiring.js";

/** Параллельные линии раздвигаются на экране, чтобы читалась каждая. */
const GAP = 3;

export function drawNetwork(ctx, data, { px, palette }) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const trace = (segments, shift, color, width, dash = []) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width * px;
    ctx.setLineDash(dash.map((v) => v * px));
    ctx.beginPath();
    for (const [x1, y1, , x2, y2] of segments) {
      if (x1 === x2 && y1 === y2) continue;
      ctx.moveTo(x1 + shift, y1 + shift);
      ctx.lineTo(x2 + shift, y2 + shift);
    }
    ctx.stroke();
  };
  const { lines, panel } = wiringPlan(data);
  lines.forEach((line, i) => trace(line.segments, (i - lines.length / 2) * GAP * px, CIRCUIT_COLORS[i % CIRCUIT_COLORS.length], 1.6));
  pipePlan(data).rows.forEach((row, i) => trace(row.segments, -(i + lines.length / 2 + 1) * GAP * px, PIPE_COLORS[row.kind], row.size > 40 ? 4 : 2.2, row.kind === "drain" ? [8, 5] : []));
  ctx.setLineDash([]);
  // Номер линии стоит у каждой её точки: цвет сам по себе не единственный признак.
  if (panel) lines.forEach((line, i) => line.points.forEach((p) => drawText(ctx, String(i + 1), p.x + 10 * px, p.y - 10 * px, { size: 11 * px, weight: 700, color: palette.label, halo: palette.halo,
    haloWidth: 3 * px })));
  ctx.restore();
}

export function drawMounts(ctx, data, { px, palette }) {
  ctx.save();
  ctx.strokeStyle = palette.danger;
  ctx.lineWidth = 1.6 * px;
  ctx.beginPath();
  const r = 3.5 * px;
  for (const { mount } of mountRows(data)) for (const [x, y] of mount.points) {
    ctx.moveTo(x - r, y - r);
    ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r);
    ctx.lineTo(x - r, y + r);
  }
  ctx.stroke();
  ctx.restore();
}

/** Световые линии и споты — сплошные, ниша и нижний ярус — пунктиром. */
export function drawCeilings(ctx, data, { px, palette }) {
  ctx.save();
  ctx.lineJoin = "round";
  for (const room of data.rooms) {
    if (!room.over || room.label === false) continue;
    const o = overOf(room);
    const { x, y, w, d } = innerBox(data, room);
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = palette.note;
    ctx.lineWidth = px;
    ctx.setLineDash([6 * px, 4 * px]);
    if (o.frame) ctx.strokeRect(o.frame.w, o.frame.w, w - 2 * o.frame.w, d - 2 * o.frame.w);
    for (const side of o.niche?.sides ?? []) {
      const n = o.niche.w;
      ctx.strokeRect(...{ top: [0, 0, w, n], bottom: [0, d - n, w, n], left: [0, 0, n, d], right: [w - n, 0, n, d] }[side]);
    }
    ctx.setLineDash([]);
    for (const line of o.lines) for (const [color, width] of [[palette.ink, Math.max(line.w, 4 * px) + 2 * px], [palette.lit, Math.max(line.w, 4 * px)]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      line.points.forEach(([px1, py1], i) => (i ? ctx.lineTo(px1, py1) : ctx.moveTo(px1, py1)));
      if (line.closed) ctx.closePath();
      ctx.stroke();
    }
    ctx.strokeStyle = palette.ink;
    ctx.fillStyle = palette.lit;
    ctx.lineWidth = px;
    for (const s of o.spots) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(s.r, 3 * px), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}
