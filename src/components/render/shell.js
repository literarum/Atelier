/** Коробка квартиры: полы, потолки, грани стен с отделкой, плинтусы и карнизы. Всё в метрах, развёртка начинается от угла комнаты. */
import { wallFaces } from "../../services/faces.js";
import { outline } from "../../services/geometry.js";
import { frame, pointAt, project } from "../../services/lines.js";
import { triangulate } from "../../services/polygon.js";
import { cutouts } from "../../services/sections.js";
import { onWallLine, placeOn, solidSpans, wallCorners, wallJoints, wallThickness } from "../../services/walls.js";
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

/** На одной прямой бывает несколько стен: чужой проём не должен оставлять откосы за краем этой. */
function reaches(wall, o) {
  const at = placeOn(wall, o);
  return at + o.width / 2 > wall.start && at - o.width / 2 < wall.end;
}
/** Участки грани по вертикали: сплошные места, под окном и над проёмом. */
function pieces(wall, openings, height) {
  const holes = openings.filter((o) => onWallLine(o, wall)).flatMap((o) => cutouts(o)).filter((o) => o.sill < height && reaches(wall, o));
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

/** Горизонтальная полоса во всю толщину стены: верх стены, низ или верх проёма. up — куда смотрит. */
const addLevel = (body, at, t, [a, b], y, up) => body.add([at(a, y, -t), at(b, y, -t), at(b, y, t), at(a, y, t)], [0, up, 0], [[a, -t], [b, -t], [b, t], [a, t]]);

/** Откосы проёма: два боковых, нижний и верхний. */
function addReveals(body, at, wall, o, height, t) {
  const { along } = frame(wall);
  const middle = placeOn(wall, o);
  const top = o.sill + o.height;
  const [low, high] = [o.sill, Math.min(height, top)];
  for (const sign of [-1, 1]) {
    const s = middle + (sign * o.width) / 2;
    if (s < wall.start || s > wall.end) continue;
    body.add([at(s, low, -t), at(s, low, t), at(s, high, t), at(s, high, -t)], [-along[0] * sign, 0, -along[1] * sign], [[-t, low], [t, low], [t, high], [-t, high]]);
  }
  const span = [Math.max(wall.start, middle - o.width / 2), Math.min(wall.end, middle + o.width / 2)];
  if (low > 0.001) addLevel(body, at, t, span, low, 1);
  if (top < height - 0.001) addLevel(body, at, t, span, high, -1);
}

/**
 * Стена высотой height. @returns {{faces: {"-1", "1"}, body}} грани сторон и нейтральное тело: верх, торцы, откосы.
 * origins — откуда отсчитывать рисунок на каждой стороне; reach — насколько грань заходит за угол; tips — открытые торцы, которые красятся как стена;
 * shut — торцы, закрытые продолжением стены: их не строят, иначе при косом взгляде они пробиваются сквозь отделку пунктиром.
 */
export function wallGeometry(wall, openings, settings, height, { origins, reach, tips, shut } = {}) {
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
    for (const side of [-1, 1]) {
      const [before, after] = reach?.[side] ?? [0, 0];
      const [l, r] = [a - (a === wall.start && before ? before : LAP / 2), b + (b === wall.end && after ? after : LAP / 2)];
      const from = origins?.[side] ?? wall.start;
      faces[side].add(
        [at(l, low, side * t), at(r, low, side * t), at(r, high, side * t), at(l, high, side * t)],
        [across[0] * side, 0, across[1] * side],
        [[l - from, low], [r - from, low], [r - from, high], [l - from, high]].map(([u, v]) => [side > 0 ? u : -u, v]),
      );
    }
    if (high === height) addLevel(body, at, t, [a, b], high, 1);
  }
  for (const end of [wall.start, wall.end]) {
    const sign = end === wall.start ? -1 : 1;
    if (shut?.[sign]) continue;
    // Торец чуть уже стены: на стыке с соседним участком он не должен просвечивать полоской.
    const open = tips?.[sign];
    const i = open ? t : t - LAP;
    (open ? faces[1] : body).add(
      [at(end + sign * LAP, 0, -i), at(end + sign * LAP, 0, i), at(end + sign * LAP, height - LAP, i), at(end + sign * LAP, height - LAP, -i)],
      [along[0] * sign, 0, along[1] * sign],
      [[-t, 0], [t, 0], [t, height], [-t, height]],
    );
  }
  for (const o of holes) addReveals(body, at, wall, o, height, t);
  return { faces: { "-1": faces[-1].geometry(), 1: faces[1].geometry() }, body: body.geometry() };
}

