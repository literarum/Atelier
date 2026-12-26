/** Зона — одно или несколько прямоугольных помещений с общим `zone`: стен между её частями нет. */
import { sum } from "../core/utils.js";

export const zoneKey = (room) => room.zone || room.id;
export const zoneParts = (rooms, room) => rooms.filter((r) => zoneKey(r) === zoneKey(room));
export const roomArea = (room) => room.w * room.d;
export const zoneArea = (rooms, room) => sum(zoneParts(rooms, room), roomArea);
export const indoorArea = (rooms) => sum(rooms.filter((r) => r.kind !== "balcony"), roomArea);
export const balconyArea = (rooms) => sum(rooms.filter((r) => r.kind === "balcony"), roomArea);
export const uniqueZones = (rooms) => new Set(rooms.map(zoneKey)).size;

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

/** Две части зоны соединены, если у них есть общий отрезок границы. */
function touches(a, b) {
  const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const y = Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y);
  return (Math.abs(x) < 0.001 && y > 0.001) || (Math.abs(y) < 0.001 && x > 0.001);
}
export function isConnected(parts) {
  const seen = new Set(parts.slice(0, 1));
  for (const part of seen) {
    for (const other of parts) if (!seen.has(other) && touches(part, other)) seen.add(other);
  }
  return seen.size === parts.length;
}
