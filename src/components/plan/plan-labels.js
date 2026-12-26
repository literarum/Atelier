/** Подписи помещений: ищет место, где текст не ложится на мебель, стены и двери. */
import { clamp, fmt } from "../../core/utils.js";
import { footprint, intersects } from "../../services/geometry.js";
import { doorSweep } from "../../services/openings.js";
import { zoneArea } from "../../services/zones.js";

const FONT = '"Inter Variable", system-ui, sans-serif';
const MARGIN = 0.12;
const STEPS = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74];

function boundingRect(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, d: Math.max(...ys) - y };
}

function freeSpot(room, size, obstacles) {
  const inner = { x: room.x + MARGIN, y: room.y + MARGIN, w: room.w - 2 * MARGIN, d: room.d - 2 * MARGIN };
  if (size.w > inner.w || size.d > inner.d) return null;
  const spots = STEPS.flatMap((ky) => STEPS.map((kx) => [kx, ky]))
    .sort((a, b) => Math.hypot(a[0] - 0.5, a[1] - 0.5) - Math.hypot(b[0] - 0.5, b[1] - 0.5));
  for (const [kx, ky] of spots) {
    const x = clamp(room.x + room.w * kx - size.w / 2, inner.x, inner.x + inner.w - size.w);
    const y = clamp(room.y + room.d * ky - size.d / 2, inner.y, inner.y + inner.d - size.d);
    if (!obstacles.some((o) => intersects({ x, y, w: size.w, d: size.d }, o, 0))) return [x + size.w / 2, y + size.d / 2];
  }
  return null;
}

/** Варианты от лучшего к худшему: две строки, одна строка, только название — всё мельче и мельче. */
function* variants(name, area, scale) {
  const base = clamp(13 / scale, 0.1, 0.3);
  for (const size of [base, base * 0.85, base * 0.72]) {
    yield { size, rows: [[name, 650], [area, 500]] };
    yield { size, rows: [[`${name}  ${area}`, 600]] };
  }
  yield { size: base * 0.72, rows: [[name, 650]] };
}

export function drawLabels(ctx, data, scale) {
  const obstacles = [
    ...(data.settings.furniture ? data.objects.filter((o) => o.type !== "rug").map(footprint) : []),
    ...(data.settings.openings ? data.openings.filter((o) => o.kind === "door").map((o) => boundingRect(doorSweep(o))) : []),
  ];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const room of data.rooms) {
    if (room.label === false) continue;
    const layout = chooseLayout(ctx, room, data, obstacles, scale);
    if (layout) paintLabel(ctx, room, layout, scale);
  }
}

function chooseLayout(ctx, room, data, obstacles, scale) {
  const area = `${fmt(zoneArea(data.rooms, room))} м²`;
  let fallback = null;
  for (const { size, rows } of variants(room.name, area, scale)) {
    const width = Math.max(...rows.map(([text, weight]) => {
      ctx.font = `${weight} ${size}px ${FONT}`;
      return ctx.measureText(text).width;
    }));
    const box = { w: width, d: size * 1.25 * rows.length };
    const spot = freeSpot(room, box, obstacles);
    if (spot) return { spot, size, rows };
    if (box.w <= room.w - MARGIN) fallback = { spot: [room.x + room.w / 2, room.y + room.d / 2], size, rows };
  }
  return fallback;
}

function paintLabel(ctx, room, { spot: [x, y], size, rows }, scale) {
  ctx.lineWidth = 3 / scale;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#ffffffcc";
  rows.forEach(([text, weight], i) => {
    const line = y + (i - (rows.length - 1) / 2) * size * 1.25;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = i ? "#4f6469" : room.kind === "balcony" ? "#2c6456" : "#22343a";
    ctx.strokeText(text, x, line);
    ctx.fillText(text, x, line);
  });
}
