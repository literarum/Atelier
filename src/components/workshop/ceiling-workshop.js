/** Мастерская потолка: конструкция, примыкание, ярус, ниша под карниз, световые линии, треки и споты. */
import { html, icon } from "../../core/html.js";
import { fmt, round } from "../../core/utils.js";
import { CEILING_BASES, CEILING_EDGES, KELVINS, LIGHT_SCHEMES, LINE_KINDS, LINE_MAP, NICHE_SIDES } from "../../data/ceiling-options.js";
import { ceilingTotals, ceilingWarnings, lineLength, overOf, overValid, schemeLines, spotGrid } from "../../services/ceiling.js";
import { materialRow, statList } from "../inspector/fields.js";
import { CeilingCanvas } from "./ceiling-canvas.js";
import { Steps, actButton, flagField, mmField, noticeList, numField, pickField, readSetting, stepButtons, tabsRow } from "./workshop-parts.js";

const TABS = [["base", "Потолок"], ["light", "Свет"], ["spots", "Споты"], ["result", "Расчёт"]];
const PROBLEM = "Такое сочетание размеров не подходит. Проверьте значения";
const SPOT = { r: 0.045, lm: 500, k: 4000 };

/** @param o {{dialog, title, over, box, outline, wallHeight, material(), pickMaterial(done), onSave(over)}} */
export const openCeiling = (o) => new CeilingWorkshop(o).open();

