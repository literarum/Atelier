/** Временная графика поверх плана: наброски, направляющие, ручки, рамка выделения. */
import { fmt, millimetres } from "../../core/utils.js";
import { corners } from "../../services/geometry.js";
import { checkZones } from "../../services/ergonomics.js";
import { endpoints } from "../../services/lines.js";
import { edgesOf } from "../../services/polygon.js";
import { groupBounds } from "../../services/arrange.js";
import { sizeHandles } from "./plan-size.js";
import { tracePolygon } from "./plan-floors.js";
import { drawText } from "./plan-text.js";
import { drawFurniture } from "./plan-symbols.js";
import { drawPoint } from "./plan-points.js";

export const ROTATE_HANDLE_PX = 26;
const HANDLE_PX = 6;

/** Ручки выделенного элемента в метрах: {type, x, y, index}. */
export function handlesOf(selection, item, px, sizing = false) {
  if (!item) return [];
  if (sizing && !["wall", "opening"].includes(selection.kind)) return sizeHandles(selection, item);
  if (selection.kind === "object" && !item.locked) {
    const angle = (item.rotation * Math.PI) / 180;
    const reach = item.d / 2 + ROTATE_HANDLE_PX * px;
    return [{ type: "rotate", x: item.x + Math.sin(angle) * reach, y: item.y - Math.cos(angle) * reach }];
  }
  if (selection.kind === "room" && item.points) {
    return [
      ...item.points.map(([x, y], index) => ({ type: "vertex", x, y, index })),
      ...edgesOf(item.points).map(([a, b], index) => ({ type: "middle", x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, index })),
    ];
  }
  if (selection.kind === "wall" && item.free) return endpoints(item).map(([x, y], index) => ({ type: "end", x, y, index }));
  return [];
}

export class OverlayPainter {
  constructor(ctx, palette, px) {
    Object.assign(this, { ctx, palette, px });
  }

  text(value, x, y, { size = 12, weight = 650, color = this.palette.accent, baseline = "middle" } = {}) {
    const { ctx, px } = this;
    drawText(ctx, value, x, y, { size: size * px, weight, color, baseline, halo: this.palette.halo, haloWidth: 3.5 * px });
  }

