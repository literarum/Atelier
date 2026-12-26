/** Файлы мастерских для изготовителя: чертёж столешницы, её спецификация и деталировка шкафа. */
import { fmt, millimetres } from "../core/utils.js";
import { CUT_MAP, EDGE_PROFILES, SIDE_KINDS } from "../data/worktop-options.js";
import { SURFACE_MAP } from "../data/surfaces.js";
import { cutList } from "./cabinet.js";
import { dxfOf, svgOf } from "./cad.js";
import { csv } from "./schedule.js";
import { contour, cutRing, worktopBox, worktopReport } from "./worktop.js";

const LAYERS = Object.freeze({
  CONTOUR: { name: "Контур", color: "#1c2a2f", dxf: 7 }, CUTOUTS: { name: "Вырезы", color: "#a83a3a", dxf: 1 }, CENTRES: { name: "Оси вырезов", color: "#3f8b98", dxf: 4 }, DIMENSIONS: { name: "Размеры",
    color: "#5f7378", dxf: 2 },
});
const comma = (value, digits = 2) => value.toFixed(digits).replace(".", ",");
const nameOf = (options, key) => options.find(([k]) => k === key)?.[1] ?? "";

/** Чертёж столешницы: контур, вырезы, длины сторон, привязка вырезов к левому заднему углу. */
export function worktopDrawing(spec) {
  const items = [];
  const box = worktopBox(spec);
  const { ring } = contour(spec.points);
  items.push({ kind: "polyline", layer: "CONTOUR", points: ring, closed: true });
  const size = Math.max(0.018, Math.min(0.045, Math.max(box.w, box.d) / 50));
  const text = (x, y, value, rotation = 0) => items.push({ kind: "text", layer: "DIMENSIONS", x, y, value, size, rotation });
  spec.points.forEach((p, i) => {
    const q = spec.points[(i + 1) % spec.points.length];
    const length = Math.hypot(q.x - p.x, q.y - p.y);
    if (length < 0.01) return;
    let angle = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
    const [nx, ny] = [(q.y - p.y) / length, -(q.x - p.x) / length];
    if (angle > 90 || angle <= -90) angle += 180;
    const off = size * 1.4 + Math.max(0, p.bulge ?? 0);
    text((p.x + q.x) / 2 + nx * off, (p.y + q.y) / 2 + ny * off, `${millimetres(length)}${p.bulge ? `, прогиб ${millimetres(p.bulge)}` : ""}`, angle);
    if (p.r) text(p.x - nx * size, p.y - ny * size, `R${millimetres(p.r)}`);
  });
  for (const c of spec.cuts) {
    items.push({ kind: "polyline", layer: "CUTOUTS", points: cutRing(c), closed: true });
    const arm = Math.max(0.02, Math.min(c.w, c.d) * 0.2);
    items.push({ kind: "polyline", layer: "CENTRES", points: [[c.x - arm, c.y], [c.x + arm, c.y]], closed: false }, { kind: "polyline", layer: "CENTRES", points: [[c.x, c.y - arm], [c.x, c.y + arm]], closed: false });
    if (c.w > 0.1) text(c.x, c.y + size * 1.6, `${millimetres(c.w)} × ${millimetres(c.d)}, X ${millimetres(c.x - box.x)}, Y ${millimetres(c.y - box.y)}`);
  }
  return { items, box };
}
export function worktopSvg(spec, title) {
  const { items, box } = worktopDrawing(spec);
  return svgOf(items, LAYERS, box, { title, scale: 100, pad: 0.15, stroke: 0.003 });
}
export function worktopDxf(spec) {
  const { items, box } = worktopDrawing(spec);
  return dxfOf(items, LAYERS, box);
}
export function worktopCsv(spec, materialId, title) {
  const r = worktopReport(spec, materialId);
  return csv([
    [title], ["Материал", SURFACE_MAP.get(materialId)?.name ?? ""], ["Толщина мм", comma(spec.t * 1000, 0)], ["Кромка", nameOf(EDGE_PROFILES, spec.edge)],
    ["Габарит мм", `${millimetres(r.box.w)} × ${millimetres(r.box.d)}`], ["Площадь м²", comma(r.area)], ["Масса кг, примерно", comma(r.weight, 0)],
    ...SIDE_KINDS.filter(([key]) => r.lengths[key] > 0.001).map(([key, name]) => [`${name}, м`, comma(r.lengths[key])]),
    ["Сторона", "Длина мм", "Прогиб мм", "Обработка", "Радиус угла в начале мм"],
    ...spec.points.map((p, i) => {
      const q = spec.points[(i + 1) % spec.points.length];
      return [i + 1, millimetres(Math.hypot(q.x - p.x, q.y - p.y)), millimetres(p.bulge ?? 0), nameOf(SIDE_KINDS, p.side), millimetres(p.r ?? 0)];
    }),
    ["Вырез", "Ширина мм", "Глубина мм", "Центр X от левого края мм", "Центр Y от дальнего края мм", "Поворот °", "Радиус угла мм"],
    ...spec.cuts.map((c) => [CUT_MAP.get(c.kind).name, millimetres(c.w), millimetres(c.d), millimetres(c.x - r.box.x), millimetres(c.y - r.box.y), c.angle, millimetres(c.r)]),
  ]);
}

const PLATE = { chip: "ДСП", mdf: "МДФ", hdf: "ХДФ", top: "Столешница" };
export function cabinetCsv(build, size, title) {
  const { rows, hardware, area, edge, weight } = cutList(build, size);
  return csv([
    [title], ["Габарит Ш × Г × В мм", `${millimetres(size.w)} × ${millimetres(size.d)} × ${millimetres(size.h)}`],
    ["Деталь", "Плита", "Длина мм", "Ширина мм", "Толщина мм", "Количество", "Кромка мм"], ...rows.map((r) => [r.name, PLATE[r.material] ?? r.material, r.length, r.width, r.thick, r.count, r.edge]),
    ["Фурнитура", "Единица", "Количество"], ...hardware.map((p) => [p.name, p.unit, p.count]),
    ["Плита ДСП м²", comma(area.chip)], ["Плита МДФ м²", comma(area.mdf)], ["ХДФ м²", comma(area.hdf)], ["Кромка м", comma(edge, 1)], ["Масса кг, примерно", comma(weight, 0)],
  ]);
}
export const plateName = (key) => PLATE[key] ?? key;
export const metres = (value) => `${fmt(value)} м`;
