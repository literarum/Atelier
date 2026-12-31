/**
 * Электрика и трубы: какие линии нужны, сколько на них кабеля, какой ставить автомат и хватает ли розеток.
 * Трасса строится под потолком или в полу по прямым углам от щита: каждая точка присоединяется к ближайшей уже подключённой.
 */
import { round, sum } from "../core/utils.js";
import { itemName, isLight } from "../data/catalog.js";
import { LAYS, LINE_NAMES, LOADS, NEARBY } from "../data/electric-options.js";
import { POINT_MAP } from "../data/utilities.js";
import { lineFaults, overrideValid, sizeLine } from "./cable-size.js";
import { overOf } from "./ceiling.js";
import { modelOf } from "./furnish.js";
import { contains, footprint } from "./geometry.js";
import { frame, pointAt, project as onLine } from "./lines.js";
import { styleOf } from "./openings.js";
import { usualOptions } from "./usual.js";
import { activeOpenings, activeWalls, wallAtPoint, wallThickness } from "./walls.js";
import { atSink, nearGas, roomKind, socketNorms, wallSpots } from "./wiring-norms.js";
import { isBalcony, mainPart, zoneKey } from "./zones.js";

const SOCKETS = new Set(["socket", "socket2", "socket3", "socket4", "socketusb", "socketwet", "sockethob", "sockettable", "socketplinth"]);
const LIGHTING = new Set(["light", "switch", "switch2", "switchpass", "dimmer", "motion", "exhaust"]);
const LOW = new Set(["internet", "sockettv", "hdmi", "intercom", "doorbell", "camera", "smoke", "leak"]);
/** Медь при рабочей температуре, Ом·мм²/м. */
const COPPER = 0.0225;
const VOLTS = 230;
/** Одновременно работает не всё: доля нагрузки обычной розеточной линии. */
const DEMAND = 0.6;
const LUMENS_PER_WATT = 90;
export const WIRING_USUAL = Object.freeze({ route: "ceiling", spare: 0.1, level: 0.2, lay: "pipe", near: 1, lines: Object.freeze({}) });
const LINES_MAX = 200;
const linesValid = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length <= LINES_MAX && Object.values(v).every(overrideValid);
export const wiringOf = (data) => ({ ...WIRING_USUAL, ...data.wiring });
export const wiringValid = (v) => Boolean(v) && typeof v === "object" && Object.keys(v).every((k) => k in WIRING_USUAL) && ["ceiling", "floor"].includes(v.route ?? "ceiling") &&
  LAYS.some(([key]) => key === (v.lay ?? "pipe")) && Object.hasOwn(NEARBY, v.near ?? 1) && linesValid(v.lines ?? {}) &&
  [["spare", 0, 0.5], ["level", 0.02, 1]].every(([k, a, b]) => v[k] === undefined || (Number.isFinite(v[k]) && v[k] >= a && v[k] <= b));

