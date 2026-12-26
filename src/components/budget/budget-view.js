/** Экран «Смета»: итог, разделы с долей каждого и строки с ценами. Хранит только вид: раскрытые группы, поиск, фильтр. */
import { linkTitle } from "../../services/budget-edit.js";
import { html, icon, render } from "../../core/html.js";
import { finite } from "../../core/utils.js";
import { LINE_STATUSES, SECTION_MAP } from "../../data/budget-options.js";
import { PRICES_DATE } from "../../data/prices.js";
import { isMissing, purchases, summary } from "../../services/cost.js";
import { matcher } from "../../services/search.js";
import { groupSum, lineCount, missingText, money, quantity, sourceName, sumText } from "./cost-parts.js";

const GROUPINGS = [["sections", "Разделы"], ["rooms", "Помещения"], ["buy", "Закупка"]];
const BUY_GROUPS = [["material", "Материалы", "tiles"], ["goods", "Изделия и техника", "sofa"], ["work", "Работы", "hammer"]];
const STATUS_NAMES = new Map(LINE_STATUSES);

export class BudgetView {
  /** @param actions {{setPrice(line, value), openLine(key), select(ref), settings(), prices(), addExtra(), csv(), pdf()}} */
  constructor(root, actions) {
    this.root = root;
    this.actions = actions;
    this.grouping = "sections";
    this.open = new Set();
    this.query = "";
    this.missing = false;
    this.only = null;
    root.addEventListener("click", ({ target }) => {
      const button = target.closest("button[data-act]");
      if (button) this.#act(button.dataset);
    });
    root.addEventListener("input", ({ target }) => {
      if (target.id !== "budgetSearch") return;
      this.query = target.value;
      this.update();
    });
    root.addEventListener("change", ({ target }) => target.dataset.price && this.#price(target));
    root.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target.dataset.price) this.#nextPrice(event.target);
    });
  }
  show(cost, selection, { names }) {
    Object.assign(this, { cost, selection, names });
    this.update();
  }
  /** Показать только строки выделенного. @param only {{title, keys: string[]}} */
  focusOn(only) {
    Object.assign(this, { only, grouping: "sections", query: "", missing: false });
  }
  update() {
    const groups = this.#groups();
    // При поиске и фильтре найденное видно сразу, без раскрытия групп.
    this.filtered = Boolean(this.query.trim() || this.missing || this.only);
    render(this.root, html`${this.#head()}${this.#bar(groups)}${this.#list(groups)}`);
  }

  #act({ act, id, key, value, kind }) {
    const local = {
      toggle: () => (this.open.has(id) ? this.open.delete(id) : this.open.add(id)),
      group: () => (this.grouping = value),
      missing: () => (this.missing = !this.missing),
      showMissing: () => Object.assign(this, { missing: true, grouping: "buy", only: null, query: "" }),
      everything: () => Object.assign(this, { only: null, query: "", missing: false }),
      expand: () => {
        const all = this.#groups().map((g) => g.id);
        const opened = all.every((g) => this.open.has(g));
        for (const g of all) this.open[opened ? "delete" : "add"](g);
      },
    }[act];
    if (local) {
      local();
      this.update();
      if (act === "showMissing") this.root.querySelector(".budget__bar").scrollIntoView({ block: "start" });
    } else if (act === "line") this.actions.openLine(key);
    else if (act === "select") this.actions.select({ kind, id });
    else this.actions[act]?.();
  }
  #price(input) {
    const raw = input.value.trim().replace(",", ".");
    const value = raw === "" ? null : Number(raw);
    if (value === null ? input.validity.badInput : !finite(value) || value < 0) input.value = input.getAttribute("value");
    else this.actions.setPrice(this.#find(input.dataset.price), value);
  }
  #nextPrice(input) {
    const all = [...this.root.querySelectorAll("input[data-price]")];
    (all[all.indexOf(input) + 1] ?? input).focus();
    if (document.activeElement === input) input.blur();
  }
  #find(key) {
    return key.startsWith("article:") ? this.rows.find((r) => r.key === key) : this.cost.lines.find((l) => l.key === key);
  }

  // --- что показать --------------------------------------------------------------

  #groups() {
    const { cost, grouping } = this;
    const found = matcher(this.query);
    const keys = this.only && new Set(this.only.keys);
    const words = (l) => `${l.name} ${l.place} ${this.names.get(l.room) ?? ""} ${SECTION_MAP.get(l.section).name}`;
    const wanted = (l) => !l.off && (!keys || keys.has(l.key)) && (!this.missing || isMissing(l)) && (!found || found(words(l)));
    if (grouping === "buy") {
      this.rows = purchases({ lines: cost.lines.filter(wanted) });
      return BUY_GROUPS.map(([id, name, iconName]) => this.#group(id, name, iconName, this.rows.filter((r) => r.kind === id)));
    }
    const lines = cost.lines.filter(wanted);
    const roomOf = (l) => (this.names.has(l.room) ? l.room : "");
    if (grouping === "rooms") return cost.rooms.map((r) => this.#group(`room:${r.id}`, r.name, r.id ? "room" : "wall", lines.filter((l) => roomOf(l) === r.id)));
    return cost.sections.map((s) => ({ ...this.#group(s.id, s.name, s.icon, lines.filter((l) => l.section === s.id)), off: s.off }));
  }
  #group = (id, name, iconName, rows) => ({ id, name, iconName, rows, ...summary(rows) });

  // --- разметка --------------------------------------------------------------------

  #head() {
    const { cost } = this;
    const { budget, kinds } = cost;
    const over = cost.rest !== null && cost.rest < 0;
    return html`<header class="budget__head">
      <div class="budget__total"><h2>Смета квартиры</h2><p class="budget__sum">${money(cost.total)}</p>
        <p class="hint">Материалы ${money(kinds.material)}, изделия ${money(kinds.goods)}, работы ${budget.works ? money(kinds.work) : "не считаются"}${
          cost.reserve > 0 && html`, резерв ${budget.reserve} % — ${money(cost.reserve)}`}.</p></div>
      <div class="budget__actions">
        <button type="button" class="btn" data-act="prices">${icon("list")}<span>Прайс</span></button>
        <button type="button" class="btn" data-act="settings">${icon("sliders")}<span>Настройки</span></button>
        <button type="button" class="btn" data-act="addExtra">${icon("plus")}<span>Своя строка</span></button>
        <button type="button" class="btn" data-act="csv" aria-label="Скачать смету CSV">${icon("upload")}<span>CSV</span></button>
        <button type="button" class="btn" data-act="pdf" aria-label="Скачать смету PDF">${icon("printer")}<span>PDF</span></button></div>
      <dl class="budget__facts">
        <div><dt>Лимит</dt><dd>${cost.rest === null ? html`<button type="button" class="btn btn--small" data-act="settings">Задать</button>` : money(budget.limit)}</dd></div>
        <div class="${over && "is-over"}"><dt>${over && icon("warning")}${over ? "Сверх лимита" : "Свободно"}</dt><dd>${cost.rest === null ? "—" : money(Math.abs(cost.rest))}</dd></div>
        <div><dt>Оплачено</dt><dd>${money(cost.paid)}</dd></div>
        <div><dt>Осталось</dt><dd>${money(cost.left)}</dd></div></dl>
      ${cost.missing > 0 && html`<div class="notice notice--warning">${icon("warning")}<p>Итог неполный: ${missingText(cost.missing)}. Надёжных данных для них нет.</p>
        <button type="button" class="btn btn--small" data-act="showMissing">Заполнить</button></div>`}
      ${budget.guide && html`<p class="hint">Серым в поле цены стоит ориентир: ${PRICES_DATE}, открытые прайсы. Это не предложение магазина.
        Впишите свою цену, и она заменит ориентир везде, где есть та же позиция.</p>`}</header>`;
  }
  #bar(groups) {
    const opened = groups.every((g) => this.open.has(g.id));
    return html`<div class="budget__bar">
      <div class="segment" role="group" aria-label="Как сгруппировать">${GROUPINGS.map(([id, name]) => html`
        <button type="button" data-act="group" data-value="${id}" aria-pressed="${String(id === this.grouping)}">${name}</button>`)}</div>
      <div class="search">${icon("search")}<input id="budgetSearch" type="search" placeholder="Найти строку" aria-label="Поиск по смете" autocomplete="off" value="${this.query}"></div>
      <button type="button" class="chip" data-act="missing" aria-pressed="${String(this.missing)}">Без цены</button>
      ${this.only && html`<button type="button" class="chip" data-act="everything" aria-pressed="true" title="Показать всю смету">${icon("close")}<span>${this.only.title}</span></button>`}
      ${!this.filtered && html`<button type="button" class="btn btn--ghost btn--small" data-act="expand">${opened ? "Свернуть всё" : "Развернуть всё"}</button>`}</div>`;
  }
  #list(groups) {
    const shown = groups.filter((g) => g.rows.length || (g.off && !this.filtered));
    const largest = Math.max(1, ...shown.map((g) => g.sum));
    if (!shown.length) {
      return html`<p class="empty">${this.filtered ? "Таких строк нет." : "Считать пока нечего: добавьте помещение на плане или свою строку."}</p>`;
    }
    return html`<div class="budget__groups">${shown.map((group) => this.#section(group, largest))}</div>`;
  }
  #section(group, largest) {
    const { id, name, iconName, rows, off } = group;
    const open = !off && (this.filtered || this.open.has(id));
    const meta = off ? "не входит в итог" : [lineCount(rows.length), group.missing > 0 && `${group.missing} без цены`].filter(Boolean).join(" · ");
    return html`<section class="budget__group">
      <h3><button type="button" class="budget__toggle" data-act="${off ? "settings" : "toggle"}" data-id="${id}" ${!off && html`aria-expanded="${String(open)}"`}>
        <span class="row__icon">${icon(iconName)}</span><span class="budget__name">${name}<small>${meta}</small></span>
        <progress class="bar" max="${largest}" value="${group.sum}" aria-hidden="true"></progress><span class="budget__value">${off ? "—" : groupSum(group)}</span>${icon("chevron")}</button></h3>
      ${open && html`<ul class="budget__lines">${rows.map((row) => (this.grouping === "buy" ? this.#article(row) : this.#line(row)))}</ul>`}</section>`;
  }
  #line(line) {
    const room = this.names.get(line.room);
    const where = [this.grouping === "rooms" ? SECTION_MAP.get(line.section).name : room, line.place, line.waste > 0 && `запас ${line.waste} %`].filter(Boolean).join(" · ");
    const current = line.ref && this.selection?.kind === line.ref.kind && this.selection.id === line.ref.id;
    return html`<li class="cost-line" ${current && html`aria-current="true"`}>
      ${line.ref ? html`<button type="button" class="cost-line__name" data-act="select" data-kind="${line.ref.kind}" data-id="${line.ref.id}">${line.name}<small>${where}</small></button>`
        : html`<span class="cost-line__name">${line.name}<small>${where}</small></span>`}
      ${this.#cells(line, line.qty)}${this.#extras(line)}</li>`;
  }
  #article(row) {
    const packs = row.packs && row.pack !== 1 ? `упаковок: ${row.packs}` : "";
    const where = [row.group.length > 1 && `строк: ${row.group.length}`, row.net < row.qty - 1e-6 && `без запаса ${quantity(row.net, row.unit)}`, packs].filter(Boolean).join(" · ");
    return html`<li class="cost-line"><span class="cost-line__name">${row.name}<small>${where}</small></span>${this.#cells(row, row.buy)}</li>`;
  }
  /** Заметки и ссылки видны прямо в строке, без открытия подробностей. */
  #extras({ entry, rate }) {
    const notes = [entry?.note ?? rate?.note, entry?.memo].filter(Boolean);
    const main = entry?.link ?? rate?.link;
    const links = [...(main ? [{ url: main }] : []), ...(entry?.links ?? [])];
    return (notes.length > 0 || links.length > 0) && html`<div class="cost-line__extra">${notes.map((text) => html`<p>${text}</p>`)}
      ${links.map((l) => html`<a href="${l.url}" target="_blank" rel="noopener noreferrer">${linkTitle(l)}</a>`)}</div>`;
  }
  /** Количество, цена, сумма и кнопка подробностей: одинаково для строки и для статьи закупки. */
  #cells(line, amount) {
    const origin = line.mixed ? "разные цены" : sourceName(line);
    const own = line.source !== "guide" && line.price !== null && !line.mixed ? line.price : "";
    const fixed = line.orphan || line.total !== undefined || line.status === "paid" || line.status === "have";
    const badge = line.status !== "plan" && !line.group && STATUS_NAMES.get(line.status);
    return html`<span class="cost-line__qty">${quantity(amount, line.unit)}</span>
      ${fixed && !line.group ? html`<span class="cost-line__price cost-line__badge">${badge || "За всю строку"}</span>` : html`<label class="cost-line__price">
        <span class="visually-hidden">Цена за ${line.unit}: ${line.name}</span>
        <input type="number" inputmode="decimal" min="0" step="any" data-price="${line.key}" value="${own}"
          placeholder="${line.mixed ? "разная" : line.price === null ? "нет цены" : line.price}"></label>`}
      <span class="cost-line__sum">${sumText(line.group ? { ...line, status: "plan" } : line)}<small>${badge && !fixed ? badge : origin}</small></span>
      <button type="button" class="btn btn--icon btn--ghost" data-act="line" data-key="${line.group ? line.group[0].key : line.key}"
        aria-label="Подробнее: ${line.name}">${icon("more")}</button>`;
  }
}
