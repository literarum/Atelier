/** Отрисовка плана. Не знает о событиях и не меняет состояние. */
import { CATALOG_MAP } from "../../core/constants.js";
import { cssToken } from "../../core/dom.js";
import { clamp, fmt, millimetres } from "../../core/utils.js";
import { REFERENCE } from "../../data/reference-image.js";
import { doorLeaf } from "../../services/openings.js";
import { solidSpans, wallCorners, wallThickness, wallsOf } from "../../services/walls.js";
import { zoneKey } from "../../services/zones.js";
import { drawLabels } from "./plan-labels.js";
import { drawFurniture } from "./plan-symbols.js";

const FONT = '"Inter Variable", system-ui, sans-serif';
/** Мельче подписи ширины проёмов накладываются друг на друга. */
const MIN_SCALE_FOR_WIDTHS = 75;
/** Сторона короче этого не вмещает собственную подпись. */
const MIN_DIMENSION_PX = 56;
const GRID_MIN_PX = 20;
const GRID_MAX_LINES = 300;
const PALETTE = {
  paper: "#fbfcfb", grid: "#eceff0", wall: "#2b3d43", balcony: "#587d78",
  door: "#8f5f41", window: "#3f8b98", note: "#4b6d79", dimension: "#5f7378",
};

export class PlanPainter {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.accent = cssToken("--accent");
    this.danger = cssToken("--danger");
    this.reference = new Image();
  }

  /** Подложка весит 40 КБ и нужна не всегда — грузим при первом включении слоя. */
  loadReference(onReady) {
    if (this.reference.src) return;
    this.reference.onload = onReady;
    this.reference.src = REFERENCE.src;
  }

  /** @param view {{scale, ox, oy}}, @param overlay {{draft, hover}} временные элементы инструмента */
  paint(data, selection, view, overlay) {
    const { ctx, canvas } = this;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    this.px = 1 / view.scale;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, width, height);
    this.#grid(data.settings.grid, view, width, height);
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    this.#scene(data, selection, view, overlay);
    ctx.restore();
  }

  #scene(data, selection, view, { draft, hover }) {
    const { ctx } = this;
    const { settings } = data;
    const isSelected = (kind, item) => selection?.kind === kind && selection.id === item.id;
    this.#rooms(data, selection);
    if (settings.reference) this.#referenceImage(data.meta?.calibration);
    if (settings.walls) this.#walls(data);
    if (settings.openings) for (const o of data.openings) this.#opening(o, isSelected("opening", o), settings.dimensions && view.scale >= MIN_SCALE_FOR_WIDTHS);
    if (settings.furniture) {
      const byLayer = [...data.objects].sort((a, b) => (b.type === "rug") - (a.type === "rug"));
      for (const o of byLayer) {
        drawFurniture(ctx, o, {
          fill: o.color || CATALOG_MAP.get(o.type).color, px: this.px, accent: this.accent, selected: isSelected("object", o),
        });
      }
    }
    // На чертеже-подложке названия уже напечатаны.
    if (settings.labels && !settings.reference) drawLabels(ctx, data, view.scale);
    if (settings.dimensions) this.#dimensions(data.rooms);
    if (settings.notes) for (const a of data.annotations) this.#measurement(a, isSelected("annotation", a));
    if (draft?.type === "room") this.#roomDraft(draft);
    if (draft?.type === "measure") this.#measurement({ x1: draft.start.x, y1: draft.start.y, x2: draft.end.x, y2: draft.end.y }, true);
    if (hover) {
      ctx.globalAlpha = 0.6;
      this.#opening(hover, true, false);
      ctx.globalAlpha = 1;
    }
  }

  #grid(gridStep, view, width, height) {
    const { ctx } = this;
    const step = gridStep * Math.max(1, Math.ceil(GRID_MIN_PX / view.scale / gridStep)) * view.scale;
    ctx.lineWidth = 1;
    ctx.strokeStyle = PALETTE.grid;
    ctx.beginPath();
    const offset = (origin) => ((origin % step) + step) % step;
    for (let x = offset(view.ox), i = 0; x <= width && i < GRID_MAX_LINES; x += step, i++) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = offset(view.oy), i = 0; y <= height && i < GRID_MAX_LINES; y += step, i++) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  #rooms(data, selection) {
    const { ctx, px } = this;
    const selected = selection?.kind === "room" ? data.rooms.find((r) => r.id === selection.id) : null;
    for (const room of data.rooms) {
      ctx.fillStyle = room.color;
      ctx.fillRect(room.x, room.y, room.w, room.d);
      if (!selected || zoneKey(selected) !== zoneKey(room)) continue;
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = this.accent;
      ctx.fillRect(room.x, room.y, room.w, room.d);
      ctx.globalAlpha = 1;
      if (room !== selected) continue;
      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 2 * px;
      ctx.strokeRect(room.x, room.y, room.w, room.d);
    }
  }

  #referenceImage(calibration = {}) {
    if (!this.reference.complete || !this.reference.naturalWidth) return;
    const { ctx } = this;
    const metresPerImage = REFERENCE.modelWidth / REFERENCE.spanX;
    const width = metresPerImage * (calibration.factorX ?? calibration.factor ?? 1);
    const vertical = metresPerImage * (calibration.factorY ?? calibration.factor ?? 1);
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(this.reference, -REFERENCE.offsetX * width, -REFERENCE.offsetY * vertical, width,
      (vertical * REFERENCE.height) / REFERENCE.width);
    ctx.restore();
  }

  /** Все стены одного цвета — один контур, иначе на стыках просвечивают волосяные щели. */
  #walls(data) {
    const { ctx, px } = this;
    const walls = wallsOf(data.rooms);
    const paths = { wall: new Path2D(), balcony: new Path2D() };
    const add = (kind, x, y, w, d) => paths[kind].rect(x - w / 2, y - d / 2, w, d);
    for (const wall of walls) {
      const kind = wall.balconyExterior ? "balcony" : "wall";
      const thickness = Math.max(wallThickness(wall, data.settings), 2 * px);
      for (const [a, b] of solidSpans(wall, data.openings, 0.001)) {
        if (wall.axis === "h") add(kind, (a + b) / 2, wall.coord, b - a, thickness);
        else add(kind, wall.coord, (a + b) / 2, thickness, b - a);
      }
    }
    for (const corner of wallCorners(walls, data.settings)) {
      const kind = corner.walls.every((w) => w.balconyExterior) ? "balcony" : "wall";
      add(kind, corner.x, corner.y, Math.max(corner.w, 2 * px), Math.max(corner.d, 2 * px));
    }
    ctx.globalAlpha = data.settings.reference ? 0.55 : 1;
    for (const kind of ["balcony", "wall"]) {
      ctx.fillStyle = PALETTE[kind];
      ctx.fill(paths[kind]);
    }
    ctx.globalAlpha = 1;
  }

  #opening(o, selected, showWidth) {
    const { ctx, px } = this;
    const [x, y] = o.axis === "h" ? [o.at, o.coord] : [o.coord, o.at];
    ctx.save();
    ctx.translate(x, y);
    if (o.axis === "v") ctx.rotate(Math.PI / 2);
    if (selected) {
      const alpha = ctx.globalAlpha;
      ctx.globalAlpha = alpha * 0.16;
      ctx.fillStyle = this.accent;
      ctx.fillRect(-o.width / 2, -0.16, o.width, 0.32);
      ctx.globalAlpha = alpha;
    }
    if (o.kind === "window") this.#windowSymbol(o.width, selected);
    else this.#doorSymbol(o, selected);
    ctx.restore();
    if (!selected && !showWidth) return;
    ctx.fillStyle = selected ? this.accent : PALETTE.dimension;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.font = `600 ${12 * px}px ${FONT}`;
    this.#haloText(`${millimetres(o.width)} мм`, x, y - 0.19);
  }

  #windowSymbol(width, selected) {
    const { ctx, px } = this;
    const half = width / 2;
    ctx.strokeStyle = selected ? this.accent : PALETTE.window;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-half, -0.09, width, 0.18);
    ctx.lineWidth = 1.2 * px;
    ctx.strokeRect(-half, -0.09, width, 0.18);
    ctx.lineWidth = 2 * px;
    ctx.beginPath();
    ctx.moveTo(-half, 0);
    ctx.lineTo(half, 0);
    ctx.stroke();
  }

  #doorSymbol(o, selected) {
    const { ctx, px } = this;
    const leaf = Math.min(doorLeaf(o), o.width - 0.04);
    const fromEnd = o.hinge === "end";
    ctx.translate(fromEnd ? o.width / 2 : -o.width / 2, 0);
    ctx.scale(fromEnd ? -1 : 1, o.flip ? -1 : 1);
    ctx.strokeStyle = selected ? this.accent : PALETTE.door;
    ctx.lineWidth = 2 * px;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -leaf);
    ctx.stroke();
    ctx.lineWidth = px;
    ctx.setLineDash([0.06, 0.05]);
    ctx.beginPath();
    ctx.arc(0, 0, leaf, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  #dimensions(rooms) {
    const { ctx, px } = this;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${clamp(11 * px, 0.08, 0.2)}px ${FONT}`;
    ctx.fillStyle = PALETTE.dimension;
    for (const room of rooms) {
      if (room.w >= MIN_DIMENSION_PX * px) this.#haloText(`${fmt(room.w)} м`, room.x + room.w / 2, room.y + room.d - 0.18);
      if (room.d < MIN_DIMENSION_PX * px) continue;
      ctx.save();
      ctx.translate(room.x + 0.18, room.y + room.d / 2);
      ctx.rotate(-Math.PI / 2);
      this.#haloText(`${fmt(room.d)} м`, 0, 0);
      ctx.restore();
    }
  }

  #measurement(a, highlighted) {
    const { ctx, px } = this;
    const dx = a.x2 - a.x1;
    const dy = a.y2 - a.y1;
    const length = Math.hypot(dx, dy);
    const color = highlighted ? this.accent : PALETTE.note;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    for (const [x, y] of [[a.x1, a.y1], [a.x2, a.y2]]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.5 * px, 0, Math.PI * 2);
      ctx.fill();
    }
    if (length >= 0.01) {
      ctx.lineWidth = 1.6 * px;
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
      ctx.translate((a.x1 + a.x2) / 2, (a.y1 + a.y2) / 2);
      const angle = Math.atan2(dy, dx);
      ctx.rotate(Math.abs(angle) > Math.PI / 2 ? angle - Math.sign(angle) * Math.PI : angle);
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.font = `650 ${13 * px}px ${FONT}`;
      this.#haloText(`${fmt(length)} м`, 0, -5 * px);
    }
    ctx.restore();
  }

  #roomDraft({ rect, valid }) {
    const { ctx, px } = this;
    const color = valid ? this.accent : this.danger;
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = color;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.d);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2 * px;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.d);
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.font = `650 ${13 * px}px ${FONT}`;
    this.#haloText(`${fmt(rect.w)} × ${fmt(rect.d)} м`, rect.x + rect.w / 2, rect.y - 6 * px);
    ctx.restore();
  }

  /** Белая обводка сохраняет читаемость поверх стен и мебели. */
  #haloText(text, x, y) {
    const { ctx, px } = this;
    ctx.lineWidth = 3.5 * px;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#ffffffd9";
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  }
}
