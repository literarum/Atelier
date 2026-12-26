/** Проверка проекта на границе доверия: файл импорта и localStorage может изменить кто угодно. */
import { CATALOG_MAP, LIMITS, SETTING_FLAGS } from "../core/constants.js";
import { finite, isHexColor } from "../core/utils.js";
import { INITIAL } from "../data/initial-project.js";
import { intersects } from "./geometry.js";
import { checkOpening } from "./openings.js";
import { generateWalls } from "./walls.js";

const fail = (message) => {
  throw new Error(message);
};
const withinPlan = (...values) => values.every((v) => finite(v) && Math.abs(v) <= LIMITS.coordinate);

/** @returns проект без изменений либо бросает Error с понятным текстом */
export function projectValid(v) {
  const lists = ["rooms", "objects", "openings", "annotations"];
  if (!v || v.version !== 2 || !lists.every((key) => Array.isArray(v[key]))) fail("Формат проекта не поддерживается");
  if (lists.some((key) => v[key].length > LIMITS[key])) fail("Слишком много элементов в проекте");
  checkIds(lists.flatMap((key) => v[key]));
  v.rooms.forEach(checkRoom);
  checkRoomOverlaps(v.rooms);
  v.objects.forEach(checkObject);
  const walls = generateWalls(v.rooms);
  for (const o of v.openings) checkOpeningShape(o, walls, v.openings);
  v.annotations.forEach(checkAnnotation);
  checkSettings(v.settings);
  checkCalibration(v.meta?.calibration);
  if (v.openings.some((o) => o.sill + o.height > v.settings.wallHeight + 0.0001)) fail("Проём выше высоты стен");
  return v;
}

function checkIds(items) {
  const ids = new Set();
  for (const item of items) {
    const id = item?.id;
    if (typeof id !== "string" || !id.trim() || id.length > 100 || ids.has(id)) fail("Некорректные идентификаторы");
    ids.add(id);
  }
}

function checkRoom(r) {
  const badZone = r.zone !== undefined && (typeof r.zone !== "string" || r.zone.length > 64 || !r.zone.trim());
  if (badZone || (r.kind !== undefined && r.kind !== "balcony") ||
    (r.label !== undefined && typeof r.label !== "boolean")) fail("Некорректный тип или группа помещения");
  if (!isHexColor(r.color)) fail("Некорректный цвет помещения");
  const badName = typeof r.name !== "string" || !r.name.trim() || r.name.length > LIMITS.roomName;
  const badSide = (side) => !finite(side) || side < LIMITS.minRoomSide || side > LIMITS.maxRoomSide;
  if (badName || !withinPlan(r.x, r.y) || badSide(r.w) || badSide(r.d)) fail("Некорректная геометрия комнаты");
}

function checkRoomOverlaps(rooms) {
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) if (intersects(rooms[i], rooms[j])) fail("Комнаты пересекаются");
  }
}

function checkObject(o) {
  if (!isHexColor(o.color) || typeof o.locked !== "boolean") fail("Некорректный цвет или блокировка мебели");
  const sizes = [o.w, o.d, o.h];
  if (!CATALOG_MAP.has(o.type) || !withinPlan(o.x, o.y) || !sizes.every(finite) || !finite(o.rotation) ||
    o.w < 0.1 || o.d < 0.1 || o.h <= 0 || Math.max(...sizes) > LIMITS.maxObjectSide) fail("Некорректный объект мебели");
}

function checkOpeningShape(o, walls, all) {
  const badShape = !["h", "v"].includes(o.axis) || !["door", "window"].includes(o.kind) ||
    ![o.coord, o.at, o.width, o.height, o.sill].every(finite) ||
    (o.leafWidth !== undefined && !finite(o.leafWidth)) ||
    (o.flip !== undefined && typeof o.flip !== "boolean") ||
    (o.confidence !== undefined && !["estimated", "measured"].includes(o.confidence));
  if (badShape || checkOpening(o, walls, all)) fail("Некорректные или пересекающиеся проёмы");
}

function checkAnnotation(a) {
  const inPlan = [a.x1, a.y1, a.x2, a.y2].every((n) => finite(n) && Math.abs(n) <= 260);
  if (!inPlan || Math.hypot(a.x2 - a.x1, a.y2 - a.y1) < 0.01) fail("Некорректная размерная линия");
}

function checkSettings(settings) {
  const inRange = (value, min, max) => finite(value) && value >= min && value <= max;
  if (!settings || !inRange(settings.wallHeight, 2, 4) || !inRange(settings.wallThickness, 0.05, 0.6) ||
    !inRange(settings.grid, 0.01, 1)) fail("Некорректные параметры стен");
  for (const key of SETTING_FLAGS) {
    if (settings[key] !== undefined && typeof settings[key] !== "boolean") fail(`Некорректный слой: ${key}`);
  }
}

function checkCalibration(calibration) {
  if (calibration === undefined) return;
  const valid = (factor) => finite(factor) && factor >= 0.2 && factor <= 5;
  const optional = (factor) => factor === undefined || valid(factor);
  if (!calibration || !valid(calibration.factor) || !optional(calibration.factorX) || !optional(calibration.factorY)) {
    fail("Недопустимая калибровка");
  }
}

/** Дополняет проект значениями по умолчанию; исходный объект не меняется. */
export function normalizeProject(v) {
  const meta = v.meta && typeof v.meta === "object" && !Array.isArray(v.meta) ? { ...v.meta } : {};
  for (const key of ["title", "address"]) {
    if (typeof meta[key] === "string") meta[key] = meta[key].slice(0, LIMITS[key]);
    else delete meta[key];
  }
  return { ...v, settings: { ...INITIAL.settings, ...v.settings }, meta };
}

export function parseProject(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    fail("файл не является корректным JSON");
  }
  return normalizeProject(projectValid(raw));
}
