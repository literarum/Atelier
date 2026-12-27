/** Интерактивный план: камера, инструменты и клавиатура. Правки уходят наружу через actions. */
import { LIMITS } from "../../core/constants.js";
import { fitCanvas, frameScheduler } from "../../core/dom.js";
import { clamp, fmt, round } from "../../core/utils.js";
import { REFERENCE } from "../../data/reference-image.js";
import { groupBounds } from "../../services/arrange.js";
import { bounds, footprint, intersects, outline, roomsOverlap } from "../../services/geometry.js";
import { endpoints, pointAt } from "../../services/lines.js";
import { doorSweeps, kindOfStyle, openingCandidate } from "../../services/openings.js";
import { boxOf } from "../../services/polygon.js";
import { underlayCorners } from "../../services/underlay.js";
import { pointCandidate } from "../../services/utilities.js";
import { attachGestures } from "../pointer-gestures.js";
import { structureMode, STRUCTURES } from "../../data/structures.js";
import { structureAt } from "../../services/structures.js";
import { hitTest } from "./hit-test.js";
import { showGhost, takeGhost } from "./plan-ghost.js";
import {
  marqueeDrag, objectDrag, openingDrag, panDrag, pointDrag, rotateDrag, straighten, structureDrag, underlayDrag, vertexDrag, wallDrag, wallEndDrag,
} from "./plan-drags.js";
import { between, moveCamera, MIN_SCALE } from "./plan-camera.js";
import { handlesOf } from "./plan-overlays.js";
import { PlanPainter } from "./plan-painter.js";

