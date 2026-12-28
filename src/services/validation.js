/** Проверка проекта на границе доверия: файл импорта и localStorage может изменить кто угодно. */
import { layersValid } from "./layers.js";
import { DEFAULT_SETTINGS, LIMITS, OPENING_STYLES, PHASES, SETTING_FLAGS, SETTING_RANGES } from "../core/constants.js";
import { finite, isHexColor, uid } from "../core/utils.js";
import { CATALOG_MAP, CUSTOM_SHAPES, KITCHEN_MODULES } from "../data/catalog.js";
import { SLABS } from "../data/electric-options.js";
import { BEARING, CORNICES, PLINTHS, WALL_MATERIALS } from "../data/materials.js";
import { DOOR_DESIGNS } from "../data/opening-options.js";
import { POINT_MAP } from "../data/utilities.js";
import { budgetValid } from "./budget-edit.js";
import { cabinetValid } from "./cabinet.js";
import { overValid } from "./ceiling.js";
import { fitValid } from "./fit.js";
import { knownFinish, layValid } from "./finish.js";
import { matValid, matsValid, paramsValid } from "./furnish.js";
import { roomsOverlap } from "./geometry.js";
import { SKIES } from "./sun.js";
import { checkOpening } from "./openings.js";
import { boxOf, isSimple } from "./polygon.js";
import { commentValid } from "./comments.js";
import { sectionsValid } from "./sections.js";
import { allWalls } from "./walls.js";
import { stagesValid } from "./stages.js";
import { wiringValid } from "./wiring.js";
import { worktopValid } from "./worktop.js";

export const PROJECT_VERSION = 3;
/** Версия 2 отличается только отсутствием новых разделов, поэтому читается без преобразований. */
const SUPPORTED = [2, PROJECT_VERSION];
const LISTS = ["rooms", "objects", "openings", "annotations"];
const NEW_LISTS = ["walls", "points", "comments"];

const fail = (message) => {
  throw new Error(message);
};
const withinPlan = (...values) => values.every((v) => finite(v) && Math.abs(v) <= LIMITS.coordinate);

/** @returns проект без изменений либо бросает Error с понятным текстом */
export function projectValid(v) {
  if (!v || !SUPPORTED.includes(v.version) || !LISTS.every((key) => Array.isArray(v[key]))) fail("Формат проекта не поддерживается");
  if (NEW_LISTS.some((key) => v[key] !== undefined && !Array.isArray(v[key]))) fail("Формат проекта не поддерживается");
  const lists = [...LISTS, ...NEW_LISTS.filter((key) => v[key])];
  if (lists.some((key) => v[key].length > LIMITS[key])) fail("Слишком много элементов в проекте");
  checkIds(lists.flatMap((key) => v[key]));
  v.rooms.forEach(checkRoom);
  checkRoomOverlaps(v.rooms);
  v.objects.forEach(checkObject);
  (v.walls ?? []).forEach(checkWall);
  const walls = allWalls(v);
  for (const o of v.openings) checkOpeningShape(o, walls, v.openings);
  v.annotations.forEach(checkAnnotation);
  (v.points ?? []).forEach(checkPoint);
  if (!(v.comments ?? []).every(commentValid)) fail("Замечание на плане повреждено");
  checkSettings(v.settings);
  checkCalibration(v.meta?.calibration);
  checkWiring(v);
  checkUnderlay(v.underlay);
  if (!budgetValid(v.budget)) fail("Некорректные данные сметы");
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
  if (r.points !== undefined) checkPoints(r);
  if ((r.floor !== undefined && !knownFinish(r.floor)) || !layValid(r.lay)) fail("Неизвестное покрытие пола");
  if (r.ceiling !== undefined && !(r.ceiling && knownFinish(r.ceiling.type) && isHexColor(r.ceiling.color) && layValid(r.ceiling.lay))) fail("Неизвестная отделка потолка");
  const listed = (options, value) => value === undefined || options.some(([key]) => key === value);
  const trim = [r.plinthMaterial, r.corniceMaterial].every((m) => m === undefined || matValid(m));
  if (!listed(PLINTHS, r.plinth) || !listed(CORNICES, r.cornice) || !trim) fail("Неизвестный плинтус или карниз");
  if (!fitValid("trim", r.trim)) fail("Неизвестная настройка плинтуса или карниза");
  if (!fitValid("shell", r.shell)) fail("Неизвестная настройка балкона");
  if (!overValid(r.over)) fail("Неверное описание потолка");
  checkFinish(r.finish);
  if (r.survey !== undefined && !validSurvey(r.survey)) fail("Некорректные данные обмера");
}
const validSurvey = (s) => s && finite(s.gap) && (s.points === undefined || validContour(s.points));
const validContour = (points) => Array.isArray(points) && points.length >= 3 && points.length <= LIMITS.vertices &&
  points.every((p) => Array.isArray(p) && p.length === 2 && withinPlan(...p));

