/**
 * Проверка удобства. Величины — распространённые рекомендации дизайнеров, а не строительные нормы:
 * перед унитазом 0,5 м, от его оси до стены 0,38 м, у кровати 0,6 м, проход 0,6–0,8 м.
 */
import { round } from "../core/utils.js";
import { CATALOG_MAP, isFlat, itemName, shapeOf } from "../data/catalog.js";
import { ceilingHeight } from "./ceiling.js";
import { modelOf } from "./furnish.js";
import { contains, corners, distanceToBox, footprint, insideUnion, obbOverlap, polysOverlap } from "./geometry.js";
import { doorSweeps, openingName } from "./openings.js";
import { openingCenter, pointAt } from "./lines.js";
import { boxOf, pointInside } from "./polygon.js";
import { gapTo, partsOf } from "./occupancy.js";
import { activeOpenings, activeWalls, wallBlocks } from "./walls.js";
import { mainPart, zoneKey, zoneParts } from "./zones.js";

/** Свободная глубина перед предметом (сторона +d) и по бокам. */
const FRONT = {
  toilet: 0.5, bidet: 0.5, sink: 0.6, bathtub: 0.6, shower: 0.6, washer: 0.6, wardrobe: 0.7, cabinet: 0.6, shelf: 0.5, kitchen: 0.8, kitchenrun: 0.8,
  stove: 0.8, fridge: 0.7, desk: 0.7, sofa: 0.5, cornersofa: 0.4, piano: 0.7, grandpiano: 0.7, hanger: 0.6,
};
const AXIS_GAP = { toilet: 0.38, bidet: 0.38 };
const BED_SIDE = 0.6;
/** Под люстрой и полкой выше этой отметки проходят, не нагибаясь. */
const HEAD_ROOM = 1.8;
const standsInWay = (o) => !isFlat(o) && (o.z ?? 0) < HEAD_ROOM;
const CELL = 0.05;

/** Зоны, которые нужны для пользования предметом, в формате предмета. */
export function useZones(o) {
  const shape = shapeOf(o);
  const angle = (o.rotation * Math.PI) / 180;
  const zone = (dx, dy, w, d) => ({
    x: o.x + dx * Math.cos(angle) - dy * Math.sin(angle), y: o.y + dx * Math.sin(angle) + dy * Math.cos(angle), w, d, rotation: o.rotation, h: 1, z: 0,
  });
  if (shape === "bed") return [-1, 1].map((side) => ({ ...zone((side * (o.w + BED_SIDE)) / 2, 0, BED_SIDE, o.d), side: true }));
  const depth = FRONT[shape];
  return depth && (o.z ?? 0) < 1.2 ? [zone(0, (o.d + depth) / 2, o.w, depth)] : [];
}

/** Соседи, которые не мешают: стулья отодвигают, тумба с лампой стоит у изголовья, душевая стойка висит над ванной. */
const goesWith = (p, o) => ["chair", "barstool"].includes(shapeOf(p))
  || (shapeOf(o) === "bed" && (CATALOG_MAP.get(p.type).sub === "Прикроватные тумбы" || ((p.z ?? 0) > 0.3 && Math.max(p.w, p.d) < 0.6)))
  || (shapeOf(o) === "shower" && shapeOf(p) === "bathtub");

/** Состояние каждой зоны: свободна или чем занята. */
export function checkZones(data) {
  const walls = activeWalls(data).flatMap((w) => wallBlocks(w, data, 1));
  const solid = data.objects.filter(standsInWay);
  return data.objects.flatMap((o) => useZones(o).map((zone) => {
    const inset = { ...zone, w: zone.w - 0.04, d: zone.d - 0.04 };
    const other = solid.find((p) => p.id !== o.id && !goesWith(p, o) && obbOverlap(p, inset, 0.01) && partsOf(p).some((part) => polysOverlap(part, corners(inset), 0.01)));
    const blockedBy = other ? itemName(other) : walls.some((b) => obbOverlap(b, inset, 0.01)) || !insideUnion(inset, data.rooms) ? "стена" : "";
    return { object: o, zone, blockedBy };
  }));
}

/**
 * Воздух вокруг навесной техники. Кондиционеру обычно просят 10–15 см сверху, баку — от 5 см сверху и 50–60 см снизу;
 * у каждой модели свои числа, поэтому проверяется нижняя граница.
 */
const AIR = {
  conditioner: { top: 0.1, why: "блоку нечем забирать воздух" },
  boiler: { top: 0.05, below: 0.5, why: "бак не снять с крюков" },
};
/**
 * Настенный кондиционер рядом с проёмом. Инструкции изготовителей не разрешают вешать блок над дверью и окном
 * и просят от 12 см до боковой стены; монтажники советуют от 30 см до проёма, чтобы не было конденсата и сквозняка.
 */
