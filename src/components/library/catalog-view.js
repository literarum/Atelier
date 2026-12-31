/** Каталог: разделы с картинками, страница раздела, поиск, избранное и недавние. */
import { $ } from "../../core/dom.js";
import { html, icon, render } from "../../core/html.js";
import { fmt, plural } from "../../core/utils.js";
import { CATALOG, CATALOG_MAP, CUSTOM_ITEM } from "../../data/catalog.js";
import { hintsFor, matcher } from "../../services/search.js";
import { itemThumb } from "../thumbs.js";
import { attachCatalogDrag } from "./catalog-drag.js";

const PAGE = 60;
/** Лицо раздела на плитке. */
const COVER = {
  Гостиная: "sofa_slim", Спальня: "bed_channels", Детская: "crib", Кухня: "run_shaker", Столовая: "diningtable", Санузел: "bath_free", Хранение: "bookcase", Прихожая: "coatrack", Кабинет: "office",
  Техника: "tv", Климат: "fireplace", Освещение: "pendant", Текстиль: "rug", Декор: "plant", "Спорт и хобби": "piano", Питомцы: "pet_bed", Балкон: "hammock",
    Инженерия: "boiler_wall", "Уборка и стирка": "mop_flat", Мастерская: "drill_pro", Стройка: "arch_round",
};
const GROUPS = [...new Set(CATALOG.map((item) => item.group))].map((name) => {
  const items = CATALOG.filter((item) => item.group === name);
  return { name, items, subs: [...new Set(items.map((item) => item.sub))], cover: CATALOG_MAP.has(COVER[name]) ? CATALOG_MAP.get(COVER[name]) : items[0] };
});
const TOOLS = [
  ["cabinet", "drill", "Мастерская мебели", "Шкаф, тумба или стеллаж по вашим размерам"],
  ["kitchen", "kitchen", "Мастерская кухни", "Модули, фасады, техника и столешница"],
  ["worktop", "vector", "Мастерская столешниц", "Любая форма, вырезы, кромка и раскрой"],
  ["custom", "box", "Свой предмет", "Название, форма и габариты"],
];

