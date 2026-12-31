/** Правки проекта. Каждая функция меняет переданную копию и бросает Error с понятным текстом. */
import { COLORS, LIMITS, SETTING_RANGES } from "../core/constants.js";
import { isHexColor, parseNumber, round, uid } from "../core/utils.js";
import { CATALOG_MAP, DEFAULT_KITCHEN } from "../data/catalog.js";
import { DEFAULT_FINISH } from "../data/materials.js";
import { ceilingHeight, rehang } from "./ceiling.js";
import { isGap, setGap } from "./gaps.js";
import { contains } from "./geometry.js";
import { endpoints, lineFields, lineOf, pointAt } from "./lines.js";
import { checkOpening, doorLeaf, fitIntoWall, hasLeaf, markEstimated, openingError } from "./openings.js";
import { findPlacement, placementTargets, placeNew } from "./placement.js";
import { moveRoom, resizeRoom, setPoints, toPolygon } from "./reshape.js";
import { arrange, BLOCK_TEMPLATES } from "./sections.js";
import { WALL_PROPS, allWalls, coversMiddle } from "./walls.js";
import { mainPart, zoneKey, zoneParts } from "./zones.js";

const COLLECTIONS = { room: "rooms", object: "objects", opening: "openings", annotation: "annotations", point: "points", comment: "comments" };
const PROJECT_TEXT = ["title", "address"];

export const itemOf = (project, { kind, id }) =>
  (kind === "wall" ? allWalls(project) : project[COLLECTIONS[kind]]).find((item) => item.id === id);


/** Поле без выделения относится к проекту, иначе — к выделенному элементу. */
export function applyField(project, selection, field, raw) {
  if (selection) applyItemField(project, selection, field, raw);
  else if (PROJECT_TEXT.includes(field)) project.meta[field] = String(raw).trim().slice(0, LIMITS[field]);
  else if (SETTING_RANGES[field]) {
    const heights = new Map(project.rooms.map((r) => [r.id, ceilingHeight(project.settings, r)]));
    project.settings[field] = parseNumber(raw);
    if (field === "wallHeight") for (const r of project.rooms) rehang(project, [r], heights.get(r.id));
    if (project.openings.some((o) => o.sill + o.height > project.settings.wallHeight)) {
      throw Error("Высота стены меньше существующего проёма");
    }
  }
}

function applyItemField(project, selection, field, raw) {
  const item = itemOf(project, selection);
  if (!item) throw Error("Элемент не найден");
  if (selection.kind === "wall") applyWallField(project, item, field, raw);
  else if (field === "name") {
    const name = String(raw).trim().slice(0, LIMITS.roomName);
    if (!name) throw Error("Название не может быть пустым");
    item.name = name;
  } else if (field === "note") {
    item.note = String(raw).trim().slice(0, 200);
  } else if (field === "color") {
    if (!isHexColor(raw)) throw Error("Некорректный цвет");
    const targets = selection.kind === "room" ? zoneParts(project.rooms, item) : [item];
    for (const target of targets) target.color = raw;
  } else if (isGap(field)) {
    setGap(project, item, field, raw);
  } else if (selection.kind === "opening") {
    applyOpeningField(project, item, field, parseNumber(raw));
  } else if (selection.kind === "room") {
    applyRoomField(item, field, parseNumber(raw));
  } else {
    if (item.locked && ["x", "y", "rotation"].includes(field)) throw Error("Сначала снимите закрепление");
    const value = parseNumber(raw);
    if (item.modules && ["w"].includes(field)) throw Error("Ширина кухни складывается из модулей");
    item[field] = field === "rotation" ? round(((value % 360) + 360) % 360) : value;
  }
}

function applyRoomField(room, field, value) {
  const [vertex, index, axis] = field.split("-");
  if (vertex === "p") setPoints(room, room.points.map((p, i) => (i === Number(index) ? p.with(Number(axis), value) : p)));
  else if (field === "x" || field === "y") moveRoom(room, field === "x" ? value - room.x : 0, field === "y" ? value - room.y : 0);
  else if (!room.points) room[field] = value;
  else if (value >= LIMITS.minRoomSide) resizeRoom(room, field === "w" ? value : room.w, field === "d" ? value : room.d);
  else throw Error("Помещение слишком узкое");
}

function applyOpeningField(project, opening, field, value) {
  opening[field] = value;
  // Полотно не может быть шире проёма: при сужении проёма оно сужается вместе с ним.
  if (field === "width" && opening.kind === "door" && doorLeaf(opening) > value - 0.04) {
    opening.leafWidth = round(Math.max(0.35, value - 0.11));
  }
  markEstimated(opening);
  const error = openingError(opening, project);
  if (error) throw Error(error);
}

