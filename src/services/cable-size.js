/**
 * Сечение кабеля и автомат линии. Условие одно: автомат должен отключить линию раньше, чем перегреется кабель,
 * поэтому номинал автомата не больше тока, который кабель выдерживает при выбранной прокладке.
 */
import { round } from "../core/utils.js";
import { AMPACITY, AREAS, BREAKERS, CABLES, LAYS, NEARBY } from "../data/electric-options.js";

const comma = (v) => String(v).replace(".", ",");
/** Длительный ток кабеля в этих условиях, А. */
export const capacity = (area, wiring) => round(AMPACITY[wiring.lay][AREAS.indexOf(area)] * NEARBY[wiring.near], 1);
export const cableName = (area) => `ВВГнг(А)-LS 3×${comma(area)}`;
/** Правка одной линии: мощность кВт, автомат А, сечение мм². Пустое поле значит «подобрать». */
export const overrideValid = (v) => Boolean(v) && typeof v === "object" && Object.entries(v).every(([k, n]) => (k === "kw" ? Number.isFinite(n) && n > 0 && n <= 20
  : k === "breaker" ? BREAKERS.includes(n) : k === "area" && AREAS.includes(n)));

/** @returns {{area, breaker, cable, article, holds, limit}} holds — сколько выдержит кабель, limit — предел розетки или светильника */
export function sizeLine(kind, amps, wiring, own = {}) {
  const usual = CABLES[kind];
  if (!usual.breaker) return { ...usual, holds: 0, limit: 0 };
  const breaker = own.breaker ?? BREAKERS.find((n) => n >= amps && n >= usual.breaker && n <= usual.top) ?? usual.top;
  const area = own.area ?? AREAS.find((a) => a >= usual.area && capacity(a, wiring) >= breaker) ?? AREAS.at(-1);
  return { area, breaker, cable: cableName(area), article: `e:cable${area * 10}`, holds: capacity(area, wiring), limit: usual.limit };
}
/** Что не так с линией: перегрузка, слишком тонкий кабель, слабая розетка, потери. */
export function lineFaults(l, wiring) {
  const list = [];
  const say = (text) => list.push(`${l.name}: ${text}`);
  if (l.amps > l.breaker) say(`ток ${comma(l.amps)} А больше автомата ${l.breaker} А. ${l.own ? "Нужен автомат больше или трёхфазное подключение." : "Разделите линию."}`);
  if (l.holds < l.breaker) {
    const fit = AREAS.find((a) => capacity(a, wiring) >= l.breaker);
    say(`кабель ${comma(l.area)} мм² ${LAYS.find(([key]) => key === wiring.lay)[2]} держит ${comma(l.holds)} А и перегреется раньше, чем сработает автомат ${l.breaker} А. ${fit
      ? `Нужно сечение ${comma(fit)} мм² или автомат слабее.` : "Нужен автомат слабее."}`);
  }
  if (l.breaker > l.limit) say(`автомат ${l.breaker} А не защитит ${l.kind === "power" ? "силовую розетку на 32 А: подключайте прибор через клеммы" : `розетки и выключатели на ${l.limit} А`}.`);
  if (l.drop > CABLES[l.kind].drop) say(`потери напряжения ${comma(l.drop)} % больше ${CABLES[l.kind].drop} %. Нужно сечение больше или трасса короче.`);
  return list;
}
