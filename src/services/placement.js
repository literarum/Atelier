/** Поиск свободного места для нового предмета. */
import { WALL } from "../core/constants.js";
import { round } from "../core/utils.js";
import { CATALOG_MAP } from "../data/catalog.js";
import { bounds, contains, corners, insideUnion, obbOverlap, outline, polysOverlap } from "./geometry.js";
import { openingCenter } from "./lines.js";
import { conflictsDoor } from "./openings.js";
import { edgesOf } from "./polygon.js";
import { activeWalls, wallCollision } from "./walls.js";
import { roomArea, zoneParts } from "./zones.js";

const GRID_DIVISIONS = 50;
const HEAD_ROOM = 2.1;

/** Предметы мешают друг другу, только если пересекаются и по высоте: шкаф над столом столу не помеха. */
export const sameLevel = (a, b) => (a.z ?? 0) < (b.z ?? 0) + b.h - 0.001 && (b.z ?? 0) < (a.z ?? 0) + a.h - 0.001;
export const blocksDoor = (o) => o.type !== "rug" && (o.z ?? 0) < HEAD_ROOM;

/** Предметы, которым место посреди комнаты или где угодно; остальные ставятся спинкой к стене. */
const FREE_STANDING = new Set([
  "rug", "table", "plant", "chair", "lamp", "pouf", "armchair", "diningtable", "roundtable", "barstool", "pendant", "chandelier", "tablelamp", "treadmill", "custom",
]);
const WALL_GAP = 0.01;
const WALL_STEP = 0.05;

/** Место для нового предмета: у стены, если ему там положено стоять, иначе ближе к центру. */
export function placeNew(o, target, data) {
  return (o.type === "tv" && aboveStand(o, target, data)) || (!FREE_STANDING.has(o.type) && alongWall(o, target, data)) || findPlacement(o, target, data);
}
function aboveStand(o, target, data) {
  const fits = checker(o, target, data);
  const start = { x: o.x, y: o.y, rotation: o.rotation };
  for (const stand of data.objects.filter((item) => item.type === "tvstand")) {
    const angle = (stand.rotation * Math.PI) / 180;
    const back = (stand.d - o.d) / 2;
    Object.assign(o, { x: round(stand.x + Math.sin(angle) * back), y: round(stand.y - Math.cos(angle) * back), rotation: stand.rotation });
    if (fits()) return true;
  }
  Object.assign(o, start);
  return false;
}
function alongWall(o, target, data) {
  const fits = checker(o, target, data);
  const start = { x: o.x, y: o.y, rotation: o.rotation };
  const windows = data.openings.filter((w) => w.kind === "window" && w.sill < (o.z ?? 0) + o.h);
  const sides = zoneParts(data.rooms, target).flatMap((room) => edgesOf(outline(room)))
    .map(([a, b]) => ({ a, b, length: Math.hypot(b[0] - a[0], b[1] - a[1]) }))
    .filter((side) => side.length > o.w).sort((s, t) => t.length - s.length);
  for (const avoidWindows of [true, false]) {
    for (const { a, b, length } of sides) {
      const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
      // Внутрь комнаты: контур может быть обведён в любую сторону.
      const probe = [(a[0] + b[0]) / 2 - uy * 0.05, (a[1] + b[1]) / 2 + ux * 0.05];
      const inward = contains(target, ...probe) || zoneParts(data.rooms, target).some((r) => contains(r, ...probe)) ? 1 : -1;
      const [nx, ny] = [-uy * inward, ux * inward];
      const away = o.d / 2 + (data.settings.wallThickness * WALL.exteriorFactor) / 2 + WALL_GAP;
      o.rotation = round((Math.atan2(-nx, ny) * 180) / Math.PI + 360) % 360;
      for (let shift = 0; shift <= (length - o.w) / 2; shift += WALL_STEP) {
        for (const sign of shift ? [1, -1] : [1]) {
          const t = length / 2 + shift * sign;
          o.x = round(a[0] + ux * t + nx * away);
          o.y = round(a[1] + uy * t + ny * away);
          if (fits() && !(avoidWindows && windows.some((w) => coversWindow(o, w)))) return true;
        }
      }
    }
  }
  Object.assign(o, start);
  return false;
}
function coversWindow(o, window) {
  const [x, y] = openingCenter(window);
  return Math.hypot(x - o.x, y - o.y) < o.d / 2 + 0.4 || polysOverlap(corners({ ...o, d: o.d + 1 }), corners({ x, y, w: window.width, d: window.width, rotation: 0 }));
}

/** Ставит предмет в ближайшую к центру помещения свободную точку; меняет o.x и o.y. */
export function findPlacement(o, target, data) {
  const fits = checker(o, target, data);
  for (const [x, y] of candidatePoints(target, bounds(zoneParts(data.rooms, target)))) {
    o.x = round(x);
    o.y = round(y);
    if (fits()) return true;
  }
  return false;
}
/** Проверка нынешнего положения предмета: внутри помещения, без соседей, стен и дверей. */
function checker(o, target, data) {
  const zones = zoneParts(data.rooms, target);
  const isRug = o.type === "rug";
  const obstacles = isRug ? [] : data.objects.filter((item) => item.type !== "rug" && sameLevel(item, o));
  const walls = activeWalls(data).filter((w) => !w.balconyExterior);
  return () => insideUnion(o, zones) && !obstacles.some((item) => obbOverlap(item, o, 0.001))
    && !walls.some((wall) => wallCollision(o, wall, data)) && !(blocksDoor(o) && conflictsDoor(o, data).length);
}

function candidatePoints(target, area) {
  const center = [target.x + target.w / 2, target.y + target.d / 2];
  const step = Math.max(0.1, Math.max(area.w, area.d) / GRID_DIVISIONS);
  const points = [center];
  for (let y = area.y + step / 2; y < area.y + area.d; y += step) {
    for (let x = area.x + step / 2; x < area.x + area.w; x += step) points.push([x, y]);
  }
  const distance = ([x, y]) => Math.hypot(x - center[0], y - center[1]);
  return points.sort((a, b) => distance(a) - distance(b));
}

/**
 * Помещения, куда стоит попробовать поставить предмет.
 * Выбранная комната — явное желание пользователя, другие в этом случае не подставляются.
 */
export function placementTargets(type, rooms, selectedRoom) {
  if (selectedRoom) return [selectedRoom];
  const preferred = rooms.find((r) => r.name === CATALOG_MAP.get(type).room);
  const others = rooms
    .filter((r) => r !== preferred && r.kind !== "balcony" && r.label !== false)
    .sort((a, b) => roomArea(b) - roomArea(a));
  return preferred ? [preferred, ...others] : others.length ? others : rooms.slice(0, 1);
}
