/**
 * Что нужно посчитать в смете: проект → строки с количеством. Цен здесь нет.
 * Ключ строки постоянен, пока жив элемент; у отделки в него входит материал, поэтому купленный ламинат не превратится в плитку.
 */
import { round, sum } from "../core/utils.js";
import { BUDGET_DEFAULTS, CEILING_WORK, FLOOR_WORK, NORMS, TILED, WALL_WORK, WORK_NAMES } from "../data/budget-options.js";
import { CORNICES, PLINTHS } from "../data/materials.js";
import { DOOR_DESIGNS } from "../data/opening-options.js";
import { POINT_MAP } from "../data/utilities.js";
import { roomQuantities } from "./estimate.js";
import { PLAIN_CEILING, finishInfo } from "./finish.js";
import { contains } from "./geometry.js";
import { openingName, styleOf } from "./openings.js";
import { objectLines } from "./quantities-items.js";
import { renovationReport } from "./renovation.js";
import { allWalls, onWall, roomsBeside } from "./walls.js";
import { zoneKey } from "./zones.js";

export const normsOf = (budget) => ({ ...Object.fromEntries(Object.entries(NORMS).map(([key, [value]]) => [key, value])), ...budget?.norms });
export const workLine = (key, article, fields) => ({ key: `${key}:${article}`, article, kind: "work", name: WORK_NAMES[article], waste: 0, ...fields });

/** @returns {object[]} строки {key, article, kind, section, room, ref, name, place, net, waste, qty, unit, pack?, scale?, guide?, usual?} */
export function quantities(data) {
  const budget = { ...BUDGET_DEFAULTS, ...data.budget };
  // Смета — о том, что получится после работ, какой бы вид ни был на экране.
  const after = { ...data, settings: { ...data.settings, phase: "after" } };
  const lines = [...finishLines(after, budget), ...rebuildLines(data), ...openingLines(after), ...pointLines(after), ...after.objects.flatMap((o) => objectLines(o, roomAt(after, o), budget))];
  return lines.filter((l) => l.net > 0).map((l) => ({ qty: l.net * (1 + l.waste / 100), ...l }));
}
function roomAt(data, { x, y }) {
  const room = data.rooms.find((r) => contains(r, x, y));
  return room ? zoneKey(room) : "";
}

// --- отделка ----------------------------------------------------------------

function finishLines(data, budget) {
  const norms = normsOf(budget);
  const extra = new Set(budget.prepare);
  return roomQuantities(data, { balcony: true }).flatMap((room) => {
    const base = { section: "finish", room: room.key, ref: { kind: "room", id: room.id } };
    const work = (place, article, net, unit, fallback) => (article === null ? [] : [workLine(`${place}:${room.key}`, article ?? fallback, { ...base, place: PLACES[place], net, unit })]);
    const lines = [];
    if (room.floor !== "plain") {
      const laying = FLOOR_WORK.get(collectionOf(room.floor));
      lines.push(...surfaceLines("floor", room, room.floor, room.lay, room.floorArea, base, norms), ...work("floor", laying, room.floorArea, "м²", "w:floor"));
    } else if (!room.outdoor) {
      const missing = { article: "m:none", kind: "material", name: "Пол: покрытие не выбрано", place: PLACES.floor, waste: 0, unit: "м²" };
      lines.push({ ...base, ...missing, key: `floor:${room.key}:none`, net: room.floorArea });
    }
    for (const [type, { area, lay }] of room.finishes) {
      const target = work("wall", WALL_WORK.get(collectionOf(type)), area, "м²", "w:wall");
      // Две краски в одной комнате — это две строки: у каждой своя площадь.
      lines.push(...surfaceLines("wall", room, type, lay, area, base, norms), ...target.map((l) => ({ ...l, key: `${l.key}:${finishInfo(type).id}` })));
    }
    if (!room.outdoor || room.ceiling) {
      const type = room.ceiling || PLAIN_CEILING;
      lines.push(...surfaceLines("ceiling", room, type, undefined, room.floorArea, base, norms), ...work("ceiling", CEILING_WORK.get(collectionOf(type)), room.floorArea, "м²", "w:ceiling"));
    }
    lines.push(...trimLines(room, base, norms, work));
    if (extra.has("walls")) lines.push(...work("wall", "w:level", room.wallArea, "м²"), ...work("wall", "w:primer", room.wallArea, "м²"));
    if (extra.has("screed") && !room.outdoor) lines.push(...work("base", "w:screed", room.floorArea, "м²"));
    if (extra.has("strip") && !room.outdoor) lines.push(...work("floor", "w:stripfloor", room.floorArea, "м²"), ...work("wall", "w:stripwall", room.wallArea, "м²"));
    return lines;
  });
}
const PLACES = { floor: "пол", wall: "стены", ceiling: "потолок", base: "основание пола", plinth: "низ стен", cornice: "верх стен" };
const collectionOf = (type) => finishInfo(type).collection;

