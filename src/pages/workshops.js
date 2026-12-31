/** Выбор материалов, мастерская мебели и мастерская столешниц: что открыть и куда записать результат. */
import { fmt, uid } from "../core/utils.js";
import { openMaterials } from "../components/dialogs/material-dialog.js";
import { openCabinet } from "../components/workshop/cabinet-workshop.js";
import { openCeiling } from "../components/workshop/ceiling-workshop.js";
import { blockFrom, openGlazing } from "../components/workshop/glazing-workshop.js";
import { openKitchen } from "../components/workshop/kitchen-workshop.js";
import { openWorktop } from "../components/workshop/worktop-workshop.js";
import { CABINET_MATS, CABINET_PRESETS } from "../data/cabinet-options.js";
import { CATALOG, itemName } from "../data/catalog.js";
import { objectLines } from "../services/quantities-items.js";
import { newObject } from "../services/editing.js";
import { SURFACE_MAP } from "../data/surfaces.js";
import { innerBox } from "../services/ceiling.js";
import { linesFor } from "../services/cost.js";
import { floorShape } from "../services/finish.js";
import { materialAt } from "../services/finishing.js";
import { buildOf, furnish, topOf } from "../services/furnish.js";
import { outline } from "../services/geometry.js";
import { wallSlot } from "../services/slots.js";
import { sashesOf } from "../services/openings.js";
import { BLOCK_TEMPLATES, GLAZING_TEMPLATES } from "../services/sections.js";
import { allWalls, glazing, insideOf, onWall, roomsBeside, wallThickness } from "../services/walls.js";
import { zoneParts } from "../services/zones.js";
import { kitchenWorktops, presetWorktop, rectWorktop, scaled } from "../services/worktop.js";

const LAID = { floor: (room) => room.lay, finish: (room) => room.finish?.lay, ceiling: (room) => room.ceiling?.lay, finishA: (wall) => wall.finishA?.lay, finishB: (wall) => wall.finishB?.lay };
const choiceOf = (value) => (typeof value === "string" ? { id: value, color: "" } : { id: value.id, color: value.color ?? "" });
const compact = (mats) => Object.fromEntries(Object.entries(mats).map(([slot, { id, color }]) => [slot, color ? { id, color } : id]));
/** Высота верха обычной кухонной столешницы. */
const COUNTER = 0.9;

export class Workshops {
  constructor(studio) {
    this.studio = studio;
  }
  get data() {
    return this.studio.store.data;
  }

  // --- материалы --------------------------------------------------------------