const roomOf = (data, p) => {
  const a = ((p.rotation + 90) * Math.PI) / 180;
  const inside = data.rooms.find((r) => contains(r, p.x + Math.cos(a) * 0.05, p.y + Math.sin(a) * 0.05)) ?? data.rooms.find((r) => contains(r, p.x, p.y));
  return inside ? mainPart(data.rooms, inside) : null;
};
/** Что в квартире включается в сеть. @returns [{o, name, kw, kind, height, own}] */
export function consumers(data) {
  return data.objects.flatMap((o) => {
    const [name, params] = modelOf(o);
    if (name === "kitchenrun") return kitchenLoads(o);
    if (name === "cabinet" && !LOADS[params.auto]) return [];
    if (!LOADS[name] || ((name === "hob" || name === "stove") && params.gas) || (name === "speaker" && params.kind === "smart")) return [];
    const [kw, kind, height, own] = LOADS[name];
    return [{ o, name: itemName(o), model: name, kw, kind, height, own: Boolean(own), x: o.x, y: o.y, w: o.w }];
  });
}
/** Встроенная техника занимает нишу целиком: вилка за ней не помещается, розетку ставят за соседним шкафом. */
const BUILT = new Set(["dishwasher", "oven", "washer"]);
const MODULE = { fridge: ["fridge"], hob: ["hob", "oven"], dishwasher: ["dishwasher"], washer: ["washer"] };
function kitchenLoads(o) {
  const a = (o.rotation * Math.PI) / 180;
  let left = -o.w / 2;
  return (o.modules ?? []).flatMap((m) => {
    const x = left + m.w / 2;
    left += m.w;
    return (MODULE[m.kind] ?? []).filter((name) => !(name === "hob" && o.params?.gas)).map((name) => {
      const [kw, kind, height, own] = LOADS[name];
      return { o, name: LINE_NAMES[name], model: name, kw, kind, height, own: Boolean(own), built: BUILT.has(name), x: o.x + x * Math.cos(a), y: o.y + x * Math.sin(a), w: m.w };
    });
  });
}
const needsBuilt = (data) => consumers(data).filter((c) => c.built);
function behind(p, c) {
  const a = (c.o.rotation * Math.PI) / 180;
  const [dx, dy] = [p.x - c.x, p.y - c.y];
  return Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) < c.w / 2 - 0.02 && Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) < c.o.d / 2 + 0.12;
}
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const reach = (c) => Math.max(1.2, c.w / 2 + c.o.d / 2 + 0.3);

/** Розетка для каждого потребителя: мощной технике — отдельная. */
function pairUp(data, needs) {
  const taken = new Map();
  const served = new Map();
  for (const c of [...needs].sort((a, b) => b.own - a.own || b.kw - a.kw)) {
    const near = data.points.filter((p) => SOCKETS.has(p.kind) && far(p, c) < reach(c) && (c.kind !== "sockethob" || p.kind === "sockethob") && (c.kind === "sockethob" || p.kind !== "sockethob"))
      .sort((a, b) => far(a, c) + Math.abs(a.height - c.height) * 0.4 - far(b, c) - Math.abs(b.height - c.height) * 0.4);
    const point = near.find((p) => !(taken.get(p.id) ?? []).some((q) => q.own || c.own));
    if (!point) continue;
    taken.set(point.id, [...(taken.get(point.id) ?? []), c]);
    served.set(c, point);
  }
  return { taken, served };
}

/** Кабель по прямым углам: дерево кратчайших присоединений от щита. */
export function route(from, points, level) {
  const done = [{ ...from }];
  const rest = [...points];
  const segments = [];
  let length = 0;
  const drop = (p) => {
    const h = Math.abs(level - p.height);
    if (h > 0.01) segments.push([p.x, p.y, level, p.x, p.y, p.height]);
    return h;
  };
  if (rest.length) length += drop(from);
  while (rest.length) {
    let best = null;
    for (const [i, p] of rest.entries()) for (const q of done) {
      const d = Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
      if (!best || d < best.d) best = { d, i, p, q };
    }
    const { d, i, p, q } = best;
    if (Math.abs(p.x - q.x) > 0.001) segments.push([q.x, q.y, level, p.x, q.y, level]);
    if (Math.abs(p.y - q.y) > 0.001) segments.push([p.x, q.y, level, p.x, p.y, level]);
    length += d + drop(p);
    done.push(p);
    rest.splice(i, 1);
  }
  return { segments, length };
}

const lumens = (o) => modelOf(o)[1].lm ?? usualOptions(o).values.lm ?? 900;
/** Нагрузка освещения помещения: светильники и подсветка потолка, кВт. */
function lightLoad(data, rooms) {
  const keys = new Set(rooms.map(zoneKey));
  const lamps = data.objects.filter((o) => isLight(o) && data.rooms.some((r) => keys.has(zoneKey(r)) && contains(r, o.x, o.y)));
  const built = rooms.flatMap((r) => (r.over ? [overOf(r)] : []));
  return sum(lamps, lumens) / LUMENS_PER_WATT / 1000 + sum(built, (v) => v.spots.length * 0.008 + v.lines.length * 0.04);
}
const amps = (kw) => (kw * 1000) / VOLTS;
function finish(line, panel, settings, wiring) {
  const level = wiring.route === "floor" ? 0.02 : round(settings.wallHeight - wiring.level, 3);
  const { segments, length } = panel && line.points.length ? route(panel, line.points, level) : { segments: [], length: 0 };
  const total = round((length + line.points.length * 0.15 + (panel ? 0.4 : 0)) * (1 + wiring.spare), 1);
  const own = Object.hasOwn(wiring.lines, line.key) ? wiring.lines[line.key] : {};
  const kw = own.kw ?? line.kw;
  const current = round(amps(kw), 1);
  const size = sizeLine(line.kind, current, wiring, own);
  const drop = size.area ? round(((2 * COPPER * total * current) / size.area / VOLTS) * 100, 1) : 0;
  const done = { ...line, ...size, kw, usualKw: line.kw, edited: own, segments, length: line.points.length ? total : 0, amps: current, drop };
  return { ...done, faults: size.breaker ? lineFaults(done, wiring) : [] };
}

