/** Отрисовка плана. Не знает о событиях и не меняет состояние. */
import { clamp, fmt, millimetres } from "../../core/utils.js";
import { isFlat } from "../../data/catalog.js";
import { hasReference, REFERENCE } from "../../data/reference-image.js";
import { corners, footprint, outline } from "../../services/geometry.js";
import { openingCenter } from "../../services/lines.js";
import { activeOpenings, allWalls, existsIn, insideOf, solidSpans, wallBox, wallCorners, wallJoints, wallThickness } from "../../services/walls.js";
import { zoneKey } from "../../services/zones.js";
import { objectShare, shareOf, shownObjects } from "../../services/layers.js";
import { LabelSpace } from "./label-space.js";
import { drawFloorPattern, newPath, tracePolygon } from "./plan-floors.js";
import { drawLabels } from "./plan-labels.js";
import { drawOpening } from "./plan-openings.js";
import { OverlayPainter } from "./plan-overlays.js";
import { LIGHT } from "./plan-palette.js";
import { drawText, textWidth } from "./plan-text.js";
import { drawCeilings, drawMounts, drawNetwork } from "./plan-network.js";
import { drawComments, drawPeople } from "./plan-people.js";
import { drawLinks, drawPoint } from "./plan-points.js";
import { drawFurniture } from "./plan-symbols.js";

/** Мельче подписи ширины проёмов нечитаемы. */
const MIN_SCALE_FOR_WIDTHS = 60;
/** Сторона короче этого не вмещает собственную подпись. */
const MIN_DIMENSION_PX = 56;
const GRID_MIN_PX = 20;
const GRID_MAX_LINES = 300;
const NO_OVERLAY = Object.freeze({});

