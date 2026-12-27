/** Масштаб на плане: ручки по краям выделенного и протяжка за них. */
import { fmt, round } from "../../core/utils.js";
import { groupBounds } from "../../services/arrange.js";
import { resized, resizeGroup, resizeRoomIn } from "../../services/scaling.js";
import { onPlan } from "../../services/worktop.js";

/** [слева направо, сверху вниз]: сначала углы, они важнее при попадании. */
const PLACES = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [1, 0], [0, 1], [-1, 0]];
const boxPoints = ({ x, y, w, d }) => PLACES.map(([a, b]) => ({ side: [a, b], x: x + (w * (1 + a)) / 2, y: y + (d * (1 + b)) / 2 }));

export function sizeHandles({ kind }, item) {
  if (kind === "object" && !item.locked) {
    return PLACES.map(([a, b]) => {
      const [x, y] = onPlan(item, [(a * item.w) / 2, (b * item.d) / 2]);
      return { type: "size", side: [a, b], x, y };
    });
  }
  const box = kind === "room" ? item : kind === "group" ? groupBounds(item.items) : null;
  return box ? boxPoints(box).filter(({ side }) => kind !== "group" || side.every(Boolean)).map((h) => ({ type: "size", ...h })) : [];
}

/** Противоположная сторона стоит на месте. С пропорциями — по диагонали, Shift временно меняет режим. */
export function sizeDrag(view, { side }) {
  const { store } = view;
  const { selection, selected: item } = store;
  const base = store.data;
  const anchor = side.map((v) => -v);
  const snap = (v) => (base.settings.snap ? Math.max(0.01, view.snap(v)) : Math.max(0.005, round(v)));
  /** Размер по месту указателя: расстояние от неподвижной стороны вдоль собственных осей. */
  const measured = (world, { x, y, w, d, rotation = 0 }) => {
    const angle = (rotation * Math.PI) / 180;
    const [dx, dy] = [world.x - x, world.y - y];
    const own = [dx * Math.cos(angle) + dy * Math.sin(angle), dy * Math.cos(angle) - dx * Math.sin(angle)];
    return { w: side[0] ? own[0] * side[0] + w / 2 : w, d: side[1] ? own[1] * side[1] + d / 2 : d };
  };
  const together = ({ w, d }, now, keep) => {
    if (!keep) return { w: side[0] ? snap(now.w) : w, d: side[1] ? snap(now.d) : d, factor: 1 };
    const byWidth = side[0] && (!side[1] || Math.abs(now.w / w - 1) >= Math.abs(now.d / d - 1));
    const factor = byWidth ? snap(now.w) / w : snap(now.d) / d;
    return { w: round(w * factor), d: round(d * factor), factor };
  };
  const change = (world, keep) => {
    if (selection.kind === "object") {
      const { w, d, factor } = together(item, measured(world, item), keep);
      const patch = resized(item, { w, d, h: item.h * factor }, anchor);
      store.preview("object", item.id, patch);
      return patch;
    }
    const box = selection.kind === "room" ? item : groupBounds(item.items);
    const now = measured(world, { x: box.x + box.w / 2, y: box.y + box.d / 2, w: box.w, d: box.d });
    const size = together(box, now, keep || selection.kind === "group");
    if (selection.kind === "room") store.previewProject(resizeRoomIn(base, item.id, size, { anchor, mode: "push" }));
    else {
      const next = { ...base, objects: base.objects.map((o) => (selection.ids.includes(o.id) ? { ...o } : o)) };
      resizeGroup(next.objects.filter((o) => selection.ids.includes(o.id)), size.factor, { anchor });
      store.previewProject(next);
    }
    return size;
  };
  return {
    move(world, p) {
      const at = { x: world.x, y: world.y - 18 / view.camera.scale };
      try {
        const { w, d } = change(world, Boolean(view.variant.scale) !== p.shift);
        view.message = { text: `${fmt(w)} × ${fmt(d)} м`, ...at, calm: true };
      } catch (error) {
        view.message = { text: error.message, ...at };
      }
      view.requestDraw();
    },
    end() {
      view.clearHints();
      const { error } = store.finishPreview();
      if (error) view.actions.notify(error);
    },
  };
}
