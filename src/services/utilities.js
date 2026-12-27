/** Точки электрики и сантехники: установка у стены и ведомость. */
import { round, uid } from "../core/utils.js";
import { POINT_KINDS, POINT_MAP } from "../data/utilities.js";
import { modelOf } from "./furnish.js";
import { contains } from "./geometry.js";
import { frame, pointAt, project } from "./lines.js";
import { activeWalls, wallAtPoint, wallThickness } from "./walls.js";

const REACH = 0.6;
/** Высота вывода канализации у прибора, м: распространённая практика, точную даёт схема сифона или машины. */
const OUTLETS = { basin: 0.5, washer: 0.6, dishwasher: 0.6, kitchenrun: 0.4, sink: 0.4 };
const NEAR = 0.45;
/** Вывод ставится на высоту, которая нужна прибору рядом. */
function outletHeight(x, y, data) {
  const near = data.objects.flatMap((o) => {
    const height = OUTLETS[modelOf(o)[0]];
    return height ? [{ height, reach: distanceTo(o, x, y) }] : [];
  }).sort((a, b) => a.reach - b.reach)[0];
  return near && near.reach < NEAR ? near.height : null;
}
/** Расстояние от точки до габарита предмета. */
function distanceTo(o, x, y) {
  const a = (-o.rotation * Math.PI) / 180;
  const [u, v] = [(x - o.x) * Math.cos(a) - (y - o.y) * Math.sin(a), (x - o.x) * Math.sin(a) + (y - o.y) * Math.cos(a)];
  return Math.hypot(Math.max(0, Math.abs(u) - o.w / 2), Math.max(0, Math.abs(v) - o.d / 2));
}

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
  if (kind === "drain") base.height = outletHeight(px, py, data) ?? base.height;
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
