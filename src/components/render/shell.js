/** Коробка квартиры: полы, потолки, грани стен с отделкой, плинтусы и карнизы. Всё в метрах, развёртка начинается от угла комнаты. */
import { wallFaces } from "../../services/faces.js";
import { outline } from "../../services/geometry.js";
import { frame, pointAt } from "../../services/lines.js";
import { triangulate } from "../../services/polygon.js";
import { onWallLine, placeOn, solidSpans, wallCorners, wallJoints, wallThickness } from "../../services/walls.js";
import { Kit } from "./kit.js";
import { Quads } from "./quads.js";

export const CUT_HEIGHT = 0.13;
const LAP = 0.002;

/** Горизонтальная поверхность по контуру помещений зоны. up — вверх или вниз; развёртка от угла комнаты. */
export function flat(rooms, y, up, origin) {
  const q = new Quads();
  for (const room of rooms)
    for (const triangle of triangulate(outline(room)))
      q.add(triangle.map(([x, z]) => [x, y, z]), [0, up ? 1 : -1, 0], triangle.map(([x, z]) => [x - origin[0], z - origin[1]]));
  return q.geometry();
}

/** Участки грани по вертикали: сплошные места, под окном и над проёмом. */
function pieces(wall, openings, height) {
  const holes = openings.filter((o) => onWallLine(o, wall) && o.sill < height);
  const list = solidSpans(wall, holes).map(([a, b]) => [a, b, 0, height]);
  for (const o of holes) {
    const at = placeOn(wall, o);
    const [a, b] = [Math.max(wall.start, at - o.width / 2), Math.min(wall.end, at + o.width / 2)];
    if (b <= a) continue;
    if (o.sill > 0.001) list.push([a, b, 0, o.sill]);
    if (o.sill + o.height < height - 0.001) list.push([a, b, o.sill + o.height, height]);
  }
  return { list, holes };
}

/**
 * Стена высотой height. @returns {{faces: {"-1", "1"}, body}} грани сторон и нейтральное тело: верх, торцы, откосы.
 * origins — откуда отсчитывать рисунок на каждой стороне.
 */
export function wallGeometry(wall, openings, settings, height, origins) {
  const t = wallThickness(wall, settings) / 2;
  const { across, along } = frame(wall);
  const faces = { "-1": new Quads(), 1: new Quads() };
  const body = new Quads();
  const at = (s, y, z) => {
    const [x, d] = pointAt(wall, s, z);
    return [x, y, d];
  };
  const { list, holes } = pieces(wall, openings, height);
  for (const [a, b, low, high] of list) {
    // Нахлёст в миллиметр закрывает щели, которые иначе видны на стыках кусков стены.
    const [l, r] = [a - LAP / 2, b + LAP / 2];
    for (const side of [-1, 1]) {
      const from = origins?.[side] ?? wall.start;
      faces[side].add(
        [at(l, low, side * t), at(r, low, side * t), at(r, high, side * t), at(l, high, side * t)],
        [across[0] * side, 0, across[1] * side],
        [[l - from, low], [r - from, low], [r - from, high], [l - from, high]].map(([u, v]) => [side > 0 ? u : -u, v]),
      );
    }
    if (high === height)
      body.add([at(l, high, -t), at(r, high, -t), at(r, high, t), at(l, high, t)], [0, 1, 0], [[l, -t], [r, -t], [r, t], [l, t]]);
  }
  for (const end of [wall.start, wall.end]) {
    const sign = end === wall.start ? -1 : 1;
    // Торец чуть уже стены: на стыке с соседним участком он не должен просвечивать полоской.
    const i = t - LAP;
    body.add(
      [at(end + sign * LAP, 0, -i), at(end + sign * LAP, 0, i), at(end + sign * LAP, height - LAP, i), at(end + sign * LAP, height - LAP, -i)],
      [along[0] * sign, 0, along[1] * sign],
      [[-t, 0], [t, 0], [t, height], [-t, height]],
    );
  }
  for (const o of holes) {
    const middle = placeOn(wall, o);
    const [low, high] = [o.sill, Math.min(height, o.sill + o.height)];
    for (const sign of [-1, 1]) {
      const s = middle + (sign * o.width) / 2;
      body.add([at(s, low, -t), at(s, low, t), at(s, high, t), at(s, high, -t)], [-along[0] * sign, 0, -along[1] * sign], [[-t, low], [t, low], [t, high], [-t, high]]);
    }
    const [a, b] = [middle - o.width / 2, middle + o.width / 2];
    if (o.sill > 0.001)
      body.add([at(a, low, -t), at(b, low, -t), at(b, low, t), at(a, low, t)], [0, 1, 0], [[a, -t], [b, -t], [b, t], [a, t]]);
    if (o.sill + o.height < height - 0.001)
      body.add([at(a, high, -t), at(b, high, -t), at(b, high, t), at(a, high, t)], [0, -1, 0], [[a, -t], [b, -t], [b, t], [a, t]]);
  }
  return { faces: { "-1": faces[-1].geometry(), 1: faces[1].geometry() }, body: body.geometry() };
}