/**
 * Насколько наружная грань каждой стены доходит до края угла: так отделка огибает угол без шва и без чужого столбика.
 * @returns {Map} стена → { "-1": [у начала, у конца], 1: […] }
 */
export function cornerReach(walls, settings) {
  const map = new Map();
  for (const { x, y, walls: pair } of wallCorners(walls, settings)) {
    for (const [wall, other] of [pair, pair.toReversed()]) {
      const { across } = frame(wall);
      const [mx, my] = pointAt(other, (other.start + other.end) / 2);
      const outer = across[0] * (mx - x) + across[1] * (my - y) > 0 ? -1 : 1;
      const atStart = Math.hypot(...pointAt(wall, wall.start).map((v, i) => v - [x, y][i])) < 0.03;
      const own = map.get(wall) ?? { "-1": [0, 0], 1: [0, 0] };
      own[outer][atStart ? 0 : 1] = wallThickness(other, settings) / 2;
      map.set(wall, own);
    }
  }
  return map;
}
/** Концы перегородок, к которым ничего не примыкает: ключ −1 — начало, 1 — конец. */
export function openTips(walls, wall) {
  const free = (at) => {
    const [x, y] = pointAt(wall, at);
    return !walls.some((w) => {
      if (w === wall) return false;
      const { along, across } = project(w, x, y);
      return Math.abs(across) < 0.12 && along > w.start - 0.03 && along < w.end + 0.03;
    });
  };
  return { "-1": free(wall.start), 1: free(wall.end) };
}

/** Концы, которых не видно: та же стена идёт дальше и не ниже или угол закрыт столбиком и гранью. @param heights Map стена → высота @param reach заход граней за угол */
export function shutEnds(heights, wall, settings, reach = { "-1": [0, 0], 1: [0, 0] }) {
  const next = (sign) => [...heights].some(([w, high]) => w !== wall && w.axis === wall.axis && w.axis !== "s" && Math.abs(w.coord - wall.coord) < 0.001 && high >= heights.get(wall) &&
    Math.abs(sign < 0 ? w.end - wall.start : w.start - wall.end) < 0.001 && wallThickness(w, settings) === wallThickness(wall, settings));
  const corner = (k) => reach[-1][k] > 0 || reach[1][k] > 0;
  return { "-1": corner(0) || next(-1), 1: corner(1) || next(1) };
}

/** Заполнение углов: столбики на стыках стен. Прячутся за отделкой, поэтому боковины у них есть только выше самой низкой из стен. @param whole боковины до пола: для тени */
export function cornerPosts(walls, settings, heightOf, whole = false) {
  const q = new Quads();
  const top = (joined) => Math.max(...joined.map(heightOf)) - 0.0008;
  const post = (outline, h, from = 0) => {
    const n = outline.length;
    outline.forEach(([x, z], i) => {
      if (h - from < 0.01) return;
      const [u, v] = outline[(i + 1) % n];
      const length = Math.hypot(u - x, v - z);
      q.add([[x, from, z], [u, from, v], [u, h, v], [x, h, z]], [(v - z) / length, 0, (x - u) / length], [[0, from], [length, from], [length, h], [0, h]]);
    });
    for (let i = 1; i < n - 1; i++) q.add([outline[0], outline[i], outline[i + 1]].map(([x, z]) => [x, h, z]), [0, 1, 0], [outline[0], outline[i], outline[i + 1]]);
  };
  for (const { x, y, w, d, walls: joined } of wallCorners(walls, settings)) {
    const [a, b] = [w / 2 - 0.002, d / 2 - 0.002];
    post([[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]], top(joined), whole ? 0 : Math.min(...joined.map(heightOf)) - LAP);
  }
  for (const { x, y, radius, walls: joined } of wallJoints(walls, settings))
    post(Array.from({ length: 24 }, (_, i) => [x + Math.cos((i * Math.PI) / 12) * radius, y + Math.sin((i * Math.PI) / 12) * radius]), top(joined));
  return q.index.length ? q.geometry() : null;
}

export { wallFaces };