function checkPoints(r) {
  if (!validContour(r.points) || !isSimple(r.points)) fail("Контур помещения пересекает сам себя");
  const box = boxOf(r.points);
  if (["x", "y", "w", "d"].some((key) => Math.abs(box[key] - r[key]) > 0.001)) fail("Габарит помещения не совпадает с контуром");
}
function checkFinish(finish) {
  if (finish !== undefined && !(finish && knownFinish(finish.type) && isHexColor(finish.color) && layValid(finish.lay))) fail("Неизвестная отделка стены");
}

function checkWall(w) {
  const line = ["h", "v", "s"].includes(w.axis) && withinPlan(w.coord, w.start, w.end) && w.end - w.start >= 0.02 &&
    (w.axis === "s" ? finite(w.angle) && w.angle > 0 && w.angle < 180 : w.angle === undefined);
  const thickness = w.thickness === undefined || (finite(w.thickness) && w.thickness >= 0.03 && w.thickness <= 1);
  const known = (options, value) => value === undefined || options.some(([key]) => key === value);
  if (!line || !thickness || !known(WALL_MATERIALS, w.material) || !known(BEARING, w.bearing) || !validStatus(w.status) ||
    (w.free !== undefined && typeof w.free !== "boolean") || !shortText(w.note, 200)) fail("Некорректная стена");
  const { sections, fit, mats, ...rest } = w.glass ?? {};
  if (w.glass !== undefined && (!sectionsValid(sections) || !fitValid("window", fit) || !matsValid(mats) || Object.keys(rest).length)) fail("Некорректное остекление балкона");
  checkFinish(w.finishA);
  checkFinish(w.finishB);
}
const validStatus = (status) => status === undefined || status === "demolish" || status === "new";
const shortText = (text, max) => text === undefined || (typeof text === "string" && text.length <= max);

function checkPoint(p) {
  if (!POINT_MAP.has(p.kind) || !withinPlan(p.x, p.y, p.height) || !finite(p.rotation) || p.height < 0 || p.height > 4 ||
    !shortText(p.note, 200) || !shortText(p.link, 100) || !matsValid(p.mats)) fail("Некорректная точка электрики или сантехники");
}

function checkUnderlay(u) {
  if (u === undefined || u === null) return;
  const valid = typeof u === "object" && shortText(u.image, 100) && u.image && shortText(u.name, 200) &&
    [u.width, u.height, u.x, u.y, u.scale, u.rotation, u.opacity].every(finite) && u.scale > 0 && u.width > 0 && u.height > 0 &&
    u.opacity >= 0.05 && u.opacity <= 1 &&
    (u.data === undefined || (typeof u.data === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u.data)));
  if (!valid) fail("Некорректная подложка");
}

function checkRoomOverlaps(rooms) {
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) if (roomsOverlap(rooms[i], rooms[j])) fail("Комнаты пересекаются");
  }
}

function checkObject(o) {
  if (!isHexColor(o.color) || typeof o.locked !== "boolean") fail("Некорректный цвет или блокировка мебели");
  const sizes = [o.w, o.d, o.h];
  if (!CATALOG_MAP.has(o.type) || !withinPlan(o.x, o.y) || !sizes.every(finite) || !finite(o.rotation) ||
    o.w < LIMITS.thinnest || o.d < LIMITS.thinnest || o.h <= 0 || Math.max(...sizes) > LIMITS.maxObjectSide) fail("Некорректный объект мебели");
  const shape = o.shape === undefined || CUSTOM_SHAPES.some(([key]) => key === o.shape);
  if (!shape || !shortText(o.name, LIMITS.roomName) || (o.z !== undefined && (!finite(o.z) || o.z < 0 || o.z > 4))) fail("Некорректный объект мебели");
  if (o.modules !== undefined || CATALOG_MAP.get(o.type).kitchen) checkKitchen(o);
  if (!paramsValid(o)) fail("Неизвестное исполнение предмета");
  if (!matsValid(o.mats)) fail("Неизвестный материал предмета");
  if (o.build !== undefined && !cabinetValid(o.build)) fail("Некорректная конструкция мебели");
  if (o.worktop !== undefined && !worktopValid(o.worktop)) fail("Некорректная столешница");
  // Штора бывает задёрнута наполовину, поэтому у предметов open — и доля хода.
  if (["off", "mirror"].some((key) => o[key] !== undefined && typeof o[key] !== "boolean") || !(o.open === undefined || typeof o.open === "boolean" || (finite(o.open) && o.open >= 0 &&
    o.open <= 1))) fail("Некорректный объект мебели");
}
/** «Мои предметы» хранятся отдельно от проекта, поэтому проверяются сами по себе. */
export function itemValid({ type, name, shape, w, d, h, z, color, params, mats, build, worktop, thumb }) {
  if (thumb !== undefined && !(typeof thumb === "string" && /^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(thumb))) return false;
  try {
    checkObject({ type, name, shape, w, d, h, z, color, params, mats, build, worktop, x: 0, y: 0, rotation: 0, locked: false });
    return type === "custom" && Boolean(name);
  } catch {
    return false;
  }
}
function checkKitchen(o) {
  const valid = Array.isArray(o.modules) && o.modules.length > 0 && o.modules.length <= LIMITS.kitchenModules &&
    o.modules.every((m) => m && Object.hasOwn(KITCHEN_MODULES, m.kind) && finite(m.w) && m.w >= 0.1 && m.w <= 1.5);
  if (!valid || (o.upper !== undefined && typeof o.upper !== "boolean")) fail("Некорректный кухонный гарнитур");
}

