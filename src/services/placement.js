/** Поиск свободного места для нового предмета. */
import { CATALOG_MAP } from "../core/constants.js";
import { round } from "../core/utils.js";
import { bounds, insideUnion, obbOverlap } from "./geometry.js";
import { conflictsDoor } from "./openings.js";
import { wallCollision, wallsOf } from "./walls.js";
import { roomArea, zoneParts } from "./zones.js";

const GRID_DIVISIONS = 50;

/** Ставит предмет в ближайшую к центру помещения свободную точку; меняет o.x и o.y. */
export function findPlacement(o, target, data) {
  const zones = zoneParts(data.rooms, target);
  const isRug = o.type === "rug";
  const obstacles = isRug ? [] : data.objects.filter((item) => item.type !== "rug");
  const walls = wallsOf(data.rooms).filter((w) => !w.balconyExterior);
  for (const [x, y] of candidatePoints(target, bounds(zones))) {
    o.x = round(x);
    o.y = round(y);
    if (!insideUnion(o, zones) || obstacles.some((item) => obbOverlap(item, o, 0.001))) continue;
    if (walls.some((wall) => wallCollision(o, wall, data))) continue;
    if (!isRug && conflictsDoor(o, data).length) continue;
    return true;
  }
  return false;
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
