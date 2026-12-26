/** Точки электрики и сантехники: установка у стены и ведомость. */
import { round, uid } from "../core/utils.js";
import { POINT_KINDS, POINT_MAP } from "../data/utilities.js";
import { contains } from "./geometry.js";
import { frame, pointAt, project } from "./lines.js";
import { activeWalls, wallAtPoint, wallThickness } from "./walls.js";

const REACH = 0.6;

/** Настенная точка встаёт на грань стены с той стороны, где нажали. */
export function pointCandidate(kind, x, y, data) {
  const { wall: onWall, height } = POINT_MAP.get(kind);
  const base = { id: null, kind, height: Math.min(height, data.settings.wallHeight), rotation: 0, x: round(x), y: round(y) };
  if (!onWall) return data.rooms.some((r) => contains(r, x, y)) ? { point: base } : { point: null, error: "Поставьте точку внутри помещения" };
  const wall = wallAtPoint(x, y, activeWalls(data).filter((w) => !w.balconyExterior));
  if (!wall || wall.dist > REACH) return { point: null, error: "Нажмите ближе к стене" };
  const side = project(wall, x, y).across >= 0 ? 1 : -1;
  const [px, py] = pointAt(wall, wall.at, (side * wallThickness(wall, data.settings)) / 2);
  if (!data.rooms.some((r) => contains(r, px, py))) return { point: null, error: "Поставьте точку со стороны помещения" };
  const degrees = (frame(wall).radians * 180) / Math.PI + (side > 0 ? 0 : 180);
  return { point: { ...base, x: round(px), y: round(py), rotation: round(((degrees % 360) + 360) % 360) } };
}
export const newPoint = (point) => ({ ...point, id: uid() });

export function pointSchedule(data) {
  const roomOf = (p) => {
    // Точка лежит на грани стены, поэтому помещение ищется на шаг внутрь.
    const angle = ((p.rotation + 90) * Math.PI) / 180;
    const [x, y] = [p.x + Math.cos(angle) * 0.05, p.y + Math.sin(angle) * 0.05];
    return data.rooms.find((r) => contains(r, x, y))?.name ?? "—";
  };
  const rows = data.points.map((p, i) => ({ number: i + 1, id: p.id, name: POINT_MAP.get(p.kind).name, room: roomOf(p), height: p.height, note: p.note ?? "" }));
  const counts = POINT_KINDS.map((k) => [k.name, data.points.filter((p) => p.kind === k.id).length]).filter(([, n]) => n);
  return { rows, counts };
}
