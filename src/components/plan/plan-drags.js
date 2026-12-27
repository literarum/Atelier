/**
 * Перетаскивания на плане. Каждая функция возвращает {move(world, pointer), end()}:
 * move меняет предварительное состояние хранилища, end завершает правку.
 */
import { fmt, round } from "../../core/utils.js";
import { groupBounds } from "../../services/arrange.js";
import { corners, footprint } from "../../services/geometry.js";
import { endpoints, middleOf, pointAt, project } from "../../services/lines.js";
import { checkOpening } from "../../services/openings.js";
import { boxOf } from "../../services/polygon.js";
import { moveVertex, moveWall } from "../../services/reshape.js";
import { clearances, snapBox } from "../../services/snapping.js";
import { pointCandidate } from "../../services/utilities.js";
import { allWalls, wallBox, wallThickness } from "../../services/walls.js";
import { setWallEnds } from "../../services/editing.js";
import { structureMode } from "../../data/structures.js";
import { structureAt } from "../../services/structures.js";

const MAGNET_PX = 9;
const finish = (view) => () => {
  view.clearHints();
  const { error } = view.store.finishPreview();
  if (error) view.actions.notify(error);
};

/** Конструкция растёт вслед за указателем. */
export function structureDrag(view, from) {
  const start = view.snapPoint(from);
  const place = (world) => {
    const type = view.variant[view.tool];
    const mode = structureMode(view.tool, type);
    let end = view.snapPoint(world);
    if (mode === "line") [end.x, end.y] = straighten([start.x, start.y], [end.x, end.y]);
    else if (mode === "point") end = null;
    const o = structureAt(type, mode, mode === "point" ? world : start, end, view.store.data);
    view.ghost = o;
    view.message = { text: mode === "line" ? `${fmt(o.w)} м` : `${fmt(o.w)} × ${fmt(o.d)} м`, x: o.x, y: o.y, calm: true };
    view.requestDraw();
  };
  return { move: place, end: () => view.actions.placeStructure(view.takeGhost()) };
}

export function panDrag(view) {
  const { ox, oy } = view.camera;
  return {
    move(_, p) {
      Object.assign(view.camera, { ox: ox + p.dx, oy: oy + p.dy });
      view.userMoved = true;
      view.requestDraw();
    },
    end() {},
  };
}

/** Один предмет или вся группа: к стенам и соседям — вплотную, иначе по сетке. */
export function objectDrag(view, objects, from) {
  const data = view.store.data;
  const moving = objects.filter((o) => !o.locked);
  const ignored = new Set(objects.map((o) => o.id));
  const start = moving.length === 1 ? footprint(moving[0]) : groupBounds(moving);
  const [anchor] = moving;
  return {
    move(world, p) {
      let [dx, dy] = [world.x - from.x, world.y - from.y];
      if (data.settings.snap && !p.alt) {
        const found = snapBox({ ...start, x: start.x + dx, y: start.y + dy }, data, ignored, Math.min(0.12, MAGNET_PX / view.camera.scale));
        dx = found.dx === undefined ? view.snap(anchor.x + dx) - anchor.x : dx + found.dx;
        dy = found.dy === undefined ? view.snap(anchor.y + dy) - anchor.y : dy + found.dy;
        view.guides = found.guides;
      }
      const place = new Map(moving.map((o) => [o.id, { ...o, x: round(o.x + dx), y: round(o.y + dy) }]));
      view.distances = clearances({ ...start, x: start.x + dx, y: start.y + dy }, data, ignored);
      view.store.previewProject({ ...data, objects: data.objects.map((o) => place.get(o.id) ?? o) });
    },
    end: finish(view),
  };
}

export function openingDrag(view, item, from) {
  const { along: grabbed } = project(item, from.x, from.y);
  const { data } = view.store;
  const walls = allWalls(data);
  return {
    move(world) {
      const at = view.snap(item.at + project(item, world.x, world.y).along - grabbed);
      if (checkOpening({ ...item, at }, walls, data.openings)) return;
      const wall = walls.find((w) => Math.abs(project(w, ...pointAt(item, at)).across) < 0.01 && w.axis === item.axis && at > w.start && at < w.end);
      const gap = (a, b) => {
        const [[x1, y1], [x2, y2]] = [pointAt(item, a), pointAt(item, b)];
        return { x1, y1, x2, y2, distance: Math.abs(b - a) };
      };
      view.distances = wall && item.axis !== "s" ? [gap(wall.start, at - item.width / 2), gap(at + item.width / 2, wall.end)] : [];
      view.store.preview("opening", item.id, { at, confidence: "estimated", measurementDate: undefined });
    },
    end: finish(view),
  };
}

export function pointDrag(view, item) {
  const { data } = view.store;
  return {
    move(world) {
      const { point } = pointCandidate(item.kind, world.x, world.y, data);
      if (point) view.store.preview("point", item.id, { x: point.x, y: point.y, rotation: point.rotation });
    },
    end: finish(view),
  };
}

/** Метка замечания ставится где угодно, без привязки к сетке. */
export const commentDrag = (view, item) => ({
  move: ({ x, y }) => view.store.preview("comment", item.id, { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 }),
  end: finish(view),
});