/** Заполнение углов: столбики на стыках стен. */
export function cornerPosts(walls, settings, heightOf) {
  const k = new Kit();
  const top = (joined) => Math.max(...joined.map(heightOf));
  for (const c of wallCorners(walls, settings)) k.box("post", [c.x, 0, c.y], [c.w - 0.001, top(c.walls) - 0.0008, c.d - 0.001], 0.0002, { steps: 1 });
  for (const j of wallJoints(walls, settings)) k.cyl("post", [j.x, 0, j.y], j.radius, top(j.walls) - 0.0008, { sides: 28, bevel: 0.0002 });
  return k.count ? k.finish().still.get("post") : null;
}

const PLINTH = { low: [0.06, 0.012], mid: [0.08, 0.016], high: [0.12, 0.018], none: null };
export const PLINTHS = Object.freeze([["mid", "Плинтус 80 мм"], ["low", "Плинтус 60 мм"], ["high", "Плинтус 120 мм"], ["none", "Без плинтуса"]]);
export const CORNICES = Object.freeze([
  ["none", "Без карниза"],
  ["cove", "Галтель 60 мм"],
  ["step", "Ступенчатый 100 мм"],
  ["shadow", "Теневой зазор"],
  ["light", "Карниз с подсветкой"],
]);

/** Плинтус вдоль видимых участков грани с разрывами у дверей и карниз под потолком. */
export function trims(face, room, settings, casing = 0.052) {
  const { wall, side } = face;
  const t = wallThickness(wall, settings) / 2;
  const k = new Kit();
  const { radians } = frame(wall);
  const [ox, oz] = pointAt(wall, 0, side * t);
  k.at(
    [ox, 0, oz],
    () => {
      const size = PLINTH[room.plinth ?? "mid"];
      const doors = face.openings.filter((o) => o.sill < 0.05).map((o) => [o.at - o.width / 2 - casing, o.at + o.width / 2 + casing]);
      const spans = face.spans.flatMap((span) =>
        doors.reduce(
          (parts, [a, b]) =>
            parts
              .flatMap(([l, r]) => [[l, Math.min(r, a)], [Math.max(l, b), r]])
              .filter(([l, r]) => r - l > 0.01),
          [span],
        ),
      );
      if (size)
        for (const [a, b] of spans) {
          const [h, d] = size;
          k.box("plinth", [(a + b) / 2, 0, (side * d) / 2], [b - a, h, d], 0.004, { steps: 3, grain: "x" });
        }
      const H = settings.wallHeight;
      for (const [a, b] of face.spans) {
        const [m, l] = [(a + b) / 2, b - a];
        if (room.cornice === "cove")
          k.sheet(
            "cornice",
            [m, H, 0],
            (u, v) => {
              const q = (u * Math.PI) / 2;
              return [(v - 0.5) * l, -0.06 * (1 - Math.sin(q)), side * 0.06 * (1 - Math.cos(q))];
            },
            10,
            1,
            [0.1, l],
          );
        else if (room.cornice === "step")
          for (const [h, d] of [[0.1, 0.02], [0.065, 0.045], [0.03, 0.08]])
            k.box("cornice", [m, H - h, (side * d) / 2], [l, h, d], 0.006, { steps: 3 });
        else if (room.cornice === "shadow") k.box("dark", [m, H - 0.012, side * 0.006], [l, 0.012, 0.012], 0.0004);
        else if (room.cornice === "light") {
          k.box("cornice", [m, H - 0.1, side * 0.05], [l, 0.02, 0.1], 0.003);
          k.box("cornice", [m, H - 0.1, side * 0.094], [l, 0.05, 0.012], 0.003);
          k.box("glow", [m, H - 0.079, side * 0.07], [l, 0.006, 0.02], 0.001);
        }
      }
    },
    { ry: (-radians * 180) / Math.PI },
  );
  return k.count ? k.finish().still : new Map();
}
export { wallFaces };