/** Полный расчёт сети квартиры. */
export function wiringPlan(data) {
  const wiring = wiringOf(data);
  const panel = data.points.find((p) => p.kind === "panel") ?? null;
  const needs = consumers(data);
  const { taken, served } = pairUp(data, needs);
  const lines = new Map();
  const put = (key, seed, point, kw = 0) => {
    const line = lines.get(key) ?? { key, points: [], kw: 0, wet: false, ...seed };
    lines.set(key, line);
    if (point) line.points.push(point);
    line.kw += kw;
    line.wet ||= point?.kind === "socketwet";
  };
  const lit = new Map();
  for (const p of data.points) {
    const room = roomOf(data, p);
    if (SOCKETS.has(p.kind)) {
      const own = (taken.get(p.id) ?? []).find((c) => c.own);
      const power = p.kind === "sockethob";
      if (own || power) put(`own:${p.id}`, { name: own ? LINE_NAMES[own.model] : "Плита", kind: power ? "power" : "socket", own: true }, p, own?.kw ?? 7);
      else put(`room:${room ? zoneKey(room) : ""}`, { name: `Розетки: ${room?.name ?? "без помещения"}`, kind: "socket" }, p, sum(taken.get(p.id) ?? [], (c) => c.kw) * DEMAND);
    } else if (LIGHTING.has(p.kind)) {
      const key = room ? zoneKey(room) : "";
      lit.set(key, [...(lit.get(key) ?? []), p]);
    } else if (LOW.has(p.kind)) put("low", { name: "Слаботочка и датчики", kind: "low" }, p);
    else if (p.kind === "thermostat") put(`heat:${p.id}`, { name: `Тёплый пол: ${room?.name ?? ""}`, kind: "socket", own: true, wet: true }, p, 1);
  }
  // Освещение делят на две линии, чтобы при поломке одной в квартире не стало темно.
  [...lit].forEach(([key, points], i) => {
    const rooms = data.rooms.filter((r) => zoneKey(r) === key);
    const n = lit.size > 3 && i % 2 ? 2 : 1;
    points.forEach((p, j) => put(`light:${n}`, { name: `Освещение ${n}`, kind: "light" }, p, j ? 0 : lightLoad(data, rooms)));
  });
  const list = [...lines.values()].map((line) => finish({ ...line, kw: round(line.kw, 2) }, panel, data.settings, wiring))
    .sort((a, b) => ["power", "socket", "light", "low"].indexOf(a.kind) - ["power", "socket", "light", "low"].indexOf(b.kind) || Number(Boolean(b.own)) - Number(Boolean(a.own)));
  const real = list.filter((l) => l.breaker);
  const load = round(sum(real, (l) => l.kw), 1);
  const missing = needs.filter((c) => !served.has(c));
  return { panel, lines: list, load, missing, boxes: data.points.filter((p) => p.kind !== "panel" && (POINT_MAP.get(p.kind).group === "Электрика" || LOW.has(p.kind))).length,
    // Вводной автомат — 2 места, каждая розеточная линия — дифавтомат на 2 места, освещение — 1.
    slots: 2 + sum(real, (l) => (l.kind === "light" ? 1 : 2)), warnings: warningsOf(data, panel, real, missing) };
}
function warningsOf(data, panel, lines, missing) {
  const list = [];
  if (!panel && data.points.length) list.push({ text: "Нет электрощита: поставьте его, и программа проложит трассы и посчитает кабель." });
  for (const l of lines) for (const text of l.faults) list.push({ id: l.points[0]?.id, text });
  for (const c of missing) list.push({ object: c.o.id, text: `${c.name}: рядом нет ${c.own ? "отдельной розетки" : "свободной розетки"} (${POINT_MAP.get(c.kind).name.toLowerCase()}).` });
  for (const c of needsBuilt(data)) for (const p of data.points.filter((q) => q.kind === "socket" && q.height < 0.86 && behind(q, c)))
    list.push({ id: p.id, text: `${c.name}: розетка прямо за встроенным прибором, вилка не даст его задвинуть. Перенесите её за соседний шкаф.` });
  const wet = wetZones(data);
  for (const p of data.points.filter((q) => SOCKETS.has(q.kind))) {
    if (isWet(data, wet, p)) list.push({ id: p.id, text: `${POINT_MAP.get(p.kind).name}: до ванны или душа меньше 60 см.` });
    if (atSink(data, p)) list.push({ id: p.id, text: `${POINT_MAP.get(p.kind).name}: стоит над мойкой или под ней. Сдвиньте вбок (СП 256, п. 15.30).` });
    const room = roomOf(data, p);
    if (room && roomKind(room) === "bath" && p.kind !== "socketwet") list.push({ id: p.id, text: `${room.name}: нужна влагозащищённая розетка, не ниже IP44.` });
  }
  for (const p of data.points.filter((q) => SWITCHES.has(q.kind) && isWet(data, wet, q))) list.push({ id: p.id, text: `${POINT_MAP.get(p.kind).name}: до ванны или душа меньше 60 см.` });
  for (const p of data.points.filter((q) => (SOCKETS.has(q.kind) || SWITCHES.has(q.kind) || q.kind === "panel") && nearGas(data, q, roomOf)))
    list.push({ id: p.id, text: `${POINT_MAP.get(p.kind).name}: до газовой трубы меньше 50 см (ПУЭ, п. 7.1.50).` });
  for (const { room, need, have, why } of data.points.length ? socketNorms(data, socketsOf(data)) : [])
    if (have < need) list.push({ room: room.id, text: `${room.name}: розеток ${have}, а по СП 256 нужно ${need} — ${why}.` });
  return list;
}
const SWITCHES = new Set(["switch", "switch2", "switchpass", "dimmer"]);
const socketsOf = (data, points = data.points) => points.filter((p) => SOCKETS.has(p.kind) && p.kind !== "sockethob").map((point) => ({ point, room: roomOf(data, point) }));

