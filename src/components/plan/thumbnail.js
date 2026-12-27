/** Уменьшенный план для карточек проектов. */
import { bounds } from "../../services/geometry.js";
import { PlanPainter } from "./plan-painter.js";

const PAD = 8;

export function drawThumbnail(canvas, data, palette) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  Object.assign(canvas, { width: width * ratio, height: height * ratio });
  const area = data.rooms.length ? bounds(data.rooms) : { x: 0, y: 0, w: 4, d: 3 };
  const scale = Math.min((width - 2 * PAD) / area.w, (height - 2 * PAD) / area.d);
  const view = { scale, ox: (width - area.w * scale) / 2 - area.x * scale, oy: (height - area.d * scale) / 2 - area.y * scale };
  const settings = { ...data.settings, labels: false, dimensions: false, notes: false, comments: false, utilities: false, reference: false, clearance: false, materials: false };
  new PlanPainter(canvas, palette).paint({ ...data, settings }, null, view, { printing: true });
}
