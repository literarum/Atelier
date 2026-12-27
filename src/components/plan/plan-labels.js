/** Подписи помещений: ищет место, где текст не ложится на мебель, стены и двери. */
import { clamp, fmt } from "../../core/utils.js";
import { isFlat } from "../../data/catalog.js";
import { shownObjects } from "../../services/layers.js";
import { contains, footprint, intersects } from "../../services/geometry.js";
import { doorSweeps } from "../../services/openings.js";
import { boxOf } from "../../services/polygon.js";
import { activeOpenings } from "../../services/walls.js";
import { zoneArea } from "../../services/zones.js";
import { drawText, textWidth } from "./plan-text.js";

const MARGIN = 0.12;
const STEPS = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74];

function freeSpot(room, size, obstacles) {
  const inner = { x: room.x + MARGIN, y: room.y + MARGIN, w: room.w - 2 * MARGIN, d: room.d - 2 * MARGIN };
  if (size.w > inner.w || size.d > inner.d) return null;
  const spots = STEPS.flatMap((ky) => STEPS.map((kx) => [kx, ky]))
    .sort((a, b) => Math.hypot(a[0] - 0.5, a[1] - 0.5) - Math.hypot(b[0] - 0.5, b[1] - 0.5));
  for (const [kx, ky] of spots) {
    const x = clamp(room.x + room.w * kx - size.w / 2, inner.x, inner.x + inner.w - size.w);
    const y = clamp(room.y + room.d * ky - size.d / 2, inner.y, inner.y + inner.d - size.d);
    if (room.points && ![[x, y], [x + size.w, y], [x, y + size.d], [x + size.w, y + size.d]].every((p) => contains(room, ...p))) continue;
    if (!obstacles.some((o) => intersects({ x, y, w: size.w, d: size.d }, o, 0))) return [x + size.w / 2, y + size.d / 2];
  }
  return null;
}

/** Варианты от лучшего к худшему: две строки, одна строка, только название — всё мельче и мельче. */
function* variants(name, area, scale, factor) {
  const base = clamp(13 / scale, 0.1, 0.3) * factor;
  for (const size of area ? [base, base * 0.85, base * 0.72] : []) {
    yield { size, rows: [[name, 650], [area, 500]] };
    yield { size, rows: [[`${name}  ${area}`, 600]] };
  }
  if (!area) yield { size: base, rows: [[name, 650]] };
  yield { size: base * 0.72, rows: [[name, 650]] };
}

/** @param space {LabelSpace} куда записываются занятые места */
export function drawLabels(ctx, data, scale, palette, space) {
  const obstacles = [
    ...shownObjects(data, "plan").filter((o) => !isFlat(o)).map(footprint),
    ...(data.settings.openings ? activeOpenings(data).flatMap((o) => doorSweeps(o, data).map(boxOf)) : []),
  ];
  for (const room of data.rooms) {
    if (room.label === false) continue;
    const layout = chooseLayout(ctx, room, data, obstacles, scale);
    if (!layout) continue;
    space.take(...layout.spot, layout.box.w, layout.box.d);
    paintLabel(ctx, room, layout, scale, palette);
  }
}

function chooseLayout(ctx, room, data, obstacles, scale) {
  const area = data.settings.areas === false ? "" : `${fmt(zoneArea(data.rooms, room))} м²`;
  let fallback = null;
  for (const { size, rows } of variants(room.name, area, scale, data.settings.labelSize ?? 1)) {
    const width = Math.max(...rows.map(([text, weight]) => textWidth(ctx, text, size, weight)));
    const box = { w: width, d: size * 1.25 * rows.length };
    const spot = freeSpot(room, box, obstacles);
    if (spot) return { spot, size, rows, box };
    if (box.w <= room.w - MARGIN) fallback = { spot: [room.x + room.w / 2, room.y + room.d / 2], size, rows, box };
  }
  return fallback;
}

function paintLabel(ctx, room, { spot: [x, y], size, rows }, scale, palette) {
  rows.forEach(([text, weight], i) => {
    const line = y + (i - (rows.length - 1) / 2) * size * 1.25;
    const color = i ? palette.labelMuted : room.kind === "balcony" ? palette.labelBalcony : palette.label;
    drawText(ctx, text, x, line, { size, weight, color, halo: palette.halo, haloWidth: 3 / scale });
  });
}
