/** Поиск свободного места для нового предмета. */
import { ceilingHeight, isHung } from "./ceiling.js";
import { WALL } from "../core/constants.js";
import { round } from "../core/utils.js";
import { CATALOG_MAP, isFlat, shapeOf } from "../data/catalog.js";
import { bounds, contains, corners, outline, polysOverlap } from "./geometry.js";
import { openingCenter } from "./lines.js";
import { blocksDoor, doorsHit, hitsWall, objectsOverlap, standsInside } from "./occupancy.js";
import { edgesOf } from "./polygon.js";
import { cutouts } from "./sections.js";
import { activeWalls } from "./walls.js";
import { roomArea, zoneParts } from "./zones.js";

const GRID_DIVISIONS = 50;

/** Предметы мешают друг другу, только если пересекаются и по высоте: шкаф над столом столу не помеха. */
export const sameLevel = (a, b) => (a.z ?? 0) < (b.z ?? 0) + b.h - 0.001 && (b.z ?? 0) < (a.z ?? 0) + a.h - 0.001;

const WALL_GAP = 0.01;
const WALL_STEP = 0.05;

/** Место для нового предмета: на своей опоре, у стены, если ему там положено стоять, иначе ближе к центру. */
export function placeNew(o, target, data) {
  const { on, free } = CATALOG_MAP.get(o.type);
  const placed = (on && onTop(o, on, target, data)) || (!free && !isFlat(o) && alongWall(o, target, data)) || findPlacement(o, target, data);
  // Люстра висит под потолком той комнаты, куда попала, а не на обычных 2,5 м.
  if (placed && isHung(o)) o.z = round(Math.max(0, ceilingHeight(data.settings, target) - o.h));
  return placed;
}
/** Выше этого предмета сверху ничего не ставят. */
const REACH = 1.3;
/** Телевизор — над тумбой, чайник — на столешницу, лампа — на комод. */
function onTop(o, shapes, target, data) {
  const fits = checker(o, target, data);
  const start = { x: o.x, y: o.y, z: o.z, rotation: o.rotation };
  const { model } = CATALOG_MAP.get(o.type);
  const hung = model[0] === "tv" && !model[1].stand;
  const stands = data.objects.filter((item) => shapes.includes(shapeOf(item)) && (item.z ?? 0) + item.h <= REACH && item.w >= o.w * 0.6);
  for (const stand of stands) {
    const angle = (stand.rotation * Math.PI) / 180;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const top = round((stand.z ?? 0) + stand.h);
    const back = hung ? (stand.d - o.d) / 2 : Math.max(0, (stand.d - o.d) / 2 - 0.05);
    const room = Math.max(0, (stand.w - o.w) / 2 - 0.03);
    for (let along = 0; along <= room; along += 0.1) {
      for (const sign of along ? [1, -1] : [1]) {
        const [x, y] = [along * sign, -back];
        Object.assign(o, { x: round(stand.x + x * c - y * s), y: round(stand.y + x * s + y * c), z: hung ? Math.max(o.z ?? 0, top) : top, rotation: stand.rotation });
        if (fits()) return true;
      }
    }
  }
  Object.assign(o, start);
  return false;
}
function alongWall(o, target, data) {
  const fits = checker(o, target, data);
  const start = { x: o.x, y: o.y, rotation: o.rotation };
  const windows = data.openings.filter((w) => w.kind === "window").flatMap(cutouts).filter((w) => w.sill < (o.z ?? 0) + o.h);
  const sides = zoneParts(data.rooms, target).flatMap((room) => edgesOf(outline(room)))
    .map(([a, b]) => ({ a, b, length: Math.hypot(b[0] - a[0], b[1] - a[1]) }))
    .filter((side) => side.length > o.w).sort((s, t) => t.length - s.length);
  const away = o.d / 2 + (data.settings.wallThickness * WALL.exteriorFactor) / 2 + WALL_GAP;
  for (const avoidWindows of [true, false]) {
    const free = () => fits() && !(avoidWindows && windows.some((w) => coversWindow(o, w)));
    for (const side of sides) if (slideAlong(o, side, inward(side, target, data), away, free)) return true;
  }
  Object.assign(o, start);
  return false;
}
/** Единичная нормаль стороны внутрь комнаты: контур может быть обведён в любую сторону. */
function inward({ a, b, length }, target, data) {
  const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  const probe = [(a[0] + b[0]) / 2 - uy * 0.05, (a[1] + b[1]) / 2 + ux * 0.05];
  const sign = contains(target, ...probe) || zoneParts(data.rooms, target).some((r) => contains(r, ...probe)) ? 1 : -1;
  return [-uy * sign, ux * sign];
}
/** Двигает предмет вдоль стены от середины к краям, пока не найдётся свободное место. */
function slideAlong(o, { a, b, length }, [nx, ny], away, free) {
  const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  o.rotation = round((Math.atan2(-nx, ny) * 180) / Math.PI + 360) % 360;
  for (let shift = 0; shift <= (length - o.w) / 2; shift += WALL_STEP) for (const sign of shift ? [1, -1] : [1]) {
    const t = length / 2 + shift * sign;
    o.x = round(a[0] + ux * t + nx * away);
    o.y = round(a[1] + uy * t + ny * away);
    if (free()) return true;
  }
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
  const obstacles = isFlat(o) ? [] : data.objects.filter((item) => !isFlat(item));
  const walls = activeWalls(data).filter((w) => !w.balconyExterior);
  return () => standsInside(o, zones) && !obstacles.some((item) => sameLevel(item, o) && objectsOverlap(item, o, 0.001))
    && !walls.some((wall) => hitsWall(o, wall, data)) && !(blocksDoor(o) && doorsHit(o, data).length);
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
