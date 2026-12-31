/** Выбор материала: база по разделам, живой образец, свой цвет и раскладка плитки. */
import { html, icon } from "../../core/html.js";
import { fmt, plural } from "../../core/utils.js";
import { LAYS, SHAPED_LAYS, SURFACE_MAP, SURFACES } from "../../data/surfaces.js";
import { browse, collectionFacts, materialsFor } from "../../services/browse.js";
import { finishInfo, finishOf } from "../../services/finish.js";
import { boxOf } from "../../services/polygon.js";
import { centredShift, countable, countTiles } from "../../services/tiles.js";
import { surfaceThumb } from "../thumbs.js";
import { PreviewPane, previewPane } from "../workshop/preview-pane.js";

const SPECIAL = [["*favourites", "Избранное"], ["*recent", "Недавние"]];
const ANGLES = [0, 30, 45, 60, 90];
const mm = (v) => Math.round(v * 10000) / 10;
const same = (a, b) => Math.abs(a - b) < 0.0002;

/**
 * @param o {{dialog, shelf, title, purpose, value: {id, color}, lay, laid, shape, reset, onApply({id, color, lay})}}
 * price — {read(id), write(id, value)}: цена материала из сметы; laid — разрешена ли раскладка; shape — выпуклые части пола, по которым считаются плитки; reset — подпись кнопки «как было задумано»
 */
export function openMaterials(o) {
  const browser = new MaterialBrowser(o);
  o.dialog.open(browser.options());
}

