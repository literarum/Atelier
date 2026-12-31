/** Мастерская мебели: шкаф, комод, тумба или стеллаж по своим размерам — от секций до деталировки. */
import { html, icon } from "../../core/html.js";
import { fmt, millimetres, round } from "../../core/utils.js";
import { BASES, CABINET_LIMITS as L, CABINET_PRESETS, CABINET_SLOTS, DOORS, EDGES, FILLS, FRONTS, HANDLES, THICKNESSES } from "../../data/cabinet-options.js";
import { SURFACE_MAP } from "../../data/surfaces.js";
import { cabinetParts, cabinetValid, cabinetWarnings, cutList } from "../../services/cabinet.js";
import { downloadText } from "../../services/download.js";
import { cabinetCsv, plateName } from "../../services/workshop-files.js";
import { quoteSection } from "../budget/cost-parts.js";
import { materialRow } from "../inspector/fields.js";
import { CabinetCanvas } from "./cabinet-canvas.js";
import { PreviewPane, previewPane } from "./preview-pane.js";
import { Steps, actButton, actIcon, flagField, mmField, noticeList, numField, pickField, readSetting, stepButtons, tabsRow, textSetting } from "./workshop-parts.js";

const TABS = [["body", "Корпус"], ["cell", "Секция"], ["look", "Фасады"], ["cut", "Раскрой"]];
const COUNTED = { shelves: "Полок", drawers: "Ящиков", basket: "Корзин", shoes: "Полок для обуви" };
const NEW_CELL = { h: null, fill: "shelves", n: 1, front: "none" };
const PROBLEM = "Из таких размеров шкаф не собрать";

/**
 * @param o {{dialog, title, action, build, size: {w, d, h}, mats: {slot: {id, color}}, fresh, furnish(state), editTop(state, done), pickMaterial(slot, label, purpose, current, done), onSave(state, keep)}}
 * fresh — новый предмет: предлагаются заготовки и сохранение в каталог
 */
export function openCabinet(o) {
  new CabinetWorkshop(o).open();
}
/** Размер каждой части — «сколько останется». */
const allFree = (list, side) => list.map((part) => ({ ...part, [side]: null }));
/** Хотя бы одна часть, последняя, занимает остаток: иначе сумма размеров не сошлась бы с изделием. */
const lastFree = (list, side) => list.map((part, i) => (i === list.length - 1 ? { ...part, [side]: null } : part));

