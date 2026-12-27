/** Строки сметы для сетей, подвесных потолков, балконов и крепежа. */
import { round, sum } from "../core/utils.js";
import { WORK_NAMES } from "../data/budget-options.js";
import { CEILING_EDGES, LINE_MAP } from "../data/ceiling-options.js";
import { POINT_MAP } from "../data/utilities.js";
import { innerBox, lineLength, overOf } from "./ceiling.js";
import { contains } from "./geometry.js";
import { mountRows } from "./mounting.js";
import { pipePlan, wiringPlan } from "./wiring.js";
import { isBalcony, shellOf, zoneArea, zoneKey } from "./zones.js";

const workLine = (key, article, fields) => ({ key: `${key}:${article}`, article, kind: "work", name: WORK_NAMES[article], waste: 0, ...fields });
const roomAt = (data, p) => {
  const room = data.rooms.find((r) => contains(r, p.x, p.y));
  return room ? zoneKey(room) : "";
};
export const systemLines = (data) => [...pointLines(data), ...networkLines(data), ...pipeLines(data), ...ceilingLines(data), ...balconyLines(data), ...mountLines(data)];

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

/** Кабель по сечениям и автоматы: считаются, когда на плане есть щит. */
function networkLines(data) {
  const { panel, lines, slots } = wiringPlan(data);
  if (!panel) return [];
  const base = { section: "electric", room: "", ref: { kind: "point", id: panel.id }, waste: 0 };
  const byCable = new Map();
  for (const l of lines) byCable.set(l.article, { ...l, length: (byCable.get(l.article)?.length ?? 0) + l.length });
  const list = [...byCable.values()].map((l) => ({ ...base, key: `wiring:${l.article}`, article: l.article, kind: "material", name: `Кабель ${l.cable}`, place: "все линии", net: round(l.length, 1), unit: "м" }));
  const breakers = new Map();
  for (const l of lines.filter((v) => v.breaker)) {
    const article = `e:${l.kind === "light" ? "mcb" : "rcbo"}${l.breaker}`;
    breakers.set(article, { l, n: (breakers.get(article)?.n ?? 0) + 1 });
  }
  for (const [article, { l, n }] of breakers) {
    list.push({ ...base, key: `wiring:${article}`, article, kind: "goods", name: l.kind === "light" ? `Автомат ${l.breaker} А` : `Дифавтомат ${l.breaker} А, 30 мА`, place: "электрощит", net: n, unit: "шт." });
  }
  const box = [12, 18, 24, 36, 48, 54, 72].find((n) => n >= slots * 1.2) ?? 72;
  return [...list, { ...base, key: "wiring:box", article: `e:box${box}`, kind: "goods", name: `Корпус щита на ${box} мест`, place: "запас 20 %", net: 1, unit: "шт." }];
}
function pipeLines(data) {
  const groups = new Map();
  for (const row of pipePlan(data).rows) if (row.length) groups.set(row.article, { row, net: round((groups.get(row.article)?.net ?? 0) + row.length, 1) });
  return [...groups].map(([article, { row, net }]) => ({
    key: `pipes:${article}`, article, kind: "material", section: "plumbing", room: "", ref: { kind: "point", id: row.points[0].id }, place: "от стояка до точек", waste: 0, net, unit: "м",
    name: row.kind === "drain" ? `Труба канализационная ${row.size} мм` : "Труба водопроводная 16 мм",
  }));
}

/** Профиль по периметру, световые линии, споты, нижний ярус и ниша. */
function ceilingLines(data) {
  return data.rooms.filter((r) => r.over && r.label !== false).flatMap((room) => {
    const o = overOf(room);
    const key = zoneKey(room);
    const { w, d } = innerBox(data, room);
    const base = { section: "finish", room: key, ref: { kind: "room", id: room.id }, place: "потолок", waste: 0 };
    const line = (id, name, net, unit, kind = "material") => ({ ...base, key: `over:${key}:${id}`, article: `f:${id}`, kind, name, net: round(net, 2), unit });
    const list = [];
    if (o.base !== "slab" && o.edge !== "none") list.push(line(`edge:${o.edge}`, `Примыкание к стенам: ${CEILING_EDGES.find(([id]) => id === o.edge)[1].toLowerCase()}`, 2 * (w + d), "м"));
    const kinds = new Map();
    for (const l of o.lines) kinds.set(l.kind, (kinds.get(l.kind) ?? 0) + lineLength(l));
    for (const [kind, length] of kinds) list.push(line(`line:${kind}`, LINE_MAP.get(kind)[1], length, "м"));
    if (o.spots.length) list.push({ ...line("spot", "Встроенные светильники", o.spots.length, "шт.", "goods"), section: "light" });
    if (o.frame) list.push(line("frame", "Нижний ярус по периметру", 2 * (w + d - 2 * o.frame.w), "м"));
    if (o.niche?.sides.length) list.push(line("niche", "Ниша под карниз", sum(o.niche.sides, (s) => (s === "top" || s === "bottom" ? w : d)), "м"));
    return list;
  });
}
const GLASS = { cold: "Холодное остекление балкона", warm: "Тёплое остекление балкона", frameless: "Безрамное остекление балкона" };
const HEAT = { film: "Плёночный тёплый пол", cable: "Кабельный тёплый пол" };
/** Балкон: остекление, утепление и тёплый пол. Готовое остекление считается, только если его выбрали. */
function balconyLines(data) {
  return data.rooms.filter((r) => isBalcony(r) && r.shell && r.label !== false).flatMap((room) => {
    const shell = shellOf(room);
    const key = zoneKey(room);
    const area = zoneArea(data.rooms, room);
    const { w, d } = innerBox(data, room);
    const front = Math.max(w, d) + 2 * Math.min(w, d);
    const base = { room: key, ref: { kind: "room", id: room.id }, place: room.name, waste: 0, unit: "м²" };
    const list = [];
    if (shell.glass !== "none") list.push({ ...base, section: "openings", key: `shell:${key}:glass`, article: `f:glass:${shell.glass}`, kind: "goods", name: GLASS[shell.glass] ?? "Остекление балкона",
      net: round(front * Math.max(0.3, data.settings.wallHeight - shell.sill), 2) });
    if (shell.insulate) list.push({ ...base, section: "finish", key: `shell:${key}:wool`, article: "f:insulate", kind: "material", name: `Утеплитель ${Math.round(shell.insulate * 1000)} мм`,
      net: round(area + front * shell.sill, 2) });
    if (shell.heat !== "none") list.push({ ...base, section: "electric", key: `shell:${key}:heat`, article: `f:heat:${shell.heat}`, kind: "goods", name: HEAT[shell.heat], net: round(area * 0.8, 2) });
    return list;
  });
}
/** Крепёж одной строкой на вид: его покупают горстями, а не под каждый предмет. */
function mountLines(data) {
  const kinds = new Map();
  for (const { o, mount } of mountRows(data)) kinds.set(mount.fastener, { o, n: (kinds.get(mount.fastener)?.n ?? 0) + mount.points.length });
  return [...kinds].map(([name, { o, n }]) => ({
    key: `mount:${name}`, article: `x:${name.toLowerCase()}`, kind: "material", section: "other", room: "", ref: { kind: "object", id: o.id }, place: "крепление мебели, техники и света", waste: 0, name, net: n,
      ...(name.startsWith("Дюбель 6×40") && { guide: "c:dowel" }),
      unit: "шт.",
  }));
}