export class CatalogView {
  /** @param actions {{addObject(source), dropObject, showGhost, editCustom(item), customItems(), workshop(kind), follow(action)}} @param shelf {Shelf} */
  constructor(actions, shelf) {
    Object.assign(this, { actions, shelf, group: "", limit: PAGE });
    this.list = $("catalogList");
    $("catalogSearch").placeholder = `Поиск: ${CATALOG.length} ${plural(CATALOG.length, ["предмет", "предмета", "предметов"])}`;
    $("catalogSearch").addEventListener("input", () => {
      this.limit = PAGE;
      this.render();
    });
    this.list.addEventListener("click", ({ target }) => this.#onClick(target.closest("button")));
    attachCatalogDrag(this.list, {
      source: (button) => this.#source(button),
      move: (source, x, y) => actions.showGhost(source, x, y),
      drop: (accepted) => actions.dropObject(accepted),
    });
    this.render();
  }
  #custom(id) {
    return this.actions.customItems().find((item) => item.id === id);
  }
  #source({ dataset }) {
    return dataset.custom ? this.#custom(dataset.custom) : dataset.type;
  }

  #onClick(button) {
    if (!button) return;
    const { hint, group, make: tool, edit, like, more, type } = button.dataset;
    if (hint) this.actions.follow({ ...hintsFor($("catalogSearch").value)[Number(hint)].action, query: $("catalogSearch").value.trim() });
    else if (group !== undefined) this.open(group);
    else if (tool === "custom") this.actions.editCustom(null);
    else if (tool) this.actions.workshop(tool);
    else if (edit) this.actions.editCustom(this.#custom(edit));
    else if (like) {
      this.shelf.toggle(like);
      this.render();
    } else if (more) {
      this.limit += PAGE;
      this.render();
    } else if (type) {
      const added = this.actions.addObject(this.#source(button));
      if (added && !button.dataset.custom) this.shelf.touch(type);
      if (!this.group) this.render();
    }
  }
  /** Открывает раздел, при желании сразу на подразделе; пустая строка — список разделов. */
  open(group, sub = "") {
    const from = this.group;
    this.group = group;
    this.limit = PAGE;
    $("catalogSearch").value = "";
    this.render();
    const scroll = this.list.closest(".panel__scroll");
    if (group) scroll.scrollTop = 0;
    const heading = sub && [...this.list.querySelectorAll("h3")].find((h) => h.textContent === sub);
    if (heading) scroll.scrollTop = heading.getBoundingClientRect().top - scroll.getBoundingClientRect().top - 8;
    const next = group ? this.list.querySelector(".crumb") : [...this.list.querySelectorAll("[data-group]")].find((b) => b.dataset.group === from);
    next?.focus({ preventScroll: Boolean(group) });
  }

  render() {
    const query = $("catalogSearch").value.trim();
    const matches = matcher(query);
    render(this.list, matches ? this.#results(query, matches) : this.group ? this.#page() : this.#home());
  }
  #customCards(items) {
    return items.map((item) => card({ ...CUSTOM_ITEM, ...item }, { customId: item.id }));
  }
  #cards(items) {
    return html`<ul class="cards">${items.map((item) => card(item, { liked: this.shelf.has(item.type) }))}</ul>`;
  }
  #home() {
    const pick = (ids) => ids.map((id) => CATALOG_MAP.get(id));
    const custom = this.actions.customItems();
    const { favourites, recent } = this.shelf;
    return html`
      <section><ul class="list">${TOOLS.map(([tool, iconName, title, text]) => html`<li><button type="button" class="row" data-make="${tool}">
        <span class="row__icon row__icon--accent">${icon(iconName)}</span><span class="row__text"><span class="row__title">${title}</span><span class="row__meta">${text}</span></span></button></li>`)}</ul></section>
      ${favourites.length > 0 && html`<section><div class="section-head"><h3 class="label">Избранное</h3>
        ${favourites.length > 4 && html`<button type="button" class="btn btn--ghost btn--small" data-group="*">Все ${favourites.length}</button>`}</div>${this.#cards(pick(favourites.slice(0, 4)))}</section>`}
      ${recent.length > 0 && html`<section><h3 class="label">Недавние</h3>${this.#cards(pick(recent.slice(0, 4)))}</section>`}
      ${custom.length > 0 && html`<section><h3 class="label">${CUSTOM_ITEM.group}</h3><ul class="cards">${this.#customCards(custom)}</ul></section>`}
      <section><h3 class="label">Разделы</h3><ul class="cards">${GROUPS.map(({ name, items, cover }) => html`<li class="card"><button type="button" class="card__main" data-group="${name}">
        ${itemThumb(cover)}<span class="card__title">${name}</span><span class="card__meta">${items.length} ${plural(items.length, ["предмет", "предмета", "предметов"])}</span></button></li>`)}</ul></section>`;
  }
  #page() {
    const favourites = this.group === "*";
    const { name, subs, items } = favourites ? { name: "Избранное", subs: [""], items: this.shelf.favourites.map((id) => CATALOG_MAP.get(id)) } : GROUPS.find((g) => g.name === this.group);
    return html`<button type="button" class="crumb" data-group="">${icon("arrow-left")}<span><span class="visually-hidden">Назад к разделам. </span>${name}</span></button>
      ${subs.map((sub) => html`<section>${sub && html`<h3 class="label">${sub}</h3>`}${this.#cards(favourites ? items : items.filter((item) => item.sub === sub))}</section>`)}
      ${!items.length && html`<p class="empty">Здесь появятся предметы, отмеченные сердечком</p>`}`;
  }
  #results(query, matches) {
    const custom = this.actions.customItems().filter((item) => matches(`${item.name} ${CUSTOM_ITEM.group}`));
    const items = CATALOG.filter((item) => matches(`${item.name} ${item.sub} ${item.group}`));
    // Совпадение в названии важнее совпадения в разделе.
    const sorted = [...items.filter((item) => matches(item.name)), ...items.filter((item) => !matches(item.name))];
    const total = custom.length + items.length;
    const hints = hintsFor(query);
    const advice = hints.length > 0 && html`<section><h3 class="label">Настраивается здесь</h3><ul class="list">${hints.map(({ title, note, iconName }, index) => html`<li>
      <button type="button" class="row" data-hint="${index}">
      <span class="row__icon row__icon--accent">${icon(iconName)}</span><span class="row__text"><span class="row__title">${title}</span><span class="row__meta">${note}</span></span></button></li>`)}</ul></section>`;
    if (!total && advice) return advice;
    if (!total) return html`<p class="empty">По запросу «${query}» ничего не найдено. Можно собрать предмет в мастерской или добавить свой.</p>`;
    return html`${advice}<section><h3 class="label" role="status">${plural(total, ["Найден", "Найдено", "Найдено"])} ${total} ${plural(total, ["предмет", "предмета", "предметов"])}</h3>
      <ul class="cards">${this.#customCards(custom)}${sorted.slice(0, this.limit).map((item) => card(item, { liked: this.shelf.has(item.type) }))}</ul>
      ${sorted.length > this.limit && html`<button type="button" class="btn cards__more" data-more="1">Показать ещё ${Math.min(PAGE, sorted.length - this.limit)}</button>`}</section>`;
  }
}

const card = (item, { customId = "", liked = false }) => html`<li class="card">
  <button type="button" class="card__main" data-type="${item.type}" data-custom="${customId}">${itemThumb(item)}
    <span class="card__title">${item.name}</span><span class="card__meta">${fmt(item.w)} × ${fmt(item.d)} м</span></button>
  ${customId ? html`<button type="button" class="card__tool" data-edit="${customId}" aria-label="Изменить «${item.name}»">${icon("edit")}</button>`
    : html`<button type="button" class="card__tool" data-like="${item.type}" aria-pressed="${String(liked)}" aria-label="В избранное: ${item.name}">${icon("heart")}</button>`}</li>`;