class CabinetWorkshop {
  constructor(o) {
    Object.assign(this, { name: "" }, o, { tab: "body", at: [0, 0], keep: true });
    this.steps = new Steps(structuredClone({ build: o.build, ...o.size, mats: o.mats, worktop: o.worktop }));
    this.state = this.steps.value;
  }
  open() {
    this.dialog.open({
      title: this.title,
      body: this.#body(),
      action: this.action,
      studio: true,
      isDirty: () => this.dirty,
      onReady: () => {
        const root = this.dialog.element;
        this.pane = new PreviewPane(root);
        this.canvas = new CabinetCanvas(root.querySelector("#cabinetSvg"), {
          state: () => this.state,
          selected: () => this.at,
          select: (column, cell) => this.#select(column, cell),
          resize: (...args) => this.#resize(...args),
        });
        this.pane.show(this.furnish(this.state));
      },
      onClose: () => {
        this.pane?.close();
        this.canvas?.close();
      },
      onAct: (data) => this.#act(data),
      onChange: (input) => input.dataset.set && this.#set(...readSetting(input)),
      onConfirm: () => (this.#valid(this.state) ? this.onSave({ ...this.state, name: this.name.trim() }, this.keep && (this.pane.snapshot() ?? true)) : PROBLEM),
    });
  }

  // --- состояние ----------------------------------------------------------------

  #valid({ build, w, d, h }) {
    if (!cabinetValid(build)) return false;
    return cabinetParts(build, { w, d, h }).cells.every((c) => c.w > 0.03 && c.h > 0.03 && c.d > 0.05);
  }
  #commit(change, at = this.at) {
    const next = { ...this.state, ...change };
    if (!this.#valid(next)) throw Error(PROBLEM);
    this.steps.push(next);
    this.dirty = true;
    this.#restore(next, at);
  }
  #restore(state, at = this.at) {
    this.state = state;
    const column = Math.min(at[0], state.build.columns.length - 1);
    this.at = [column, Math.min(at[1], state.build.columns[column].cells.length - 1)];
    this.#draw();
  }
  #draw() {
    this.dialog.update(this.#body());
    this.canvas.draw();
    this.pane.show(this.furnish(this.state));
  }
  #select(column, cell) {
    this.at = [column, cell];
    if (this.tab === "body" || this.tab === "cut") this.tab = "cell";
    this.dialog.update(this.#body());
    this.canvas.draw();
  }
  #build(change) {
    return { build: { ...this.state.build, ...change } };
  }
  #columns(columns) {
    return this.#build({ columns });
  }
  #column(change) {
    const { columns } = this.state.build;
    return this.#columns(columns.with(this.at[0], { ...columns[this.at[0]], ...change }));
  }
  #cell(change) {
    const { cells } = this.state.build.columns[this.at[0]];
    return this.#column({ cells: cells.with(this.at[1], { ...cells[this.at[1]], ...change }) });
  }
  /** Перетаскивание перегородки: соседние секции меняются размером, остальные остаются как были. */
  #resize(axis, column, sizes, index, final) {
    if (final) {
      this.#commit({ build: this.state.build });
      return;
    }
    const { columns } = this.state.build;
    // Последняя часть подстраивается сама, чтобы сумма всегда сходилась с габаритом.
    const free = index === sizes.length - 1 ? index : sizes.length - 1;
    const value = (i) => (i === free ? null : round(sizes[i], 4));
    const next = axis === "x" ? columns.map((c, i) => ({ ...c, w: value(i) })) : columns.with(column, { ...columns[column], cells: columns[column].cells.map((q, i) => ({ ...q, h: value(i) })) });
    const state = { ...this.state, ...this.#columns(next) };
    if (!this.#valid(state)) return;
    this.state = state;
    this.canvas.draw();
    this.pane.show(this.furnish(state));
  }

  #act({ act, value, slot }) {
    if (act === "undo" || act === "redo") this.#restore(this.steps.move(act === "undo" ? -1 : 1));
    else (this.#acts[act] ?? this.#layout[act])?.(act === "material" ? slot : value);
  }
  #acts = {
    tab: (value) => {
      this.tab = value;
      this.dialog.update(this.#body());
    },
    doors: () => this.pane.toggleDoors(),
    preset: (value) => {
      const { build, w, d, h, z = 0 } = CABINET_PRESETS.find((p) => p.id === value);
      this.#commit({ build: structuredClone(build), ...(this.fresh && { w, d, h, z }) }, [0, 0]);
    },
    material: (slot) => {
      const { mats } = this.state;
      const [, label, purpose] = CABINET_SLOTS.find(([key]) => key === slot);
      this.pickMaterial(slot, label, purpose, mats[slot], (choice) => this.#commit({ mats: { ...this.state.mats, [slot]: choice } }));
    },
    worktop: () => this.editTop(this.state, (worktop, top) => this.#commit({ worktop: { ...worktop, fit: [this.state.w, this.state.d] }, mats: { ...this.state.mats, top } })),
    plainTop: () => this.#commit({ worktop: undefined }),
    csv: () => downloadText("detalirovka.csv", cabinetCsv(this.state.build, this.state, this.title), "text/csv;charset=utf-8"),
  };
  /** Колонки и секции: добавить, скопировать, передвинуть, выровнять, убрать. */
  #layout = {
    columnAdd: () => this.#insertColumn({ w: null, cells: [{ ...NEW_CELL }] }, 0),
    columnCopy: () => this.#insertColumn(structuredClone(this.#chosen), this.at[1]),
    columnRemove: () => this.#commit(this.#columns(lastFree(this.state.build.columns.toSpliced(this.at[0], 1), "w"))),
    columnMove: (value) => {
      const [ci, qi] = this.at;
      const to = ci + Number(value);
      this.#commit(this.#columns(this.state.build.columns.toSpliced(ci, 1).toSpliced(to, 0, this.#chosen)), [to, qi]);
    },
    columnEven: () => this.#commit(this.#columns(allFree(this.state.build.columns, "w"))),
    cellAdd: () => {
      const { cells } = this.#chosen;
      const [ci, qi] = this.at;
      if (cells.length >= L.cells) throw Error(`Не больше ${L.cells} секций в колонке`);
      this.#commit(this.#column({ cells: allFree(cells.toSpliced(qi + 1, 0, { ...NEW_CELL, front: cells[qi].front }), "h") }), [ci, qi + 1]);
    },
    cellRemove: () => this.#commit(this.#column({ cells: lastFree(this.#chosen.cells.toSpliced(this.at[1], 1), "h") })),
    cellMove: (value) => {
      const { cells } = this.#chosen;
      const [ci, qi] = this.at;
      const to = qi + Number(value);
      this.#commit(this.#column({ cells: cells.toSpliced(qi, 1).toSpliced(to, 0, cells[qi]) }), [ci, to]);
    },
    cellEven: () => this.#commit(this.#column({ cells: allFree(this.#chosen.cells, "h") })),
  };
  #insertColumn(column, cell) {
    const { columns } = this.state.build;
    const at = this.at[0] + 1;
    if (columns.length >= L.columns) throw Error(`Не больше ${L.columns} колонок`);
    this.#commit(this.#columns(allFree(columns.toSpliced(at, 0, column), "w")), [at, cell]);
  }

  #set(key, value) {
    if (key === "name" || key === "keep") this[key] = value;
    else if (key === "column") this.#select(Number(value), 0);
    else if (key === "cell") this.#select(this.at[0], Number(value));
    else if (value === null && !["cw", "ch"].includes(key)) throw Error("Введите размер");
    else {
      const next = this.#fields[key]?.(value);
      if (next) this.#commit(next);
    }
  }
  /** Поле панели → что меняется в изделии. */
  #fields = {
    ...Object.fromEntries(["w", "d", "h"].map((key) => [key, (v) => ({ [key]: v })])),
    ...Object.fromEntries(["baseH", "top", "over", "back", "rails", "style", "handle"].map((key) => [key, (v) => this.#build({ [key]: v })])),
    ...Object.fromEntries(["t", "edge", "sliding"].map((key) => [key, (v) => this.#build({ [key]: Number(v) })])),
    base: (base) => this.#build({ base, baseH: base === "none" ? 0 : this.state.build.baseH || 0.1 }),
    hasTop: (on) => this.#build({ top: on ? 0.026 : 0, over: on ? 0.01 : 0 }),
    cw: (w) => this.#column({ w }),
    ch: (h) => this.#cell({ h }),
    fill: (fill) => this.#cell({ fill, n: COUNTED[fill] ? Math.max(1, this.#current.n) : 1, ...(fill === "drawers" && { front: "none", glass: undefined }) }),
    n: (v) => this.#cell({ n: Math.round(v) }),
    front: (front) => this.#cell({ front }),
    glass: (on) => this.#cell({ glass: on || undefined }),
    open: (on) => this.#cell({ open: on || undefined }),
  };
  get #chosen() {
    return this.state.build.columns[this.at[0]];
  }
  get #current() {
    return this.state.build.columns[this.at[0]].cells[this.at[1]];
  }

  // --- разметка -------------------------------------------------------------------

  #body() {
    const { state, tab } = this;
    return html`<div class="studio studio--shop">
      <div class="studio__main">
        <div class="studio__bar">${stepButtons(this.steps)}<p class="hint">Нажмите на секцию, чтобы настроить её. Перегородки и полки между секциями можно двигать.</p></div>
        <svg id="cabinetSvg" class="shop-canvas" tabindex="0" role="application" aria-label="Вид спереди. Стрелки выбирают секцию" data-live></svg>
        ${previewPane("Мебель в объёме", { opens: "дверцы" })}
      </div>
      <div class="studio__side">
        ${tabsRow("tab", TABS, tab, "Раздел мастерской")}
        ${tab === "body" && this.#bodyPanel()}${tab === "cell" && this.#cellPanel()}${tab === "look" && this.#lookPanel()}${tab === "cut" && this.#cutPanel()}
        ${tab !== "cut" && noticeList(cabinetWarnings(state.build, state))}
      </div></div>`;
  }
  #bodyPanel() {
    const { build, w, d, h } = this.state;
    return html`<section><h3 class="label">Заготовки</h3><div class="tiles">
        ${CABINET_PRESETS.map((p) => html`<button type="button" class="tile" data-act="preset" data-value="${p.id}">${icon(p.icon)}<span>${p.name}</span></button>`)}</div>
        ${!this.fresh && html`<p class="hint">Заготовка сменит секции, а габариты предмета останутся.</p>`}</section>
      <section><h3 class="label">Габариты</h3><div class="field-pair">${mmField("w", "Ширина", w, { min: 100, max: 6000 })}${mmField("h", "Высота", h, { min: 100, max: 4000 })}</div>
        ${mmField("d", "Глубина вместе с фасадом", d, { min: 80, max: 1500 })}</section>
      <section><h3 class="label">Плита</h3><div class="field-pair">${pickField("t", "Толщина", THICKNESSES, build.t)}${pickField("edge", "Кромка", EDGES, build.edge)}</div>${flagField("back", "Задняя стенка",
        build.back)}</section>
      <section><h3 class="label">Основание</h3><div class="field-pair">${pickField("base", "Вид", BASES, build.base)}${build.base !== "none" && mmField("baseH", "Высота", build.baseH, { max: 600 })}</div></section>
      <section><h3 class="label">Верх</h3>${flagField("hasTop", "Отдельная столешница", build.top > 0)}
        ${build.top > 0 && html`<div class="field-pair">${mmField("top", "Толщина", build.top, { min: 6, max: 120 })}${mmField("over", "Свес", build.over, { max: 400 })}</div>
          <div class="stack">${actButton("worktop", "vector", this.state.worktop ? "Изменить форму и вырезы" : "Форма, вырезы и кромка столешницы")}
            ${this.state.worktop && actButton("plainTop", "undo", "Вернуть обычную", {}, "btn--ghost")}</div>`}
        ${flagField("rails", "Царги вместо крышки: под мойку и варочную панель", Boolean(build.rails))}</section>
      ${this.fresh && html`<section>${textSetting("name", "Название", this.name, "Например, шкаф в прихожую")}${flagField("keep", "Сохранить в каталоге, в разделе «Мои предметы»", this.keep)}</section>`}`;
  }
  #cellPanel() {
    const { build } = this.state;
    const [ci, qi] = this.at;
    const { columns } = build;
    const { cells, w } = columns[ci];
    const q = cells[qi];
    const { cells: real } = cabinetParts(build, this.state);
    const c = real.find((r) => r.column === ci && r.index === qi);
    const doors = q.fill !== "drawers" && build.sliding < 2;
    return html`<section><h3 class="label">Что настраиваем</h3><div class="field-pair">${pickField("column", "Колонка слева", columns.map((_, i) => [i, `${i + 1} из ${columns.length}`]), ci)}${pickField("cell",
      "Секция сверху", cells.map((_, i) => [i, `${i + 1} из ${cells.length}`]), qi)}</div></section>
      <section><h3 class="label">Наполнение</h3>${pickField("fill", "Внутри", FILLS, q.fill)}
        ${COUNTED[q.fill] && numField("n", COUNTED[q.fill], q.n, { min: q.fill === "shelves" ? 0 : 1, max: L.items })}
        ${doors && pickField("front", "Фасад", DOORS, q.front)}${doors && q.front !== "none" && flagField("glass", "Фасад со стеклом", q.glass)}
        ${q.fill === "empty" && q.front === "none" && cells.length === 1 && flagField("open", "Место для ног: без дна и цоколя", q.open)}
        ${mmField("ch", "Высота внутри", q.h, { min: L.minCell * 1000, max: 4000, placeholder: `авто: ${millimetres(c.h)}` })}
        <div class="stack">${actButton("cellAdd", "plus", "Добавить секцию ниже")}</div>
        <div class="icon-row">${actIcon("cellMove", "arrow-up", "Поднять секцию", { value: -1, disabled: qi === 0 })}${actIcon("cellMove", "arrow-down", "Опустить секцию", { value: 1,
          disabled: qi === cells.length - 1 })}
          ${actIcon("cellEven", "spread-y", "Секции одной высоты", { disabled: cells.length < 2 })}${actIcon("cellRemove", "trash", "Убрать секцию", { disabled: cells.length < 2 })}</div></section>
      <section><h3 class="label">Колонка</h3>${mmField("cw", "Ширина внутри", w, { min: L.minCell * 1000, max: 6000, placeholder: `авто: ${millimetres(c.w)}` })}
        <p class="hint">Пустое поле — размер подбирается по остатку.</p>
        <div class="stack">${actButton("columnAdd", "plus", "Добавить колонку справа")}${actButton("columnCopy", "copy", "Повторить колонку")}</div>
        <div class="icon-row">${actIcon("columnMove", "arrow-left", "Сдвинуть колонку влево", { value: -1, disabled: ci === 0 })}${actIcon("columnMove", "arrow-right", "Сдвинуть колонку вправо", { value: 1,
          disabled: ci === columns.length - 1 })}
          ${actIcon("columnEven", "spread-x", "Колонки одной ширины", { disabled: columns.length < 2 })}${actIcon("columnRemove", "trash", "Убрать колонку", { disabled: columns.length < 2 })}</div></section>`;
  }
  #lookPanel() {
    const { build, mats } = this.state;
    const shown = CABINET_SLOTS.filter(([slot]) => (slot !== "top" || build.top > 0) && (slot !== "glass" || build.columns.some((c) => c.cells.some((q) => q.glass))));
    return html`<section><h3 class="label">Фасады</h3>${pickField("style", "Рисунок", FRONTS, build.style)}${pickField("handle", "Ручки", HANDLES, build.handle)}
        ${pickField("sliding", "Двери-купе", [[0, "Нет"], ...[2, 3, 4, 5, 6].map((n) => [n, `${n} полотна`.replace(/([56]) полотна/, "$1 полотен")])], build.sliding)}
        ${build.sliding > 1 && html`<p class="hint">Двери-купе закрывают весь шкаф, поэтому фасады секций не видны. На рельсы уходит 10 см глубины.</p>`}</section>
      <section><h3 class="label">Материалы</h3><ul class="list">${shown.map(([slot, label]) => {
        const choice = mats[slot];
        return materialRow(label, "slot", { ...choice, name: `${SURFACE_MAP.get(choice.id).name}${choice.color ? ", свой цвет" : ""}` }, slot);
      })}</ul></section>`;
  }
  #cutPanel() {
    const { build } = this.state;
    const { rows, hardware, area, edge, weight, parts } = cutList(build, this.state);
    const notes = cabinetWarnings(build, this.state);
    const plates = [["ДСП", area.chip], ["МДФ для фасадов", area.mdf], ["ХДФ", area.hdf]].filter(([, v]) => v > 0.001);
    return html`<section><h3 class="label">Итого</h3><dl class="stats">${[["Деталей", parts], ...plates.map(([name, v]) => [name, `${fmt(v)} м²`]), ["Кромка", `${fmt(edge, 1)} м`], ["Масса, примерно",
      `${fmt(weight, 0)} кг`]].map(([name, value]) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`)}</dl>
        ${notes.length ? noticeList(notes) : html`<p class="notice notice--ok">${icon("check")}<span>Замечаний к конструкции нет.</span></p>`}
        <div class="stack">${actButton("csv", "upload", "Деталировка CSV")}</div></section>
      ${quoteSection("Стоимость деталей", this.quote(this.state))}
      <section><h3 class="label">Детали, мм</h3>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Список деталей"><table>
          <thead><tr><th scope="col">Деталь</th><th scope="col">Длина</th><th scope="col">Ширина</th><th scope="col">Шт.</th></tr></thead>
        <tbody>${rows.map((r) => html`<tr><th scope="row">${r.name}<small>${plateName(r.material)} ${r.thick}</small></th><td>${r.length}</td><td>${r.width}</td><td>${r.count}</td>
          </tr>`)}</tbody></table></div></section>
      <section><h3 class="label">Фурнитура</h3><dl class="stats">${hardware.map((p) => html`<div><dt>${p.name}</dt><dd>${p.count}</dd></div>`)}</dl>
        <p class="hint">Размеры даны без кромки: она добавит свою толщину. Перед заказом покажите список тому, кто будет пилить и собирать: зазоры и присадка зависят от вашей фурнитуры.</p></section>`;
  }
}