function checkOpeningShape(o, walls, all) {
  const badShape = !["h", "v", "s"].includes(o.axis) || (o.axis === "s" && !finite(o.angle)) || !validStatus(o.status) || !["door", "window"].includes(o.kind) ||
    ![o.coord, o.at, o.width, o.height, o.sill].every(finite) ||
    (o.leafWidth !== undefined && !finite(o.leafWidth)) ||
    ["flip", "open"].some((key) => o[key] !== undefined && typeof o[key] !== "boolean") ||
    !fitValid(o.kind, o.fit) || (o.sections !== undefined && !sectionsValid(o.sections)) ||
    (o.confidence !== undefined && !["estimated", "measured"].includes(o.confidence));
  if (!matsValid(o.mats) || (o.design !== undefined && !DOOR_DESIGNS.some(([key]) => key === o.design))) fail("Неизвестное исполнение двери или окна");
  const badStyle = o.style !== undefined && !OPENING_STYLES[o.kind]?.some(([key]) => key === o.style);
  if (badShape || badStyle || checkOpening(o, walls, all)) fail("Некорректные или пересекающиеся проёмы");
}

function checkAnnotation(a) {
  const inPlan = [a.x1, a.y1, a.x2, a.y2].every((n) => finite(n) && Math.abs(n) <= 260);
  if (!inPlan || Math.hypot(a.x2 - a.x1, a.y2 - a.y1) < 0.01) fail("Некорректная размерная линия");
}

function checkSettings(settings) {
  if (!settings) fail("Некорректные параметры стен");
  for (const [key, [min, max]] of Object.entries(SETTING_RANGES)) {
    const required = ["wallHeight", "wallThickness", "grid"].includes(key);
    const value = settings[key];
    if ((required || value !== undefined) && !(finite(value) && value >= min && value <= max)) fail(required ? "Некорректные параметры стен" : `Некорректный параметр: ${key}`);
  }
  for (const key of SETTING_FLAGS) {
    if (settings[key] !== undefined && typeof settings[key] !== "boolean") fail(`Некорректный слой: ${key}`);
  }
  if (!layersValid(settings.layers)) fail("Некорректные настройки слоёв");
  if (settings.sky !== undefined && !SKIES.some(([key]) => key === settings.sky)) fail("Некорректное освещение");
  if (settings.phase !== undefined && !PHASES.some(([key]) => key === settings.phase)) fail("Некорректный вид перепланировки");
  if (settings.slab !== undefined && !SLABS.some(([key]) => key === settings.slab)) fail("Некорректный вид плиты перекрытия");
}

function checkWiring({ wiring, stages }) {
  if (!stagesValid(stages)) fail("Некорректный ход работ");
  if (wiring !== undefined && !wiringValid(wiring)) fail("Некорректные настройки проводки");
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
  // Постоянный идентификатор отличает проекты в библиотеке; у файлов прежних версий его нет.
  if (typeof meta.id !== "string" || !/^[\w-]{1,64}$/.test(meta.id)) meta.id = uid();
  return { ...v, version: PROJECT_VERSION, walls: v.walls ?? [], points: v.points ?? [], comments: v.comments ?? [], settings: { ...DEFAULT_SETTINGS, ...v.settings }, meta };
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
