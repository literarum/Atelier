/** Мастерская кухни: модули ряда, исполнение, материалы и столешница в одном окне. */
import { html, icon } from "../../core/html.js";
import { fmt, millimetres, round, sum } from "../../core/utils.js";
import { KITCHEN_MODULES } from "../../data/catalog.js";
import { optionsOf } from "../../data/options.js";
import { setKitchenModules } from "../../services/editing.js";
import { setParam } from "../../services/finishing.js";
import { modelOf } from "../../services/furnish.js";
import { objectSlots } from "../../services/slots.js";
import { worktopBox } from "../../services/worktop.js";
import { quoteSection } from "../budget/cost-parts.js";
import { materialRow, optionField } from "../inspector/fields.js";
import { PreviewPane, previewPane } from "./preview-pane.js";
import { Steps, actButton, actIcon, flagField, mmField, noticeList, pickField, readSetting, stepButtons, tabsRow, textSetting } from "./workshop-parts.js";

const TABS = [["row", "Модули"], ["look", "Вид"], ["top", "Столешница"], ["price", "Цена"]];
const ICONS = { base: "cabinet", drawers: "list", sink: "sink", hob: "stove", dishwasher: "washer", washer: "washer", tall: "wardrobe", fridge: "fridge" };

/** @param o {{dialog, title, action, item, fresh, furnish(item), quote(item), pickMaterial(label, purpose, value, done), editTop(item, done), onSave(item, keep, name)}} */
export function openKitchen(o) {
  new KitchenWorkshop(o).open();
}