class MaterialBrowser {
  constructor(o) {
    Object.assign(this, o);
    const [id, options] = finishOf(o.value.id, o.value.color, null);
    this.id = id;
    this.color = options.color ?? "";
    this.lay = { ...o.lay };
    this.scope = materialsFor(o.purpose, id);
    this.group = SURFACE_MAP.get(id).group;
    // Слово из поиска каталога: если по нему ничего нет, показывается раздел нынешнего материала.
    this.query = o.query && browse(this.scope, { query: o.query }).length ? o.query : "";
  }
  options() {
    return {
      title: this.title,
      body: this.#body(),
      action: "Применить",
      studio: true,
      isDirty: () => this.dirty,
      onReady: () => {
        this.pane = new PreviewPane(this.dialog.element);
        this.#preview();
        // На узком экране список прокручивается вместе с окном: там важнее оставить на виду образец.
        const list = this.dialog.element.querySelector(".picker__results");
        const chosen = list.querySelector("[aria-pressed=true]");
        if (chosen && list.scrollHeight > list.clientHeight + 1) list.scrollTop += chosen.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight / 3;
      },
      onClose: () => this.pane?.close(),
      onAct: (data) => this.#act(data),
      onInput: (input) => this.#input(input),
      onChange: (input) => this.#change(input),
      onConfirm: () => {
        this.shelf.touch(this.id);
        return this.onApply({ id: this.id, color: this.color && this.color !== SURFACE_MAP.get(this.id).color ? this.color : "", lay: this.laid && this.#info.laid ? this.#cleanLay() : undefined });
      },
    };
  }
  get #info() {
    return finishInfo(this.id, this.laid ? this.lay : null, this.color);
  }
  /** Настройки, которые совпали с обычными для коллекции, в проект не пишутся. */
  #cleanLay() {
    const base = SURFACE_MAP.get(this.id);
    const { layout, size, angle, joint, grout, shift } = this.lay;
    const lay = {
      ...(layout && layout !== base.lay && { layout }), ...(size && !(same(size[0], base.tile[0]) && same(size[1], base.tile[1])) && { size }), ...(angle && { angle }),
      ...(joint !== undefined && !same(joint, base.joint) && { joint }), ...(grout && { grout }), ...(shift && (shift[0] || shift[1]) && { shift }),
    };
    return Object.keys(lay).length ? lay : undefined;
  }
  #refresh() {
    this.dirty = true;
    this.dialog.update(this.#body());
    this.#preview();
  }
  #preview() {
    const [, options] = finishOf(this.id, this.color, this.laid ? this.lay : null);
    this.pane.showSurface(this.id, { ...options, shift: undefined });
  }

  #act({ act, id, group, value }) {
    if (act === "pick") {
      if (SURFACE_MAP.get(id).collection !== SURFACE_MAP.get(this.id).collection) this.lay = {};
      this.id = id;
      this.color = "";
      this.#refresh();
    } else if (act === "group") {
      this.group = group;
      this.query = "";
      this.dialog.element.querySelector("[data-pick=search]").value = "";
      this.dialog.update(this.#body());
      this.dialog.element.querySelector(".picker__results").scrollTop = 0;
    } else if (act === "like") {
      this.shelf.toggle(this.id);
      this.dialog.update(this.#body());
    } else if (act === "plain") {
      this.color = "";
      this.#refresh();
    } else if (act === "angle") {
      this.lay.angle = Number(value);
      this.#refresh();
    } else if (act === "centre") {
      this.lay.shift = centredShift(this.#info, boxOf(this.shape.flat()));
      this.#refresh();
    } else if (act === "layReset") {
      this.lay = {};
      this.#refresh();
    } else if (act === "reset") {
      this.onReset();
      this.dialog.close();
    }
  }
  #input(input) {
    if (input.dataset.pick === "search") {
      this.query = input.value;
      this.dialog.update(this.#body());
    } else if (input.dataset.pick === "color") {
      this.color = input.value;
      this.#refresh();
    }
  }
  #change({ dataset: { pick }, value, validity }) {
    if (pick === "price") {
      const price = value === "" ? undefined : Number(value);
      if (validity.badInput || price < 0) throw Error("Цена — неотрицательное число");
      const error = this.price.write(this.id, price);
      if (error) throw Error(error);
      this.dialog.update(this.#body());
      return;
    }
    const number = Number(String(value).replace(",", "."));
    const { lay } = this;
    const info = this.#info;
    const within = (min, max) => {
      if (!(number >= min && number <= max)) throw Error(`Введите число от ${min} до ${max}`);
      return number / 1000;
    };
    if (pick === "layout") {
      lay.layout = value;
      delete lay.shift;
    } else if (pick === "tileW") lay.size = [within(10, 3000), info.tile[1]];
    else if (pick === "tileD") lay.size = [info.tile[0], within(10, 3000)];
    else if (pick === "angle") {
      if (!(number >= -360 && number <= 360)) throw Error("Введите угол от −360 до 360");
      lay.angle = number;
    } else if (pick === "joint") lay.joint = within(0, 30);
    else if (pick === "grout") lay.grout = value;
    else if (pick === "shiftX") lay.shift = [-within(-5000, 5000), lay.shift?.[1] ?? 0];
    else if (pick === "shiftY") lay.shift = [lay.shift?.[0] ?? 0, -within(-5000, 5000)];
    else return;
    this.#refresh();
  }

  // --- разметка ---------------------------------------------------------------

  #body() {
    const surface = SURFACE_MAP.get(this.id);
    return html`<div class="studio studio--materials">
      <div class="studio__side">
        ${previewPane(`Образец: ${surface.name}`)}
        <div class="picker__chosen"><div><strong>${surface.short}</strong><p>${surface.name.replace(` · ${surface.short}`, "")}</p><p class="hint">${collectionFacts(surface.collection)}</p></div>
          <button type="button" class="btn btn--icon btn--ghost btn--like" data-act="like" aria-pressed="${String(this.shelf.has(this.id))}" aria-label="В избранное">${icon("heart")}</button></div>
        ${this.price && this.#priceField()}
        <div class="field-pair field-pair--tight"><div class="field"><label for="pick-color">Свой цвет</label><input id="pick-color" type="color" data-pick="color" value="${this.color || surface.color}"></div>
          <button type="button" class="btn" data-act="plain" ${!this.color && html`disabled`}>Как в базе</button></div>
        ${this.laid && this.#info.laid && this.#layEditor()}
        ${this.reset && html`<button type="button" class="btn studio__reset" data-act="reset">${icon("undo")}<span>${this.reset}</span></button>`}
      </div>
      <div class="studio__main">
        <div class="search">${icon("search")}<input type="search" data-pick="search" value="${this.query}" placeholder="Найти среди ${SURFACES.length} материалов" aria-label="Поиск материала" autocomplete="off"></div>
        ${this.#groups()}
        <div class="picker__results" tabindex="0" role="region" aria-label="Материалы">${this.#results()}</div>
      </div></div>`;
  }
  #priceField() {
    const { price, source, unit } = this.price.read(this.id);
    return html`<div class="field"><label for="pick-price">Цена, ₽ за ${unit}</label><input id="pick-price" type="number" inputmode="decimal" min="0" step="any" data-pick="price"
      value="${source && source !== "guide" ? price : ""}" placeholder="${price === null ? "нет данных, впишите свою" : `ориентир ${price}`}"></div>`;
  }
  #groups() {
    const special = SPECIAL.filter(([key]) => this.shelf[key.slice(1)].length);
    return html`<div class="chips" role="group" aria-label="Разделы материалов">${[...special, ...this.scope.groups.map((g) => [g, g])].map(([key,
      name]) => html`<button type="button" class="chip" data-act="group" data-group="${key}"
      aria-pressed="${String(!this.query && key === this.group)}">${name}</button>`)}</div>`;
  }
  #results() {
    const only = !this.query && this.group.startsWith("*") ? this.shelf[this.group.slice(1)] : null;
    const found = browse(this.scope, { group: this.group, query: this.query, only });
    if (!found.length) return html`<p class="empty">${this.query ? `По запросу «${this.query}» ничего не найдено` : "Среди отмеченных нет материалов для этой поверхности"}</p>`;
    return found.map(({ collection, surfaces }) => html`<section>${collection && html`<h3>${collection.name}</h3><p class="hint">${collectionFacts(collection.id)}</p>`}
      <ul class="surfaces">${surfaces.map((s) => html`<li><button type="button" class="surface" data-act="pick" data-id="${s.id}" aria-pressed="${String(s.id === this.id)}" title="${s.name}">
        ${surfaceThumb(s.id)}<span class="surface__name">${collection ? s.short : s.name}</span></button></li>`)}</ul></section>`);
  }
  #layEditor() {
    const info = this.#info;
    const shaped = SHAPED_LAYS.includes(info.lay);
    const grid = countable(info.lay) || shaped;
    const layouts = info.lay === "plank" || !LAYS.some(([key]) => key === info.lay) ? [[info.lay, "Обычная для коллекции"], ...LAYS] : LAYS;
    const { angle = 0, shift = [0, 0] } = this.lay;
    return html`<section class="lay"><h3 class="label">Раскладка</h3>
      ${!shaped && html`<div class="field"><label for="pick-layout">Способ укладки</label><select id="pick-layout" data-pick="layout">${layouts.map(([key,
        name]) => html`<option value="${key}" ${key === info.lay && html`selected`}>${name}</option>`)}</select></div>`}
      <div class="field-pair">${number("tileW", shaped ? "Плитка, мм" : "Длина, мм", mm(info.tile[0]))}${!shaped && number("tileD", "Ширина, мм", mm(info.tile[1]))}${shaped && number("joint", "Шов, мм",
        mm(info.joint ?? 0), 0.5)}</div>
      <div class="field"><label for="pick-angle">Поворот, °</label><div class="lay__angle"><input id="pick-angle" type="number" inputmode="decimal" step="1" data-pick="angle" value="${angle}">
        ${ANGLES.map((v) => html`<button type="button" class="chip" data-act="angle" data-value="${v}" aria-pressed="${String(v === angle)}">${v}°</button>`)}</div></div>
      <div class="field-pair">${!shaped && number("joint", "Шов, мм", mm(info.joint ?? 0), 0.5)}
        <div class="field"><label for="pick-grout">Цвет затирки</label><input id="pick-grout" type="color" data-pick="grout" value="${info.grout ?? "#b9b4aa"}"></div></div>
      ${this.shape && grid && html`<div class="field-pair">${number("shiftX", "Сдвиг вдоль, мм", mm(-shift[0]) || 0)}${number("shiftY", "Сдвиг поперёк, мм", mm(-shift[1]) || 0)}</div>
        <button type="button" class="btn" data-act="centre" ${angle % 90 !== 0 && html`disabled`}>${icon("fit")}<span>Выровнять подрезку</span></button>${this.#sketch(info)}`}
      <button type="button" class="btn btn--ghost btn--small" data-act="layReset">Обычная раскладка</button></section>`;
  }
  /** Чертёж раскладки: целые плитки и подрезка разными тонами. */
  #sketch(info) {
    const box = boxOf(this.shape.flat());
    const count = countTiles(info, this.shape);
    if (!count) return html`<p class="hint">Плитка слишком мелкая или продаётся листами, поэтому поштучно не считается. Площадь и запас есть в смете.</p>`;
    const path = (list) => list.map(({ points }) => `M${points.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join("L")}Z`).join("");
    const area = this.shape.map((part) => `M${part.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join("L")}Z`).join("");
    const waste = count.whole + count.cut ? 1 - count.area / ((count.whole + count.cut) * info.tile[0] * info.tile[1]) : 0;
    return html`<svg class="lay__sketch" viewBox="${box.x - 0.02} ${box.y - 0.02} ${box.w + 0.04} ${box.d + 0.04}" role="img" aria-label="Раскладка на полу">
        <clipPath id="layClip"><path d="${area}"/></clipPath>
        <g clip-path="url(#layClip)"><path class="lay__cut" d="${path(count.list.filter((t) => !t.whole))}"/><path class="lay__whole" d="${path(count.list.filter((t) => t.whole))}"/></g></svg>
      <dl class="stats"><div><dt>Целых</dt><dd>${count.whole}</dd></div><div><dt>С подрезкой</dt><dd>${count.cut}</dd></div><div><dt>Площадь пола</dt><dd>${fmt(count.area)} м²</dd></div>
        <div><dt>Обрезки, если каждую резать из новой</dt><dd>${Math.round(waste * 100)} %</dd></div></dl>
      ${count.cut > 0 && count.narrow < 0.34 && html`<p class="notice notice--warning">${icon("warning")}<span>Самая узкая подрезка — ${Math.max(1,
        Math.round(count.narrow * Math.min(...info.tile) * 1000))} мм. Полоса уже трети плитки заметна и часто колется: сдвиньте раскладку.</span></p>`}
      <p class="hint">Светлые плитки целые, тёмные подрезаны. ${count.whole + count.cut} ${plural(count.whole + count.cut, ["плитка", "плитки", "плиток"])} без запаса.</p>`;
  }
}
const number = (pick, label, value, step = 1) => html`<div class="field"><label for="pick-${pick}">${label}</label>
  <input id="pick-${pick}" type="number" inputmode="decimal" step="${step}" data-pick="${pick}" value="${value}"></div>`;