export class PlanPainter {
  constructor(canvas, palette = LIGHT) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.palette = palette;
    this.images = new Map();
  }

  /** Чертёж нужен не всегда — грузим при первом включении слоя. */
  loadImage(src, onReady) {
    if (!src || this.images.has(src)) return;
    const image = new Image();
    this.images.set(src, image);
    image.onload = onReady;
    image.src = src;
  }

  /**
   * @param view {{scale, ox, oy}}
   * @param overlay временная графика инструмента
   * @param size размер в пикселях CSS; для печати передаётся явно
   */
  paint(data, selection, view, overlay = NO_OVERLAY, size = { width: this.canvas.clientWidth, height: this.canvas.clientHeight }) {
    const { ctx, canvas } = this;
    const { width, height } = size;
    if (!width || !height) return;
    this.px = 1 / view.scale;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.fillStyle = this.palette.paper;
    ctx.fillRect(0, 0, width, height);
    if (!overlay.printing && data.settings.gridLines !== false) this.#grid(data.settings.grid, view, width, height);
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    this.scene(data, selection, view.scale, overlay);
    ctx.restore();
  }

  /** Содержимое плана в метрах: начало координат и масштаб уже заданы. */
  scene(data, selection, scale, overlay = NO_OVERLAY) {
    const { ctx, palette } = this;
    const { settings } = data;
    this.px = 1 / scale;
    const isSelected = (kind, item) => (selection?.kind === "group" ? kind === "object" && selection.ids.includes(item.id) : selection?.kind === kind && selection.id === item.id);
    const furniture = shownObjects(data, "plan").sort((a, b) => isFlat(b) - isFlat(a) || (a.z ?? 0) - (b.z ?? 0));
    const openings = settings.phase === "plan" ? data.openings : activeOpenings(data);
    ctx.group?.("Помещения");
    this.#rooms(data, selection, scale);
    if (settings.reference) this.#underlay(data, overlay.underlaySrc);
    this.#furniture(settings, furniture.filter(isFlat), isSelected);
    ctx.group?.("Стены и проёмы");
    this.#building(data, selection, openings, isSelected);
    ctx.group?.("Мебель");
    this.#furniture(settings, furniture.filter((o) => !isFlat(o)), isSelected);
    ctx.group?.("Сети");
    this.#networks(data, isSelected);
    ctx.group?.("Подписи и размеры");
    this.#labels(data, openings, isSelected, scale);
    if (overlay.hover?.opening) this.#faint(0.6, () => drawOpening(ctx, overlay.hover.opening, { ...this.#look, selected: true }));
    if (settings.comments !== false && !overlay.printing) drawComments(ctx, data.comments ?? [], this.px, palette, selection?.kind === "comment" ? selection.id : "");
    if (overlay.people?.length) drawPeople(ctx, data, overlay.people, this.px, palette);
    new OverlayPainter(ctx, palette, this.px).paint(data, selection, overlay);
  }
  get #look() {
    return { palette: this.palette, px: this.px };
  }
  /** Рисует слой с заданной непрозрачностью. */
  #faint(share, draw) {
    if (share <= 0) return;
    this.ctx.globalAlpha = share;
    draw();
    this.ctx.globalAlpha = 1;
  }
  #furniture(settings, list, isSelected) {
    for (const o of list) this.#faint(objectShare(settings, o, "plan"), () => drawFurniture(this.ctx, o, { ...this.#look, selected: isSelected("object", o) }));
  }
  #building(data, selection, openings, isSelected) {
    const { settings } = data;
    if (settings.walls) this.#faint(shareOf(settings, "walls", "plan"), () => this.#walls(data, selection));
    if (settings.openings) this.#faint(shareOf(settings, "openings", "plan"), () => openings.forEach((o) => drawOpening(this.ctx, o, {
      ...this.#look, sweeps: settings.sweeps !== false, inside: o.sections ? insideOf(o, data) : 1, selected: isSelected("opening", o),
    })));
  }
  #networks(data, isSelected) {
    const { ctx } = this;
    const { settings, points } = data;
    if (settings.ceilings) drawCeilings(ctx, data, this.#look);
    if (settings.wiring) drawNetwork(ctx, data, this.#look);
    if (settings.mounts) drawMounts(ctx, data, this.#look);
    if (settings.utilities && points?.length) this.#faint(shareOf(settings, "utilities", "plan"), () => {
      drawLinks(ctx, points, this.#look);
      for (const p of points) drawPoint(ctx, p, { ...this.#look, selected: isSelected("point", p) });
    });
  }
  #labels(data, openings, isSelected, scale) {
    const { settings } = data;
    const space = new LabelSpace();
    // На чертеже-подложке названия уже напечатаны.
    if (settings.labels && !settings.reference) drawLabels(this.ctx, data, scale, this.palette, space);
    if (settings.notes) for (const a of data.annotations) this.#measurement(a, isSelected("annotation", a), space);
    if (settings.openings) this.#openingWidths(openings, isSelected, settings.dimensions && scale >= MIN_SCALE_FOR_WIDTHS, space);
    if (settings.dimensions) this.#dimensions(data, space);
  }

  #grid(gridStep, view, width, height) {
    const { ctx } = this;
    const step = gridStep * Math.max(1, Math.ceil(GRID_MIN_PX / view.scale / gridStep)) * view.scale;
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.palette.grid;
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

  #rooms(data, selection, scale) {
    const { ctx, px, palette } = this;
    const selected = selection?.kind === "room" ? data.rooms.find((r) => r.id === selection.id) : null;
    for (const room of data.rooms) {
      tracePolygon(ctx, outline(room));
      ctx.fillStyle = palette.tone(room.color);
      ctx.fill();
      if (data.settings.materials) drawFloorPattern(ctx, data, room, palette, scale);
      if (!selected || zoneKey(selected) !== zoneKey(room)) continue;
      tracePolygon(ctx, outline(room));
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = palette.accent;
      ctx.fill();
      ctx.globalAlpha = 1;
      if (room !== selected) continue;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2 * px;
      ctx.stroke();
    }
  }

  /** Собственный чертёж пользователя, а если его нет — исходный. */
  #underlay(data, src) {
    const { underlay } = data;
    if (!underlay && !hasReference(data)) return;
    const image = this.images.get(underlay ? src : REFERENCE.src);
    if (!image?.complete || !image.naturalWidth) return;
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = underlay?.opacity ?? 0.45;
    ctx.globalCompositeOperation = this.palette === LIGHT ? "multiply" : "luminosity";
    if (underlay) {
      ctx.translate(underlay.x, underlay.y);
      ctx.rotate((underlay.rotation * Math.PI) / 180);
      ctx.drawImage(image, 0, 0, underlay.width * underlay.scale, underlay.height * underlay.scale);
    } else {
      const calibration = data.meta?.calibration ?? {};
      const metresPerImage = REFERENCE.modelWidth / REFERENCE.spanX;
      const width = metresPerImage * (calibration.factorX ?? calibration.factor ?? 1);
      const vertical = metresPerImage * (calibration.factorY ?? calibration.factor ?? 1);
      ctx.drawImage(image, -REFERENCE.offsetX * width, -REFERENCE.offsetY * vertical, width, (vertical * REFERENCE.height) / REFERENCE.width);
    }
    ctx.restore();
  }

  /** Стены одного цвета — один контур, иначе на стыках просвечивают волосяные щели. */
  #walls(data, selection) {
    const { ctx, px, palette } = this;
    const { settings } = data;
    const planned = settings.phase === "plan";
    const walls = allWalls(data).filter((w) => planned || existsIn(w, settings.phase));
    // Снос меняет проём вместе со стеной, поэтому вырезаются все проёмы, кроме будущих закладок.
    const openings = data.openings.filter((o) => planned || existsIn(o, settings.phase));
    const paths = new Map();
    const pathFor = (kind) => paths.get(kind) ?? paths.set(kind, newPath(ctx)).get(kind);
    const add = (kind, box) => {
      const path = pathFor(kind);
      corners(box).forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
      path.closePath();
    };
    const kindOf = (wall) => (wall.balconyExterior ? "balcony" : planned && wall.status === "demolish" ? "demolish"
      : planned && wall.status === "new" ? "build" : wall.bearing === "yes" ? "bearing" : "wall");
    for (const wall of walls) {
      const thickness = Math.max(wallThickness(wall, settings), 2 * px);
      for (const [a, b] of solidSpans(wall, openings, 0.001)) add(kindOf(wall), wallBox(wall, a, b, thickness));
    }
    const standing = walls.filter((w) => kindOf(w) !== "demolish");
    for (const c of wallCorners(standing, settings)) {
      add(c.walls.every((w) => w.balconyExterior) ? "balcony" : kindOf(c.walls[0]) === kindOf(c.walls[1]) ? kindOf(c.walls[0]) : "wall",
        { x: c.x, y: c.y, w: Math.max(c.w, 2 * px), d: Math.max(c.d, 2 * px), rotation: 0 });
    }
    for (const j of wallJoints(standing, settings)) {
      const path = pathFor(kindOf(j.walls[0]));
      path.moveTo(j.x + j.radius, j.y);
      path.arc(j.x, j.y, j.radius, 0, Math.PI * 2);
    }
    const base = settings.reference ? 0.55 : 1;
    for (const [kind, path] of paths) {
      ctx.fillStyle = palette[kind];
      ctx.globalAlpha = kind === "demolish" ? base * 0.18 : base;
      ctx.fill(path, "nonzero");
      if (kind !== "demolish") continue;
      ctx.globalAlpha = base;
      ctx.strokeStyle = palette.demolish;
      ctx.lineWidth = 1.5 * px;
      ctx.setLineDash([5 * px, 4 * px]);
      ctx.stroke(path);
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;
    const selected = selection?.kind === "wall" && walls.find((w) => w.id === selection.id);
    if (!selected) return;
    tracePolygon(ctx, corners(wallBox(selected, selected.start, selected.end, wallThickness(selected, settings) + 4 * px)));
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2.5 * px;
    ctx.stroke();
  }

  #openingWidths(openings, isSelected, showAll, space) {
    const { ctx, px, palette } = this;
    for (const o of openings) {
      const selected = isSelected("opening", o);
      if (!selected && !showAll) continue;
      const [x, y] = openingCenter(o);
      const text = `${millimetres(o.width)}`;
      const width = textWidth(ctx, text, 12 * px, 600) + 6 * px;
      const spots = o.axis === "h" ? [[x, y - 0.25], [x, y + 0.25]] : [[x + width / 2 + 0.12, y], [x - width / 2 - 0.12, y]];
      const spot = space.first(spots, width, 15 * px) ?? (selected ? spots[0] : null);
      if (spot) this.#haloText(text, ...spot, selected ? palette.accent : palette.dimension, 12 * px);
    }
  }

  /** Размер ставится у стены; если место занято, ищется другое вдоль той же стороны, иначе подпись пропускается. */
  #dimensions(data, space) {
    const { ctx, px, palette } = this;
    const size = clamp(11 * px, 0.08, 0.2);
    for (const o of shownObjects(data, "plan").filter((item) => !isFlat(item))) {
      const box = footprint(o);
      // Мебель не запрещает подпись целиком, а лишь отодвигает её: занимаем середину предмета.
      space.taken.push({ x: box.x + box.w * 0.15, y: box.y + box.d * 0.15, w: box.w * 0.7, d: box.d * 0.7 });
    }
    for (const room of data.rooms.filter((r) => !r.points)) {
      const [across, along] = [`${fmt(room.w)} м`, `${fmt(room.d)} м`];
      const shares = [0.5, 0.35, 0.65, 0.2, 0.8];
      if (room.w >= MIN_DIMENSION_PX * px) {
        const width = textWidth(ctx, across, size, 600);
        const spots = [room.y + room.d - 0.18, room.y + 0.18].flatMap((y) => shares.map((k) => [clamp(room.x + room.w * k, room.x + width / 2 + 0.1, room.x + room.w - width / 2 - 0.1), y]));
        const spot = space.first(spots, width + 0.04, size * 1.2);
        if (spot) this.#haloText(across, ...spot, palette.dimension, size);
      }
      if (room.d < MIN_DIMENSION_PX * px) continue;
      const width = textWidth(ctx, along, size, 600);
      const spots = [room.x + 0.18, room.x + room.w - 0.18].flatMap((x) => shares.map((k) => [x, clamp(room.y + room.d * k, room.y + width / 2 + 0.1, room.y + room.d - width / 2 - 0.1)]));
      const spot = space.first(spots, size * 1.2, width + 0.04);
      if (!spot) continue;
      ctx.save();
      ctx.translate(...spot);
      ctx.rotate(-Math.PI / 2);
      this.#haloText(along, 0, 0, palette.dimension, size);
      ctx.restore();
    }
    for (const room of data.rooms.filter((r) => r.points)) this.#polygonDimensions(room, size, space);
  }
  #polygonDimensions(room, size, space) {
    const { ctx, px, palette } = this;
    outline(room).forEach(([x1, y1], i, points) => {
      const [x2, y2] = points[(i + 1) % points.length];
      const length = Math.hypot(x2 - x1, y2 - y1);
      if (length < MIN_DIMENSION_PX * px) return;
      const text = `${fmt(length)} м`;
      const [cx, cy] = [(x1 + x2) / 2 - ((y2 - y1) / length) * 0.2, (y1 + y2) / 2 + ((x2 - x1) / length) * 0.2];
      const reach = Math.max(size * 1.2, textWidth(ctx, text, size, 600) * 0.7);
      if (!space.take(cx, cy, reach, reach)) return;
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.abs(angle) > Math.PI / 2 + 0.01 ? angle + Math.PI : angle);
      this.#haloText(text, 0, 0, palette.dimension, size);
      ctx.restore();
    });
  }

  #measurement(a, highlighted, space) {
    const { ctx, px } = this;
    const [dx, dy] = [a.x2 - a.x1, a.y2 - a.y1];
    const length = Math.hypot(dx, dy);
    const color = highlighted ? this.palette.accent : this.palette.note;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    for (const [x, y] of [[a.x1, a.y1], [a.x2, a.y2]]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.5 * px, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.moveTo(a.x1, a.y1);
    ctx.lineTo(a.x2, a.y2);
    ctx.stroke();
    const [cx, cy] = [(a.x1 + a.x2) / 2, (a.y1 + a.y2) / 2];
    space.take(cx, cy, 50 * px, 30 * px);
    ctx.translate(cx, cy);
    const angle = Math.atan2(dy, dx);
    ctx.rotate(Math.abs(angle) > Math.PI / 2 ? angle - Math.sign(angle) * Math.PI : angle);
    this.#haloText(`${fmt(length)} м`, 0, -12 * px, color, 13 * px, 650);
    ctx.restore();
  }

  /** Обводка цвета бумаги сохраняет читаемость поверх стен и мебели. */
  #haloText(text, x, y, color, size, weight = 600) {
    drawText(this.ctx, text, x, y, { size, weight, color, halo: this.palette.halo, haloWidth: 3.5 * this.px });
  }
}