class KitchenWorkshop {
  constructor(o) {
    const { item, ...rest } = o;
    Object.assign(this, { name: "", keep: false }, rest, { tab: "row", at: 0 });
    this.steps = new Steps(structuredClone(item));
  }
  get item() {
    return this.steps.value;
  }
  open() {
    this.dialog.open({
      title: this.title, body: this.#body(), action: this.action, studio: true,
      isDirty: () => this.dirty,
      onReady: () => {
        this.pane = new PreviewPane(this.dialog.element);
        this.pane.show(this.furnish(this.item));
      },
      onClose: () => this.pane?.close(),
      onAct: (data, button) => this.#act(data, button),
      onChange: (input) => this.#change(input),
      onConfirm: () => this.onSave(this.item, this.keep && (this.pane.snapshot() ?? true), this.name.trim()),
    });
  }
  #commit(change) {
    const next = structuredClone(this.item);
    change(next);
    this.steps.push(next);
    this.dirty = true;
    this.#draw();
  }
  #draw() {
    this.at = Math.min(this.at, this.item.modules.length - 1);
    this.dialog.update(this.#body());
    this.pane.show(this.furnish(this.item));
  }
  #modules(change) {
    this.#commit((item) => setKitchenModules(item, change(item.modules)));
  }
  #act({ act, value, slot }, button) {
    const { at } = this;
    if (act === "tab" || act === "module") {
      this[act === "tab" ? "tab" : "at"] = act === "tab" ? value : Number(value);
      if (act === "module") this.tab = "row";
      this.dialog.update(this.#body());
    } else if (act === "undo" || act === "redo") {
      this.steps.move(act === "undo" ? -1 : 1);
      this.#draw();
    } else if (act === "doors") {
      const open = this.pane.toggleDoors();
      button.setAttribute("aria-pressed", String(open));
      button.querySelector("span").textContent = open ? "Закрыть дверцы" : "Открыть дверцы";
    } else if (act === "add") {
      this.at += 1;
      this.#modules((list) => list.toSpliced(at + 1, 0, { kind: "base", w: 0.6 }));
    } else if (act === "remove") this.#modules((list) => list.toSpliced(at, 1));
    else if (act === "move") {
      this.at = at + Number(value);
      this.#modules((list) => list.toSpliced(at, 1).toSpliced(at + Number(value), 0, list[at]));
    } else if (act === "material") {
      const row = objectSlots(this.item, this.furnish(this.item)).find((r) => r.slot === slot);
      this.pickMaterial(row.label, row.purpose, row, (choice) => this.#commit((item) => (item.mats = { ...item.mats, [slot]: choice })));
    } else if (act === "worktop") this.editTop(this.item, (spec, material) => this.#commit((item) => {
      item.worktop = { ...spec, fit: [item.w, item.d] };
      item.mats = { ...item.mats, top: material };
    }));
    else if (act === "plainTop") this.#commit((item) => delete item.worktop);
  }
  #change(input) {
    const { control } = input.dataset;
    if (control?.startsWith("param-")) {
      const value = input.type === "checkbox" ? input.checked : input.type === "number" || input.type === "range" ? Number(input.value) : input.value;
      this.#commit((item) => setParam(item, control.slice(6), value));
      return;
    }
    if (!input.dataset.set) return;
    const [key, value] = readSetting(input);
    const { at } = this;
    if (key === "name" || key === "keep") this[key] = value;
    else if (key === "kind") this.#modules((list) => {
      const { widths } = KITCHEN_MODULES[value];
      const { w } = list[at];
      return list.with(at, { kind: value, w: widths.includes(w) ? w : widths.at(-1) });
    });
    else if (value === null) throw Error("Введите размер");
    else if (key === "mw") this.#modules((list) => list.with(at, { ...list[at], w: value }));
    else this.#commit((item) => (item[key] = value));
  }

  // --- разметка -------------------------------------------------------------------

  #body() {
    const { item, tab } = this;
    return html`<div class="studio studio--shop studio--kitchen">
      <div class="studio__main">
        <div class="studio__bar">${stepButtons(this.steps)}<p class="hint">Нажмите на модуль, чтобы настроить его. Ряд идёт слева направо, если смотреть на фасады.</p></div>
        <div class="kitchen-row" role="group" aria-label="Модули">${item.modules.map((m, i) => html`<button type="button" class="kitchen-module" data-act="module" data-value="${i}" data-grow="${m.w}"
          aria-pressed="${String(i === this.at)}" aria-label="${i + 1}. ${KITCHEN_MODULES[m.kind].name}, ${millimetres(m.w)} мм">${icon(ICONS[m.kind])}<span>${millimetres(m.w)}</span></button>`)}</div>
        ${previewPane("Кухня в объёме", { doors: true })}
      </div>
      <div class="studio__side">${tabsRow("tab", TABS, tab, "Раздел мастерской")}
        ${{ row: () => this.#rowPanel(), look: () => this.#lookPanel(), top: () => this.#topPanel(), price: () => quoteSection("Стоимость кухни", this.quote(item)) }[tab]()}
        ${noticeList(warnings(item))}</div></div>`;
  }
  #rowPanel() {
    const { item, at } = this;
    const m = item.modules[at];
    return html`<section><h3 class="label">Модуль ${at + 1} из ${item.modules.length}</h3>
        ${pickField("kind", "Что здесь", Object.entries(KITCHEN_MODULES).map(([key, { name }]) => [key, name]), m.kind)}
        ${mmField("mw", "Ширина", m.w, { min: 150, max: 1500 })}<p class="hint">Обычные ширины: ${KITCHEN_MODULES[m.kind].widths.map(millimetres).join(", ")} мм.</p>
        <div class="stack">${actButton("add", "plus", "Добавить модуль справа")}</div>
        <div class="icon-row">${actIcon("move", "arrow-left", "Сдвинуть модуль влево", { value: -1, disabled: at === 0 })}
          ${actIcon("move", "arrow-right", "Сдвинуть модуль вправо", { value: 1, disabled: at === item.modules.length - 1 })}
          ${actIcon("remove", "trash", "Убрать модуль", { disabled: item.modules.length === 1 })}</div></section>
      <section><h3 class="label">Ряд ${millimetres(item.w)} мм</h3><div class="field-pair">${mmField("d", "Глубина", item.d, { min: 300, max: 1200 })}
        ${mmField("h", "Высота со столешницей", item.h, { min: 700, max: 1200 })}</div>${flagField("upper", "Верхние шкафы", Boolean(item.upper))}</section>
      ${this.fresh && html`<section>${textSetting("name", "Название", this.name, "Например, кухня у окна")}${flagField("keep", "Сохранить в каталоге", this.keep)}</section>`}`;
  }
  #lookPanel() {
    const { item } = this;
    const usual = modelOf({ ...item, params: undefined })[1];
    return html`<section><h3 class="label">Исполнение</h3>${optionsOf("kitchenrun").map((option) => optionField(option, item.params?.[option[0]], usual[option[0]]))}</section>
      <section><h3 class="label">Материалы</h3><ul class="list">${objectSlots(item, this.furnish(item)).map((row) => materialRow(row.label, "slot", row, row.slot))}</ul></section>`;
  }
  #topPanel() {
    const { item } = this;
    const { mats } = this.furnish(item);
    const box = item.worktop && worktopBox(item.worktop);
    const about = item.worktop
      ? `Своя форма: ${fmt(box.w)} × ${fmt(box.d)} м, толщина ${millimetres(item.worktop.t)} мм, вырезов: ${item.worktop.cuts.length}.`
      : "Обычная: по ширине тумб, с вырезами под мойку и варочную панель.";
    return html`<section><h3 class="label">Столешница</h3>
        <p>${about}</p>
        <div class="stack">${actButton("worktop", "vector", "Форма, вырезы и кромка")}${item.worktop && actButton("plainTop", "undo", "Вернуть обычную", {}, "btn--ghost")}</div></section>
      <section><h3 class="label">Материал</h3><ul class="list">${objectSlots(item, { ...this.furnish(item), mats }).filter((r) => r.slot === "top").map((row) => materialRow(row.label, "slot", row,
        row.slot))}</ul></section>`;
  }
}

/** То, о чём чаще всего жалеют после заказа. */
export function warnings({ modules, d }) {
  const list = [];
  const find = (kind) => modules.findIndex((m) => m.kind === kind);
  const [sink, hob, fridge, dishwasher] = ["sink", "hob", "fridge", "dishwasher"].map(find);
  const gap = (a, b) => round(sum(modules.slice(Math.min(a, b) + 1, Math.max(a, b)), (m) => m.w), 3);
  if (sink >= 0 && hob >= 0 && gap(sink, hob) < 0.4) list.push(`Между мойкой и варочной панелью ${millimetres(gap(sink, hob))} мм: негде поставить доску, брызги летят на плиту`);
  if (fridge >= 0 && hob >= 0 && Math.abs(fridge - hob) === 1) list.push("Варочная панель вплотную к холодильнику: поставьте между ними тумбу");
  if (dishwasher >= 0 && sink >= 0 && gap(dishwasher, sink) > 1.2) list.push("Посудомоечная машина далеко от мойки: слив и воду придётся тянуть дальше");
  if (hob === 0 || hob === modules.length - 1) list.push("Варочная панель на краю ряда: проверьте отступ до стены и ручки посуды");
  if (d < 0.56 && modules.some((m) => ["dishwasher", "hob", "fridge", "washer"].includes(m.kind))) list.push("Глубина меньше 560 мм: обычная техника не войдёт");
  return list;
}