  /** Материал поверхности или части выделенного элемента. */
  material({ target, slot, query }) {
    const { store, edits } = this.studio;
    const { selection, selected } = store;
    const row = this.#row(selection, selected, target, slot);
    if (!row) return;
    const laid = Boolean(LAID[target]);
    const place = selection.kind === "object" ? itemName(selected) : (selected.name ?? "");
    this.#pick({
      title: place ? `${row.label}: ${place}` : row.label, purpose: row.purpose, value: row, laid, lay: LAID[target]?.(selected), query,
      price: this.#priceFor(selection, laid, row),
      shape: target === "floor" ? floorShape(this.data, selected) : null,
      reset: selection.kind === "wall" ? "Как во всём помещении" : "Вернуть обычный материал",
      onReset: () => edits.setMaterial(selection, target, slot, null),
      onApply: (choice) => edits.setMaterial(selection, target, slot, choice),
    });
  }
  #row(selection, selected, target, slot) {
    if (selection.kind !== "wall") return materialAt(this.data, selection, selected, target, slot);
    const { a, b } = roomsBeside(selected, this.data);
    return wallSlot(selected, target, target === "finishA" ? a : b);
  }
  /** Своя цена есть у отделки и у столешницы на заказ; остальное продают целым изделием. */
  #priceFor(selection, laid, row) {
    const { finance } = this.studio;
    if (laid) return finance.materialPrice("m");
    const custom = selection.kind === "object" && row.purpose === "top" && linesFor(this.data, selection).some((l) => l.article === `t:${row.id}`);
    return custom ? finance.materialPrice("t") : null;
  }
  /** Материал кисти: он хранится до нажатия на стену или пол. */
  brush(options) {
    this.#pick({ ...options, price: this.studio.finance.materialPrice("m"), shape: null });
  }
  #pick(options) {
    const { picker, surfaces } = this.studio;
    openMaterials({ dialog: picker, shelf: surfaces, ...options });
  }
  /** Выбор материала из мастерской: она сама хранит результат до сохранения. */
  #pickFor = (label, purpose, value, done, price = null) => this.#pick({ title: label, purpose, value, price, laid: false, onApply: ({ id, color }) => done({ id, color }) });

  // --- мебель -------------------------------------------------------------------

  /** Мастерская из каталога: создаёт новый предмет. */
  create(kind) {
    if (kind === "cabinet") this.#newCabinet();
    else if (kind === "kitchen") this.#newKitchen();
    else this.#newWorktop();
  }
  /** @param keep сохранить ли в каталоге; картинка — снимок для карточки @returns {string | undefined} текст ошибки для окна */
  #place(item, keep) {
    const { edits, projects, library } = this.studio;
    const saved = keep && projects.saveCustomItem({ ...item, id: uid(), ...(typeof keep === "string" && { thumb: keep }) });
    if (keep) library.renderCatalog();
    const placed = edits.addObject(item);
    if (keep && !saved) return "Браузер не дал сохранить предмет в каталоге";
    if (!placed && !keep && !this.data.rooms.length) return "Сначала создайте помещение: предмету негде стоять. Или включите сохранение в каталоге";
    // Сохранённый в каталоге предмет не пропадёт, даже если на плане для него нет места.
    return placed || keep ? undefined : "На плане нет свободного места под такой размер. Сохраните предмет в каталоге или уменьшите его";
  }
  #newCabinet() {
    const preset = CABINET_PRESETS[0];
    const mats = Object.fromEntries(Object.entries(CABINET_MATS).map(([slot, id]) => [slot, choiceOf(id)]));
    this.#cabinet({
      title: "Мастерская мебели", action: "Поставить на план", build: preset.build, size: { w: preset.w, d: preset.d, h: preset.h, z: 0 }, mats, name: "", fresh: true,
      item: { type: "custom", shape: "cabinet", color: "#b5afa3", x: 0, y: 0, rotation: 0 },
      onSave: ({ build, w, d, h, z, mats: chosen, name, worktop }, keep) => this.#place({
        type: "custom", shape: "cabinet", name: name || `Мебель ${fmt(w)} × ${fmt(h)} м`, w, d, h, ...(z && { z }), ...(worktop && build.top && { worktop }),
          color: chosen.front.color || SURFACE_MAP.get(chosen.front.id).color, build, mats: compact(chosen),
      }, keep),
    });
  }
  editCabinet() {
    const { edits, store } = this.studio;
    const o = store.selected;
    const { mats } = furnish(o);
    const all = Object.fromEntries(Object.keys(CABINET_MATS).map((slot) => [slot, choiceOf(mats[slot])]));
    this.#cabinet({
      title: itemName(o), action: "Сохранить", build: buildOf(o), size: { w: o.w, d: o.d, h: o.h }, mats: all, item: o, worktop: o.worktop,
      onSave: ({ build, w, d, h, mats: chosen, worktop }) => edits.setCabinet(o.id, { build, size: { w, d, h }, mats: { ...o.mats, ...compact(chosen) }, worktop }),
    });
  }
  #cabinet({ item, ...options }) {
    openCabinet({
      dialog: this.studio.dialog, ...options,
      furnish: (state) => furnish({ ...item, ...plain(state) }),
      quote: (state) => this.studio.finance.quoteCabinet(furnish({ ...item, ...plain(state) })),
      editTop: (state, done) => this.#benchTop({ ...item, ...plain(state) }, done),
      pickMaterial: (slot, label, purpose, value, done) => this.#pickFor(label, purpose, value, done),
    });
  }

  // --- кухня ----------------------------------------------------------------------

  #newKitchen() {
    const { type } = CATALOG.find((c) => c.kitchen);
    this.#kitchen({ title: "Мастерская кухни", action: "Поставить на план", item: newObject(type), fresh: true, onSave: ({ id: _id, x: _x, y: _y, ...item }, keep, name) => this.#place({ ...item, ...(name && {
      name }) }, keep) });
  }
  editKitchen() {
    const { edits, store } = this.studio;
    const o = store.selected;
    this.#kitchen({ title: itemName(o), action: "Сохранить", item: o, onSave: (item) => edits.setKitchen(o.id, item) });
  }
  #kitchen(options) {
    openKitchen({
      dialog: this.studio.dialog, furnish, ...options,
      quote: (item) => this.studio.finance.quoteLines(objectLines(item, "", null)),
      editTop: (item, done) => this.#benchTop(item, done),
      pickMaterial: (label, purpose, value, done) => this.#pickFor(label, purpose, value, done),
    });
  }

  // --- столешницы ---------------------------------------------------------------

  #newWorktop() {
    const item = { type: "custom", shape: "worktop", color: "#b5afa3", x: 0, y: 0, rotation: 0, z: 0 };
    this.#worktop({
      title: "Мастерская столешниц", action: "Поставить на план", spec: presetWorktop("cornerRight"), material: choiceOf("quartz.white"), body: null, free: true, fresh: true,
      furnish: (spec, material) => ({ ...furnish({ ...item, w: 1, d: 1, h: spec.t, z: COUNTER, worktop: spec, mats: { main: material } }), floor: null }),
      onSave: (spec, material, keep, name) => {
        const saved = this.studio.edits.freeWorktop(spec);
        return this.#place({
          type: "custom", shape: "worktop", name: name || `Столешница ${fmt(saved.w)} × ${fmt(saved.d)} м`, ...saved, z: Math.max(0, Math.round((COUNTER - spec.t) * 1000) / 1000),
          color: material.color || SURFACE_MAP.get(material.id).color, mats: compact({ main: material }),
        }, keep);
      },
    });
  }
  editWorktop() {
    const { edits, store } = this.studio;
    const o = store.selected;
    const spec = furnish(o);
    const [name] = spec.model;
    const slot = name === "worktop" || name === "table" ? "main" : "top";
    const free = name === "worktop";
    this.#worktop({
      title: `Столешница: ${itemName(o)}`, action: "Сохранить столешницу", spec: topOf(o) ?? usualTop(o, spec), material: choiceOf(spec.mats[slot]), free,
      body: free ? null : { w: o.w, d: o.d, marks: marksOf(o) },
      furnish: (top, material) => {
        const shown = furnish({ ...o, ...(free && { h: top.t }), worktop: { ...top, fit: undefined }, mats: { ...o.mats, [slot]: material } });
        return free ? { ...shown, floor: null } : shown;
      },
      onSave: (top, material) => edits.setWorktop(o.id, top, { slot, ...material }),
      onReset: o.worktop && !(free && o.type === "custom") ? () => edits.setWorktop(o.id, null) : null,
    });
  }
  /** Столешница внутри мастерской мебели: результат возвращается туда, а не в проект. */
  #benchTop(o, done) {
    const spec = furnish(o);
    this.#worktop({
      dialog: this.studio.bench, title: `Столешница: ${itemName(o)}`, action: "Готово", spec: topOf(o) ?? usualTop(o, spec), material: choiceOf(spec.mats.top), free: false, body: { w: o.w, d: o.d, marks: marksOf(o) },
      furnish: (top, material) => furnish({ ...o, worktop: { ...top, fit: undefined }, mats: { ...o.mats, top: material } }),
      onSave: (top, material) => void done(top, material), onReset: null,
    });
  }

  // --- потолок ------------------------------------------------------------------

  editCeiling() {
    const { store, edits } = this.studio;
    const { selection, selected } = store;
    const { data } = this;
    const box = innerBox(data, selected);
    const half = data.settings.wallThickness / 2;
    openCeiling({
      dialog: this.studio.dialog, title: `Потолок: ${selected.name}`, over: selected.over, box, wallHeight: data.settings.wallHeight,
      outline: zoneParts(data.rooms, selected).map((r) => shrink(outline(r), half).map(([x, y]) => [x - box.x, y - box.y])),
      material: () => materialAt(this.data, selection, store.selected, "ceiling"),
      pickMaterial: (done) => {
        const row = materialAt(this.data, selection, store.selected, "ceiling");
        this.#pick({ title: row.label, purpose: row.purpose, value: row, laid: true, lay: store.selected.ceiling?.lay, onApply: (choice) => {
          const error = edits.setMaterial(selection, "ceiling", undefined, choice);
          done();
          return error;
        } });
      },
      onSave: (over) => edits.setCeiling(selected.id, over),
    });
  }
  // --- окна и балконы ------------------------------------------------------------

  /** Блок в стене комнаты или остекление стены балкона. */
  editGlazing() {
    const { store, edits } = this.studio;
    const { selection, selected } = store;
    const { data } = this;
    const { wallHeight } = data.settings;
    const own = selection.kind === "opening";
    const wall = own ? allWalls(data).find((w) => onWall(selected, w)) : selected;
    const source = own ? selected : glazing({ ...data, openings: [] }).find((o) => o.glazing === wall.id);
    const inside = insideOf(source, data, wall);
    const { a, b } = roomsBeside(wall, data);
    const { sections, width, height, fit, mats } = source;
    openGlazing({
      dialog: this.studio.dialog, title: own ? "Окно и балконный блок" : "Остекление балкона", inside, thickness: wallThickness(wall, data.settings), fixed: !own,
      value: sections ? { sections, width, height, ...(fit && { fit }), ...(mats && { mats }) } : blockFrom(source, sashesOf(source), inside),
      templates: own ? BLOCK_TEMPLATES : GLAZING_TEMPLATES, maxHeight: wallHeight, maxWidth: Math.min(6, wall.end - wall.start - 0.1),
      wall: wallSlot(wall, inside > 0 ? "finishB" : "finishA", (inside > 0 ? b : a) ?? a ?? b),
      pickMaterial: (row, done) => this.#pickFor(row.label, row.purpose, row, done),
      onSave: (value) => (own ? edits.setBlock(selected.id, value) : edits.setGlass(wall, value)),
      onReset: !own && wall.glass ? () => edits.setGlass(wall, null) : null,
    });
  }
  #worktop(options) {
    openWorktop({
      dialog: this.studio.dialog, ...options, quote: (spec, material) => this.studio.finance.quoteWorktop(spec, material), 
      pickMaterial: (value, done) => this.#pickFor("Столешница", "top", value, done, this.studio.finance.materialPrice("t")),
    });
  }
}

