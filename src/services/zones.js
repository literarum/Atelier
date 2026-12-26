/** Зона — одно или несколько помещений с общим `zone`: стен между её частями нет. */
import { round, sum } from "../core/utils.js";
import { fitOf } from "./fit.js";
import { outline } from "./geometry.js";
import { lineOf, sameLine } from "./lines.js";
import { edgesOf, signedArea } from "./polygon.js";

export const zoneKey = (room) => room.zone || room.id;
export const zoneParts = (rooms, room) => rooms.filter((r) => zoneKey(r) === zoneKey(room));
export const roomArea = (room) => (room.points ? Math.abs(signedArea(room.points)) : room.w * room.d);
export const zoneArea = (rooms, room) => sum(zoneParts(rooms, room), roomArea);
export const indoorArea = (rooms) => sum(rooms.filter((r) => r.kind !== "balcony"), roomArea);
export const balconyArea = (rooms) => sum(rooms.filter((r) => r.kind === "balcony"), roomArea);
export const uniqueZones = (rooms) => new Set(rooms.map(zoneKey)).size;
export const isBalcony = (room) => room?.kind === "balcony";
export const shellOf = (room) => fitOf("shell", room?.shell);
/** Открытый балкон: улица без потолка и стен. Остеклённый ведёт себя как комната. */
export const isOutdoor = (room) => isBalcony(room) && (room.shell?.glass ?? "none") === "none";
/** Уровень чистого пола: плита балкона чуть ниже комнаты, пока пол не поднят. */
export const floorLevel = (room) => (isBalcony(room) ? round((isOutdoor(room) ? -0.05 : 0) + (room.shell?.raise ?? 0), 4) : 0);
/** Основная часть зоны: её название видит пользователь. */
export const mainPart = (rooms, room) => zoneParts(rooms, room).find((r) => r.label !== false) ?? room;

export function zoneRows(data) {
  const groups = new Map();
  for (const room of data.rooms) {
    const key = zoneKey(room);
    if (!groups.has(key)) groups.set(key, { key, name: room.name, kind: room.kind || "indoor", area: 0, parts: 0 });
    const group = groups.get(key);
    if (room.label !== false) group.name = room.name;
    group.area += roomArea(room);
    group.parts++;
  }
  return [...groups.values()];
}

/** У помещений есть общий отрезок границы. */
export function touches(a, b) {
  if (!a.points && !b.points) {
    const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const y = Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y);
    return (Math.abs(x) < 0.001 && y > 0.001) || (Math.abs(y) < 0.001 && x > 0.001);
  }
  const lines = [a, b].map((room) => edgesOf(outline(room)).map(([p, q]) => lineOf(p, q)));
  return lines[0].some((p) => lines[1].some((q) =>
    sameLine(p, q) && Math.min(p.end, q.end) - Math.max(p.start, q.start) > 0.01));
}
export function isConnected(parts) {
  const seen = new Set(parts.slice(0, 1));
  for (const part of seen) {
    for (const other of parts) if (!seen.has(other) && touches(part, other)) seen.add(other);
  }
  return seen.size === parts.length;
}

/** Зоны, с которыми можно объединить помещение: соседние и того же вида. */
export function mergeCandidates(rooms, room) {
  const own = zoneParts(rooms, room);
  const others = rooms.filter((r) => zoneKey(r) !== zoneKey(room) && (r.kind ?? "") === (room.kind ?? "") && own.some((p) => touches(p, r)));
  return [...new Map(others.map((r) => [zoneKey(r), mainPart(rooms, r)])).values()];
}
