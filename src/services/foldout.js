/** Раскладные диваны: механизм, спальное место и сколько места он займёт в комнате. */
import { round } from "../core/utils.js";
import { modelOf } from "./furnish.js";

/** Как работает каждый механизм. */
const FOLD_NOTES = Object.freeze({
  euro: "Сиденье выкатывается вперёд, спинка ложится на освободившееся место.", book: "Сиденье поднимается до щелчка и опускается вместе со спинкой. Сзади нужен запас.",
  click: "Как «книжка», но с промежуточным положением полулёжа и откидными подлокотниками.", accordion: "Сиденье тянут вперёд, спинка из двух частей раскладывается гармошкой.",
  dolphin: "Блок из-под сиденья выдвигают за петлю и поднимают вровень.", telescope: "Нижняя часть выезжает на роликах, на её место поднимается вторая подушка.",
  puma: "Сиденье «шагает» вперёд по дуге, вторая секция сама поднимается следом. Пол не царапает.", panto: "«Еврокнижка» без роликов: сиденье переносится по дуге над полом.",
  cot: "Подушки снимают, из короба в три сложения раскладывается каркас с тонким матрасом.",
});

/** Опора не длиннее, чем позволяет высота сиденья: над ней ещё рама и подушка. */
export function legOf(p) {
  const seat = p.seat ?? 0.42;
  // Механизм укладывает спинку под уровень сиденья, поэтому под ней нужен ещё и запас.
  const under = p.fold && p.fold !== "none" ? Math.max(0.25, backOf(p) + 0.06) : 0.25;
  return Math.min(p.leg ?? 0.12, Math.max(0.02, seat - under));
}
/** Толщина спинки: у раскладного дивана не больше, чем поместится под сиденьем. */
const backOf = (p) => (p.fold && p.fold !== "none" ? Math.min(p.backD ?? 0.2, (p.seat ?? 0.42) - 0.1) : (p.backD ?? 0.2));
/** Размеры деталей прямого дивана, pad — толщина подушки сиденья; их использует и модель, и расчёт места. */
export function sofaFrame({ w, d, h }, p) {
  const armW = p.arm === "none" ? 0 : (p.armW ?? { slim: 0.09, box: 0.16, soft: 0.2, roll: 0.2, pillow: 0.24 }[p.arm ?? "box"]);
  const seat = p.seat ?? 0.42;
  const backD = backOf(p);
  const leg = legOf(p);
  return { leg, pad: Math.max(0.1, Math.min(0.17, seat - 0.23)), armW, seat, backD, armH: p.armH ?? 0.6, inner: w - armW * 2, rise: h - seat, seatD: d - backD, deck: Math.max(0.08, seat - leg - 0.17) };
}
/** Насколько разложенный диван выходит вперёд и назад и какое спальное место даёт. */
function reach(o, p) {
  const { inner, rise, seatD, backD } = sofaFrame(o, p);
  const falls = { front: rise - backD, bed: rise + seatD };
  const leans = { back: rise - backD, bed: rise + seatD };
  const doubles = { front: seatD, bed: seatD * 2 };
  const cot = (seatD - 0.06) * 3;
  const own = {
    euro: falls, panto: falls, book: leans, click: { ...leans, side: 0.2 }, accordion: { front: rise * 2 - backD, bed: rise * 2 + seatD, along: true },
    dolphin: doubles, telescope: doubles, puma: doubles, cot: { front: cot - seatD, bed: cot, along: true },
  }[p.fold];
  return { front: 0, back: 0, side: 0, long: inner, ...own };
}
/** Глубина посадочной части углового дивана: одна для модели, плана и расчёта места. */
export const cornerSeat = ({ w, d, params }) => Math.min(params?.seatD ?? 0.95, w * 0.45, d * 0.65);
/** Угловой: раскладывается длинная часть, оттоманка остаётся на месте и продолжает спальное место. */
function cornerReach(o, p) {
  const seat = cornerSeat(o);
  const armW = p.armW ?? 0.16;
  const r = reach({ w: o.w - seat + armW, d: seat, h: o.h }, { ...p, armW });
  return { ...r, front: Math.max(0, r.front - (o.d - seat)), long: o.w - armW - (p.backD ?? 0.2) };
}
/** @returns {{fold, front, back, side, length, width, note} | null} спальное место: length — вдоль тела */
export function foldout(o) {
  const [name, p] = modelOf(o);
  if (!["sofa", "cornersofa"].includes(name) || !p.fold || p.fold === "none") return null;
  const r = name === "sofa" ? reach(o, p) : cornerReach(o, p);
  return { fold: p.fold, front: round(r.front, 3), back: round(r.back, 3), side: r.side, length: round(r.along ? r.bed : r.long, 2), width: round(r.along ? r.long : r.bed, 2), note: FOLD_NOTES[p.fold] };
}
/** Прямоугольник разложенного дивана в координатах квартиры. */
export function unfoldedBox(o) {
  const r = foldout(o);
  if (!r) return null;
  const a = (o.rotation * Math.PI) / 180;
  const shift = (r.front - r.back) / 2;
  return { x: o.x - Math.sin(a) * shift, y: o.y + Math.cos(a) * shift, w: o.w + r.side * 2, d: o.d + r.front + r.back, rotation: o.rotation };
}