/** В чём продают материал отделки. */
export function materialUnit(type) {
  const { group, collection } = finishInfo(type);
  return group === "Обои" ? "рул." : WALL_WORK.get(collection) === "w:paint" ? "л" : "м²";
}
/** Материал поверхности и то, без чего его не уложить. */
function surfaceLines(place, room, type, lay, area, base, norms) {
  const info = finishInfo(type, lay);
  const key = `${place}:${room.key}:${info.id}`;
  const common = { ...base, kind: "material", place: PLACES[place] };
  const main = { ...common, key, article: `m:${info.id}`, name: info.name, net: area, waste: info.waste, surface: info.id };
  main.unit = materialUnit(type);
  if (main.unit === "л") main.net = area * norms.paintLayers * norms.paintRate;
  if (main.unit === "рул.") {
    const roll = norms.rollWidth * norms.rollLength;
    return [{ ...main, net: area / roll, pack: 1 }, { ...common, key: `${key}:paste`, article: "c:paste", name: "Клей для обоев, пачка на 58 м²", net: area / 58, waste: 0, unit: "шт.", pack: 1 }];
  }
  const lines = [main];
  if (TILED.includes(info.collection)) {
    lines.push({ ...common, key: `${key}:glue`, article: "c:glue", name: "Плиточный клей", net: area * norms.glueRate, waste: 0, unit: "кг", pack: 25 });
    const grout = groutRate(info, norms.tileThickness);
    if (grout) lines.push({ ...common, key: `${key}:grout`, article: "c:grout", name: "Затирка", net: area * grout, waste: 0, unit: "кг" });
  }
  if (place === "floor" && info.collection === "laminateboard") lines.push({ ...common, key: `${key}:underlay`, article: "c:underlay", name: "Подложка", net: area, waste: 5, unit: "м²" });
  return lines;
}
/** Обычная формула изготовителей затирки, кг/м²: (A + B) / (A × B) × толщина × шов × 1,6, всё в миллиметрах. */
export function groutRate({ tile, joint }, thickness) {
  if (!tile || !joint) return 0;
  const [a, b] = tile.map((v) => v * 1000);
  return ((a + b) / (a * b)) * thickness * joint * 1000 * 1.6;
}

function trimLines(room, base, norms, work) {
  const title = (list, kind) => list.find(([key]) => key === kind)?.[1];
  const lines = [];
  if (room.plinth) {
    const kind = room.plinthKind;
    const own = { article: `s:plinth:${kind}`, guide: "s:plinth", kind: "material", name: `Плинтус ${title(PLINTHS, kind)}`, place: PLACES.plinth };
    lines.push({ ...base, ...own, key: `plinth:${room.key}:${kind}`, net: room.plinth, waste: 5, unit: "м", pack: norms.plinthLength }, ...work("plinth", "w:plinth", room.plinth, "м"));
  }
  if (room.corniceKind !== "none") {
    const kind = room.corniceKind;
    const own = { article: `s:cornice:${kind}`, kind: "material", name: `Карниз: ${title(CORNICES, kind).toLowerCase()}`, place: PLACES.cornice };
    lines.push({ ...base, ...own, key: `cornice:${room.key}:${kind}`, net: room.perimeter, waste: 10, unit: "м" }, ...work("cornice", "w:cove", room.perimeter, "м"));
  }
  return lines;
}

// --- перепланировка, проёмы и сети --------------------------------------------

function rebuildLines(data) {
  const report = renovationReport(data);
  const walls = new Map(allWalls(data).map((w) => [w.id, w]));
  const base = { section: "rebuild", room: "", place: "стена" };
  const material = (row) => walls.get(row.id)?.material || "any";
  const suffix = (row) => (row.material && material(row) !== "any" ? `: ${row.material.toLowerCase()}` : ", материал не указан");
  const lines = report.demolish.map((row) => workLine(`wall:${row.id}`, `w:demolish:${material(row)}`, { ...base, ref: { kind: "wall", id: row.id }, name: `Снос стены${suffix(row)}`, net: row.area, unit: "м²" }));
  for (const row of report.build) {
    const own = { ...base, ref: { kind: "wall", id: row.id }, net: row.area, unit: "м²" };
    lines.push({ ...own, key: `wall:${row.id}:r:${material(row)}`, article: `r:${material(row)}`, kind: "material", name: `Новая стена${suffix(row)}`, waste: 5 });
    lines.push(workLine(`wall:${row.id}`, `w:build:${material(row)}`, { ...own, name: `Возведение стены${suffix(row)}` }));
  }
  const holes = (rows, article, name) => rows.map((o) => workLine(`hole:${o.id}`, article, { ...base, ref: { kind: "opening", id: o.id }, name, net: o.width * o.height, unit: "м²" }));
  lines.push(...holes(report.cut, "w:cut", "Пробивка проёма"), ...holes(report.close, "w:close", "Закладка проёма"));
  const rubbish = sum(report.demolish, (row) => row.volume);
  if (rubbish) lines.push(workLine("rubbish", "w:rubbish", { ...base, place: "весь снос", ref: null, net: rubbish, unit: "м³" }));
  return lines;
}

