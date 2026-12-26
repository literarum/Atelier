/** Интерактивный план: камера, инструменты и клавиатура. Правки уходят наружу через actions. */
import { LIMITS } from "../../core/constants.js";
import { fitCanvas, frameScheduler } from "../../core/dom.js";
import { clamp, fmt, round } from "../../core/utils.js";
import { bounds, footprint, intersects } from "../../services/geometry.js";
import { checkOpening, openingCandidate } from "../../services/openings.js";
import { wallsOf } from "../../services/walls.js";
import { attachGestures } from "../pointer-gestures.js";
import { hitTest } from "./hit-test.js";
import { PlanPainter } from "./plan-painter.js";

const MIN_SCALE = 0.25;
const MAX_SCALE = 400;
const FIT_MAX_SCALE = 180;
const PAN_STEP = 48;
const MAX_PIXEL_RATIO = 3;
const TWO_POINT_TOOLS = new Set(["room", "measure"]);
const OPENING_TOOLS = new Set(["door", "window"]);
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export class PlanView {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import("../../state/store.js").Store} store
   * @param actions {{select, createRoom, addMeasurement, placeOpening, nudge, notify, onView}}
   */
  constructor(canvas, store, actions) {
    Object.assign(this, { canvas, store, actions });
    this.painter = new PlanPainter(canvas);
    this.camera = { scale: 55, ox: 40, oy: 60 };
    this.tool = "select";
    this.draft = null;
    this.hover = null;
    this.drag = null;
    this.spaceHeld = false;
    this.size = null;
    /** Пока пользователь не трогал камеру, план сам вписывается в новый размер окна. */
    this.userMoved = false;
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

  fit() {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const area = this.#contentBounds();
    const marginX = Math.min(72, width * 0.12);
    const marginY = Math.min(96, height * 0.24);
    const scale = clamp(Math.min((width - marginX) / area.w, (height - marginY) / area.d), MIN_SCALE, FIT_MAX_SCALE);
    this.camera = {
      scale,
      ox: (width - area.w * scale) / 2 - area.x * scale,
      oy: (height - area.d * scale) / 2 - area.y * scale,
    };
    this.userMoved = false;
    this.requestDraw();
  }

  /** Габарит плана вместе с дверями, которые открываются наружу. */
  #contentBounds() {
    const { rooms, openings } = this.store.data;
    const area = bounds(rooms);
    const right = area.x + area.w;
    const opensOutside = openings.some((o) => o.kind === "door" && o.axis === "v" && !o.flip && Math.abs(o.coord - right) < 0.01);
    return opensOutside ? { ...area, w: area.w + 0.7 } : area;
  }

  zoom(factor, cx = this.canvas.clientWidth / 2, cy = this.canvas.clientHeight / 2) {
    this.#transform({ x: cx, y: cy, dx: 0, dy: 0, scale: factor });
  }

  #transform({ x, y, dx, dy, scale }) {
    const next = clamp(this.camera.scale * scale, MIN_SCALE, MAX_SCALE);
    const ratio = next / this.camera.scale;
    this.camera = { scale: next, ox: x + dx + (this.camera.ox - x) * ratio, oy: y + dy + (this.camera.oy - y) * ratio };
    this.userMoved = true;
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
      case "room": return item;
      case "opening": {
        const [w, d] = item.axis === "h" ? [item.width, 0] : [0, item.width];
        const [x, y] = item.axis === "h" ? [item.at, item.coord] : [item.coord, item.at];
        return { x: x - w / 2, y: y - d / 2, w, d };
      }
      default: return { x: Math.min(item.x1, item.x2), y: Math.min(item.y1, item.y2), w: Math.abs(item.x2 - item.x1), d: Math.abs(item.y2 - item.y1) };
    }
  }

  // --- отрисовка ----------------------------------------------------------

  draw() {
    if (this.store.data.settings.reference) this.painter.loadReference(() => this.requestDraw());
    this.painter.paint(this.store.data, this.store.selection, this.camera, this);
    this.actions.onView({ scale: this.camera.scale });
  }

  // --- привязка -----------------------------------------------------------

  snap(value) {
    const { snap, grid } = this.store.data.settings;
    return round(snap ? Math.round(value / grid) * grid : value);
  }

  /** Сначала притягиваемся к граням помещений и только потом к сетке. */
  snapPoint(point) {
    if (!this.store.data.settings.snap) return { x: round(point.x), y: round(point.y) };
    const magnet = Math.min(0.12, 8 / this.camera.scale);
    const snapAxis = (value, key, size) => {
      const edges = this.store.data.rooms.flatMap((r) => [r[key], round(r[key] + r[size], 6)]);
      const nearest = edges.reduce((best, edge) => (Math.abs(edge - value) < Math.abs(best - value) ? edge : best), Infinity);
      return Math.abs(nearest - value) <= magnet ? nearest : this.snap(value);
    };
    return { x: snapAxis(point.x, "x", "w"), y: snapAxis(point.y, "y", "d") };
  }

  // --- инструменты --------------------------------------------------------

  setTool(tool) {
    this.gestures.cancel();
    this.tool = tool;
    this.draft = null;
    this.hover = null;
    this.canvas.dataset.tool = tool;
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

  #start(p) {
    this.drag = null;
    const world = this.toWorld(p);
    if (this.tool === "pan" || p.button !== 0 || this.spaceHeld) {
      this.drag = this.#panDrag();
    } else if (TWO_POINT_TOOLS.has(this.tool)) {
      this.drag = { kind: "two-point", continued: Boolean(this.draft) };
      if (!this.draft) this.#beginDraft(this.snapPoint(world));
    } else if (this.tool === "select") {
      this.drag = this.#itemDrag(world, p) ?? this.#panDrag();
    }
  }
  #panDrag() {
    return { kind: "pan", ox: this.camera.ox, oy: this.camera.oy };
  }
  #reach(p) {
    return (p.touch ? 18 : 8) / this.camera.scale;
  }
  #itemDrag(world, p) {
    const hit = hitTest(this.store.data, world.x, world.y, this.#reach(p));
    if (hit?.kind !== "object" && hit?.kind !== "opening") return null;
    const item = this.store.find(hit);
    if (item.locked) return null;
    return { kind: hit.kind, id: hit.id, item, world, selected: false };
  }

  #dragTo(p) {
    const { drag } = this;
    if (!drag) return;
    const world = this.toWorld(p);
    if (drag.kind === "pan") {
      Object.assign(this.camera, { ox: drag.ox + p.dx, oy: drag.oy + p.dy });
      this.userMoved = true;
      this.requestDraw();
    } else if (drag.kind === "two-point") {
      this.#updateDraft(this.snapPoint(world));
    } else {
      if (!drag.selected) this.actions.select({ kind: drag.kind, id: drag.id }, { quiet: true });
      drag.selected = true;
      if (drag.kind === "object") this.#dragObject(drag, world);
      else this.#dragOpening(drag, world);
    }
  }
  #dragObject({ id, item, world: from }, to) {
    this.store.preview("object", id, { x: this.snap(item.x + to.x - from.x), y: this.snap(item.y + to.y - from.y) });
  }
  #dragOpening({ id, item, world: from }, to) {
    const at = this.snap(item.at + (item.axis === "h" ? to.x - from.x : to.y - from.y));
    const { rooms, openings } = this.store.data;
    if (checkOpening({ ...item, at }, wallsOf(rooms), openings)) return;
    this.store.preview("opening", id, { at, confidence: "estimated", measurementDate: undefined });
  }

  #end(p) {
    const drag = this.drag;
    this.drag = null;
    if (drag?.kind === "two-point") {
      this.#updateDraft(this.snapPoint(this.toWorld(p)));
      this.#finishDraft();
    } else if (drag?.kind === "object" || drag?.kind === "opening") {
      const { error } = this.store.finishPreview();
      if (error) this.actions.notify(error);
    }
  }

  #tap(p) {
    const drag = this.drag;
    this.drag = null;
    if (p.button !== 0) return;
    const world = this.toWorld(p);
    if (OPENING_TOOLS.has(this.tool)) {
      this.actions.placeOpening(openingCandidate(this.tool, world.x, world.y, this.store.data, (v) => this.snap(v)));
    } else if (drag?.kind === "two-point") {
      if (!drag.continued) return this.requestDraw();
      this.#updateDraft(this.snapPoint(world));
      this.#finishDraft();
    } else if (this.tool === "select" && !this.spaceHeld) {
      this.actions.select(hitTest(this.store.data, world.x, world.y, this.#reach(p)));
    }
  }

  #cancel() {
    this.drag = null;
    this.draft = null;
    this.store.cancelPreview();
    this.requestDraw();
  }

  #hoverAt(p) {
    const world = this.toWorld(p);
    this.actions.onView({ pointer: world });
    if (OPENING_TOOLS.has(this.tool)) {
      const { opening } = openingCandidate(this.tool, world.x, world.y, this.store.data, (v) => this.snap(v));
      this.hover = p.touch ? null : opening;
      this.requestDraw();
    } else if (this.draft && !this.drag) {
      this.#updateDraft(this.snapPoint(world));
    } else if (this.tool === "select" && !this.drag && !p.touch) {
      const hit = hitTest(this.store.data, world.x, world.y, this.#reach(p));
      this.canvas.dataset.over = hit?.kind ?? "";
    }
  }
  #leave() {
    this.actions.onView({ pointer: null });
    if (!this.hover) return;
    this.hover = null;
    this.requestDraw();
  }

  // --- помещение и линейка по двум точкам ---------------------------------

  #beginDraft(start) {
    this.draft = { type: this.tool, start, end: start, rect: { ...start, w: 0, d: 0 }, valid: true };
    this.requestDraw();
  }
  #updateDraft(end) {
    const { start } = this.draft;
    const rect = {
      x: Math.min(start.x, end.x), y: Math.min(start.y, end.y),
      w: round(Math.abs(end.x - start.x), 6), d: round(Math.abs(end.y - start.y), 6),
    };
    const minSide = LIMITS.minDrawnRoomSide;
    const valid = rect.w >= minSide && rect.d >= minSide && !this.store.data.rooms.some((r) => intersects(r, rect));
    this.draft = { ...this.draft, end, rect, valid };
    this.requestDraw();
  }
  #finishDraft() {
    const { type, start, end, rect } = this.draft;
    this.draft = null;
    this.requestDraw();
    if (type === "measure") {
      this.actions.addMeasurement({ x1: start.x, y1: start.y, x2: end.x, y2: end.y });
    } else if (rect.w < LIMITS.minDrawnRoomSide || rect.d < LIMITS.minDrawnRoomSide) {
      this.actions.notify(`Помещение должно быть не меньше ${fmt(LIMITS.minDrawnRoomSide, 1)} × ${fmt(LIMITS.minDrawnRoomSide, 1)} м`);
    } else {
      this.actions.createRoom(rect);
    }
  }

  // --- клавиатура ---------------------------------------------------------

  #onKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      if (!this.actions.nudge(arrow, event.shiftKey ? 5 : 1)) {
        this.camera.ox -= arrow[0] * PAN_STEP;
        this.camera.oy -= arrow[1] * PAN_STEP;
        this.userMoved = true;
        this.requestDraw();
      }
    } else if (event.key === "+" || event.key === "=") this.zoom(1.2);
    else if (event.key === "-") this.zoom(1 / 1.2);
    else if (event.key === "0") this.fit();
  }
}
