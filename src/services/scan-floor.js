/**
 * Недоснятые стены. В настоящих сканах контур стен часто разорван: проём в соседнюю комнату, мебель у стены, обход прерван.
 * Пол RoomPlan отдаёт замкнутым многоугольником, поэтому недостающие стороны берутся из него.
 */
import { sum } from "../core/utils.js";
import { edgesOf, signedArea } from "./polygon.js";
import { facesOf } from "./scan-faces.js";

/** Стена и сторона пола считаются одной линией при таком расстоянии, м. */
const NEAR = 0.12;
/** Короче этого разрыв закроют сами стены. */
const SHORT = 0.05;

const areaOf = (contours) => sum(contours, (p) => Math.abs(signedArea(p)));

/** Части отрезка [a, b], рядом с которыми не идёт ни один из отрезков lines. */
export function uncovered([a, b], lines, near = NEAR) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (length < 1e-6) return [];
  const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  const spans = lines.flatMap((line) => {
    const [p, q] = line.map(([x, y]) => ({ along: (x - a[0]) * ux + (y - a[1]) * uy, across: Math.abs((y - a[1]) * ux - (x - a[0]) * uy) }));
    return Math.max(p.across, q.across) > near ? [] : [[Math.min(p.along, q.along), Math.max(p.along, q.along)]];
  }).sort((p, q) => p[0] - q[0]);
  const left = [];
  let from = 0;
  for (const [low, high] of [...spans, [length, length]]) {
    if (Math.min(low, length) - from > SHORT) left.push([from, Math.min(low, length)]);
    from = Math.max(from, high);
  }
  return left.map((span) => span.map((t) => [a[0] + ux * t, a[1] + uy * t]));
}

/**
 * Варианты контуров от точного к приблизительному: стены, стены с недостающими сторонами пола, сам пол.
 * @param clean отбор пригодных контуров
 * @returns {{contours, open: number}[]} open — сколько сторон не отснято
 */
export function contourChoices(segments, floors, clean, options) {
  const { faces, gaps } = facesOf(segments, options);
  const walls = { contours: clean(faces), gaps, open: 0 };
  if (!floors.length) return [walls];
  const total = areaOf(floors);
  const full = ({ contours }) => Math.abs(areaOf(contours) / total - 1) < 0.08;
  const missing = floors.flatMap((f) => edgesOf(f).flatMap((edge) => uncovered(edge, segments)));
  const open = missing.filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.3).length;
  const joined = { contours: clean(facesOf([...segments, ...missing]).faces), gaps: [], open };
  return [...[walls, joined].filter(full), { contours: clean(floors), gaps: [], open }, walls];
}