const AIRCON = { opening: 0.3, side: 0.12 };
export function checkAircon(o, data) {
  const a = (o.rotation * Math.PI) / 180;
  const beside = activeOpenings(data).flatMap((p) => {
    const [x, y] = openingCenter(p);
    const [dx, dy] = [x - o.x, y - o.y];
    const across = -dx * Math.sin(a) + dy * Math.cos(a);
    return Math.abs(across) < o.d / 2 + 0.3 ? [{ p, gap: Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) - (p.width + o.w) / 2 }] : [];
  }).sort((p, q) => p.gap - q.gap)[0];
  if (beside?.gap < 0) return "висит над проёмом: конденсат и холодный поток попадут на тех, кто проходит под блоком";
  if (beside?.gap < AIRCON.opening - 0.001) return `до проёма меньше ${cm(AIRCON.opening)} см, возможны конденсат и сквозняк`;
  const probe = { ...o, w: o.w + 2 * AIRCON.side - 0.01, d: o.d * 0.4 };
  const walls = activeWalls(data).flatMap((w) => wallBlocks(w, data, 1));
  return walls.some((b) => obbOverlap(b, probe, 0.005)) ? `сбоку меньше ${cm(AIRCON.side)} см, блок не снять и не обслужить` : "";
}
/** @returns {{severity, text, id?}[]} */
export function checkComfort(data) {
  const findings = [];
  const add = (text, id) => findings.push({ severity: "Удобство", text, id });
  const zones = checkZones(data);
  for (const { object, zone, blockedBy } of zones.filter((z) => !z.zone.side)) {
    if (blockedBy) add(`${itemName(object)}: перед предметом меньше ${cm(zone.d)} см, мешает «${blockedBy}»`, object.id);
  }
  for (const bed of data.objects.filter((o) => shapeOf(o) === "bed" && o.w >= 1.2)) {
    const blocked = zones.filter((z) => z.object === bed && z.blockedBy).length;
    if (blocked === 2) add(`${itemName(bed)}: ни с одной стороны нет прохода ${cm(BED_SIDE)} см`, bed.id);
    else if (blocked === 1 && bed.w >= 1.4) add(`${itemName(bed)}: подойти можно только с одной стороны`, bed.id);
  }
  const blocks = activeWalls(data).flatMap((w) => wallBlocks(w, data, 1));
  for (const o of data.objects.filter((item) => AXIS_GAP[shapeOf(item)])) {
    const need = AXIS_GAP[shapeOf(o)];
    const probe = { ...o, w: 2 * need - 0.01, d: o.d * 0.5 };
    if (blocks.some((b) => obbOverlap(b, probe, 0.005))) add(`${itemName(o)}: от оси до стены меньше ${cm(need)} см`, o.id);
  }
  for (const o of data.objects) {
    const air = AIR[modelOf(o)[0]];
    const room = air && !o.params?.kind && data.rooms.find((r) => contains(r, o.x, o.y));
    if (!room || (o.z ?? 0) < 0.3) continue;
    if (ceilingHeight(data.settings, room) - (o.z ?? 0) - o.h < air.top - 0.001) add(`${itemName(o)}: до потолка меньше ${cm(air.top)} см, ${air.why}`, o.id);
    const bad = modelOf(o)[0] === "conditioner" && checkAircon(o, data);
    if (bad) add(`${itemName(o)}: ${bad}`, o.id);
    if (air.below && data.objects.some((q) => q !== o && (q.z ?? 0) + q.h > o.z - air.below && (q.z ?? 0) < o.z && contains(footprint(q), o.x,
      o.y))) add(`${itemName(o)}: снизу меньше ${cm(air.below)} см, бак не обслужить`, o.id);
  }
  findings.push(...doorClashes(data), ...checkPassages(data));
  return findings;
}
const cm = (metres) => Math.round(metres * 100);

/** Полотна двух дверей, которые заденут друг друга. */
function doorClashes(data) {
  const doors = activeOpenings(data).filter((o) => doorSweeps(o, data).length);
  return doors.flatMap((a, i) => doors.slice(i + 1).filter((b) => doorSweeps(a, data).some((p) => doorSweeps(b, data).some((q) => sweepsMeet(p, q))))
    .map((b) => ({ severity: "Удобство", text: `${openingName(a)} и ${openingName(b).toLocaleLowerCase("ru")} рядом: полотна заденут друг друга`, id: a.id })));
}
const sweepsMeet = (p, q) => p.some(([x, y]) => pointInside(q, x, y)) || q.some(([x, y]) => pointInside(p, x, y));

/**
 * Можно ли пройти от входа к каждому помещению. Пол делится на клетки 5 см; клетка проходима,
 * если человек шириной settings.passage не заденет стены и мебель.
 */