class CeilingWorkshop {
  constructor(o) {
    Object.assign(this, o, { tab: "base", selected: null, drawing: null, kind: "line", grid: [3, 2] });
    this.steps = new Steps(structuredClone(o.over ?? {}));
    this.over = this.steps.value;
  }
  get full() {
    return overOf({ over: this.over });
  }
  open() {
    this.dialog.open({
      title: this.title, body: this.#body(), action: "Сохранить потолок", studio: true, isDirty: () => this.dirty,
      onReady: () => {
        const svg = this.dialog.element.querySelector("#ceilingSvg");
        this.canvas = new CeilingCanvas(svg, {
          over: () => this.over, box: this.box, outline: this.outline, selected: () => this.selected, drawing: () => this.drawing,
          select: (target) => this.#select(target),
          change: (over, final) => (final ? this.#commit(over) : ((this.over = over), this.canvas.draw())),
          point: (p) => ((this.drawing = [...this.drawing, p]), this.canvas.draw()),
          finish: () => this.#finish(),
        });
        svg.addEventListener("keydown", (event) => this.#key(event));
      },
      onClose: () => this.canvas?.close(),
      onAct: (data) => this.#act(data),
      onChange: (input) => input.dataset.set && this.#set(...readSetting(input)),
      onConfirm: () => {
        if (!overValid(this.over)) return PROBLEM;
        const { base, drop, frame, niche, lines, spots } = this.full;
        return this.onSave(base === "slab" && !drop && !frame && !niche && !lines.length && !spots.length ? null : this.over);
      },
    });
  }
  #commit(over, selected = this.selected) {
    if (!overValid(over)) {
      this.#show(this.steps.value, this.selected);
      throw Error(PROBLEM);
    }
    this.steps.push(over);
    this.dirty = true;
    this.#show(over, selected);
  }
  #show(over, selected) {
    this.over = over;
    this.selected = selected;
    this.dialog.update(this.#body());
    this.canvas.draw();
  }
  #select(target) {
    this.selected = target;
    if (target) this.tab = target.kind === "spot" ? "spots" : "light";
    this.dialog.update(this.#body());
    this.canvas.draw();
  }
  #line(change) {
    const { lines } = this.full;
    return { ...this.over, lines: lines.with(this.selected.index, { ...lines[this.selected.index], ...change }) };
  }
  /** Свет требует места над полотном: плита без отступа сама становится натяжным потолком. */
  #withRoom(over, need) {
    const o = overOf({ over });
    return { ...over, ...(o.base === "slab" && { base: "stretch" }), ...(o.drop < need && { drop: need }) };
  }
  #finish() {
    const points = this.drawing;
    this.drawing = null;
    if (points.length < 2) {
      this.#show(this.over, null);
      throw Error("Поставьте хотя бы две точки");
    }
    const { lines } = this.full;
    const [, , w, need] = LINE_MAP.get(this.kind);
    this.#commit(this.#withRoom({ ...this.over, lines: [...lines, { kind: this.kind, points, w, lm: 1200, k: 4000 }] }, need), { kind: "line", index: lines.length });
  }
  #act({ act, value }) {
    const o = this.full;
    const { selected } = this;
    const need = LINE_MAP.get(this.kind)[3];
    if (act === "tab") {
      this.tab = value;
      this.#show(this.over, null);
    } else if (act === "undo" || act === "redo") this.#show(this.steps.move(act === "undo" ? -1 : 1), null);
    else if (act === "scheme") this.#commit(this.#withRoom({ ...this.over, lines: schemeLines(value, this.box, this.kind) }, need), { kind: "line", index: 0 });
    else if (act === "draw") {
      this.drawing = [];
      this.#show(this.over, null);
    } else if (act === "finish") this.#finish();
    else if (act === "cancelDraw") {
      this.drawing = null;
      this.#show(this.over, null);
    } else if (act === "pick") this.#select({ kind: "line", index: Number(value) });
    else if (act === "clear") this.#commit({ ...this.over, [value]: [] }, null);
    else if (act === "remove") this.#remove();
    else if (act === "copy") this.#commit({ ...this.over, lines: [...o.lines, { ...structuredClone(o.lines[selected.index]), points: o.lines[selected.index].points.map(([x, y]) => [round(x + 0.3, 3),
      round(y + 0.3, 3)]) }] }, { kind: "line", index: o.lines.length });
    else if (act === "likeAll") {
      const { w, lm, k } = o.lines[selected.index];
      this.#commit({ ...this.over, lines: o.lines.map((l) => ({ ...l, w, lm, k })) });
    } else if (act === "grid") this.#commit(this.#withRoom({ ...this.over, spots: spotGrid(this.box, ...this.grid, o.spots[0] ? { r: o.spots[0].r, lm: o.spots[0].lm, k: o.spots[0].k } : SPOT) }, 0.05), null);
    else if (act === "addSpot") this.#commit(this.#withRoom({ ...this.over, spots: [...o.spots, { x: round(this.box.w / 2, 3), y: round(this.box.d / 2, 3), ...SPOT }] }, 0.05), { kind: "spot", index: o.spots.length });
    else if (act === "material") this.pickMaterial(() => this.dialog.update(this.#body()));
    else if (act === "reset") this.#commit({}, null);
  }
  #remove() {
    const o = this.full;
    const { kind, index, point } = this.selected ?? {};
    if (kind === "spot") this.#commit({ ...this.over, spots: o.spots.toSpliced(index, 1) }, null);
    else if (point !== undefined && o.lines[index].points.length > 2) this.#commit(this.#line({ points: o.lines[index].points.toSpliced(point, 1) }), { kind, index });
    else if (kind) this.#commit({ ...this.over, lines: o.lines.toSpliced(index, 1) }, null);
  }
  #key(event) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const known = step || ["Delete", "Backspace", "Enter", "Escape"].includes(event.key);
    if (!known || (event.key === "Escape" && !this.drawing && !this.selected)) return;
    event.preventDefault();
    event.stopPropagation();
    try {
      if (event.key === "Enter") this.drawing && this.#finish();
      else if (event.key === "Escape") {
        this.drawing = null;
        this.#select(null);
      } else if (!step) this.#remove();
      else if (this.selected) this.#nudge(step.map((v) => v * (event.shiftKey ? 0.001 : 0.01)));
    } catch (error) {
      this.dialog.showError(error.message);
    }
  }
  #nudge([dx, dy]) {
    const o = this.full;
    const { kind, index, point } = this.selected;
    if (kind === "spot") this.#commit({ ...this.over, spots: o.spots.with(index, { ...o.spots[index], x: round(o.spots[index].x + dx, 3), y: round(o.spots[index].y + dy, 3) }) });
    else this.#commit(this.#line({ points: o.lines[index].points.map((p, i) => (point === undefined || point === i ? [round(p[0] + dx, 3), round(p[1] + dy, 3)] : p)) }));
  }
  #set(key, value) {
    if (value === null) throw Error("Введите значение");
    const o = this.full;
    const { index, point } = this.selected ?? {};
    const whole = (change) => this.#commit({ ...this.over, ...change });
    const spot = (change) => whole({ spots: o.spots.with(index, { ...o.spots[index], ...change }) });
    const SETTERS = {
      base: () => whole({ base: value, drop: value === "slab" ? 0 : Math.max(o.drop, CEILING_BASES.find(([id]) => id === value)[2]) }),
      drop: () => whole({ drop: value }), edge: () => whole({ edge: value }), k: () => whole({ k: Number(value) }), lm: () => whole({ lm: value }),
      tier: () => whole({ frame: value ? { w: 0.4, drop: 0.12, lit: true } : undefined }),
      tierW: () => whole({ frame: { ...o.frame, w: value } }), tierDrop: () => whole({ frame: { ...o.frame, drop: value } }), tierLit: () => whole({ frame: { ...o.frame, lit: value } }),
      nicheW: () => whole({ niche: { ...o.niche, w: value } }), nicheD: () => whole({ niche: { ...o.niche, d: value } }),
      kind: () => ((this.kind = value), this.dialog.update(this.#body())),
      lineKind: () => this.#commit(this.#withRoom(this.#line({ kind: value, w: LINE_MAP.get(value)[2] }), LINE_MAP.get(value)[3])),
      lineW: () => this.#commit(this.#line({ w: value })), lineLm: () => this.#commit(this.#line({ lm: value })), lineK: () => this.#commit(this.#line({ k: Number(value) })),
      lineOff: () => this.#commit(this.#line({ off: !value })), closed: () => this.#commit(this.#line({ closed: value })), heads: () => this.#commit(this.#line({ heads: value })),
      px: () => this.#commit(this.#line({ points: o.lines[index].points.with(point, [value, o.lines[index].points[point][1]]) })),
      py: () => this.#commit(this.#line({ points: o.lines[index].points.with(point, [o.lines[index].points[point][0], value]) })),
      n: () => (this.grid = [Math.max(1, value), this.grid[1]]), m: () => (this.grid = [this.grid[0], Math.max(1, value)]),
      sx: () => spot({ x: value }), sy: () => spot({ y: value }), sr: () => spot({ r: value / 2 }), slm: () => spot({ lm: value }), sk: () => spot({ k: Number(value) }),
    };
    if (key.startsWith("niche-")) {
      const side = key.slice(6);
      const sides = value ? [...(o.niche?.sides ?? []), side] : o.niche.sides.filter((s) => s !== side);
      whole({ niche: sides.length ? { w: 0.2, d: 0, ...o.niche, sides } : undefined });
    } else SETTERS[key]();
  }

  #body() {
    const { tab, over, box } = this;
    return html`<div class="studio studio--shop"><div class="studio__main">
        <div class="studio__bar">${stepButtons(this.steps)}<p class="hint">
          ${this.drawing ? "Нажимайте на план, чтобы поставить точки. Двойное нажатие завершает линию." : "Нажмите на линию или светильник, чтобы настроить. Точки и линии можно тянуть."}</p></div>
        <svg id="ceilingSvg" data-live class="shop-canvas shop-canvas--tall" tabindex="0" role="application" aria-label="План потолка"></svg>
        ${this.drawing && html`<div class="field-pair">${actButton("finish", "check", "Готово")}${actButton("cancelDraw", "close", "Отменить", {}, "btn--ghost")}</div>`}
      </div><div class="studio__side">${tabsRow("tab", TABS, tab, "Раздел мастерской")}
        ${{ base: () => this.#basePanel(), light: () => (this.selected?.kind === "line" ? this.#linePanel() : this.#lightPanel()), spots: () => this.#spotsPanel(), result: () => this.#resultPanel() }[tab]()}
        ${noticeList(ceilingWarnings(over, box, this.wallHeight))}</div></div>`;
  }
  #basePanel() {
    const o = this.full;
    return html`<section><h3 class="label">Конструкция</h3>${pickField("base", "Вид потолка", CEILING_BASES, o.base)}
        ${mmField("drop", "Опустить от плиты", o.drop, { max: 1200 })}
        ${o.base !== "slab" && html`${pickField("edge", "Примыкание к стене", CEILING_EDGES, o.edge)}<p class="hint">${CEILING_EDGES.find(([id]) => id === o.edge)[2]}.</p>`}
        ${(o.edge === "float" || o.frame?.lit) && html`<div class="field-pair">${numField("lm", "Свет по периметру, лм/м", o.lm, { min: 0, max: 5000, step: 50 })}${pickField("k", "Оттенок", KELVINS, o.k)}</div>`}
        <p class="hint">Высота в чистоте: ${fmt(this.wallHeight - o.drop)} м.</p></section>
      <section><h3 class="label">Полотно</h3><ul class="list">${materialRow("Отделка потолка", "ceiling", this.material())}</ul></section>
      <section><h3 class="label">Второй ярус</h3>${flagField("tier", "Опущенный короб по периметру", Boolean(o.frame))}
        ${o.frame && html`<div class="field-pair">${mmField("tierW", "Ширина", o.frame.w, { min: 50, max: 1500 })}${mmField("tierDrop", "Высота", o.frame.drop, { min: 20,
          max: 600 })}</div>${flagField("tierLit", "Скрытая подсветка", o.frame.lit)}`}</section>
      <section><h3 class="label">Ниша под карниз</h3>${NICHE_SIDES.map(([side, name]) => flagField(`niche-${side}`, name, Boolean(o.niche?.sides.includes(side))))}
        ${o.niche && html`<div class="field-pair">${mmField("nicheW", "Ширина", o.niche.w, { min: 50, max: 800 })}${mmField("nicheD", "Глубина, 0 — до плиты", o.niche.d, { max: 1200 })}</div>`}</section>
      <section>${actButton("reset", "undo", "Убрать всё: обычный потолок", {}, "btn--ghost")}</section>`;
  }
  #lightPanel() {
    const { lines } = this.full;
    return html`<section><h3 class="label">Новые линии</h3>${pickField("kind", "Что ставим", LINE_KINDS, this.kind)}
        <div class="shapes">${LIGHT_SCHEMES.map(([id, name]) => html`<button type="button" class="shape" data-act="scheme" data-value="${id}" title="${name}">${miniature(id, this.box)}<span>${name}</span>
          </button>`)}</div>
        <p class="hint">Готовая схема заменяет нарисованные линии. Свою форму рисуйте по точкам.</p>${actButton("draw", "edit", "Нарисовать линию")}</section>
      ${lines.length > 0 && html`<section><h3 class="label">На потолке</h3><ul class="list">${lines.map((l, i) => html`<li><button type="button" class="row" data-act="pick" data-value="${i}">
        <span class="row__icon">${icon("strip")}</span>
        <span class="row__text"><span class="row__title">${LINE_MAP.get(l.kind)[1]}</span><span class="row__meta">${fmt(lineLength(l))} м, ${l.off ? "выключена" : `${l.lm} лм/м, ${l.k} К`}</span></span>
          <span class="row__action">${icon("chevron")}</span></button></li>`)}</ul>
        ${actButton("clear", "trash", "Убрать все линии", { value: "lines" }, "btn--danger-quiet")}</section>`}`;
  }
  #linePanel() {
    const { index, point } = this.selected;
    const l = this.full.lines[index];
    return html`<section><h3 class="label">Линия ${index + 1}: ${fmt(lineLength(l))} м</h3>${pickField("lineKind", "Вид", LINE_KINDS, l.kind)}
        <div class="field-pair">${mmField("lineW", "Ширина", l.w, { min: 5, max: 400 })}${numField("lineLm", "Световой поток, лм/м", l.lm, { min: 0, max: 5000, step: 50 })}</div>
        ${pickField("lineK", "Оттенок", KELVINS.some(([v]) => v === l.k) ? KELVINS : [[l.k, `${l.k} К`], ...KELVINS], l.k)}
        ${l.kind === "track" && numField("heads", "Светильников на треке", l.heads ?? 4, { min: 0, max: 24 })}
        ${flagField("lineOff", "Включена", !l.off)}${l.points.length > 2 && flagField("closed", "Замкнуть контур", Boolean(l.closed))}</section>
      ${point !== undefined && html`<section><h3 class="label">Точка ${point + 1}</h3><div class="field-pair">${mmField("px", "От левой стены", l.points[point][0], { min: -60000,
        max: 60000 })}${mmField("py", "От верхней стены", l.points[point][1], { min: -60000, max: 60000 })}</div></section>`}
      <section><div class="stack">${actButton("likeAll", "copy", "Такая же ширина и свет у всех")}${actButton("copy", "plus", "Повторить рядом")}${actButton("remove", "trash",
        point === undefined ? "Удалить линию" : "Удалить точку", {}, "btn--danger-quiet")}</div></section>`;
  }
  #spotsPanel() {
    const { spots } = this.full;
    const s = this.selected?.kind === "spot" && spots[this.selected.index];
    return html`<section><h3 class="label">Сетка светильников</h3><div class="field-pair">${numField("n", "По ширине", this.grid[0], { min: 1, max: 10 })}${numField("m", "По глубине", this.grid[1], { min: 1,
      max: 8 })}</div>
        <div class="stack">${actButton("grid", "grid", "Расставить сеткой")}${actButton("addSpot", "plus", "Добавить один")}</div></section>
      ${s && html`<section><h3 class="label">Светильник ${this.selected.index + 1}</h3><div class="field-pair">${mmField("sx", "От левой стены", s.x)}${mmField("sy", "От верхней стены", s.y)}</div>
        <div class="field-pair">${mmField("sr", "Диаметр", s.r * 2, { min: 30, max: 300 })}${numField("slm", "Световой поток, лм", s.lm, { min: 0, max: 5000, step: 50 })}</div>${pickField("sk", "Оттенок", KELVINS, s.k)}
        ${actButton("remove", "trash", "Удалить светильник", {}, "btn--danger-quiet")}</section>`}
      ${spots.length > 0 && html`<section><p class="hint">Всего: ${spots.length} шт.</p>${actButton("clear", "trash", "Убрать все споты", { value: "spots" }, "btn--danger-quiet")}</section>`}`;
  }
  #resultPanel() {
    const { length, lumen, corners } = ceilingTotals(this.over);
    const o = this.full;
    const { w, d } = this.box;
    return html`<section><h3 class="label">Итого</h3>${statList([
      ["Площадь", `${fmt(w * d)} м²`], ["Периметр профиля", `${fmt(2 * (w + d))} м`], ["Высота в чистоте", `${fmt(this.wallHeight - o.drop)} м`],
      ["Световые линии", `${fmt(length)} м`], ["Углы линий", String(corners)], ["Споты", `${o.spots.length} шт.`], ["Световой поток", `${fmt(lumen, 0)} лм`], ["На квадратный метр", `${fmt(lumen / (w * d), 0)} лм`],
    ])}<p class="hint">Площадь и периметр посчитаны по прямоугольнику комнаты; точные значения попадут в смету. Мощность и блок питания подбирают по паспорту ленты.</p></section>`;
  }
}

function miniature(id, { w, d }) {
  const k = 40 / Math.max(w, d);
  const path = schemeLines(id, { w, d }).map((l) => `${l.points.map(([x, y], i) => `${i ? "L" : "M"}${round(4 + x * k, 1)} ${round(4 + y * k, 1)}`).join("")}${l.closed ? "Z" : ""}`).join("");
  return html`<svg viewBox="0 0 ${round(8 + w * k, 1)} ${round(8 + d * k, 1)}" aria-hidden="true"><rect class="cl-mini" x="4" y="4" width="${round(w * k, 1)}" height="${round(d * k, 1)}"></rect>
    <path class="cl-mini-line" d="${path}"></path></svg>`;
}
