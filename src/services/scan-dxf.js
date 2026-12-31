/** Чертёж DXF из программ-сканеров: берутся прямые линии стен, а размеры, подписи и мебель пропускаются. */
const UNITS = { 1: 0.0254, 2: 0.3048, 4: 0.001, 5: 0.01, 6: 1, 10: 0.9144, 14: 0.1 };
const SKIP = /dim|text|label|furn|hatch|note|title|frame|symbol|размер|мебел|текст|подпис|рамк|штрих/i;
const WALLS = /wall|стен|room|помещ|floor|contour|контур/i;
const MAX = 2500;

export function parseDxf(text) {
  const drawing = readDxf(text);
  if (!drawing) return null;
  const useful = lineWork(drawing.items).filter(({ layer, line }) => !SKIP.test(layer) && line.flat().every(Number.isFinite));
  const walls = useful.filter(({ layer }) => WALLS.test(layer));
  // Если слой стен назван понятно, остальное (двери, техника) только мешает.
  const chosen = (walls.length >= 3 ? walls : useful).map(({ line }) => line);
  if (!chosen.length) return null;
  if (chosen.length > MAX) throw Error(`В чертеже слишком много линий (${chosen.length}): оставьте в файле только стены`);
  const scale = UNITS[drawing.unit] ?? guessScale(chosen);
  // В DXF ось Y смотрит вверх, на плане — вниз.
  const segments = chosen.map((line) => line.map(([x, y]) => [x * scale, -y * scale])).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.02);
  return { source: "DXF", segments };
}
/** Единицы в файле не указаны: миллиметры, сантиметры или метры понятны по размеру чертежа. */
function guessScale(lines) {
  const xs = lines.flat().map((p) => p[0]);
  const size = Math.max(...xs) - Math.min(...xs);
  return size > 1000 ? 0.001 : size > 80 ? 0.01 : 1;
}
/** Файл — пары «код, значение». Нужен раздел ENTITIES и единицы из заголовка. */
function readDxf(text) {
  const lines = text.split(/\r\n|\r|\n/);
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i += 2) pairs.push([Number(lines[i]), lines[i + 1].trim()]);
  const header = pairs.findIndex(([code, value]) => code === 9 && value === "$INSUNITS");
  const unit = header >= 0 ? Number(pairs[header + 1]?.[1]) : 0;
  const start = pairs.findIndex(([code, value], i) => code === 2 && value === "ENTITIES" && pairs[i - 1]?.[1] === "SECTION");
  if (start < 0) return null;

  const items = [];
  for (let i = start + 1; i < pairs.length; i++) {
    const [code, value] = pairs[i];
    if (code === 0) {
      if (value === "ENDSEC") break;
      items.push({ type: value, codes: [] });
    } else items.at(-1)?.codes.push(pairs[i]);
  }
  return { unit, items };
}
/** Отрезки и ломаные всех видов. */
function lineWork(items) {
  const found = [];
  let chain = null;
  const close = () => {
    if (chain) found.push(...links(chain.points, chain.closed, chain.layer));
    chain = null;
  };
  for (const { type, codes } of items) {
    const get = (code) => codes.find(([c]) => c === code)?.[1];
    const number = (code) => Number(get(code) ?? 0);
    const layer = get(8) ?? "";
    if (type === "LINE") found.push({ layer, line: [[number(10), number(20)], [number(11), number(21)]] });
    else if (type === "LWPOLYLINE") {
      const xs = codes.filter(([c]) => c === 10).map(([, v]) => Number(v));
      const ys = codes.filter(([c]) => c === 20).map(([, v]) => Number(v));
      found.push(...links(xs.map((x, i) => [x, ys[i]]), Boolean(number(70) & 1), layer));
    } else if (type === "POLYLINE") {
      close();
      chain = { points: [], closed: Boolean(number(70) & 1), layer };
    } else if (type === "VERTEX") chain?.points.push([number(10), number(20)]);
    else if (type === "SEQEND") close();
  }
  close();
  return found;
}
const links = (points, closed, layer) => points.flatMap((p, i) => (i + 1 < points.length || closed ? [{ layer, line: [p, points[(i + 1) % points.length]] }] : []));