export function checkPassages(data) {
  const width = data.settings.passage ?? 0.7;
  const grid = walkGrid(data, width / 2);
  const entry = grid && entryCell(data, grid);
  if (!entry) return [];
  const reached = flood(grid, entry);
  const zones = [...new Map(data.rooms.filter((r) => r.kind !== "balcony").map((r) => [zoneKey(r), mainPart(data.rooms, r)])).values()];
  return zones.flatMap((room) => {
    const parts = zoneParts(data.rooms, room);
    const inside = grid.cells.filter((c) => c.free && parts.some((r) => contains(r, c.x, c.y)));
    const reachable = inside.filter((c) => reached.has(c.index)).length;
    if (reachable > 0.2 * inside.length && inside.length) return [];
    return [{ severity: "Удобство", text: `«${room.name}»: от входа нет прохода шириной ${cm(width)} см`, id: room.id, kind: "room" }];
  });
}

function walkGrid(data, radius) {
  if (!data.rooms.length) return null;
  const area = boxOf(data.rooms.flatMap((r) => [[r.x, r.y], [r.x + r.w, r.y + r.d]]));
  const columns = Math.ceil(area.w / CELL);
  const rows = Math.ceil(area.d / CELL);
  if (columns * rows > 400000) return null;
  const free = new Uint8Array(columns * rows);
  for (const room of data.rooms) {
    fill(room, (x, y, i) => contains(room, x, y) && (free[i] = 1));
  }
  // В дверях проходимость ограничена самим проёмом, поэтому там человек идёт боком: радиус меньше.
  const doors = activeOpenings(data).filter((o) => o.sill <= 0.15).map((o) => ({ o, box: boxAround(openingCenter(o), o.width / 2 + 0.35) }));
  const obstacles = [
    ...activeWalls(data).flatMap((w) => wallBlocks(w, data, 1.5)).map((b) => ({ block: b, wall: true })),
    ...data.objects.filter(standsInWay).map((block) => ({ block, object: true })),
  ];
  for (const { block, wall, object } of obstacles) {
    const box = boxOf(corners({ ...block, w: block.w + 2 * radius, d: block.d + 2 * radius }));
    fill(box, (x, y, i) => {
      const near = wall && doors.some((d) => x > d.box.x && x < d.box.x + d.box.w && y > d.box.y && y < d.box.y + d.box.d);
      if (free[i] && (object ? gapTo : distanceToBox)(block, x, y) < (near ? Math.min(radius, 0.25) : radius) - 0.001) free[i] = 0;
    });
  }
  function fill(box, visit) {
    const [x0, y0] = [Math.max(0, Math.floor((box.x - area.x) / CELL)), Math.max(0, Math.floor((box.y - area.y) / CELL))];
    const [x1, y1] = [Math.min(columns, Math.ceil((box.x + box.w - area.x) / CELL)), Math.min(rows, Math.ceil((box.y + box.d - area.y) / CELL))];
    for (let row = y0; row < y1; row++) for (let col = x0; col < x1; col++) visit(area.x + (col + 0.5) * CELL, area.y + (row + 0.5) * CELL, row * columns + col);
  }
  const cells = Array.from(free, (value, index) => ({ index, free: value === 1, x: area.x + ((index % columns) + 0.5) * CELL, y: area.y + (Math.floor(index / columns) + 0.5) * CELL }));
  return { free, columns, rows, cells };
}
const boxAround = ([x, y], r) => ({ x: x - r, y: y - r, w: 2 * r, d: 2 * r });

/** Вход — самая широкая дверь в наружной стене, которая не ведёт на балкон. */
function entryCell(data, grid) {
  const walls = activeWalls(data).filter((w) => w.exterior);
  const [door] = activeOpenings(data)
    .filter((o) => o.kind === "door" && walls.some((w) => w.axis === o.axis && Math.abs(w.coord - o.coord) < 0.01 && o.at > w.start && o.at < w.end))
    .sort((a, b) => b.width - a.width);
  if (!door) return null;
  for (let reach = 0.1; reach < 1.6; reach += CELL) {
    for (const side of [-1, 1]) {
      const [x, y] = pointAt(door, door.at, side * reach);
      const cell = grid.cells.find((c) => c.free && Math.abs(c.x - x) <= CELL / 2 + 1e-6 && Math.abs(c.y - y) <= CELL / 2 + 1e-6);
      if (cell) return cell;
    }
  }
  return null;
}
function flood({ free, columns, rows }, start) {
  const seen = new Set([start.index]);
  for (const index of seen) {
    const [col, row] = [index % columns, Math.floor(index / columns)];
    for (const [c, r] of [[col - 1, row], [col + 1, row], [col, row - 1], [col, row + 1]]) {
      const next = r * columns + c;
      if (c >= 0 && r >= 0 && c < columns && r < rows && free[next]) seen.add(next);
    }
  }
  return seen;
}
export const passageWidth = (data) => round(data.settings.passage ?? 0.7, 2);