/** Столешница, которая у предмета сейчас: с неё начинается настройка. */
function usualTop(o, { model: [name, params], size }) {
  if (name === "kitchenrun") return kitchenWorktops(o.modules, o.d)[0] ?? rectWorktop(o.w, o.d);
  if (name === "cabinet") return rectWorktop(o.w, o.d, { t: size.build.top });
  const t = params.t ?? 0.028;
  const round = params.shape === "round" || params.shape === "oval";
  if (round) return { ...scaled(presetWorktop("round"), o.w, o.d), t };
  const plain = rectWorktop(o.w, o.d, { t });
  return { ...plain, points: plain.points.map((p) => ({ ...p, side: "open", r: params.shape === "soft" ? 0.08 : 0.004 })) };
}
/** Контур по чистовым стенам: каждая сторона отступает внутрь на половину толщины стены. */
function shrink(ring, by) {
  const [xs, ys] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const size = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  return ring.map((p) => p.map((v, i) => middle[i] + (v - middle[i]) * (1 - (2 * by) / size[i])));
}
/** Состояние мастерской шкафа в поля предмета. */
const plain = ({ build, w, d, h, mats, worktop }) => ({ params: undefined, build, w, d, h, mats, worktop: build.top ? worktop : undefined });
/** Границы модулей кухни: по ним удобно ставить вырезы. */
function marksOf(o) {
  let x = -o.w / 2;
  return (o.modules ?? []).slice(0, -1).map((m) => (x += m.w));
}
