/**
 * Проём из секций: балконный блок, остекление балкона, портал. Секции идут вдоль стены от её начала к концу,
 * петли и ручки описаны так, как их видно из комнаты. Высоты — от пола.
 */
import { finite, round } from "../core/utils.js";
import { pointAt, frame } from "./lines.js";

export const SECTION_LIMITS = Object.freeze({ w: [0.2, 6], foot: [0, 1.8], low: [0, 1.4], top: [0, 1] });
export const MAX_SECTIONS = 12;
export const BLOCK_SASHES = Object.freeze([["fix", "Глухая"], ["left", "Поворотная, петли слева"], ["right", "Поворотная, петли справа"], ["tiltleft", "Поворотно-откидная, петли слева"],
  ["tiltright", "Поворотно-откидная, петли справа"], ["tilt", "Откидная"], ["top", "Верхнеподвесная"], ["slide", "Сдвижная"]]);
const KEYS = new Set(["w", "door", "open", "foot", "low", "fill", "top", "vent"]);

export const isBlock = (o) => o.style === "block";
const door = (w = 0.75, open = "tiltleft", more = {}) => ({ w, door: true, open, foot: 0, low: 0.75, ...more });
const sash = (w, open = "fix", foot = 0.85, more = {}) => ({ w, open, foot, ...more });
/** Готовые схемы. Числа — доли и обычные размеры, под проём их подгоняет arrange(). */
export const BLOCK_TEMPLATES = Object.freeze([
  ["right", "Окно и дверь справа", () => [sash(0.67), sash(0.67, "tiltright"), door(0.75, "tiltright")]],
  ["left", "Дверь слева и окно", () => [door(), sash(0.67, "tiltleft"), sash(0.67)]],
  ["middle", "Дверь между окнами", () => [sash(0.7), door(), sash(0.7)]],
  ["single", "Дверь и глухое окно без деления", () => [door(), sash(1.35)]],
  ["pair", "Двустворчатая балконная дверь", () => [door(0.75, "left"), door(0.75, "right")]],
  ["french", "Всё от пола, дверь с краю", () => [door(0.8, "tiltleft", { low: 0 }), sash(1.3, "fix", 0)]],
  ["portal", "Сдвижной портал", () => [door(1.4, "slide", { low: 0 }), sash(1.4, "fix", 0)]],
  ["door", "Балконная дверь", () => [door(0.8)]],
  ["glassdoor", "Балконная дверь, стекло во всю высоту", () => [door(0.8, "tiltleft", { low: 0 })]],
  ["pairwide", "Двустворчатая дверь между окнами", () => [sash(0.6), door(0.7, "left"), door(0.7, "right"), sash(0.6)]],
  ["transom", "Дверь и окно с фрамугами", () => [door(0.75, "tiltleft", { top: 0.45 }), sash(0.67, "tiltleft", 0.85, { top: 0.45, vent: true }), sash(0.67, "fix", 0.85, { top: 0.45, vent: true })]],
]);
/** Схема так, как её видно из комнаты: вдоль стены секции идут в эту же сторону, только если комната за её плюсом. */
export const seenFrom = (sections, inside) => (inside > 0 ? sections : sections.toReversed());
const look = (list) => list.map((s) => [Boolean(s.door), s.open ?? "fix", s.foot ?? 0, s.low ?? 0, s.top ?? 0].join()).join("|");
/** Какая готовая схема узнаётся в секциях: код или undefined. */
export const templateOf = ({ sections }) => BLOCK_TEMPLATES.find(([, , make]) => [make(), make().toReversed()].some((list) => look(list) === look(sections)))?.[0];
/** Как назвать блок в списках и смете. */
export function blockName({ sections }) {
  const doors = sections.filter((s) => s.door);
  if (!doors.length) return "Окно из секций";
  if (doors.some((s) => s.open === "slide")) return "Сдвижной портал";
  if (doors.length < sections.length) return "Балконный блок";
  return doors.length === 1 ? "Балконная дверь" : "Двустворчатая балконная дверь";
}
const even = (n, open) => Array.from({ length: n }, (_, i) => sash(0.75, open(i, n), 1));
export const GLAZING_TEMPLATES = Object.freeze([
  ["slide", "Все створки сдвижные", (n) => even(n, () => "slide")],
  ["turn", "Все открываются", (n) => even(n, (i) => (i % 2 ? "right" : "left"))],
  ["every", "Глухие через одну", (n) => even(n, (i) => (i % 2 ? "tiltright" : "fix"))],
  ["middle", "Открываются крайние", (n) => even(n, (i) => (i === 0 ? "tiltleft" : i === n - 1 ? "tiltright" : "fix"))],
  ["panel", "Стекло от пола, низ закрыт панелью", (n) => even(n, (i) => (i % 2 ? "tiltright" : "fix")).map((s) => ({ ...s, foot: 0.08, low: 0.9 }))],
  ["french", "Стекло от пола до потолка", (n) => even(n, (i) => (i % 2 ? "tiltright" : "fix")).map((s) => ({ ...s, foot: 0.08 }))],
  ["transom", "С фрамугами сверху", (n) => even(n, (i) => (i % 2 ? "tiltright" : "fix")).map((s) => ({ ...s, top: 0.4 }))],
]);