const FIT_MAX_SCALE = 180;
const PAN_STEP = 48;
const MAX_PIXEL_RATIO = 3;
const TWO_POINT_TOOLS = new Set(["room", "wall", "measure", "underlayScale"]);
/** Действуют на то, что под указателем; протягивание двигает план. */
const TAP_TOOLS = new Set(["demolish", "paint"]);
const GLIDE_MS = 260;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export class PlanView {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import("../../state/store.js").Store} store
   * @param actions {{select, selectMany, toggleSelected, createRoom, createPolygon, createWall, addMeasurement, placeOpening, placePoint,
   *   scaleUnderlay, insertVertex, nudge, notify, onView}}
   */
  constructor(canvas, store, actions) {
    Object.assign(this, { canvas, store, actions });
    this.painter = new PlanPainter(canvas);
    this.camera = { scale: 55, ox: 40, oy: 60 };
    this.tool = "select";
    this.variant = {};
    this.draft = null;
    this.hover = null;
    this.drag = null;
    this.ghost = null;
    this.spaceHeld = false;
    /** Режим добавления к выделению: на телефоне нет Shift. */
    this.multi = false;
    this.underlaySrc = null;
    this.size = null;
    /** Пока пользователь не трогал камеру, план сам вписывается в новый размер окна. */
    this.userMoved = false;
    this.clearHints();
    this.requestDraw = frameScheduler(() => this.draw());
    this.gestures = attachGestures(canvas, {
      start: (p) => this.#start(p),
      drag: (p) => this.#dragTo(p),
      end: (p) => this.#end(p),
      tap: (p) => this.#tap(p),
      cancel: () => this.#cancel(),
      hover: (p) => this.#hoverAt(p),
      leave: () => this.#leave(),
      pinch: (c) => this.#transform(c),
      wheel: (c) => this.#transform({ dy: 0, ...c }),
    });
    canvas.addEventListener("keydown", (event) => this.#onKey(event));
  }

  // --- камера -------------------------------------------------------------

  resize() {
    if (!fitCanvas(this.canvas, Math.min(devicePixelRatio || 1, MAX_PIXEL_RATIO))) return;
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (this.userMoved && this.size) {
      this.camera.ox += (width - this.size.width) / 2;
      this.camera.oy += (height - this.size.height) / 2;
    } else this.fit();
    this.size = { width, height };
    this.draw();
  }

  /** Камера плавно едет к новому месту; любое действие пользователя её перехватывает. */
  #glide(target) {
    cancelAnimationFrame(this.gliding);
    this.gliding = 0;
    if (calm.matches || !this.size) {
      this.camera = target;
      this.requestDraw();
      return;
    }
    const { camera: from } = this;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / GLIDE_MS);
      this.camera = between(from, target, t);
      this.draw();
      this.gliding = t < 1 ? requestAnimationFrame(step) : 0;
    };
    this.aim = target;
    this.gliding = requestAnimationFrame(step);
  }
  /** @param smooth ехать к новому месту, а не вставать на него сразу */
  fit(smooth = false) {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const area = this.#contentBounds();
    const marginX = Math.min(72, width * 0.12);
    const marginY = Math.min(96, height * 0.24);
    const scale = clamp(Math.min((width - marginX) / area.w, (height - marginY) / area.d), MIN_SCALE, FIT_MAX_SCALE);
    const camera = {
      scale,
      ox: (width - area.w * scale) / 2 - area.x * scale,
      oy: (height - area.d * scale) / 2 - area.y * scale,
    };
    this.userMoved = false;
    if (smooth) this.#glide(camera);
    else this.#transform({ camera });
  }

  /** Габарит плана вместе с дверями, которые открываются наружу. */
  #contentBounds() {
    const { rooms, openings, underlay, settings } = this.store.data;
    if (!rooms.length && underlay && settings.reference) return boxOf(underlayCorners(underlay));
    const area = bounds(rooms);
    const sweeps = openings.flatMap((o) => doorSweeps(o).flat());
    return sweeps.length ? boxOf([...sweeps, [area.x, area.y], [area.x + area.w, area.y + area.d]]) : area;
  }

  zoom(factor, cx = this.canvas.clientWidth / 2, cy = this.canvas.clientHeight / 2) {
    // Повторное нажатие продолжает начатое движение, а не обрывает его.
    this.#glide(moveCamera(this.gliding ? this.aim : this.camera, { x: cx, y: cy, dx: 0, dy: 0, scale: factor }));
    this.userMoved = true;
  }

  #transform({ camera, ...change }) {
    cancelAnimationFrame(this.gliding);
    this.gliding = 0;
    this.camera = camera ?? moveCamera(this.camera, change);
    if (!camera) this.userMoved = true;
    this.requestDraw();
  }

  toScreen(x, y) {
    return [this.camera.ox + x * this.camera.scale, this.camera.oy + y * this.camera.scale];
  }
  toWorld({ x, y }) {
    return { x: (x - this.camera.ox) / this.camera.scale, y: (y - this.camera.oy) / this.camera.scale };
  }

  /** Сдвигает план, чтобы выделенное не оказалось под панелью свойств (отступы в пикселях). */
  reveal(insets) {
    const item = this.store.selected;
    if (!item || !this.canvas.clientWidth) return;
    const box = this.#itemBounds(item);
    const [left, top] = this.toScreen(box.x, box.y);
    const [right, bottom] = this.toScreen(box.x + box.w, box.y + box.d);
    const pad = 24;
    const shift = (from, to, min, max) => {
      if (to - from > max - min) return (min + max - from - to) / 2;
      return from < min ? min - from : to > max ? max - to : 0;
    };
    this.camera.ox += shift(left, right, pad, this.canvas.clientWidth - insets.right - pad);
    this.camera.oy += shift(top, bottom, pad, this.canvas.clientHeight - insets.bottom - pad);
    this.requestDraw();
  }
  #itemBounds(item) {
    switch (this.store.selection.kind) {
      case "object": return footprint(item);
      case "group": return groupBounds(item.items);
      case "point": return { x: item.x, y: item.y, w: 0, d: 0 };
      case "wall": return boxOf(endpoints(item));
      case "room": return item;
      case "opening": return boxOf([-0.5, 0.5].map((k) => pointAt(item, item.at + k * item.width)));
      default: return { x: Math.min(item.x1, item.x2), y: Math.min(item.y1, item.y2), w: Math.abs(item.x2 - item.x1), d: Math.abs(item.y2 - item.y1) };
    }
  }

  // --- отрисовка ----------------------------------------------------------

  setPalette(palette) {
    this.painter.palette = palette;
    this.requestDraw();
  }
  get selectedItem() {
    return this.store.selected;
  }
  draw() {
    const { data } = this.store;
    if (data.settings.reference) this.painter.loadImage(data.underlay ? this.underlaySrc : REFERENCE.src, () => this.requestDraw());
    this.painter.paint(data, this.store.selection, this.camera, this);
    this.actions.onView({ scale: this.camera.scale });
  }
  clearHints() {
    Object.assign(this, { guides: null, distances: null, marquee: null, message: null });
  }

  // --- привязка -----------------------------------------------------------

  snap(value) {
    const { snap, grid } = this.store.data.settings;
    return round(snap ? Math.round(value / grid) * grid : value);
  }

  /** Сначала притягиваемся к углам и граням помещений и только потом к сетке. */
  snapPoint(point) {
    const { data } = this.store;
    if (!data.settings.snap) return { x: round(point.x), y: round(point.y) };
    const magnet = Math.min(0.12, 8 / this.camera.scale);
    const vertices = data.rooms.flatMap(outline);
    const corner = vertices.find(([x, y]) => Math.hypot(x - point.x, y - point.y) <= magnet);
    if (corner) return { x: corner[0], y: corner[1] };
    const snapAxis = (value, index) => {
      const nearest = vertices.reduce((best, v) => (Math.abs(v[index] - value) < Math.abs(best - value) ? round(v[index], 6) : best), Infinity);
      return Math.abs(nearest - value) <= magnet ? nearest : this.snap(value);
    };
    return { x: snapAxis(point.x, 0), y: snapAxis(point.y, 1) };
  }

  // --- инструменты --------------------------------------------------------

  setTool(tool) {
    this.gestures.cancel();
    this.tool = tool;
    this.draft = null;
    this.hover = null;
    this.ghost = null;
    this.clearHints();
    this.canvas.dataset.tool = tool in STRUCTURES ? "build" : tool;
    this.requestDraw();
  }

  /** Пока зажат пробел, любой инструмент временно двигает план. */
  holdSpace(held) {
    this.spaceHeld = held;
    this.canvas.classList.toggle("is-panning", held);
  }

  /** @returns {boolean} было ли что отменять */
  cancelDraft() {
    this.gestures.cancel();
    const hadDraft = Boolean(this.draft);
    this.draft = null;
    this.requestDraw();
    return hadDraft;
  }

  /** Инструмент ставит проём в стену. */
  get #cutsWall() {
    return ["door", "window"].includes(this.tool) || (this.tool in STRUCTURES && structureMode(this.tool, this.variant[this.tool]) === "opening");
  }
  get #builds() {
    return this.tool in STRUCTURES && !this.#cutsWall;
  }
  #start(p) {
    this.drag = null;
    const world = this.toWorld(p);
    if (this.tool === "pan" || TAP_TOOLS.has(this.tool) || p.button !== 0 || this.spaceHeld) this.drag = panDrag(this);
    else if (this.#builds) this.drag = structureDrag(this, world);
    else if (TWO_POINT_TOOLS.has(this.tool)) {
      this.drag = { twoPoint: true, continued: Boolean(this.draft) };
      if (!this.draft) this.#beginDraft(this.snapPoint(world));
    } else if (this.tool === "underlayMove" && this.store.data.underlay) this.drag = underlayDrag(this, world);
    else if (this.tool === "select") this.drag = this.#selectDrag(world, p);
    else this.drag = panDrag(this);
  }
  #reach(p) {
    return (p.touch ? 18 : 8) / this.camera.scale;
  }
  #handleAt(world, p) {
    const reach = this.#reach(p) * 1.2;
    return handlesOf(this.store.selection ?? {}, this.store.selected, 1 / this.camera.scale)
      .map((h) => ({ ...h, distance: Math.hypot(h.x - world.x, h.y - world.y) }))
      .filter((h) => h.distance < reach).sort((a, b) => a.distance - b.distance)[0];
  }
  #selectDrag(world, p) {
    const { store } = this;
    const handle = this.#handleAt(world, p);
    if (handle?.type === "rotate") return rotateDrag(this, store.selected);
    if (handle?.type === "vertex") return vertexDrag(this, store.selected, handle.index);
    if (handle?.type === "middle") return this.#newVertexDrag(handle);
    if (handle?.type === "end") return wallEndDrag(this, store.selected, handle.index);
    if (p.shift) return marqueeDrag(this, world);
    const hit = hitTest(store.data, world.x, world.y, this.#reach(p));
    const item = hit && store.find(hit);
    if (!item || item.locked || hit.kind === "room" || hit.kind === "annotation") return panDrag(this);
    if (hit.kind === "object" && store.selection?.kind === "group" && store.selection.ids.includes(item.id)) return objectDrag(this, store.selected.items, world);
    // Стена занимает много места на плане, поэтому двигается только выделенная: случайный сдвиг испортил бы комнаты.
    if (hit.kind === "wall") return store.selection?.id === hit.id && !item.balconyExterior ? wallDrag(this, item, world) : panDrag(this);
    const drag = { object: () => objectDrag(this, [item], world), opening: () => openingDrag(this, item, world), point: () => pointDrag(this, item) }[hit.kind]();
    return this.#selecting(hit, drag);
  }
  /** Предмет выделяется в момент, когда его действительно потащили. */
  #selecting(hit, drag) {
    let selected = false;
    return {
      move: (world, p) => {
        if (!selected) this.actions.select({ kind: hit.kind, id: hit.id }, { quiet: true });
        selected = true;
        drag.move(world, p);
      },
      end: drag.end,
    };
  }
  #newVertexDrag({ index, x, y }) {
    let drag = null;
    return {
      move: (world, p) => {
        if (!drag) {
          this.actions.insertVertex(index, [round(x), round(y)]);
          drag = vertexDrag(this, this.store.selected, index + 1);
        }
        drag.move(world, p);
      },
      end: () => drag?.end(),
    };
  }

  #dragTo(p) {
    if (!this.drag) return;
    if (this.drag.twoPoint) this.#updateDraft(this.snapPoint(this.toWorld(p)));
    else this.drag.move(this.toWorld(p), p);
  }

  #end(p) {
    const { drag } = this;
    this.drag = null;
    if (drag?.twoPoint) {
      this.#updateDraft(this.snapPoint(this.toWorld(p)));
      this.#finishDraft();
    } else drag?.end();
  }

  #tap(p) {
    const { drag } = this;
    this.drag = null;
    if (p.button !== 0 || this.spaceHeld) return;
    const world = this.toWorld(p);
    if (this.#cutsWall) this.actions.placeOpening(this.#openingAt(world));
    else if (this.#builds) this.#build(world);
    else if (this.tool === "point") this.actions.placePoint(pointCandidate(this.variant.point, world.x, world.y, this.store.data));
    else if (this.tool === "polygon") this.#addPolygonPoint(world, p);
    else if (TAP_TOOLS.has(this.tool)) this.actions.useTool(hitTest(this.store.data, world.x, world.y, this.#reach(p)), [world.x, world.y]);
    else if (drag?.twoPoint) {
      if (!drag.continued) return this.requestDraw();
      this.#updateDraft(this.snapPoint(world));
      this.#finishDraft();
    } else if (this.tool === "select") this.#select(world, p);
  }
  #select(world, p) {
    if (this.#handleAt(world, p)) return;
    const hit = hitTest(this.store.data, world.x, world.y, this.#reach(p));
    if (hit?.kind === "object" && (p.shift || this.multi)) this.actions.toggleSelected(hit.id);
    else this.actions.select(hit);
  }
  #build(world) {
    this.takeGhost();
    this.actions.placeStructure(structureAt(this.variant[this.tool], "point", this.snapPoint(world), null, this.store.data));
  }
  #openingAt(world) {
    const style = this.variant[this.tool];
    const kind = this.tool in STRUCTURES ? kindOfStyle(style) : this.tool;
    return openingCandidate(kind, world.x, world.y, this.store.data, (v) => this.snap(v), style);
  }

  #cancel() {
    this.drag = null;
    this.ghost = null;
    if (this.tool !== "polygon") this.draft = null;
    this.clearHints();
    this.store.cancelPreview();
    this.requestDraw();
  }

  #hoverAt(p) {
    const world = this.toWorld(p);
    this.actions.onView({ pointer: world });
    if (this.#cutsWall || this.tool === "point") {
      const candidate = this.tool === "point" ? pointCandidate(this.variant.point, world.x, world.y, this.store.data) : this.#openingAt(world);
      this.hover = p.touch ? null : candidate;
      this.requestDraw();
    } else if (this.#builds && !p.touch) {
      this.ghost = this.drag ? this.ghost : structureAt(this.variant[this.tool], "point", this.snapPoint(world), null, this.store.data);
      this.requestDraw();
    } else if (this.draft && !this.drag) this.#updateDraft(this.snapPoint(world));
    else if (this.tool === "select" && !this.drag && !p.touch) this.canvas.dataset.over = this.#overAt(world, p);
  }
  #overAt(world, p) {
    if (this.#handleAt(world, p)) return "handle";
    const hit = hitTest(this.store.data, world.x, world.y, this.#reach(p));
    if (hit?.kind === "wall") return this.store.selection?.id === hit.id ? "wall" : "";
    return hit?.kind ?? "";
  }
  #leave() {
    this.actions.onView({ pointer: null });
    if (!this.hover && !this.ghost) return;
    this.hover = null;
    this.ghost = null;
    this.requestDraw();
  }

  // --- перенос из каталога ------------------------------------------------

  showGhost(source, clientX, clientY) {
    return showGhost(this, source, clientX, clientY);
  }
  takeGhost() {
    return takeGhost(this);
  }

  // --- наброски -----------------------------------------------------------

  #beginDraft(start) {
    this.draft = { type: this.tool, start, end: start, rect: { ...start, w: 0, d: 0 }, valid: true };
    this.requestDraw();
  }
  #updateDraft(end) {
    if (this.draft.type === "polygon") {
      this.draft.end = straighten(this.draft.points.at(-1), [end.x, end.y]);
      this.requestDraw();
      return;
    }
    const { start, type } = this.draft;
    if (type === "wall") [end.x, end.y] = straighten([start.x, start.y], [end.x, end.y]);
    const rect = {
      x: Math.min(start.x, end.x), y: Math.min(start.y, end.y),
      w: round(Math.abs(end.x - start.x), 6), d: round(Math.abs(end.y - start.y), 6),
    };
    const minSide = LIMITS.minDrawnRoomSide;
    const valid = rect.w >= minSide && rect.d >= minSide && !this.store.data.rooms.some((r) => (r.points ? roomsOverlap(r, rect) : intersects(r, rect)));
    this.draft = { ...this.draft, end, rect, valid };
    this.requestDraw();
  }
  #finishDraft() {
    const { type, start, end, rect } = this.draft;
    this.draft = null;
    this.requestDraw();
    const line = [[start.x, start.y], [end.x, end.y]];
    if (type === "measure") this.actions.addMeasurement({ x1: start.x, y1: start.y, x2: end.x, y2: end.y });
    else if (type === "underlayScale") this.actions.scaleUnderlay(...line);
    else if (type === "wall") this.actions.createWall(...line);
    else if (rect.w < LIMITS.minDrawnRoomSide || rect.d < LIMITS.minDrawnRoomSide) {
      this.actions.notify(`Помещение должно быть не меньше ${fmt(LIMITS.minDrawnRoomSide, 1)} × ${fmt(LIMITS.minDrawnRoomSide, 1)} м`);
    } else this.actions.createRoom(rect);
  }
  #addPolygonPoint(world, p) {
    const snapped = this.snapPoint(world);
    if (!this.draft) {
      this.draft = { type: "polygon", points: [[snapped.x, snapped.y]], end: [snapped.x, snapped.y] };
      this.requestDraw();
      return;
    }
    const { points } = this.draft;
    const [first] = points;
    if (points.length > 2 && Math.hypot(first[0] - world.x, first[1] - world.y) < this.#reach(p) * 1.5) {
      this.closePolygon();
      return;
    }
    const next = straighten(points.at(-1), [snapped.x, snapped.y]);
    if (Math.hypot(next[0] - points.at(-1)[0], next[1] - points.at(-1)[1]) < 0.05) return;
    this.draft = { ...this.draft, points: [...points, next], end: next };
    this.requestDraw();
  }
  /** Замыкает контур. @returns {boolean} было ли что замыкать */
  closePolygon() {
    if (this.draft?.type !== "polygon") return false;
    const { points } = this.draft;
    this.draft = null;
    this.requestDraw();
    if (points.length < 3) this.actions.notify("Нужно не меньше трёх углов");
    else this.actions.createPolygon(points);
    return true;
  }

  // --- клавиатура ---------------------------------------------------------
  #onKey(event) {
    const arrow = ARROWS[event.key];
    if (event.ctrlKey || event.metaKey || (event.altKey && !arrow)) return;
    if (arrow) {
      event.preventDefault();
      if (!this.actions.nudge(arrow, event.altKey ? 0 : event.shiftKey ? 5 : 1)) {
        this.camera.ox -= arrow[0] * PAN_STEP;
        this.camera.oy -= arrow[1] * PAN_STEP;
        this.userMoved = true;
        this.requestDraw();
      }
    } else if (event.key === "Enter" && this.closePolygon()) event.preventDefault();
    else if (event.key === "+" || event.key === "=") this.zoom(1.2);
    else if (event.key === "-") this.zoom(1 / 1.2);
    else if (event.key === "0") this.fit(true);
  }
}