/** Меняет вид проёма вместе с подходящими размерами. */
export function applyOpeningStyle(project, opening, style, defaults) {
  Object.assign(opening, defaults, { style });
  if (style !== "block") delete opening.sections;
  else opening.sections = arrange(BLOCK_TEMPLATES[0][2](), opening.width);
  if (!hasLeaf(opening)) delete opening.leafWidth;
  opening.height = Math.min(opening.height, round(project.settings.wallHeight - opening.sill));
  fitIntoWall(opening, allWalls(project));
  markEstimated(opening);
  const error = openingError(opening, project);
  if (error) throw Error(error);
}

// --- стены ----------------------------------------------------------------

/** Запись свойств для участка стены; для стены между помещениями создаётся при первой правке. */
export function wallRecord(project, wall) {
  const records = (project.walls ??= []);
  if (wall.free) return records.find((w) => w.id === wall.id);
  const found = records.find((w) => !w.free && coversMiddle(w, wall));
  // Длинная запись могла достаться нескольким участкам — правка касается только выбранного.
  if (found && found.end - found.start - (wall.end - wall.start) < 0.01) return found;
  const props = found ? Object.fromEntries(WALL_PROPS.filter((k) => found[k] !== undefined).map((k) => [k, found[k]])) : {};
  const record = { id: uid(), ...lineFields(wall), ...props };
  records.unshift(record);
  return record;
}
export function setWallProp(project, wall, key, value) {
  const record = wallRecord(project, wall);
  if (value === undefined || value === "" || value === "existing") delete record[key];
  else record[key] = value;
  // Пустая запись не нужна, если только она не перекрывает более длинную.
  if (!record.free && !WALL_PROPS.some((k) => record[k] !== undefined)) {
    const covered = project.walls.some((w) => w !== record && !w.free && coversMiddle(w, wall));
    if (!covered) project.walls = project.walls.filter((w) => w !== record);
  }
}
function applyWallField(project, wall, field, raw) {
  if (field === "thickness") setWallProp(project, wall, "thickness", parseNumber(raw));
  else if (field === "note") setWallProp(project, wall, "note", String(raw).trim().slice(0, 200));
  else if (field === "finishA" || field === "finishB") {
    if (!isHexColor(raw)) throw Error("Некорректный цвет");
    setWallProp(project, wall, field, { ...(wall[field] ?? DEFAULT_FINISH), color: raw });
  } else if (["x1", "y1", "x2", "y2"].includes(field) && wall.free) {
    const ends = endpoints(wall);
    ends[field.endsWith("1") ? 0 : 1][field.startsWith("x") ? 0 : 1] = parseNumber(raw);
    setWallEnds(wallRecord(project, wall), ends);
  }
}
export function setWallEnds(record, ends) {
  delete record.angle;
  Object.assign(record, lineFields(lineOf(...ends)));
}
export function createWall(p, q, extra = {}) {
  return { id: uid(), free: true, ...lineFields(lineOf(p, q)), thickness: 0.1, ...extra };
}

// --- помещения ------------------------------------------------------------

export function createRoom(rect, name = "Новое помещение") {
  return { id: uid(), name, x: round(rect.x, 6), y: round(rect.y, 6), w: round(rect.w, 6), d: round(rect.d, 6), color: COLORS.newRoom };
}
export function createPolygonRoom(points, name) {
  const room = createRoom({ x: 0, y: 0, w: 1, d: 1 }, name);
  setPoints(room, points);
  return room;
}
export { toPolygon };

/** Отделка, общая для всех частей зоны. */
export const ZONE_FINISH = Object.freeze(["color", "floor", "lay", "finish", "ceiling", "plinth", "cornice", "plinthMaterial", "corniceMaterial", "trim", "over", "shell"]);

/** Объединяет помещение с соседней зоной: стена между ними исчезает. */
export function mergeRooms(project, room, other) {
  const main = mainPart(project.rooms, room);
  const zone = main.zone ?? uid();
  const absorbed = zoneParts(project.rooms, other);
  const parts = [...zoneParts(project.rooms, main), ...absorbed];
  for (const part of parts) {
    part.zone = zone;
    if (part === main) delete part.label;
    else part.label = false;
    for (const key of ZONE_FINISH) {
      if (main[key] === undefined) delete part[key];
      else part[key] = structuredClone(main[key]);
    }
  }
  dropOrphans(project);
}
/** Возвращает части зоны в самостоятельные помещения. */
export function splitZone(project, room) {
  for (const part of zoneParts(project.rooms, room)) {
    delete part.zone;
    delete part.label;
  }
}
/** Убирает проёмы, оставшиеся без стены. @returns сколько убрано */
export function dropOrphans(project) {
  const walls = allWalls(project);
  const count = project.openings.length;
  project.openings = project.openings.filter((o) => !checkOpening(o, walls, project.openings));
  return count - project.openings.length;
}

