/** Другие люди на плане: их курсоры, что они выделили и замечания. */
import { corners, outline } from "../../services/geometry.js";
import { endpoints, pointAt } from "../../services/lines.js";
import { allWalls } from "../../services/walls.js";
import { tracePolygon } from "./plan-floors.js";
import { drawText, textWidth } from "./plan-text.js";

export const PIN_PX = 13;

/** Контур выделенного у другого человека. */
function shapeOf(data, { kind, id }) {
  if (kind === "object") return [data.objects.find((o) => o.id === id)].filter(Boolean).map(corners)[0];
  if (kind === "room") return [data.rooms.find((r) => r.id === id)].filter(Boolean).map(outline)[0];
  const line = kind === "opening" ? data.openings.find((o) => o.id === id) : kind === "wall" ? allWalls(data).find((w) => w.id === id) : null;
  if (!line) return null;
  return kind === "opening" ? [-0.5, 0.5].map((k) => pointAt(line, line.at + k * line.width)) : endpoints(line);
}

export function drawPeople(ctx, data, people, px, palette) {
  for (const { name, color, at, selection } of people) {
    const shape = selection && shapeOf(data, selection);
    if (shape) {
      tracePolygon(ctx, shape);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5 * px;
      ctx.stroke();
    }
    if (!at) continue;
    const [x, y] = at;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    [[0, 0], [0, 15], [4, 11.5], [7, 18], [9.8, 16.8], [6.8, 10.5], [12, 10.5]].forEach(([u, v], i) => (i ? ctx.lineTo(u * px, v * px) : ctx.moveTo(u * px, v * px)));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.strokeStyle = palette.paper;
    ctx.lineWidth = 1.5 * px;
    ctx.fill();
    ctx.stroke();
    const width = textWidth(ctx, name, 11 * px, 600) + 12 * px;
    ctx.beginPath();
    ctx.roundRect(11 * px, 17 * px, width, 19 * px, 9 * px);
    ctx.fill();
    drawText(ctx, name, 11 * px + width / 2, 26.8 * px, { size: 11 * px, weight: 600, color: "#ffffff" });
    ctx.restore();
  }
}

/** Метки замечаний: номер в кружке с хвостиком; решённые — бледные. */
export function drawComments(ctx, comments, px, palette, chosen) {
  comments.forEach((c, i) => {
    const r = PIN_PX * px * (chosen === c.id ? 1.15 : 1);
    ctx.save();
    ctx.translate(c.x, c.y);
    if (c.done) ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.arc(r, -r, r, Math.PI, Math.PI * 2.5);
    ctx.closePath();
    ctx.fillStyle = palette.accent;
    ctx.strokeStyle = palette.paper;
    ctx.lineWidth = 2 * px;
    ctx.stroke();
    ctx.fill();
    drawText(ctx, String(i + 1), r, -r, { size: 12 * px, weight: 650, color: palette.paper });
    ctx.restore();
  });
}

/** Что видно на плане: середина и масштаб. Экраны у людей разные, поэтому передаётся не сдвиг, а точка. */
export function viewOf({ canvas, camera }) {
  const { ox, oy, scale } = camera;
  return [(canvas.clientWidth / 2 - ox) / scale, (canvas.clientHeight / 2 - oy) / scale, scale].map((v) => Math.round(v * 1000) / 1000);
}
export function lookAt(plan, [x, y, scale]) {
  const { clientWidth, clientHeight } = plan.canvas;
  if (!clientWidth) return;
  plan.camera = { scale, ox: clientWidth / 2 - x * scale, oy: clientHeight / 2 - y * scale };
  plan.userMoved = true;
  plan.requestDraw();
}