  paint(data, selection, overlay) {
    const { draft, hover, ghost, guides, distances, marquee, message } = overlay;
    this.sizing = overlay.tool === "scale";
    if (data.settings.clearance) this.#useZones(data);
    if (draft) this.#draft(draft);
    if (hover?.point) this.#faded(() => drawPoint(this.ctx, hover.point, { palette: this.palette, px: this.px, selected: true }));
    if (ghost) this.#faded(() => drawFurniture(this.ctx, ghost, { palette: this.palette, px: this.px, selected: true }));
    if (guides) this.#lines(guides, this.palette.accent, [5, 4]);
    if (distances) this.#distances(distances);
    if (marquee) this.#marquee(marquee);
    if (!draft && !ghost) this.#handles(selection, overlay.selectedItem);
    if (message) this.text(message.text, message.x, message.y, { color: message.calm ? this.palette.accent : this.palette.danger });
  }
  #faded(action) {
    this.ctx.globalAlpha = 0.6;
    action();
    this.ctx.globalAlpha = 1;
  }
  #lines(list, color, dash = []) {
    const { ctx, px } = this;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = px;
    ctx.setLineDash(dash.map((v) => v * px));
    ctx.beginPath();
    for (const { x1, y1, x2, y2 } of list) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.restore();
  }
  #distances(list) {
    this.#lines(list, this.palette.accent);
    for (const { x1, y1, x2, y2, distance } of list) {
      if (distance * (1 / this.px) < 26) continue;
      this.text(String(millimetres(distance)), (x1 + x2) / 2, (y1 + y2) / 2, { size: 11 });
    }
  }
  #marquee({ x1, y1, x2, y2 }) {
    const { ctx, px } = this;
    const box = [Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1)];
    ctx.fillStyle = this.palette.accent;
    ctx.globalAlpha = 0.1;
    ctx.fillRect(...box);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = this.palette.accent;
    ctx.lineWidth = px;
    ctx.strokeRect(...box);
  }
  #handles(selection, item) {
    const { ctx, px, palette } = this;
    if (selection?.kind === "group" && item) {
      const b = groupBounds(item.items);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = px;
      ctx.setLineDash([5 * px, 4 * px]);
      ctx.strokeRect(b.x - 0.1, b.y - 0.1, b.w + 0.2, b.d + 0.2);
      ctx.setLineDash([]);
    }
    for (const h of handlesOf(selection ?? {}, item, px, this.sizing)) {
      if (h.type === "rotate") {
        const share = item.d / 2 / Math.hypot(h.x - item.x, h.y - item.y);
        this.#lines([{ x1: item.x + (h.x - item.x) * share, y1: item.y + (h.y - item.y) * share, x2: h.x, y2: h.y }], palette.accent);
      }
      ctx.beginPath();
      if (h.type === "size") {
        const half = (h.side[0] && h.side[1] ? HANDLE_PX : HANDLE_PX * 0.8) * px;
        ctx.rect(h.x - half, h.y - half, half * 2, half * 2);
      } else ctx.arc(h.x, h.y, (h.type === "middle" ? HANDLE_PX * 0.6 : HANDLE_PX) * px, 0, Math.PI * 2);
      ctx.fillStyle = h.type === "middle" ? palette.accent : palette.paper;
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2 * px;
      ctx.stroke();
    }
  }

  #draft(draft) {
    if (draft.type === "room") this.#rectDraft(draft);
    else if (draft.type === "polygon") this.#polygonDraft(draft);
    else this.#lineDraft(draft);
  }
  #rectDraft({ rect, valid }) {
    const { ctx, px } = this;
    const color = valid ? this.palette.accent : this.palette.danger;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.d);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * px;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.d);
    this.text(`${fmt(rect.w)} × ${fmt(rect.d)} м`, rect.x + rect.w / 2, rect.y - 6 * px, { size: 13, color, baseline: "bottom" });
  }
  #polygonDraft({ points, end }) {
    const { ctx, px, palette } = this;
    const all = [...points, end];
    tracePolygon(ctx, all);
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.12;
    ctx.fill();
    ctx.globalAlpha = 1;
    this.#lines(all.slice(1).map(([x2, y2], i) => ({ x1: all[i][0], y1: all[i][1], x2, y2 })), palette.accent);
    points.forEach(([x, y], i) => {
      ctx.beginPath();
      ctx.arc(x, y, (i ? 4 : 7) * px, 0, Math.PI * 2);
      ctx.fillStyle = i ? palette.accent : palette.paper;
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2 * px;
      ctx.stroke();
    });
    const [last] = points.slice(-1);
    const length = Math.hypot(end[0] - last[0], end[1] - last[1]);
    if (length > 0.05) this.text(`${fmt(length)} м`, (last[0] + end[0]) / 2, (last[1] + end[1]) / 2 - 10 * px, { size: 13 });
  }
  #lineDraft({ type, start, end }) {
    const { ctx, px, palette } = this;
    if (type === "wall") {
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 0.1;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    this.#lines([{ x1: start.x, y1: start.y, x2: end.x, y2: end.y }], palette.accent);
    for (const p of [start, end]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5 * px, 0, Math.PI * 2);
      ctx.fillStyle = palette.accent;
      ctx.fill();
    }
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (length > 0.01) this.text(`${fmt(length)} м`, (start.x + end.x) / 2, (start.y + end.y) / 2 - 10 * px, { size: 13 });
  }

  /** Место, нужное для пользования предметами: свободное — спокойный цвет, занятое — красный. */
  #useZones(data) {
    const { ctx, px, palette } = this;
    for (const { zone, blockedBy } of checkZones(data)) {
      tracePolygon(ctx, corners(zone));
      ctx.fillStyle = blockedBy ? palette.danger : palette.build;
      ctx.globalAlpha = blockedBy ? 0.24 : 0.14;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.setLineDash([4 * px, 3 * px]);
      ctx.strokeStyle = blockedBy ? palette.danger : palette.build;
      ctx.lineWidth = px;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}