// --- предметы -------------------------------------------------------------

export function newObject(source, x = 0, y = 0) {
  const base = typeof source === "string" ? CATALOG_MAP.get(source) : source;
  const { type, w, d, h, color, z, name, shape } = base;
  const object = { id: uid(), type, x: round(x), y: round(y), w, d, h, rotation: 0, color, locked: false };
  if (z !== undefined) object.z = z;
  if (type === "custom") {
    Object.assign(object, { name, shape: shape ?? "box" });
    for (const key of ["params", "mats", "build", "worktop"]) if (base[key]) object[key] = structuredClone(base[key]);
  }
  if (base.kitchen) Object.assign(object, { modules: DEFAULT_KITCHEN.map((m) => ({ ...m })), upper: true });
  return object;
}

/** Предмет каталога в первом помещении, где для него есть место, либо null. */
export function placeFromCatalog(project, source, selectedRoom) {
  const { type } = typeof source === "string" ? { type: source } : source;
  for (const room of placementTargets(type, project.rooms, selectedRoom)) {
    const object = newObject(source);
    if (placeNew(object, room, project)) return { object, room };
  }
  return null;
}

export function duplicateObject(project, source) {
  const room = project.rooms.find((r) => contains(r, source.x, source.y));
  const copy = { ...structuredClone(source), id: uid(), locked: false };
  return room && findPlacement(copy, room, project) ? copy : null;
}

/** Кухня из модулей: ширина всегда равна сумме модулей. */
export function setKitchenModules(object, modules) {
  if (!modules.length) throw Error("В гарнитуре должен остаться хотя бы один модуль");
  if (modules.length > LIMITS.kitchenModules) throw Error(`Не больше ${LIMITS.kitchenModules} модулей в ряду`);
  const before = object.w;
  object.modules = modules;
  object.w = round(modules.reduce((total, m) => total + m.w, 0));
  // Левый край стоит на месте, растёт правый.
  const angle = (object.rotation * Math.PI) / 180;
  object.x = round(object.x + (Math.cos(angle) * (object.w - before)) / 2);
  object.y = round(object.y + (Math.sin(angle) * (object.w - before)) / 2);
}

// --- удаление -------------------------------------------------------------

export function removeItem(project, selection) {
  if (selection.kind === "room") {
    removeZone(project, itemOf(project, selection));
    return;
  }
  if (selection.kind === "group") {
    const ids = new Set(selection.ids);
    project.objects = project.objects.filter((o) => !ids.has(o.id) || o.locked);
    return;
  }
  const key = selection.kind === "wall" ? "walls" : COLLECTIONS[selection.kind];
  project[key] = project[key].filter((item) => item.id !== selection.id);
  if (selection.kind === "wall") dropOrphans(project);
  if (selection.kind === "point") for (const p of project.points) if (p.link === selection.id) delete p.link;
}

/** Вместе с зоной уходят её мебель, точки сетей и проёмы, оставшиеся без стены. */
function removeZone(project, room) {
  const parts = zoneParts(project.rooms, room);
  const inside = (o) => parts.some((part) => contains(part, o.x, o.y));
  project.rooms = project.rooms.filter((r) => zoneKey(r) !== zoneKey(room));
  project.objects = project.objects.filter((o) => !inside(o));
  project.points = (project.points ?? []).filter((p) => !inside(p));
  // Свойства стен, которых больше нет, и перегородки внутри удалённой зоны.
  const walls = allWalls(project);
  project.walls = (project.walls ?? []).filter((w) => {
    const [x, y] = pointAt(w, (w.start + w.end) / 2);
    return w.free ? !inside({ x, y }) : walls.some((wall) => !wall.free && coversMiddle(w, wall));
  });
  dropOrphans(project);
}

export function clearProject(project) {
  Object.assign(project, { rooms: [], objects: [], openings: [], annotations: [], walls: [], points: [], comments: [] });
  project.meta = { ...project.meta, title: "Новый проект", address: "" };
  delete project.meta.calibration;
  delete project.meta.source;
}
/** В проекте ещё ничего нет: его незачем хранить в списке и спрашивать о замене. */
export const isBlank = (project) => !project.underlay && ["rooms", "objects", "openings", "annotations", "walls", "points", "comments"].every((key) => !project[key]?.length);