/** Стена едет поперёк себя. Недопустимое положение не применяется, причина видна рядом с курсором. */
export function wallDrag(view, wall, from) {
  const data = view.store.data;
  const grabbed = project(wall, from.x, from.y).across;
  const sign = wall.axis === "v" ? -1 : 1;
  const others = allWalls(data).filter((w) => w.axis === wall.axis && wall.axis !== "s" && Math.abs(w.coord - wall.coord) > 0.001).map((w) => w.coord);
  let delta = 0;
  return {
    move(world, p) {
      let shift = project(wall, world.x, world.y).across - grabbed;
      if (data.settings.snap && !p.alt) {
        const target = wall.axis === "s" ? shift : wall.coord + shift * sign;
        const near = others.find((c) => Math.abs(c - target) < MAGNET_PX / view.camera.scale);
        shift = wall.axis === "s" ? view.snap(shift) : ((near ?? view.snap(target)) - wall.coord) * sign;
      }
      if (Math.abs(shift - delta) < 1e-6 && view.store.previewBase) return;
      try {
        const next = moveWall(data, wall, shift);
        delta = shift;
        view.message = null;
        view.store.previewProject(next);
        view.distances = wallDistances(next, { ...wall, coord: wall.axis === "s" ? wall.coord + shift : wall.coord + shift * sign });
        view.requestDraw();
      } catch (error) {
        view.message = { text: error.message === "Комнаты пересекаются" ? "Стена заденет соседнее помещение" : error.message, x: world.x, y: world.y - 18 / view.camera.scale };
        view.requestDraw();
      }
    },
    end() {
      const middle = pointAt(wall, middleOf(wall), delta);
      finish(view)();
      // Идентификатор стены зависит от её места, поэтому выделение нужно найти заново.
      const moved = allWalls(view.store.data).find((w) => {
        const { along, across } = project(w, ...middle);
        return w.axis === wall.axis && Math.abs(across) < 0.01 && along > w.start && along < w.end;
      });
      view.actions.select(moved ? { kind: "wall", id: moved.id } : null, { quiet: true });
    },
  };
}
/** Расстояния в чистоте от сдвигаемой стены до следующих по обе стороны. */
function wallDistances(data, wall) {
  if (wall.axis === "s") return [];
  const probe = wallBox(wall, middleOf(wall) - 0.01, middleOf(wall) + 0.01, wallThickness(wall, data.settings));
  const axis = wall.axis === "h" ? "y1" : "x1";
  return clearances(boxOf(corners(probe)), { ...data, objects: [] }, new Set())
    .filter((d) => (axis === "y1" ? d.y1 !== d.y2 : d.x1 !== d.x2));
}

export function wallEndDrag(view, wall, index) {
  const data = view.store.data;
  return {
    move(world) {
      const point = view.snapPoint(world);
      const ends = endpoints(wall);
      const other = ends[1 - index];
      if (Math.hypot(point.x - other[0], point.y - other[1]) < 0.1) return;
      ends[index] = straighten(other, [point.x, point.y]);
      const walls = data.walls.map((w) => {
        if (w.id !== wall.id) return w;
        const next = { ...w };
        setWallEnds(next, ends);
        return next;
      });
      view.store.previewProject({ ...data, walls });
    },
    end: finish(view),
  };
}
/** Почти горизонтальный или вертикальный отрезок выравнивается: промах в пару градусов случаен. */
export function straighten([ax, ay], [bx, by]) {
  const [dx, dy] = [Math.abs(bx - ax), Math.abs(by - ay)];
  if (dy < dx * 0.05) return [bx, ay];
  return dx < dy * 0.05 ? [ax, by] : [bx, by];
}

export function vertexDrag(view, room, index) {
  const data = view.store.data;
  return {
    move(world) {
      const point = view.snapPoint(world);
      try {
        view.store.previewProject(moveVertex(data, room.id, index, [point.x, point.y]));
        view.message = null;
      } catch (error) {
        view.message = { text: error.message, x: world.x, y: world.y - 18 / view.camera.scale };
        view.requestDraw();
      }
    },
    end: finish(view),
  };
}

export function rotateDrag(view, item) {
  return {
    move(world, p) {
      const degrees = (Math.atan2(world.x - item.x, item.y - world.y) * 180) / Math.PI;
      const step = p.shift ? 1 : 15;
      const rotation = ((Math.round(degrees / step) * step) % 360 + 360) % 360;
      view.message = { text: `${rotation}°`, x: world.x, y: world.y - 18 / view.camera.scale };
      view.store.preview("object", item.id, { rotation });
    },
    end: finish(view),
  };
}

export function marqueeDrag(view, from) {
  return {
    move(world) {
      view.marquee = { x1: from.x, y1: from.y, x2: world.x, y2: world.y };
      view.requestDraw();
    },
    end() {
      const m = view.marquee;
      view.clearHints();
      if (!m) return;
      const [x, y] = [Math.min(m.x1, m.x2), Math.min(m.y1, m.y2)];
      const inside = view.store.data.objects.filter((o) => {
        const b = footprint(o);
        return b.x >= x && b.y >= y && b.x + b.w <= Math.max(m.x1, m.x2) && b.y + b.d <= Math.max(m.y1, m.y2);
      });
      view.actions.selectMany(inside.map((o) => o.id), { add: true });
    },
  };
}

export function underlayDrag(view, from) {
  const data = view.store.data;
  const { x, y } = data.underlay;
  return {
    move(world) {
      view.store.previewProject({ ...data, underlay: { ...data.underlay, x: round(x + world.x - from.x, 6), y: round(y + world.y - from.y, 6) } });
    },
    end: finish(view),
  };
}