const wetZones = (data) => data.objects.filter((o) => ["bathtub", "cornerbath", "shower"].includes(modelOf(o)[0])).map((o) => footprint(o));
/** До ванны или душа меньше 60 см по прямой в том же помещении: стена между ними снимает ограничение. */
function isWet(data, zones, p) {
  const room = roomOf(data, p);
  return zones.some((b) => (!room || contains(room, b.x + b.w / 2, b.y + b.d / 2)) && Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.d)) < 0.6);
}

/** Точка на грани стены рядом с заданным местом со стороны помещения. */
function onWall(data, x, y, room) {
  const wall = wallAtPoint(x, y, activeWalls(data).filter((w) => !w.balconyExterior && !w.glazed));
  if (!wall) return null;
  const middle = { x: room.x + (room.w ?? 0) / 2, y: room.y + (room.d ?? 0) / 2 };
  for (const side of [Math.sign(onLine(wall, middle.x, middle.y).across) || 1, 1, -1]) {
    const [px, py] = pointAt(wall, wall.at, (side * wallThickness(wall, data.settings)) / 2);
    const degrees = (frame(wall).radians * 180) / Math.PI + (side > 0 ? 0 : 180);
    const a = ((degrees + 90) * Math.PI) / 180;
    if (contains(room, px + Math.cos(a) * 0.05, py + Math.sin(a) * 0.05)) return { x: round(px), y: round(py), rotation: round(((degrees % 360) + 360) % 360) };
  }
  return null;
}
/** Место розетки: за прибором, а если рядом ванна — сбоку от него, дальше от воды. */
function drySpot(data, c, room) {
  const zones = wetZones(data);
  const a = (c.o.rotation * Math.PI) / 180;
  const side = c.w / 2 + 0.12;
  const shifts = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9];
  // Сначала места внутри гарнитура: розетка у его края осталась бы на виду.
  const own = (c.x - c.o.x) * Math.cos(a) + (c.y - c.o.y) * Math.sin(a);
  const beside = [side, -side, side + 0.2, -side - 0.2].sort((p, q) => (Math.abs(own + p) > c.o.w / 2) - (Math.abs(own + q) > c.o.w / 2));
  const spots = (c.built ? [...beside, ...shifts] : shifts).map((s) => onWall(data, c.x + Math.cos(a) * s, c.y + Math.sin(a) * s, room)).filter(Boolean);
  return spots.find((p) => !isWet(data, zones, p) && !atSink(data, p) && !nearGas(data, p)) ?? spots.find((p) => !isWet(data, zones, p)) ?? spots[0];
}
/** Чего не хватает: розетки для техники, выводы под светильники, выключатели у дверей, щит у входа. @returns новые точки без id */
export function missingPoints(data) {
  const added = [];
  const all = () => [...data.points, ...added];
  const add = (kind, at, height, rest = {}) => at && added.push({ kind, height: Math.min(height, data.settings.wallHeight), rotation: 0, ...at, ...rest });
  const { missing } = wiringPlan(data);
  for (const c of missing) {
    const room = data.rooms.find((r) => contains(r, c.x, c.y));
    const spot = room && drySpot(data, c, room);
    if (spot && (c.own || !added.some((p) => p.kind === c.kind && far(p, spot) < 0.5))) add(c.kind, spot, c.height, { note: c.name });
  }
  const main = data.rooms.filter((r) => mainPart(data.rooms, r) === r);
  const outsides = new Map(main.flatMap((r) => { const at = roomKind(r) === "bath" && bathSwitch(data, r); return at ? [[r, at]] : []; }));
  for (const room of main) {
    const parts = data.rooms.filter((r) => zoneKey(r) === zoneKey(room));
    const has = (kinds) => all().some((p) => kinds.has(p.kind) && parts.some((r) => contains(r, p.x, p.y) || roomOf(data, p)?.id === room.id));
    if (!has(new Set(["light"]))) add("light", { x: round(room.x + room.w / 2), y: round(room.y + room.d / 2) }, data.settings.wallHeight, { note: room.name });
    const outside = outsides.get(room);
    const switches = all().filter((p) => SWITCHES.has(p.kind));
    const lit = outside && switches.some((p) => far(p, outside) < 0.4);
    // Выключатель санузла стоит в прихожей, но прихожую не включает.
    const own = switches.some((p) => parts.includes(data.rooms.find((r) => r.id === roomOf(data, p)?.id)) && ![...outsides.values()].some((s) => far(p, s) < 0.4));
    if (!lit && !own) add("switch", outside ?? switchSpot(data, room), 0.9, outside ? { note: room.name } : {});
    if (!isBalcony(room) && roomKind(room) !== "bath" && !has(SOCKETS)) add("socket2", onWall(data, room.x + room.w / 2, room.y, room), 0.3);
  }
  for (const { room, need, have } of socketNorms(data, socketsOf(data, all()))) spread(data, room, need - have, all, add);
  if (!all().some((p) => p.kind === "panel")) {
    const entry = activeOpenings(data).find((o) => o.kind === "door" && styleOf(o) === "entry") ?? activeOpenings(data).find((o) => o.kind === "door");
    const room = entry && besideDoor(data, entry);
    if (room) add("panel", onWall(data, ...pointAt(entry, entry.at + entry.width / 2 + 0.45), room), 1.5);
  }
  return added;
}
/** Добавляет розетки туда, где до ближайшей дальше всего: так они расходятся по периметру. */
function spread(data, room, lack, all, add) {
  if (lack <= 0) return;
  const zones = wetZones(data);
  const spots = wallSpots(data, room).map((s) => onWall(data, s.x, s.y, s.room)).filter((p) => p && !isWet(data, zones, p) && !atSink(data, p) && !nearGas(data, p));
  const kitchen = roomKind(room) === "kitchen";
  for (let left = lack; left > 0 && spots.length;) {
    const own = all().filter((p) => SOCKETS.has(p.kind));
    const gap = (s) => Math.min(9, ...own.map((p) => far(p, s)));
    const best = spots.reduce((a, b) => (gap(b) > gap(a) + 1e-6 ? b : a));
    add("socket2", best, kitchen ? 1.1 : 0.3);
    left -= kitchen ? 2 : 1;
  }
}
/** Выключатель санузла ставят снаружи: СП 256, раздел 15. */
function bathSwitch(data, room) {
  for (const o of activeOpenings(data).filter((q) => q.kind === "door")) for (const s of [0.25, -0.25]) {
    if (!contains(room, ...pointAt(o, o.at, s))) continue;
    const other = data.rooms.find((r) => contains(r, ...pointAt(o, o.at, -s)));
    if (other) return switchBy(data, o, -s, other);
  }
  return null;
}
const besideDoor = (data, o) => [0.3, -0.3].map((s) => data.rooms.find((r) => contains(r, ...pointAt(o, o.at, s)))).find(Boolean);
/** Выключатель — у двери со стороны ручки. */
function switchSpot(data, room) {
  for (const o of activeOpenings(data).filter((q) => q.kind === "door")) for (const s of [0.25, -0.25]) {
    if (!contains(room, ...pointAt(o, o.at, s))) continue;
    const spot = switchBy(data, o, s, room);
    if (spot) return spot;
  }
  return onWall(data, room.x + 0.3, room.y, room);
}
function switchBy(data, o, s, room) {
  const away = (o.hinge ?? "start") === "start" ? 1 : -1;
  // Рядом с газом выключатель отодвигается дальше от двери.
  const spots = [0.15, 0.65].flatMap((gap) => [away, -away].map((sign) => onWall(data, ...pointAt(o, o.at + sign * (o.width / 2 + gap), s * 0.3), room))).filter(Boolean);
  return spots.find((p) => !nearGas(data, p)) ?? spots[0] ?? null;
}