/** Обычная секция, если список пуст или испорчен. */
const FALLBACK = [door()];
/** Секции с местом в проёме: from и to отсчитаны от его середины. Разницу между суммой ширин и проёмом делят окна, а если окон нет — двери. */
export function sectionsOf(o) {
  const list = o.sections?.length ? o.sections : FALLBACK;
  const total = list.reduce((s, q) => s + q.w, 0);
  const soft = list.some((q) => !q.door) ? (q) => !q.door : () => true;
  const share = list.reduce((s, q) => s + (soft(q) ? q.w : 0), 0);
  const factor = Math.max(0.05, (share + o.width - total) / share);
  // Когда двери шире самого проёма или окнам рядом остаётся щель, сжимаются все секции поровну.
  const narrow = factor < 1 && list.some((q) => soft(q) && q.w * factor < SECTION_LIMITS.w[0]);
  const all = narrow || share + o.width - total < share * 0.05 ? o.width / total : 0;
  let x = -o.width / 2;
  return list.map((q, index) => {
    const w = all ? q.w * all : soft(q) ? q.w * factor : q.w;
    const from = x;
    x += w;
    return { open: "fix", foot: 0, low: 0, fill: "panel", top: 0, vent: false, door: false, ...q, w, index, from, to: x };
  });
}
export const spanOf = (o) => o.sill + o.height;
/** Соседние секции с одинаковым низом стоят в одной раме. */
export function runsOf(o) {
  const runs = [];
  for (const s of sectionsOf(o)) {
    const last = runs.at(-1);
    if (last && Math.abs(last.foot - s.foot) < 0.002) {
      last.sections.push(s);
      last.to = s.to;
    } else runs.push({ from: s.from, to: s.to, foot: s.foot, sections: [s] });
  }
  return runs;
}
/** Отверстия в стене: у блока под окном остаётся простенок. */
export const cutouts = (o) => (isBlock(o)
  ? runsOf(o).map((r) => ({ ...o, at: o.at + (r.from + r.to) / 2, width: round(r.to - r.from, 5), sill: r.foot, height: spanOf(o) - r.foot })) : [o]);
/** Проходы: двери целиком или дверные секции блока. */
export const passagesOf = (o) => (isBlock(o) ? sectionsOf(o).filter((s) => s.door).map((s) => ({ ...o, at: o.at + (s.from + s.to) / 2, width: s.w, sill: 0, height: spanOf(o) })) : [o]);
export const hasDoor = (o) => o.kind === "door" || (isBlock(o) && sectionsOf(o).some((s) => s.door));

/** Секторы открывания дверных секций. inside: 1 или −1 — с какой стороны комната. */
export function blockSweeps(o, inside) {
  const { along, across } = frame(o);
  return sectionsOf(o).filter((s) => s.door && !["fix", "slide", "tilt", "top"].includes(s.open)).map((s) => {
    const left = s.open.endsWith("left");
    // Левый край, если смотреть из комнаты: при inside = 1 он в начале отрезка.
    const hinge = left === inside > 0 ? s.from : s.to;
    const way = hinge === s.from ? 1 : -1;
    const swing = o.fit?.outward ? -inside : inside;
    const [x, y] = pointAt(o, o.at + hinge);
    const leaf = s.w - 0.06;
    const points = [[x, y]];
    for (let i = 0; i <= 16; i++) {
      const t = (i * Math.PI) / 32;
      const [a, b] = [way * leaf * Math.cos(t), swing * leaf * Math.sin(t)];
      points.push([x + along[0] * a + across[0] * b, y + along[1] * a + across[1] * b]);
    }
    return points;
  });
}

export function sectionsValid(list) {
  return Array.isArray(list) && list.length > 0 && list.length <= MAX_SECTIONS && list.every((s) => s && typeof s === "object" && Object.keys(s).every((k) => KEYS.has(k)) &&
    finite(s.w) && s.w >= SECTION_LIMITS.w[0] && s.w <= SECTION_LIMITS.w[1] && ["foot", "low", "top"].every((k) => s[k] === undefined || (finite(s[k]) && s[k] >= 0 && s[k] <= SECTION_LIMITS[k][1])) &&
    ["door", "vent"].every((k) => s[k] === undefined || typeof s[k] === "boolean") && (s.open === undefined || BLOCK_SASHES.some(([k]) => k === s.open)) &&
    (s.fill === undefined || ["panel", "glass"].includes(s.fill)) && !(s.door && s.foot));
}
/** Подгоняет секции под ширину проёма и записывает итоговые размеры. */
export const arrange = (sections, width) => sectionsOf({ sections, width }).map(({ w }, i) => ({ ...sections[i], w: round(w, 4) }));
/** Что мешает собрать блок. @returns {string[]} */
export function blockWarnings(o) {
  const notes = [];
  for (const s of sectionsOf(o)) {
    const name = `Секция ${s.index + 1}`;
    const glass = spanOf(o) - s.foot;
    if (s.w < 0.3) notes.push(`${name} у́же 300 мм: рама займёт почти всё место`);
    if (s.door && s.w < 0.6) notes.push(`${name}: проход у́же 600 мм`);
    if (s.low + s.top > glass - 0.3) notes.push(`${name}: между панелью и фрамугой почти не остаётся стекла`);
    if (s.open !== "fix" && s.open !== "slide" && s.w > 1) notes.push(`${name}: распашная створка шире метра тяжёлая, её возможность подтверждает изготовитель`);
    if (s.door && s.open === "fix") notes.push(`${name}: дверь глухая и не открывается`);
  }
  return notes;
}