const NAMES = { entry: "Входная дверь", balcony: "Балконная дверь" };
function openingLines(data) {
  const walls = allWalls(data);
  return data.openings.filter((o) => o.status !== "demolish").flatMap((o) => {
    const wall = walls.find((w) => onWall(o, w));
    if (wall?.status === "demolish") return [];
    const sides = wall ? Object.values(roomsBeside(wall, data)).filter((r) => r && r.kind !== "balcony") : [];
    const outside = wall?.exterior;
    // Дверь на балкон: с одной стороны комната, с другой — балкон, поэтому квартира за ней не кончается.
    const balcony = o.kind === "door" && wall && Object.values(roomsBeside(wall, data)).some((r) => r?.kind === "balcony");
    const entry = !balcony && o.kind === "door" && (outside || o.design === "entry" || styleOf(o) === "entry");
    const style = o.kind === "window" ? "window" : entry ? "entry" : balcony ? "balcony" : styleOf(o);
    // Окна, балконный блок и входная дверь в квартире уже стоят; новый проём без них не обойдётся.
    const usual = ["window", "entry", "balcony"].includes(style) && o.status !== "new" && wall?.status !== "new" ? "have" : "plan";
    const size = `${Math.round(o.width * 1000)} × ${Math.round(o.height * 1000)} мм`;
    const base = { section: "openings", room: sides.length === 1 ? zoneKey(sides[0]) : "", ref: { kind: "opening", id: o.id }, place: size, usual };
    const design = DOOR_DESIGNS.find(([key]) => key === o.design)?.[1];
    const area = round(o.width * o.height, 4);
    const goods = { ...base, key: `opening:${o.id}`, kind: "goods", waste: 0, unit: "шт.", net: 1, name: (NAMES[style] ?? openingName(o)) + (design && !entry ? `, ${design.toLowerCase()}` : "") };
    if (o.kind === "window") return [{ ...goods, article: `o:window:${styleOf(o)}:${round(o.width, 2)}x${round(o.height, 2)}`, guide: "o:window", scale: area }];
    const lines = [{ ...goods, article: `o:${style}${o.design && !entry ? `:${o.design}` : ""}`, guide: `o:${style}` }];
    // Обычная и входная двери в найденных прайсах уже с установкой.
    if (style === "sliding" || style === "double") lines.push(workLine(`opening:${o.id}`, "w:door", { ...base, net: 1, unit: "шт." }));
    return lines;
  });
}

const POINT_WORK = { panel: "w:panel", cold: "w:pipe", hot: "w:pipe", drain: "w:pipe", light: "w:point" };
/** Трубы и выводы — это работа мастера: отдельного изделия у точки нет. */
const NO_DEVICE = new Set(["cold", "hot", "drain", "light"]);
/** Стояки, газ и вентиляция достаются вместе с домом. */
const BUILDING = new Set(["riser", "gas", "vent"]);
function pointLines(data) {
  return (data.points ?? []).flatMap((p) => {
    const { name, group } = POINT_MAP.get(p.kind);
    const usual = BUILDING.has(p.kind) ? "have" : "plan";
    const base = { section: group === "Сантехника" ? "plumbing" : "electric", room: roomAt(data, p), ref: { kind: "point", id: p.id }, place: p.note || "точка на плане", net: 1, unit: "шт.", usual };
    const article = POINT_WORK[p.kind] ?? (group === "Электрика" ? "w:point" : group === "Сантехника" ? "w:device" : "w:lowpoint");
    return [
      ...(NO_DEVICE.has(p.kind) ? [] : [{ ...base, key: `point:${p.id}`, article: `p:${p.kind}`, kind: "goods", name, waste: 0 }]),
      ...(BUILDING.has(p.kind) ? [] : [workLine(`point:${p.id}`, article, { ...base, name: `${WORK_NAMES[article]}: ${name.toLowerCase()}` })]),
    ];
  });
}