/** Уклон труб по СП 30.13330.2020: 50 мм — 0,03, 110 мм — 0,02. */
const FALL = { 50: 0.03, 110: 0.02 };
/** Водопровод и канализация: длина труб от стояка или коллектора и нужный перепад. */
export function pipePlan(data) {
  const source = (kinds) => kinds.map((kind) => data.points.find((p) => p.kind === kind)).find(Boolean);
  const supply = source(["collector", "meter", "riser"]);
  const riser = source(["riser"]);
  const wc = data.objects.filter((o) => modelOf(o)[0] === "toilet");
  const rows = [];
  for (const [kind, name] of [["cold", "Холодная вода"], ["hot", "Горячая вода"]]) {
    const points = data.points.filter((p) => p.kind === kind);
    if (!points.length) continue;
    const { segments, length } = supply ? route({ ...supply, height: 0.1 }, points, 0.05) : { segments: [], length: 0 };
    rows.push({ key: kind, kind, name, points, size: 16, segments, length: round(length * 1.1, 1), article: "e:pipe16" });
  }
  for (const p of data.points.filter((q) => q.kind === "drain")) {
    const size = wc.some((o) => far(o, p) < 0.8) ? 110 : 50;
    const { segments, length } = riser ? route({ ...riser, height: 0.05 }, [p], 0.05) : { segments: [], length: 0 };
    rows.push({ key: `drain:${p.id}`, kind: "drain", name: `Канализация ${size} мм${p.note ? `: ${p.note}` : ""}`, points: [p], size, segments, length: round(length, 1), fall: round(length * FALL[size], 3),
      article: `e:pipe${size}` });
  }
  return { rows, warnings: rows.length && !(supply && riser) ? [{ text: "Поставьте точку «Стояк», и программа посчитает длину труб и уклон." }] : [] };
}
